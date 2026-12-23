# smart attach, Quellcode

- `page4.html` Seite und Gestaltung, `ui4.js` Oberfläche, `core3.js` Excel lesen, auswerten, PDF, `store4.js` Vorlagen und Zähler
- Bauen: `npm ci`, dann `node build4.js neu_test.html` (ohne Zähler). Für die Live-Seite vorher die Umgebungsvariable `TEAM` auf die Zähler-Adresse setzen.
- Tests: `node t27.js neu_test.html chromium`, ebenso `t7`, `t20`, `t22`, `t26`, `t28`, `t29`. `t15` braucht zusätzlich die alte Fassung: `node t15.js neu_test.html v14.html chromium`. Statt `chromium` (nutzt Edge) gehen `firefox` und `webkit`. Ohne Edge: `CHROMIUM=/pfad/zu/chromium` setzen.
- `demo/` enthält erfundene Beispieldaten.
