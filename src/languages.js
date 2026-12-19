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

// Onderwerpen: iedereen kiest zelf welke categorieën hij wil (en kan eigen onderwerpen toevoegen)
export const TOPIC_CATEGORIES = {
  lichaam: {
    label: 'Lichaam & gezondheid',
    emoji: '🫀',
    topics: [
      'wat er in je hersenen gebeurt als je slaapt',
      'waarom spieren groeien na een training',
      'hoe je hart elke dag bloed rondpompt',
      'je darmen als "tweede brein"',
      'hoe je immuunsysteem je beschermt',
      'wat je huid allemaal doet',
      'hoe je longen zuurstof opnemen',
      'hoe je geheugen werkt',
      'wat suiker met je energie doet',
      'waarom zonlicht goed is voor je humeur',
    ],
  },
  mindset: {
    label: 'Mindset',
    emoji: '🧠',
    topics: [
      'dopamine en motivatie',
      'hoe gewoontes ontstaan in je hoofd',
      'groeimindset: geloven dat je kunt leren',
      'discipline tegenover motivatie',
      'fouten maken als manier om te leren',
      'focus en afleiding door je gsm',
      'zelfvertrouwen opbouwen in kleine stappen',
      'omgaan met stress voor een examen',
    ],
  },
  sport: {
    label: 'Sport & fitness',
    emoji: '🏋️',
    topics: [
      'een goede opwarming voor het sporten',
      'de geschiedenis van de Olympische Spelen',
      'waarom rustdagen belangrijk zijn',
      'het leven van een profvoetballer',
      'beginnen met krachttraining',
      'de Ronde van Frankrijk',
      'teamsport tegenover individuele sport',
      'wat sporters eten voor een wedstrijd',
    ],
  },
  voetbal: {
    label: 'Voetbal',
    emoji: '⚽',
    topics: [
      'de spannendste WK-finale ooit',
      'hoe een voetbaltransfer werkt',
      'een dag uit het leven van een keeper',
      'de grootste rivaliteit in het voetbal',
      'hoe de VAR werkt',
      'een jeugdspeler die prof wil worden',
      'supporters en sfeer in het stadion',
      'tactiek: aanvallen of verdedigen',
    ],
  },
  gaming: {
    label: 'Gaming',
    emoji: '🎮',
    topics: [
      'hoe een videogame gemaakt wordt',
      'de geschiedenis van Nintendo',
      'e-sports: gamen als beroep',
      'waarom sommige games zo verslavend zijn',
      'samen online spelen met vrienden',
      'je favoriete game beschrijven',
      'retro games tegenover nieuwe games',
      'een game streamen op internet',
    ],
  },
  reizen: {
    label: 'Reizen',
    emoji: '✈️',
    topics: [
      'een weekend in Parijs',
      'op reis in Spanje met de trein',
      'een stedentrip naar Berlijn',
      'je koffer inpakken voor een reis',
      'de weg vragen in een onbekende stad',
      'op kamp in de natuur',
      'eten bestellen in het buitenland',
      'je droomreis',
    ],
  },
  eten: {
    label: 'Eten & koken',
    emoji: '🍝',
    topics: [
      'een makkelijk recept voor pasta',
      'typisch Frans, Spaans of Duits eten',
      'ontbijt in verschillende landen',
      'boodschappen doen op de markt',
      'gezond eten zonder dieet',
      'je lievelingsgerecht beschrijven',
      'koken voor vrienden',
      'de geschiedenis van chocolade',
    ],
  },
  muziek: {
    label: 'Muziek',
    emoji: '🎧',
    topics: [
      'naar een festival gaan',
      'een instrument leren spelen',
      'hoe een hit gemaakt wordt',
      'muziek die je humeur verandert',
      'je favoriete artiest',
      'van platenspeler tot streaming',
      'samen in een band spelen',
      'muziek uit Frankrijk, Spanje of Duitsland',
    ],
  },
  films: {
    label: 'Films & series',
    emoji: '🎬',
    topics: [
      'een avond binge-watchen',
      'hoe een film gemaakt wordt',
      'de beste filmscène ooit',
      'boek of film: wat is beter?',
      'naar de cinema gaan',
      'een serie aanraden aan een vriend',
      'superhelden in films',
      'acteur worden',
    ],
  },
  tech: {
    label: 'Technologie',
    emoji: '💻',
    topics: [
      'hoe artificiële intelligentie werkt',
      'je eerste app bouwen',
      'een dag zonder internet',
      'robots in de toekomst',
      'hoe sociale media je aandacht vasthouden',
      'elektrische auto\'s',
      'veilig blijven online',
      'de geschiedenis van de smartphone',
    ],
  },
  natuur: {
    label: 'Natuur & dieren',
    emoji: '🌿',
    topics: [
      'hoe slim honden zijn',
      'het leven in de oceaan',
      'waarom bijen belangrijk zijn',
      'wandelen in de bergen',
      'het weer en de seizoenen',
      'dieren in Afrika',
      'een huisdier verzorgen',
      'hoe bomen met elkaar communiceren',
    ],
  },
  dagelijks: {
    label: 'Dagelijks leven',
    emoji: '🏠',
    topics: [
      'je ochtendroutine',
      'een dag op school',
      'een bijbaan zoeken',
      'je kamer opruimen',
      'een verjaardagsfeest plannen',
      'met de fiets naar school',
      'je weekend vertellen',
      'een vriend helpen met een probleem',
    ],
  },
}

export const DEFAULT_INTERESTS = ['lichaam', 'mindset']

/** Willekeurig onderwerp uit de gekozen categorieën en eigen onderwerpen. */
export function randomTopic(interests, customTopics, exclude) {
  const cats = (interests?.length ? interests : DEFAULT_INTERESTS).filter((c) => TOPIC_CATEGORIES[c])
  let pool = cats.flatMap((c) => TOPIC_CATEGORIES[c].topics)
  pool = pool.concat((customTopics || []).filter(Boolean))
  if (!pool.length) pool = TOPIC_CATEGORIES.lichaam.topics
  const choices = pool.filter((t) => t !== exclude)
  const list = choices.length ? choices : pool
  return list[Math.floor(Math.random() * list.length)]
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
