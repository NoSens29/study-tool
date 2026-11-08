# Estudio TDA

App web (PWA) para practicar lectura y memoria con tus propios apuntes (PDF, TXT, MD):
Lector rápido, Lectura guiada con voz, pomodoro con combo, racha y calendario.
Todo se guarda en el navegador; no hay servidor.

El diseño está en `docs/design.md`.

## Comandos

```bash
npm install
npm run dev -- --host   # desarrollo (--host para abrirla desde el celular en la misma Wi-Fi)
npm test                # tests
npm run build           # compila a dist/
npm run preview -- --host   # sirve dist/ (aquí funciona el service worker / instalación)
node scripts/make-icons.mjs # regenera los íconos de public/
```

## Instalar en el celular

1. `npm run build && npm run preview -- --host` y abrí la URL de red desde el celular.
2. iPhone (Safari): Compartir → "Agregar a pantalla de inicio". Android (Chrome): menú → "Instalar app".

> Los service workers solo se activan en `https://` o `localhost`. Desde el celular por la IP de la red
> local la app funciona, pero la instalación y el modo sin conexión requieren servirla por HTTPS
> (por ejemplo, publicando `dist/` en un hosting estático).

## Pasar el progreso entre dispositivos

Ajustes → **Exportar progreso** en un dispositivo e **Importar progreso** en el otro.
El archivo contiene solo estadísticas y sesiones, no tus textos.
