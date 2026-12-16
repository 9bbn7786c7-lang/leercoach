import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { switchLanguage, updateName, setLanguageLevel } from '../db'
import { LANGUAGES, LEVELS } from '../languages'

export default function Settings({ user, onBack, onAddLanguage }) {
  const [name, setName] = useState(user.name)
  const [saved, setSaved] = useState(false)
  const current = user.currentLang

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
    </div>
  )
}
