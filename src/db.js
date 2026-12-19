import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  increment,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore'
import { db } from './firebase'

// Datum als 'YYYY-MM-DD' in lokale tijd
export function dayString(date = new Date()) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 10)
}

function yesterdayString() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return dayString(d)
}

const userRef = (uid) => doc(db, 'users', uid)
const mistakesCol = (uid) => collection(db, 'users', uid, 'mistakes')

// ---------- Gebruiker ----------

export function watchUser(uid, cb) {
  return onSnapshot(userRef(uid), (snap) => cb(snap.exists() ? { id: snap.id, ...snap.data() } : null))
}

export async function createUser(uid, name) {
  await setDoc(userRef(uid), {
    name,
    currentLang: null,
    langs: {},
    streak: 0,
    bestStreak: 0,
    lastDay: null,
    friends: [],
    createdAt: serverTimestamp(),
  })
}

export async function setLanguageLevel(uid, code, level) {
  await updateDoc(userRef(uid), {
    currentLang: code,
    [`langs.${code}.level`]: level,
    [`langs.${code}.sessions`]: increment(0),
    [`langs.${code}.words`]: increment(0),
  })
}

export async function switchLanguage(uid, code) {
  await updateDoc(userRef(uid), { currentLang: code })
}

export async function setTopics(uid, interests, customTopics) {
  await updateDoc(userRef(uid), { interests, customTopics })
}

/** Welke onderwerpen voor een sessie: één gekozen categorie, of de mix van iemands voorkeuren. */
export function topicSource(user, category) {
  if (category === 'eigen') return { sig: 'eigen', interests: [], custom: user.customTopics || [] }
  if (category) return { sig: category, interests: [category], custom: [] }
  const interests = user.interests?.length ? user.interests : null
  const custom = user.customTopics || []
  return { sig: 'mix-' + [...(interests || ['standaard'])].sort().join('_') + '-' + custom.length, interests, custom }
}

export async function saveBasicsScore(user, code, unitId, score) {
  const prev = user.basics?.[code]?.[unitId] || 0
  if (score > prev) await updateDoc(userRef(user.id), { [`basics.${code}.${unitId}`]: score })
}

export async function updateName(uid, name) {
  await updateDoc(userRef(uid), { name })
}

/** Telt een actieve dag mee voor de streak. */
export async function markActive(user) {
  const today = dayString()
  if (user.lastDay === today) return
  const streak = user.lastDay === yesterdayString() ? (user.streak || 0) + 1 : 1
  await updateDoc(userRef(user.id), {
    lastDay: today,
    streak,
    bestStreak: Math.max(streak, user.bestStreak || 0),
  })
}

/** Streak zoals hij vandaag telt (0 als je gisteren en vandaag niks deed). */
export function liveStreak(user) {
  if (!user?.lastDay) return 0
  if (user.lastDay === dayString() || user.lastDay === yesterdayString()) return user.streak || 0
  return 0
}

export async function finishSession(user, code, { topic, words }) {
  await updateDoc(userRef(user.id), {
    [`langs.${code}.sessions`]: increment(1),
    [`langs.${code}.words`]: increment(words),
  })
  await addDoc(collection(db, 'users', user.id, 'sessions'), {
    lang: code,
    topic,
    day: dayString(),
    createdAt: serverTimestamp(),
  })
  await markActive(user)
}

// ---------- Fouten ----------

function hash(str) {
  let h = 5381
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0
  return h.toString(36)
}

export function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/ß/g, 'ss')
    .replace(/-/g, ' ')
    .replace(/[.!?¿¡,;:"«»()]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function stripAccents(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/** Slaat fouten op. Dezelfde correcte zin = dezelfde fout, dan telt hij op. */
export async function saveMistakes(uid, code, corrections) {
  const useful = (corrections || []).filter(
    (c) => c.correct && c.wrong && normalize(c.correct) !== normalize(c.wrong),
  )
  await Promise.all(
    useful.map((c) =>
      setDoc(
        doc(mistakesCol(uid), `${code}_${hash(normalize(c.correct))}`),
        {
          lang: code,
          wrong: c.wrong,
          correct: c.correct,
          explanation: c.explanation || '',
          timesWrong: increment(1),
          timesRight: 0,
          lastPracticed: null,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
    ),
  )
  return useful.length
}

export async function loadMistakes(uid, code) {
  const snap = await getDocs(query(mistakesCol(uid), where('lang', '==', code)))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export const MASTERED_AFTER = 3

/** Fouten voor een herhaalronde: niet gekend eerst, vaakst fout eerst, langst geleden eerst. */
export function pickReview(mistakes, max = 10) {
  return mistakes
    .filter((m) => (m.timesRight || 0) < MASTERED_AFTER)
    .sort(
      (a, b) =>
        (a.timesRight || 0) - (b.timesRight || 0) ||
        (b.timesWrong || 0) - (a.timesWrong || 0) ||
        (a.lastPracticed?.seconds || 0) - (b.lastPracticed?.seconds || 0),
    )
    .slice(0, max)
}

export async function recordReview(uid, mistakeId, right) {
  await updateDoc(doc(mistakesCol(uid), mistakeId), {
    timesRight: right ? increment(1) : 0,
    timesWrong: right ? increment(0) : increment(1),
    lastPracticed: serverTimestamp(),
  })
}

// ---------- Vrienden ----------

export async function getUserPublic(uid) {
  const snap = await getDoc(userRef(uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function addFriend(uid, friendId) {
  await updateDoc(userRef(uid), { friends: arrayUnion(friendId) })
}

export async function removeFriend(uid, friendId) {
  await updateDoc(userRef(uid), { friends: arrayRemove(friendId) })
}
