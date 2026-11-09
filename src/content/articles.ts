export interface Article {
  title: string
  source: string
  url: string
  lang: 'es' | 'en'
}

/**
 * Curated links to reputable health sources. Spanish first.
 * Each URL answered HTTP 200 with ADHD content when it was added (2026-11-07);
 * re-check them from time to time.
 */
export const ARTICLES: Article[] = [
  {
    title: 'Trastorno por déficit de atención e hiperactividad',
    source: 'MedlinePlus (Biblioteca Nacional de Medicina de EE. UU.)',
    url: 'https://medlineplus.gov/spanish/attentiondeficithyperactivitydisorder.html',
    lang: 'es',
  },
  {
    title: 'Trastorno de hiperactividad con déficit de atención',
    source: 'MedlinePlus, enciclopedia médica',
    url: 'https://medlineplus.gov/spanish/ency/article/001551.htm',
    lang: 'es',
  },
  {
    title: 'TDAH en niños y adolescentes',
    source: 'Nemours KidsHealth',
    url: 'https://kidshealth.org/es/parents/adhd-esp.html',
    lang: 'es',
  },
  {
    title: 'Trastorno por déficit de atención e hiperactividad (TDAH)',
    source: 'Academia Estadounidense de Pediatría (HealthyChildren.org)',
    url: 'https://www.healthychildren.org/Spanish/health-issues/conditions/adhd/Paginas/default.aspx',
    lang: 'es',
  },
  {
    title: 'Attention-Deficit/Hyperactivity Disorder',
    source: 'NIMH (Instituto Nacional de Salud Mental de EE. UU.)',
    url: 'https://www.nimh.nih.gov/health/topics/attention-deficit-hyperactivity-disorder-adhd',
    lang: 'en',
  },
  {
    title: 'Attention deficit hyperactivity disorder (ADHD)',
    source: 'NHS (Reino Unido)',
    url: 'https://www.nhs.uk/conditions/attention-deficit-hyperactivity-disorder-adhd/',
    lang: 'en',
  },
  {
    title: 'Overview of ADHD',
    source: 'CHADD',
    url: 'https://chadd.org/about-adhd/overview/',
    lang: 'en',
  },
]

/**
 * Reading speed and study technique. All answered HTTP 200 with the expected page when added (2026-11-09).
 * They are encyclopedia entries, not clinical sources: read speed-reading claims with a critical eye.
 */
export const SPEED_ARTICLES: Article[] = [
  {
    title: 'Lectura veloz',
    source: 'Wikipedia, la enciclopedia libre',
    url: 'https://es.wikipedia.org/wiki/Lectura_r%C3%A1pida',
    lang: 'es',
  },
  {
    title: 'Técnica Pomodoro',
    source: 'Wikipedia, la enciclopedia libre',
    url: 'https://es.wikipedia.org/wiki/T%C3%A9cnica_Pomodoro',
    lang: 'es',
  },
  {
    title: 'Speed reading',
    source: 'Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Speed_reading',
    lang: 'en',
  },
  {
    title: 'Subvocalization (the inner voice while reading)',
    source: 'Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Subvocalization',
    lang: 'en',
  },
  {
    title: 'SQ3R (Survey, Question, Read, Recite, Review)',
    source: 'Wikipedia',
    url: 'https://en.wikipedia.org/wiki/SQ3R',
    lang: 'en',
  },
]
