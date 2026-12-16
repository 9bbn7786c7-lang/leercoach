import { useState } from 'react'
import { createUser, setLanguageLevel, saveMistakes } from '../db'
import { makePlacementTest, gradePlacementTest, QuotaError } from '../ai'
import { LANGUAGES, LEVELS, LEVEL_INFO } from '../languages'

export default function Onboarding({ authUser, user, startCode, onCancel, onDone }) {
  const [step, setStep] = useState(!user ? 'name' : startCode ? 'level' : 'language')
  const [name, setName] = useState(authUser.displayName?.split(' ')[0] || '')
  const [code, setCode] = useState(startCode || user?.currentLang || null)
  const [test, setTest] = useState(null)
  const [answers, setAnswers] = useState([])
  const [index, setIndex] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const fail = (e) => {
    console.error(e)
    setError(
      e instanceof QuotaError
        ? 'De gratis AI-limiet is even bereikt. Wacht een minuutje of kies je niveau zelf.'
        : 'De AI reageert niet. Kies je niveau zelf, je kunt de test later opnieuw doen.',
    )
  }

  const saveName = async (e) => {
    e.preventDefault()
    setBusy(true)
    await createUser(authUser.uid, name.trim() || 'Leerling')
    setBusy(false)
    setStep('language')
  }

  const chooseLevel = async (level) => {
    setBusy(true)
    await setLanguageLevel(authUser.uid, code, level)
    // App schakelt vanzelf door zodra het profiel een niveau heeft
    if (onDone) onDone()
  }

  const startTest = async () => {
    setError('')
    setBusy(true)
    try {
      const t = await makePlacementTest(code)
      setTest(t.questions)
      setAnswers(t.questions.map(() => ''))
      setIndex(0)
      setStep('test')
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const nextQuestion = async () => {
    if (index < test.length - 1) {
      setIndex(index + 1)
      return
    }
    setBusy(true)
    setError('')
    try {
      const graded = await gradePlacementTest(
        code,
        test.map((q, i) => ({ ...q, answer: answers[i].trim() })),
      )
      await saveMistakes(authUser.uid, code, graded.corrections)
      setResult(graded)
      setStep('result')
    } catch (e) {
      fail(e)
      setStep('level')
    } finally {
      setBusy(false)
    }
  }

  const L = code ? LANGUAGES[code] : null

  return (
    <div className="screen">
      {onCancel && (
        <button className="back" onClick={onCancel}>
          ← Terug
        </button>
      )}

      {step === 'name' && (
        <form className="stack" onSubmit={saveName}>
          <h1>Welkom 👋</h1>
          <p className="muted">Hoe mag je coach je noemen? Je vriend ziet deze naam ook.</p>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Je voornaam" maxLength={30} required />
          <button className="btn primary" disabled={busy}>Verder</button>
        </form>
      )}

      {step === 'language' && (
        <div className="stack">
          <h1>Welke taal wil je leren?</h1>
          <p className="muted">Je kunt later altijd een andere taal toevoegen.</p>
          {Object.entries(LANGUAGES).map(([c, l]) => (
            <button
              key={c}
              className="btn choice"
              onClick={() => {
                setCode(c)
                setStep('level')
              }}
            >
              <span className="flag">{l.flag}</span> {l.name}
            </button>
          ))}
        </div>
      )}

      {step === 'level' && L && (
        <div className="stack">
          <h1>
            {L.flag} Hoe goed is je {L.name}?
          </h1>
          <div className="card stack">
            <strong>Doe de instaptest (2 minuten)</strong>
            <p className="muted">6 zinnen vertalen, van makkelijk naar moeilijk. De AI bepaalt je niveau en onthoudt je fouten.</p>
            <button className="btn primary" disabled={busy} onClick={startTest}>
              {busy ? 'Test maken…' : 'Start de test'}
            </button>
          </div>
          {error && <p className="error">{error}</p>}
          <p className="muted small">Of kies zelf:</p>
          {LEVELS.map((lv) => (
            <button key={lv} className="btn choice" disabled={busy} onClick={() => chooseLevel(lv)}>
              <strong>{lv}</strong> <span className="muted small">{LEVEL_INFO[lv]}</span>
            </button>
          ))}
          {!startCode && (
            <button className="link" onClick={() => setStep('language')}>
              Andere taal kiezen
            </button>
          )}
        </div>
      )}

      {step === 'test' && test && (
        <div className="stack">
          <p className="muted small">
            Vraag {index + 1} van {test.length} · {L.name}
          </p>
          <div className="progress">
            <div style={{ width: `${(index / test.length) * 100}%` }} />
          </div>
          <h2>Vertaal naar het {L.name}:</h2>
          <div className="card quote">{test[index].nl}</div>
          <textarea
            key={index}
            autoFocus
            rows={3}
            value={answers[index]}
            placeholder="Je vertaling (leeg laten mag)"
            onChange={(e) => {
              const a = [...answers]
              a[index] = e.target.value
              setAnswers(a)
            }}
          />
          {error && <p className="error">{error}</p>}
          <button className="btn primary" disabled={busy} onClick={nextQuestion}>
            {busy ? 'Nakijken…' : index < test.length - 1 ? 'Volgende' : 'Klaar, kijk na'}
          </button>
          {!answers[index] && index < test.length - 1 && (
            <button className="link" onClick={nextQuestion}>
              Weet ik niet
            </button>
          )}
        </div>
      )}

      {step === 'result' && result && (
        <div className="stack">
          <h1>Je niveau: {result.level}</h1>
          <p className="muted">{LEVEL_INFO[result.level]}</p>
          <div className="card">{result.feedback}</div>
          {result.corrections.length > 0 && (
            <div className="card stack">
              <strong>{result.corrections.length} fouten bewaard voor je herhaalronde</strong>
              {result.corrections.map((c, i) => (
                <Correction key={i} c={c} />
              ))}
            </div>
          )}
          <button className="btn primary" disabled={busy} onClick={() => chooseLevel(result.level)}>
            Start met leren
          </button>
          <p className="muted small">Klopt het niet? Kies hieronder zelf.</p>
          <div className="row wrap">
            {LEVELS.map((lv) => (
              <button key={lv} className="btn small" disabled={busy} onClick={() => chooseLevel(lv)}>
                {lv}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function Correction({ c }) {
  return (
    <div className="correction">
      <div className="wrong">{c.wrong}</div>
      <div className="right">{c.correct}</div>
      {c.explanation && <div className="muted small">{c.explanation}</div>}
    </div>
  )
}
