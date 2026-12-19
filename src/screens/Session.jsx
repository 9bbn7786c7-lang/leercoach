import { useEffect, useRef, useState } from 'react'
import { takeLesson, chatTurn, QuotaError } from '../ai'
import { saveMistakes, finishSession, topicSource } from '../db'
import { LANGUAGES, randomTopic } from '../languages'
import { Correction } from './Onboarding'

const TURNS = 4 // aantal antwoorden van de leerling per sessie

export default function Session({ user, category, onDone }) {
  const code = user.currentLang
  const level = user.langs[code].level
  const L = LANGUAGES[code]

  const [phase, setPhase] = useState('loading') // loading | read | chat | done | error
  const [lesson, setLesson] = useState(null)
  const [topic, setTopic] = useState(null)
  const [messages, setMessages] = useState([]) // { role, text, nl?, corrections? }
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showNl, setShowNl] = useState({})
  const [mistakeCount, setMistakeCount] = useState(0)
  const [streaming, setStreaming] = useState('') // antwoord dat nu binnenkomt
  const started = useRef(false)
  const bottom = useRef(null)

  const turnsUsed = messages.filter((m) => m.role === 'user').length

  const explain = (e) => {
    console.error(e)
    return e instanceof QuotaError
      ? 'De gratis AI-limiet is even bereikt. Wacht een minuutje, of oefen intussen je fouten.'
      : 'De AI reageert niet. Controleer je internet en probeer opnieuw.'
  }

  const loadLesson = async () => {
    setPhase('loading')
    setError('')
    try {
      const src = topicSource(user, category)
      const { topic: t, lesson: l } = await takeLesson(code, level, src.sig, () =>
        randomTopic(src.interests, src.custom, topic),
      )
      setTopic(t)
      setLesson(l)
      setMessages([{ role: 'model', text: l.question, nl: l.questionNl, corrections: [] }])
      setPhase('read')
    } catch (e) {
      setError(explain(e))
      setPhase('error')
    }
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    loadLesson()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, busy, streaming])

  const send = async (e) => {
    e?.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    const isLast = turnsUsed + 1 >= TURNS
    const next = [...messages, { role: 'user', text }]
    setMessages(next)
    setInput('')
    setBusy(true)
    setError('')
    try {
      const res = await chatTurn({
        code,
        level,
        lesson,
        history: next.map((m) => ({ role: m.role, text: m.text })),
        isLast,
        onText: setStreaming,
      })
      // Correcties horen bij het bericht van de leerling
      const withCorr = next.map((m, i) => (i === next.length - 1 ? { ...m, corrections: res.corrections } : m))
      setMessages([...withCorr, { role: 'model', text: res.reply, nl: res.replyNl }])
      setStreaming('')
      const saved = await saveMistakes(user.id, code, res.corrections)
      setMistakeCount((c) => c + saved)
      if (isLast) {
        await finishSession(user, code, { topic, words: lesson.glossary.length })
        setPhase('done')
      }
    } catch (err) {
      // Bericht terugzetten zodat je het opnieuw kunt sturen
      setMessages(messages)
      setStreaming('')
      setInput(text)
      setError(explain(err))
    } finally {
      setBusy(false)
    }
  }

  const toggleNl = (i) => setShowNl((s) => ({ ...s, [i]: !s[i] }))

  return (
    <div className="screen session">
      <header className="row between">
        <button className="back" onClick={onDone}>
          ← Stoppen
        </button>
        <span className="muted small">
          {L.flag} {level} · {Math.min(turnsUsed, TURNS)}/{TURNS}
        </span>
      </header>

      {phase === 'loading' && (
        <div className="center grow stack">
          <div className="spinner" />
          <p className="muted">Je coach schrijft een tekst over {topic || 'je lichaam'}…</p>
        </div>
      )}

      {phase === 'error' && (
        <div className="stack">
          <p className="error">{error}</p>
          <button className="btn primary" onClick={loadLesson}>
            Opnieuw proberen
          </button>
          <button className="btn" onClick={onDone}>
            Terug
          </button>
        </div>
      )}

      {lesson && phase !== 'loading' && phase !== 'error' && (
        <>
          <article className="card lesson">
            <h2 className="tight">{lesson.title}</h2>
            <p className="muted small">{lesson.titleNl}</p>
            <p className="lesson-text">{lesson.text}</p>
            <div className="glossary">
              {lesson.glossary.map((g) => (
                <span key={g.word} className="chip">
                  <strong>{g.word}</strong> {g.nl}
                </span>
              ))}
            </div>
          </article>

          {phase === 'read' && (
            <button className="btn primary" onClick={() => setPhase('chat')}>
              Gelezen, start het gesprek
            </button>
          )}
        </>
      )}

      {(phase === 'chat' || phase === 'done') && (
        <div className="chat">
          {messages.map((m, i) => (
            <div key={i} className={`bubble ${m.role}`}>
              <div>{m.text}</div>
              {m.role === 'model' && m.nl && (
                <button className="link small" onClick={() => toggleNl(i)}>
                  {showNl[i] ? m.nl : 'Vertaling'}
                </button>
              )}
              {m.role === 'user' && m.corrections?.length > 0 && (
                <div className="corrections">
                  {m.corrections.map((c, j) => (
                    <Correction key={j} c={c} />
                  ))}
                </div>
              )}
              {m.role === 'user' && m.corrections && m.corrections.length === 0 && (
                <div className="success small">Foutloos ✓</div>
              )}
            </div>
          ))}
          {busy &&
            (streaming ? (
              <div className="bubble model">
                <div>{streaming}</div>
              </div>
            ) : (
              <div className="bubble model typing">…</div>
            ))}
          <div ref={bottom} />
        </div>
      )}

      {error && phase === 'chat' && <p className="error">{error}</p>}

      {phase === 'chat' && (
        <form className="composer" onSubmit={send}>
          <textarea
            rows={2}
            value={input}
            placeholder={`Antwoord in het ${L.name}…`}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) send(e)
            }}
            disabled={busy}
          />
          <button className="btn primary" disabled={busy || !input.trim()}>
            Stuur
          </button>
        </form>
      )}

      {phase === 'done' && (
        <div className="card stack done">
          <h2 className="tight">Sessie klaar 🎉</h2>
          <p>
            +{lesson.glossary.length} woorden
            {mistakeCount > 0 ? ` · ${mistakeCount} fouten bewaard voor je herhaalronde` : ' · geen nieuwe fouten'}
          </p>
          <button className="btn primary" onClick={onDone}>
            Naar start
          </button>
        </div>
      )}
    </div>
  )
}
