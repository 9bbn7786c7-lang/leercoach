import { useState } from 'react'
import { BASICS } from '../basics'
import { LANGUAGES } from '../languages'
import { normalize, stripAccents, saveMistakes, saveBasicsScore, markActive } from '../db'

// Duitse zelfstandige naamwoorden in de antwoorden, om ze met hoofdletter te tonen
const DE_NOUNS = [
  'lucas', 'arm', 'nase', 'hunger', 'durst', 'hund', 'kopfschmerzen', 'kopf', 'fußball', 'musik', 'schule',
  'sport', 'bauch', 'rücken', 'gehirn', 'hirn', 'fuß', 'mund', 'zeit', 'wasser', 'film', 'jahre',
]

function pretty(answer, code, type = 'vertaal') {
  let s = answer.replace(/\blucas\b/g, 'Lucas')
  if (code === 'de') {
    s = s
      .split(' ')
      .map((w) => (DE_NOUNS.includes(w) ? w[0].toUpperCase() + w.slice(1) : w))
      .join(' ')
  }
  return type === 'vul' ? s : s[0].toUpperCase() + s.slice(1)
}

function check(input, answers) {
  const a = normalize(input)
  if (!a) return 'wrong'
  if (answers.some((x) => normalize(x) === a)) return 'right'
  if (answers.some((x) => stripAccents(normalize(x)) === stripAccents(a))) return 'accent'
  return 'wrong'
}

export default function Basics({ user, onBack }) {
  const code = user.currentLang
  const L = LANGUAGES[code]
  const units = BASICS[code] || []
  const progress = user.basics?.[code] || {}
  const [unitIndex, setUnitIndex] = useState(null)

  if (unitIndex !== null) {
    return (
      <Unit
        key={unitIndex}
        user={user}
        code={code}
        unit={units[unitIndex]}
        number={unitIndex + 1}
        hasNext={unitIndex < units.length - 1}
        onNext={() => setUnitIndex(unitIndex + 1)}
        onBack={() => setUnitIndex(null)}
      />
    )
  }

  return (
    <div className="screen">
      <button className="back" onClick={onBack}>
        ← Terug
      </button>
      <h1>
        {L.flag} Basis {L.name}
      </h1>
      <p className="muted">Korte uitleg met oefeningen. Begin bovenaan, of kies wat je moeilijk vindt.</p>
      <div className="stack">
        {units.map((u, i) => {
          const score = progress[u.id]
          return (
            <button key={u.id} className={`unit ${score ? 'done' : ''}`} onClick={() => setUnitIndex(i)}>
              <span className="num">{score ? '✓' : i + 1}</span>
              <span className="grow">
                <strong>{u.title}</strong>
                <br />
                <span className="muted small">
                  {score ? `Beste score: ${score}/${u.exercises.length}` : `${u.exercises.length} oefeningen`}
                </span>
              </span>
              <span className="muted">›</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Unit({ user, code, unit, number, hasNext, onNext, onBack }) {
  const [phase, setPhase] = useState('learn') // learn | practice | done
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [verdict, setVerdict] = useState(null)
  const [score, setScore] = useState(0)
  const [wrongs, setWrongs] = useState([])

  const ex = unit.exercises[index]

  const submit = async (e) => {
    e.preventDefault()
    if (verdict) return next()
    const v = check(answer, ex.a)
    setVerdict(v)
    if (v === 'wrong') {
      const given = answer.trim()
      const correct = pretty(ex.a[0], code)
      const mistake =
        ex.t === 'vul'
          ? {
              wrong: ex.q.replace('___', given || '…').replace(/\s*\(.*\)\s*$/, ''),
              correct: ex.q.replace('___', ex.a[0]).replace(/\s*\(.*\)\s*$/, ''),
              explanation: `${unit.title}: ${ex.q}`,
            }
          : { wrong: given || `(niet geweten) ${ex.q}`, correct, explanation: `Vertaling van "${ex.q}"` }
      setWrongs((w) => [...w, mistake])
    } else {
      setScore((s) => s + 1)
    }
  }

  const next = async () => {
    if (index < unit.exercises.length - 1) {
      setIndex(index + 1)
      setAnswer('')
      setVerdict(null)
      return
    }
    setPhase('done')
    saveBasicsScore(user, code, unit.id, score).catch(() => {})
    if (wrongs.length) saveMistakes(user.id, code, wrongs).catch(() => {})
    markActive(user).catch(() => {})
  }

  return (
    <div className="screen">
      <button className="back" onClick={onBack}>
        ← Alle lessen
      </button>
      <p className="muted small">Les {number}</p>
      <h1 className="tight">{unit.title}</h1>

      {phase === 'learn' && (
        <>
          <div className="card explain">
            {unit.explain.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div className="card">
            <table className="ex-table">
              <tbody>
                {unit.examples.map(([a, b], i) => (
                  <tr key={i}>
                    <td>{a}</td>
                    {b && <td className="muted">{b}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn primary" onClick={() => setPhase('practice')}>
            Oefenen ({unit.exercises.length} vragen)
          </button>
        </>
      )}

      {phase === 'practice' && (
        <form className="stack" onSubmit={submit}>
          <div className="progress">
            <div style={{ width: `${(index / unit.exercises.length) * 100}%` }} />
          </div>
          <p className="muted small">
            {ex.t === 'vul' ? 'Vul het ontbrekende woord in:' : `Vertaal naar het ${LANGUAGES[code].name}:`}
          </p>
          <div className="card quote prompt-nl">{ex.q}</div>
          <input
            key={index}
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={answer}
            disabled={!!verdict}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Je antwoord"
          />
          {verdict && (
            <div className={`card ${verdict === 'wrong' ? 'bad' : 'good'}`}>
              <strong>
                {verdict === 'right' && 'Juist!'}
                {verdict === 'accent' && 'Bijna: let op de accenten.'}
                {verdict === 'wrong' && 'Nog niet. Het juiste antwoord:'}
              </strong>
              {verdict !== 'right' && <div className="right">{pretty(ex.a[0], code, ex.t)}</div>}
            </div>
          )}
          <button className="btn primary">
            {!verdict ? 'Controleer' : index < unit.exercises.length - 1 ? 'Volgende' : 'Afronden'}
          </button>
          {!verdict && (
            <button type="button" className="link small" onClick={() => setPhase('learn')}>
              Uitleg nog eens bekijken
            </button>
          )}
        </form>
      )}

      {phase === 'done' && (
        <div className="card stack done">
          <h2 className="tight">
            {score} van de {unit.exercises.length} juist {score === unit.exercises.length ? '🎉' : ''}
          </h2>
          {wrongs.length > 0 && (
            <p className="muted small">Je fouten staan in je herhaalronde, zodat je ze later nog eens oefent.</p>
          )}
          {hasNext && (
            <button className="btn primary" onClick={onNext}>
              Volgende les
            </button>
          )}
          <button
            className="btn"
            onClick={() => {
              setPhase('learn')
              setIndex(0)
              setScore(0)
              setWrongs([])
              setAnswer('')
              setVerdict(null)
            }}
          >
            Les opnieuw
          </button>
          <button className="btn" onClick={onBack}>
            Alle lessen
          </button>
        </div>
      )}
    </div>
  )
}
