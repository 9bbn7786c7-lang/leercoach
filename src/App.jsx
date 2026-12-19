import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, isConfigured } from './firebase'
import { watchUser } from './db'
import Login from './screens/Login'
import Onboarding from './screens/Onboarding'
import Home from './screens/Home'
import Session from './screens/Session'
import Review from './screens/Review'
import Friends from './screens/Friends'
import Settings from './screens/Settings'
import Basics from './screens/Basics'

export default function App() {
  const [authUser, setAuthUser] = useState(undefined)
  const [user, setUser] = useState(undefined)
  const [screen, setScreen] = useState({ name: 'home' })

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (u) => {
      setAuthUser(u)
      if (!u) setUser(null)
    })
  }, [])

  useEffect(() => {
    if (!authUser) return
    setUser(undefined)
    return watchUser(authUser.uid, setUser)
  }, [authUser])

  if (!isConfigured) return <NotConfigured />
  if (authUser === undefined || (authUser && user === undefined)) return <Splash />
  if (!authUser) return <Login />

  const go = (name, props = {}) => setScreen({ name, ...props })
  const home = () => go('home')

  // Nog geen profiel of nog geen taal gekozen
  if (!user || !user.currentLang || !user.langs?.[user.currentLang]?.level) {
    return <Onboarding authUser={authUser} user={user} />
  }
  if (screen.name === 'addLanguage') {
    return <Onboarding authUser={authUser} user={user} startCode={screen.code} onCancel={() => go('settings')} onDone={home} />
  }

  switch (screen.name) {
    case 'session':
      return <Session user={user} category={screen.category} onDone={home} />
    case 'review':
      return <Review user={user} onDone={home} />
    case 'basics':
      return <Basics user={user} onBack={home} />
    case 'friends':
      return <Friends user={user} onBack={home} />
    case 'settings':
      return <Settings user={user} onBack={home} onAddLanguage={(code) => go('addLanguage', { code })} />
    default:
      return <Home user={user} go={go} />
  }
}

function Splash() {
  return (
    <div className="screen center">
      <div className="spinner" aria-label="Laden" />
    </div>
  )
}

function NotConfigured() {
  return (
    <div className="screen">
      <h1>Bijna klaar</h1>
      <div className="card">
        <p>De app is nog niet gekoppeld aan Firebase.</p>
        <p>
          Kopieer <code>.env.example</code> naar <code>.env</code>, vul je Firebase-gegevens in en start de app
          opnieuw. Alle stappen staan in <code>README.md</code>.
        </p>
      </div>
    </div>
  )
}
