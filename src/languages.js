export const LANGUAGES = {
  fr: { name: 'Frans', native: 'français', flag: '🇫🇷' },
  es: { name: 'Spaans', native: 'español', flag: '🇪🇸' },
  de: { name: 'Duits', native: 'Deutsch', flag: '🇩🇪' },
}

export const LEVELS = ['A1', 'A2', 'B1', 'B2']

export const LEVEL_INFO = {
  A1: 'beginner: losse woorden en heel eenvoudige zinnen',
  A2: 'basis: korte zinnen over het dagelijks leven',
  B1: 'gevorderd: je kunt een eenvoudig gesprek voeren',
  B2: 'goed: je praat vlot over de meeste onderwerpen',
}

export const LEVEL_WORDS = { A1: 50, A2: 80, B1: 120, B2: 160 }

// Onderwerpen over het lichaam en mindset
export const TOPICS = [
  'wat er in je hersenen gebeurt als je slaapt',
  'waarom spieren groeien na een training',
  'hoe je hart elke dag bloed rondpompt',
  'je darmen als "tweede brein"',
  'dopamine en motivatie',
  'hoe gewoontes ontstaan in je hoofd',
  'stress en wat ademhaling ermee doet',
  'groeimindset: geloven dat je kunt leren',
  'discipline tegenover motivatie',
  'hoe je zintuigen samenwerken',
  'hoe je immuunsysteem je beschermt',
  'waarom botten sterker worden door beweging',
  'fouten maken als manier om te leren',
  'focus en afleiding door je gsm',
  'dankbaarheid en geluk',
  'wat je huid allemaal doet',
  'hoe je longen zuurstof opnemen',
  'water in je lichaam',
  'waarom zonlicht goed is voor je humeur',
  'koude douches en je zenuwstelsel',
  'hoe je geheugen werkt',
  'zelfvertrouwen opbouwen in kleine stappen',
  'wat suiker met je energie doet',
  'waarom wandelen goed is voor je hoofd',
]

export function randomTopic(exclude) {
  const pool = TOPICS.filter((t) => t !== exclude)
  return pool[Math.floor(Math.random() * pool.length)]
}

// Instaptest: Nederlandse zinnen om te vertalen, van makkelijk naar moeilijk (zelfde voor elke taal)
export const PLACEMENT_TEST = [
  { nl: 'Ik heb honger en ik wil water.', level: 'A1' },
  { nl: 'Mijn broer is zestien jaar en hij speelt voetbal.', level: 'A1' },
  { nl: 'Gisteren ben ik met mijn vrienden naar de stad gegaan.', level: 'A2' },
  { nl: 'Als ik slecht slaap, ben ik de volgende dag moe en kan ik me niet concentreren.', level: 'B1' },
  { nl: 'Ik denk dat sporten belangrijk is, omdat het goed is voor je lichaam én je hoofd.', level: 'B1' },
  { nl: 'Had ik eerder geweten hoe belangrijk ademhaling is, dan had ik minder stress gehad.', level: 'B2' },
]
