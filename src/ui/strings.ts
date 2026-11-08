/** All user-facing copy (Spanish). */
export const t = {
  appName: 'Estudio TDA',
  back: 'Volver',
  settings: 'Ajustes',
  loading: 'Cargando…',
  comingSoon: 'Esta pantalla todavía no está lista.',
  tools: {
    speed: 'Lector rápido',
    guided: 'Lectura guiada',
    articles: 'Sobre el TDA',
  },
  toolHints: {
    speed: 'Una palabra a la vez, cada vez más rápido',
    guided: 'Seguí la voz con la vista',
    articles: 'Artículos de fuentes confiables',
  },
  stats: {
    streak: (days: number) => `Racha: ${days} ${days === 1 ? 'día' : 'días'}`,
    speed: 'Velocidad de lectura',
    memory: 'Memoria',
    wpm: 'ppm',
  },
  load: {
    openFile: 'Abrir archivo (PDF, TXT o MD)',
    pasteLabel: 'O pegá tu texto acá',
    pasteButton: 'Usar este texto',
    recent: 'Seguir donde quedé',
    unexpected: 'No se pudo abrir el archivo.',
  },
} as const
