// Browser-only: tells pdf.js where its worker lives. Imported from main.tsx,
// never from tests (Node runs pdf.js with its bundled worker automatically).
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
