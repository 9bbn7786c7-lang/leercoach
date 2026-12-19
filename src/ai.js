import { getAI, getGenerativeModel, GoogleAIBackend, ThinkingLevel } from 'firebase/ai'
import { app } from './firebase'
import { LANGUAGES, LEVEL_INFO, LEVEL_WORDS } from './languages'

// Gratis Flash-modellen, in volgorde van voorkeur. De eerste die werkt, wordt onthouden.
const CANDIDATES = [
  import.meta.env.VITE_GEMINI_MODEL,
  'gemini-flash-latest',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
  'gemini-flash-lite-latest',
].filter(Boolean)

const STORE_KEY = 'leercoach.model'

export class QuotaError extends Error {}

let aiInstance = null
function ai() {
  if (!aiInstance) aiInstance = getAI(app, { backend: new GoogleAIBackend() })
  return aiInstance
}

function rememberedModel() {
  try {
    return localStorage.getItem(STORE_KEY)
  } catch {
    return null
  }
}
function rememberModel(name) {
  try {
    localStorage.setItem(STORE_KEY, name)
  } catch {
    /* geen opslag beschikbaar */
  }
}

function isQuota(err) {
  const m = String(err?.message || err)
  return /429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(m)
}

/**
 * Vraagt Gemini om een JSON-antwoord volgens `schema`.
 * contents = [{ role: 'user' | 'model', text }]
 */
// "Denken" uitzetten maakt Gemini veel sneller. Gemini 2.5 gebruikt een budget, nieuwere modellen een niveau.
function thinkingFor(name) {
  return /2\.5/.test(name) ? { thinkingBudget: 0 } : { thinkingLevel: ThinkingLevel.MINIMAL }
}

async function callModel(name, { system, contents, schema }, withThinkingConfig) {
  const model = getGenerativeModel(ai(), {
    model: name,
    systemInstruction: system,
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: schema,
      temperature: 0.7,
      ...(withThinkingConfig ? { thinkingConfig: thinkingFor(name) } : {}),
    },
  })
  const t0 = performance.now()
  const result = await model.generateContent({
    contents: contents.map((c) => ({ role: c.role, parts: [{ text: c.text }] })),
  })
  const data = JSON.parse(result.response.text())
  recordStats(name, null, performance.now() - t0)
  return data
}

/**
 * Vraagt Gemini om een JSON-antwoord volgens `schema`.
 * contents = [{ role: 'user' | 'model', text }]
 */
async function generateJSON(req) {
  const remembered = rememberedModel()
  const order = remembered ? [remembered, ...CANDIDATES.filter((c) => c !== remembered)] : CANDIDATES
  let lastErr
  for (const name of order) {
    // Eerst snel (zonder denken); weigert het model die instelling, dan nog eens zonder.
    for (const fast of [true, false]) {
      try {
        const data = await callModel(name, req, fast)
        if (name !== remembered) rememberModel(name)
        return data
      } catch (err) {
        if (isQuota(err)) throw new QuotaError('De gratis AI-limiet is even bereikt.')
        lastErr = err
        console.warn(`Model ${name}${fast ? ' (snel)' : ''} werkte niet:`, err?.message || err)
      }
    }
  }
  throw lastErr || new Error('Geen AI-model beschikbaar.')
}

const correctionSchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      wrong: { type: 'string', description: 'De foute zin of zinsdeel zoals de leerling het schreef' },
      correct: { type: 'string', description: 'De verbeterde versie' },
      explanation: { type: 'string', description: 'Korte uitleg in het Nederlands, max 20 woorden' },
    },
    required: ['wrong', 'correct', 'explanation'],
  },
}

function lang(code) {
  return `${LANGUAGES[code].name} (${LANGUAGES[code].native})`
}

// ---------- Instaptest ----------

export async function makePlacementTest(code) {
  return generateJSON({
    system: 'Je maakt korte taaltests voor Nederlandstalige leerlingen. Antwoord alleen met JSON.',
    contents: [
      {
        role: 'user',
        text: `Maak een instaptest voor ${lang(code)}: 6 Nederlandse zinnen om te vertalen, oplopend van niveau A1 naar B2 (2 x A1, 1 x A2, 2 x B1, 1 x B2). Onderwerpen: het dagelijks leven, het lichaam, gevoelens.`,
      },
    ],
    schema: {
      type: 'object',
      properties: {
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nl: { type: 'string' },
              level: { type: 'string', enum: ['A1', 'A2', 'B1', 'B2'] },
            },
            required: ['nl', 'level'],
          },
        },
      },
      required: ['questions'],
    },
  })
}

export async function gradePlacementTest(code, answers) {
  const list = answers
    .map((a, i) => `${i + 1}. [${a.level}] NL: "${a.nl}" -> leerling: "${a.answer || '(leeg / weet ik niet)'}"`)
    .join('\n')
  return generateJSON({
    system:
      'Je bent een strenge maar vriendelijke taalleraar. Je beoordeelt vertalingen van Nederlandstalige leerlingen. Uitleg altijd in het Nederlands.',
    contents: [
      {
        role: 'user',
        text: `Beoordeel deze vertalingen naar ${lang(code)} en bepaal het ERK-niveau (A1, A2, B1 of B2) van de leerling. Lege antwoorden tellen als niet gekend. Geef de belangrijkste fouten als corrections (max 6), met de volledige correcte zin.\n\n${list}`,
      },
    ],
    schema: {
      type: 'object',
      properties: {
        level: { type: 'string', enum: ['A1', 'A2', 'B1', 'B2'] },
        feedback: { type: 'string', description: 'Twee zinnen in het Nederlands over wat goed ging en wat beter kan' },
        corrections: correctionSchema,
      },
      required: ['level', 'feedback', 'corrections'],
    },
  })
}

// ---------- Sessie ----------

export async function makeLesson(code, level, topic) {
  return generateJSON({
    system: 'Je schrijft korte, boeiende leesteksten voor taalleerders. Feiten moeten kloppen. Antwoord alleen met JSON.',
    contents: [
      {
        role: 'user',
        text: `Schrijf een tekst in ${lang(code)} over: ${topic}.
Niveau ${level} (${LEVEL_INFO[level]}), ongeveer ${LEVEL_WORDS[level]} woorden. Gebruik woorden en zinsbouw die bij dat niveau passen.
Geef ook:
- een titel in ${LANGUAGES[code].name}
- de Nederlandse vertaling van de titel
- 5 nuttige woorden uit de tekst met Nederlandse vertaling
- een eerste, eenvoudige vraag over de tekst in ${LANGUAGES[code].name} om een gesprek te starten, en de Nederlandse vertaling ervan`,
      },
    ],
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        titleNl: { type: 'string' },
        text: { type: 'string' },
        glossary: {
          type: 'array',
          items: {
            type: 'object',
            properties: { word: { type: 'string' }, nl: { type: 'string' } },
            required: ['word', 'nl'],
          },
        },
        question: { type: 'string' },
        questionNl: { type: 'string' },
      },
      required: ['title', 'titleNl', 'text', 'glossary', 'question', 'questionNl'],
    },
  })
}

/**
 * Eén beurt in het gesprek. history = [{ role: 'model' | 'user', text }]
 */
const MARK_NL = '@@NL@@'
const MARK_FIX = '@@FOUTEN@@'

/**
 * Eén beurt in het gesprek, met het antwoord woord per woord (onText) zodat je niet hoeft te wachten.
 * history = [{ role: 'model' | 'user', text }]
 */
export async function chatTurn({ code, level, lesson, history, isLast, onText }) {
  const L = LANGUAGES[code].name
  const system = `Je bent een warme, geduldige taalcoach. De leerling spreekt Nederlands en leert ${lang(code)} op niveau ${level} (${LEVEL_INFO[level]}).
Jullie praten over deze tekst:
"""${lesson.text}"""

Regels:
- Praat in het ${L}, eenvoudig genoeg voor niveau ${level}, net iets moeilijker dan wat de leerling zelf schrijft.
- Reageer kort (max 3 zinnen) op wat de leerling zegt en stel dan één nieuwe vraag over de tekst of over het leven van de leerling.
- Verbeter ELKE echte fout uit het laatste bericht van de leerling (grammatica, spelling, accenten, woordkeuze, woordvolgorde). Verbeter niets wat al juist is.
- Schrijft de leerling (deels) in het Nederlands, geef dan de juiste zin in het ${L} als correctie.

Antwoord ALTIJD in exact dit formaat, zonder iets ervoor of erna:
<je antwoord in het ${L}>
${MARK_NL}
<Nederlandse vertaling van je antwoord>
${MARK_FIX}
<JSON-array: [{"wrong":"foute zin of zinsdeel","correct":"verbeterde versie","explanation":"korte uitleg in het Nederlands"}], of [] als er geen fouten zijn>`
  // Gemini wil dat een gesprek met een gebruikersbericht begint.
  const contents = [{ role: 'user', text: '[Start het gesprek met een vraag over de tekst.]' }, ...history]
  if (isLast) {
    const last = contents[contents.length - 1]
    contents[contents.length - 1] = {
      ...last,
      text: `${last.text}\n\n[Coach-instructie: dit was het laatste bericht van de leerling. Verbeter het en sluit het gesprek vriendelijk af, zonder nieuwe vraag.]`,
    }
  }
  const full = await generateStream({ system, contents }, (text) => {
    const cut = text.indexOf(MARK_NL)
    let visible = cut >= 0 ? text.slice(0, cut) : text
    visible = visible.replace(/@+[A-Z]*$/, '') // half binnengekomen markering verbergen
    onText?.(visible.trim())
  })
  return parseChat(full)
}

function parseChat(text) {
  const a = text.indexOf(MARK_NL)
  const b = text.indexOf(MARK_FIX)
  const reply = (a >= 0 ? text.slice(0, a) : b >= 0 ? text.slice(0, b) : text).trim()
  const replyNl = a >= 0 ? text.slice(a + MARK_NL.length, b >= 0 ? b : undefined).trim() : ''
  let corrections = []
  if (b >= 0) {
    const raw = text.slice(b + MARK_FIX.length)
    const json = raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1)
    try {
      const parsed = JSON.parse(json)
      if (Array.isArray(parsed)) corrections = parsed.filter((c) => c && c.wrong && c.correct)
    } catch {
      /* geen geldige correcties */
    }
  }
  return { reply, replyNl, corrections }
}

async function streamModel(name, { system, contents }, fast, onText) {
  const model = getGenerativeModel(ai(), {
    model: name,
    systemInstruction: system,
    generationConfig: {
      temperature: 0.7,
      ...(fast ? { thinkingConfig: thinkingFor(name) } : {}),
    },
  })
  const t0 = performance.now()
  let first = null
  const result = await model.generateContentStream({
    contents: contents.map((c) => ({ role: c.role, parts: [{ text: c.text }] })),
  })
  let text = ''
  for await (const chunk of result.stream) {
    const part = chunk.text()
    if (!part) continue
    if (first === null) first = performance.now() - t0
    text += part
    onText(text)
  }
  recordStats(name, first, performance.now() - t0)
  return text
}

async function generateStream(req, onText) {
  const remembered = rememberedModel()
  const order = remembered ? [remembered, ...CANDIDATES.filter((c) => c !== remembered)] : CANDIDATES
  let lastErr
  for (const name of order) {
    for (const fast of [true, false]) {
      let started = false
      try {
        const text = await streamModel(name, req, fast, (t) => {
          started = true
          onText(t)
        })
        if (name !== remembered) rememberModel(name)
        return text
      } catch (err) {
        if (isQuota(err)) throw new QuotaError('De gratis AI-limiet is even bereikt.')
        if (started) throw err
        lastErr = err
        console.warn(`Model ${name}${fast ? ' (snel)' : ''} werkte niet:`, err?.message || err)
      }
    }
  }
  throw lastErr || new Error('Geen AI-model beschikbaar.')
}

// ---------- Snelheid bijhouden (zichtbaar in Instellingen) ----------

const STATS_KEY = 'leercoach.aiStats'

function recordStats(model, firstMs, totalMs) {
  try {
    localStorage.setItem(
      STATS_KEY,
      JSON.stringify({ model, first: firstMs, total: totalMs, at: Date.now() }),
    )
  } catch {
    /* geen opslag */
  }
}

export function lastAiStats() {
  try {
    return JSON.parse(localStorage.getItem(STATS_KEY) || 'null')
  } catch {
    return null
  }
}

// ---------- Lessen vooraf klaarzetten ----------
// Terwijl je op het startscherm bent, maakt de app je volgende les al. Zo start een sessie meteen.

const lessonKey = (code, level, sig) => `leercoach.nextLesson.${code}.${level}.${sig}`
const pending = {}

function readCache(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
function writeCache(key, value) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value))
    else localStorage.removeItem(key)
  } catch {
    /* geen opslag */
  }
}

export function prefetchLesson(code, level, sig, topicPicker) {
  const key = lessonKey(code, level, sig)
  if (readCache(key) || pending[key]) return pending[key]
  const topic = topicPicker()
  pending[key] = makeLesson(code, level, topic)
    .then((lesson) => {
      writeCache(key, { topic, lesson })
      return { topic, lesson }
    })
    .catch(() => null)
    .finally(() => {
      delete pending[key]
    })
  return pending[key]
}

/** Geeft een klaargezette les (meteen) of maakt er een (wachten). Zet daarna de volgende al klaar. */
export async function takeLesson(code, level, sig, topicPicker) {
  const key = lessonKey(code, level, sig)
  let ready = readCache(key)
  if (!ready && pending[key]) ready = await pending[key]
  if (ready) {
    writeCache(key, null)
  } else {
    const topic = topicPicker()
    ready = { topic, lesson: await makeLesson(code, level, topic) }
  }
  setTimeout(() => prefetchLesson(code, level, sig, topicPicker), 1500)
  return ready
}
