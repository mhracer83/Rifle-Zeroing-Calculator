# Rifle Zeroing Calculator

A single-page web app for zeroing a rifle scope with fewer shots.

- Point-mass trajectory solver with G1/G7 drag tables
- Cartridge presets, barrel-length velocity adjustment, weather and wind
- Live trajectory chart and dope card (MOA or MIL, with clicks)
- Sight-in click calculator and maximum point-blank range (best hunting zero)
- Saved rifle profiles (stored in the browser)

Results are estimates: always confirm your zero on paper.

## Run

The page uses ES modules, which browsers won't load from `file://`, so serve the folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. No build step; the page itself has no dependencies.

## Test

```sh
npm test
```

Uses Node's built-in test runner (Node 20+). Types are JSDoc annotations, checked in strict mode:

```sh
npm install
npm run typecheck
```

## Structure

Two layers, so the ballistics can be tested without a browser:

| Folder | Role |
| --- | --- |
| `js/domain/` | Pure ballistics: atmosphere, drag tables, trajectory solver, point-blank range, sight-in clicks, dope card rows. No DOM access. |
| `js/ui/` | Reads the form, renders results, chart, table and saved profiles. |
| `js/main.js` | Wires the two together. |
| `css/styles.css` | Styles. |
| `tests/` | Unit tests for the domain layer and the UI's pure helpers. |
