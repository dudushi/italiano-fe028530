# La mia vita in italiano

A personal Italian-learning app (PWA). No build step, no backend: plain HTML, CSS and JS.

## Files
- `index.html`: layout and styles
- `app.js`: renders the daily pack and saves progress on the device (localStorage key `mvi`)
- `sw.js`: offline support (app cached, last 7 daily packs kept)
- `manifest.webmanifest`, `icons/`: installable on the phone
- `packs/index.json` + `packs/YYYY-MM-DD.json`: the daily content
- `GENERATOR.md`: instructions for the morning Claude task that writes each pack

## Run locally
```
cd app && python3 -m http.server 8792
```
Open http://localhost:8792. (Offline mode needs http(s), not a file:// link.)

## Put it online (free)
Any static host works. For example:
- **Netlify**: drag the `app` folder onto app.netlify.com/drop.
- **GitHub Pages**: push the `app` folder to a repository and enable Pages.
Then open the address on the phone and choose "Aggiungi alla schermata Home" (iPhone, Safari) or "Installa app" (Android, Chrome).

## Daily loop
1. Evening: in the app, Impostazioni → "Copia i miei dati di oggi", paste into the Claude project.
2. Morning: the scheduled Claude task follows `GENERATOR.md`, writes today's pack and publishes it.
3. Open the app once with internet: the new pack is downloaded and works offline for the commute.
