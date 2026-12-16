import { useEffect, useState } from 'react'
import { getUserPublic, addFriend, removeFriend, liveStreak } from '../db'
import { LANGUAGES } from '../languages'

export default function Friends({ user, onBack }) {
  const [friends, setFriends] = useState(null)
  const [codeInput, setCodeInput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  const ids = user.friends || []
  const idsKey = ids.join(',')

  useEffect(() => {
    let alive = true
    Promise.all(ids.map((id) => getUserPublic(id).catch(() => null))).then(
      (list) => alive && setFriends(list.filter(Boolean)),
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(user.id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const share = () => {
    if (navigator.share) navigator.share({ text: `Voeg me toe in Leercoach met deze code: ${user.id}` }).catch(() => {})
    else copy()
  }

  const add = async (e) => {
    e.preventDefault()
    const id = codeInput.trim()
    setError('')
    if (!id) return
    if (id === user.id) return setError('Dat is je eigen code.')
    if (ids.includes(id)) return setError('Die vriend staat al in je lijst.')
    setBusy(true)
    try {
      const f = await getUserPublic(id)
      if (!f) setError('Geen gebruiker gevonden met die code.')
      else {
        await addFriend(user.id, id)
        setCodeInput('')
      }
    } catch {
      setError('Geen gebruiker gevonden met die code.')
    } finally {
      setBusy(false)
    }
  }

  const me = { ...user, id: user.id, isMe: true }
  const board = [me, ...(friends || [])].sort((a, b) => liveStreak(b) - liveStreak(a))

  return (
    <div className="screen">
      <button className="back" onClick={onBack}>
        ← Terug
      </button>
      <h1>Vrienden</h1>

      {friends === null ? (
        <div className="spinner" />
      ) : (
        <div className="stack">
          {board.map((p) => (
            <div key={p.id} className={`card friend ${p.isMe ? 'me' : ''}`}>
              <div className="row between">
                <strong>{p.isMe ? `${p.name} (jij)` : p.name}</strong>
                <span className="big">🔥 {liveStreak(p)}</span>
              </div>
              <div className="row wrap gap">
                {Object.entries(p.langs || {}).map(([c, s]) => (
                  <span key={c} className="chip">
                    {LANGUAGES[c]?.flag} {s.level} · {s.sessions || 0} sessies · {s.words || 0} woorden
                  </span>
                ))}
              </div>
              {!p.isMe && (
                <button className="link small danger" onClick={() => removeFriend(user.id, p.id)}>
                  Verwijderen
                </button>
              )}
            </div>
          ))}
          {friends.length === 0 && <p className="muted">Nog geen vrienden. Wissel jullie codes uit hieronder.</p>}
        </div>
      )}

      <div className="card stack">
        <strong>Jouw vriendencode</strong>
        <code className="code">{user.id}</code>
        <div className="row gap">
          <button className="btn small" onClick={copy}>
            {copied ? 'Gekopieerd ✓' : 'Kopieer'}
          </button>
          <button className="btn small" onClick={share}>
            Deel
          </button>
        </div>
      </div>

      <form className="card stack" onSubmit={add}>
        <strong>Vriend toevoegen</strong>
        <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Plak de code van je vriend" />
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy || !codeInput.trim()}>
          Toevoegen
        </button>
        <p className="muted small">Jullie zien elkaars streak en voortgang, nooit elkaars fouten.</p>
      </form>
    </div>
  )
}
