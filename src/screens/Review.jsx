import { useEffect, useState } from 'react'
import { loadMistakes, pickReview, recordReview, normalize, stripAccents, markActive, MASTERED_AFTER } from '../db'
import { LANGUAGES } from '../languages'

export default function Review({ user, onDone }) {
  const code = user.currentLang
  const L = LANGUAGES[code]
  const [items, setItems] = useState(null)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [verdict, setVerdict] = useState(null) // null | 'right' | 'accent' | 'wrong'
  const [showHint, setShowHint] = useState(false)
  const [score, setScore] = useState(0)

  useEffect(() => {
    loadMistakes(user.id, code).then((m) => setItems(pickReview(m)))
  }, [user.id, code])

  if (!items) {
    return (
      <div className="screen center">
        <div className="spinner" />
      </div>
    )
  }

  const finished = index >= items.length
  const item = items[index]

  const check = async (e) => {
    e.preventDefault()
    if (verdict) return next()
    const a = normalize(answer)
    const c = normalize(item.correct)
    let v = 'wrong'
    if (a === c) v = 'right'
    else if (stripAccents(a) === stripAccents(c)) v = 'accent'
    setVerdict(v)
    const right = v === 'right' || v === 'accent'
    if (right) setScore((s) => s + 1)
    await recordReview(user.id, item.id, right)
    if (index === items.length - 1) await markActive(user)
  }

  const next = () => {
    setIndex(index + 1)
    setAnswer('')
    setVerdict(null)
    setShowHint(false)
  }

  return (
    <div className="screen">
      <header className="row between">
        <button className="back" onClick={onDone}>
          ← Stoppen
        </button>
        <span className="muted small">
          {L.flag} Herhaalronde {Math.min(index + 1, items.length)}/{items.length}
        </span>
      </header>

      {!finished && (
        <>
          <div className="progress">
            <div style={{ width: `${(index / items.length) * 100}%` }} />
          </div>
          <form className="stack" onSubmit={check}>
            <h2>Verbeter deze zin:</h2>
            <div className="card quote wrong-quote">{item.wrong}</div>
            {!verdict &&
              (showHint ? (
                <p className="muted small">💡 {item.explanation || 'Geen uitleg bewaard.'}</p>
              ) : (
                <button type="button" className="link small" onClick={() => setShowHint(true)}>
                  Toon hint
                </button>
              ))}
            <textarea
              key={index}
              autoFocus
              rows={2}
              value={answer}
              disabled={!!verdict}
              placeholder="Typ de juiste zin"
              onChange={(e) => setAnswer(e.target.value)}
            />
            {verdict && (
              <div className={`card ${verdict === 'wrong' ? 'bad' : 'good'}`}>
                <strong>
                  {verdict === 'right' && 'Juist!'}
                  {verdict === 'accent' && 'Bijna: let op de accenten.'}
                  {verdict === 'wrong' && 'Nog niet. Het juiste antwoord:'}
                </strong>
                <div className="right">{item.correct}</div>
                {item.explanation && <div className="muted small">{item.explanation}</div>}
                {verdict !== 'wrong' && (item.timesRight || 0) + 1 >= MASTERED_AFTER && (
                  <div className="success small">Gekend! Deze komt niet meer terug.</div>
                )}
              </div>
            )}
            <button className="btn primary" disabled={!verdict && !answer.trim()}>
              {verdict ? (index === items.length - 1 ? 'Afronden' : 'Volgende') : 'Controleer'}
            </button>
          </form>
        </>
      )}

      {finished && (
        <div className="card stack done">
          <h2 className="tight">Herhaalronde klaar</h2>
          <p>
            {score} van de {items.length} juist.
          </p>
          <p className="muted small">Een fout is gekend als je hem {MASTERED_AFTER} keer na elkaar juist hebt.</p>
          <button className="btn primary" onClick={onDone}>
            Naar start
          </button>
        </div>
      )}
    </div>
  )
}
