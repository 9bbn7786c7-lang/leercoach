import { useEffect, useState } from 'react'
import { loadMistakes, pickReview, liveStreak, dayString } from '../db'
import { LANGUAGES, randomTopic } from '../languages'
import { prefetchLesson } from '../ai'

export default function Home({ user, go }) {
  const code = user.currentLang
  const L = LANGUAGES[code]
  const stats = user.langs[code] || {}
  const [dueCount, setDueCount] = useState(null)
  const streak = liveStreak(user)
  const doneToday = user.lastDay === dayString()

  useEffect(() => {
    prefetchLesson(code, stats.level, () => randomTopic())
  }, [code, stats.level])

  useEffect(() => {
    let alive = true
    loadMistakes(user.id, code)
      .then((m) => alive && setDueCount(pickReview(m, 999).length))
      .catch(() => alive && setDueCount(0))
    return () => {
      alive = false
    }
  }, [user.id, code])

  return (
    <div className="screen">
      <header className="row between">
        <div>
          <p className="muted small">Hoi {user.name}</p>
          <h1 className="tight">
            {L.flag} {L.name} <span className="badge">{stats.level}</span>
          </h1>
        </div>
        <button className="icon-btn" aria-label="Instellingen" onClick={() => go('settings')}>
          ⚙️
        </button>
      </header>

      <div className="stats">
        <div className={`stat ${doneToday ? 'hot' : ''}`}>
          <span className="big">🔥 {streak}</span>
          <span className="muted small">{streak === 1 ? 'dag' : 'dagen'} op rij</span>
        </div>
        <div className="stat">
          <span className="big">{stats.sessions || 0}</span>
          <span className="muted small">sessies</span>
        </div>
        <div className="stat">
          <span className="big">{stats.words || 0}</span>
          <span className="muted small">woorden</span>
        </div>
      </div>

      <button className="btn primary huge" onClick={() => go('session')}>
        <span>Start sessie</span>
        <span className="small">± 5 min · lezen + gesprek</span>
      </button>
      {doneToday && <p className="success center-text small">Vandaag al geoefend, je streak is veilig ✓</p>}

      <button className="btn huge secondary" disabled={!dueCount} onClick={() => go('review')}>
        <span>Herhaal je fouten</span>
        <span className="small">
          {dueCount === null ? '…' : dueCount === 0 ? 'Nog geen fouten om te oefenen' : `${dueCount} te oefenen · werkt zonder AI`}
        </span>
      </button>

      <button className="btn choice" onClick={() => go('friends')}>
        👥 Vrienden
      </button>
    </div>
  )
}
