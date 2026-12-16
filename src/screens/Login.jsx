import { useState } from 'react'
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth'
import { auth } from '../firebase'

const MESSAGES = {
  'auth/invalid-credential': 'E-mail of wachtwoord klopt niet.',
  'auth/invalid-email': 'Dat e-mailadres is niet geldig.',
  'auth/email-already-in-use': 'Er bestaat al een account met dit e-mailadres. Log in.',
  'auth/weak-password': 'Kies een wachtwoord van minstens 6 tekens.',
  'auth/popup-closed-by-user': 'Inloggen met Google is afgebroken.',
  'auth/too-many-requests': 'Te veel pogingen. Probeer het straks opnieuw.',
}

export default function Login() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)

  const run = async (fn) => {
    setError('')
    setInfo('')
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      setError(MESSAGES[e.code] || 'Er ging iets mis. Probeer opnieuw.')
    } finally {
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    run(() =>
      mode === 'login'
        ? signInWithEmailAndPassword(auth, email.trim(), password)
        : createUserWithEmailAndPassword(auth, email.trim(), password),
    )
  }

  const reset = () =>
    run(async () => {
      if (!email.trim()) {
        setError('Vul eerst je e-mailadres in, dan sturen we je een herstellink.')
        return
      }
      await sendPasswordResetEmail(auth, email.trim())
      setInfo(`We hebben een link gestuurd naar ${email.trim()}. Kijk ook in je spam.`)
    })

  return (
    <div className="screen">
      <div className="hero">
        <img src="/pwa-192.png" alt="" width="72" height="72" />
        <h1>Leercoach</h1>
        <p className="muted">Leer Frans, Spaans of Duits in sessies van 5 minuten, over je lichaam en je mindset.</p>
      </div>

      <form className="card stack" onSubmit={submit}>
        <label>
          E-mail
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Wachtwoord
          <div className="pw-field">
            <input
              type={showPw ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'}
              title={showPw ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'}
            >
              {showPw ? (
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a19.8 19.8 0 0 1 5.06-5.94M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a19.9 19.9 0 0 1-3.17 4.19M14.12 14.12a3 3 0 1 1-4.24-4.24" /><path d="M1 1l22 22" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
              )}
            </button>
          </div>
        </label>
        {mode === 'login' && (
          <button type="button" className="link small forgot" disabled={busy} onClick={reset}>
            Wachtwoord vergeten?
          </button>
        )}
        {error && <p className="error">{error}</p>}
        {info && <p className="success">{info}</p>}
        <button className="btn primary" disabled={busy}>
          {mode === 'login' ? 'Inloggen' : 'Account maken'}
        </button>
        <button type="button" className="btn" disabled={busy} onClick={() => run(() => signInWithPopup(auth, new GoogleAuthProvider()))}>
          Verder met Google
        </button>
      </form>

      <p className="center-text">
        {mode === 'login' ? (
          <>
            Nog geen account?{' '}
            <button className="link" onClick={() => setMode('signup')}>Maak er een</button>
          </>
        ) : (
          <>
            Al een account? <button className="link" onClick={() => setMode('login')}>Log in</button>
          </>
        )}
      </p>
      <p className="muted small center-text">Versie {__BUILD__}</p>
    </div>
  )
}
