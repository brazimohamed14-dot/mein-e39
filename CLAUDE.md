# Mein E39
Statische Offline-App (GitHub Pages, Branch `main`). Repository ist öffentlich: nie Klartext-Einträge, Fahrgestellnummer, Kennzeichen oder den Code einchecken.

Der Besitzer schickt Teile (Nummer, Bild, Link) und will, dass sie direkt in der App landen:
1. Code holen: privates Claude-Artefakt „Mein BMW E39“, Datenbank `auto/sync`, Feld `code`.
2. Eintrag `teile/t<Ziffern der Nummer>` mit name, nr, gruppe, status („Gesucht“), preis (Text, „51,99“), link, hinweis, bilder, ts bauen. Bilder zuschneiden (4:3, JPEG).
3. `E39_CODE=… node werkzeug/packen.mjs neu.json bilderordner`, dann `d/` committen und nach `main` pushen.

Die App holt `d/` beim Öffnen. Änderungen und Löschungen auf dem Gerät bleiben erhalten. Bei App-Änderungen `V` in `sw.js` erhöhen.
