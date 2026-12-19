import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { switchLanguage, updateName, setLanguageLevel, setTopics } from '../db'
import { LANGUAGES, LEVELS, TOPIC_CATEGORIES, DEFAULT_INTERESTS } from '../languages'
import { lastAiStats } from '../ai'

export default function Settings({ user, onBack, onAddLanguage }) {
  const [name, setName] = useState(user.name)
  const [saved, setSaved] = useState(false)
  const current = user.currentLang
  const interests = user.interests?.length ? user.interests : DEFAULT_INTERESTS
  const custom = user.customTopics || []
  const [newTopic, setNewTopic] = useState('')
  const stats = lastAiStats()

  const toggleInterest = (c) => {
    const next = interests.includes(c) ? interests.filter((x) => x !== c) : [...interests, c]
    if (next.length === 0 && custom.length === 0) return // minstens één onderwerp
    setTopics(user.id, next, custom)
  }
  const addTopic = (e) => {
    e.preventDefault()
    const t = newTopic.trim()
    if (!t || custom.includes(t)) return
    setTopics(user.id, interests, [...custom, t].slice(0, 30))
    setNewTopic('')
  }
  const removeTopic = (t) => setTopics(user.id, interests, custom.filter((x) => x !== t))

  const saveName = async (e) => {
    e.preventDefault()
    await updateName(user.id, name.trim() || user.name)
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const pick = async (code) => {
    if (user.langs?.[code]?.level) {
      await switchLanguage(user.id, code)
      onBack()
    } else {
      onAddLanguage(code)
    }
  }

  return (
    <div className="screen">
      <button className="back" onClick={onBack}>
        ← Terug
      </button>
      <h1>Instellingen</h1>

      <div className="card stack">
        <strong>Taal</strong>
        {Object.entries(LANGUAGES).map(([code, l]) => {
          const s = user.langs?.[code]
          return (
            <button key={code} className={`btn choice ${code === current ? 'active' : ''}`} onClick={() => pick(code)}>
              <span className="flag">{l.flag}</span> {l.name}
              <span className="muted small push">
                {code === current ? 'actief' : s?.level ? `niveau ${s.level}` : 'nieuw starten'}
              </span>
            </button>
          )
        })}
        <p className="muted small">Je fouten en je niveau worden per taal apart bijgehouden.</p>
      </div>

      <div className="card stack">
        <strong>Niveau {LANGUAGES[current].name}</strong>
        <div className="row wrap gap">
          {LEVELS.map((lv) => (
            <button
              key={lv}
              className={`btn small ${user.langs[current].level === lv ? 'active' : ''}`}
              onClick={() => setLanguageLevel(user.id, current, lv)}
            >
              {lv}
            </button>
          ))}
        </div>
        <p className="muted small">Te makkelijk of te moeilijk? Pas het hier aan.</p>
      </div>

      <div className="card stack">
        <strong>Onderwerpen</strong>
        <p className="muted small">Waarover wil je lezen en praten? Kies er zoveel je wilt.</p>
        <div className="row wrap gap">
          {Object.entries(TOPIC_CATEGORIES).map(([c, t]) => (
            <button key={c} className={`chip-btn ${interests.includes(c) ? 'on' : ''}`} onClick={() => toggleInterest(c)}>
              {t.emoji} {t.label}
            </button>
          ))}
        </div>
        <form className="row gap" onSubmit={addTopic}>
          <input value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="Eigen onderwerp, bv. Formule 1" maxLength={80} />
          <button className="btn small" disabled={!newTopic.trim()}>Voeg toe</button>
        </form>
        {custom.length > 0 && (
          <div className="row wrap gap">
            {custom.map((t) => (
              <button key={t} className="chip-btn on" onClick={() => removeTopic(t)} title="Verwijderen">
                ✏️ {t} ✕
              </button>
            ))}
          </div>
        )}
      </div>

      <form className="card stack" onSubmit={saveName}>
        <strong>Naam</strong>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
        <button className="btn small">{saved ? 'Opgeslagen ✓' : 'Opslaan'}</button>
      </form>

      <button className="btn" onClick={() => signOut(auth)}>
        Uitloggen
      </button>
      <p className="muted small center-text">
        Tip: zet de app op je beginscherm via het deelmenu van je browser ("Zet op beginscherm").
      </p>
      <p className="muted small center-text">Versie {__BUILD__}</p>
      {stats && (
        <p className="muted small center-text">
          Laatste AI-antwoord: {stats.first != null ? `eerste woorden na ${(stats.first / 1000).toFixed(1)} s, ` : ''}
          klaar na {(stats.total / 1000).toFixed(1)} s · {stats.model}
        </p>
      )}
    </div>
  )
}
