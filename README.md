# IS Knowledge Search — Demo Application

> Demo UI for the FPT University research project:
> *"Ontology-based Knowledge Acquisition and Construction for Information Systems Education"*

A lightweight client-side search application over 1,110 typed knowledge items extracted from all 15 chapters of Watson's *Information Systems: A Global Text* (2007).

## Architecture

```
Browser  ────────────────────────────────────────────────
   │
   ├── index.html         (Bootstrap 5.3 layout, search panel)
   ├── styles.css         (FPT-orange palette, type-color-coded cards)
   ├── app.js             (Fuse.js fuzzy search + filtering + modal)
   ├── is_knowledge.json  (1,110 items, served statically)
   └── node_modules/      (fuse.js@7 — also available via CDN)
```

**Stack rationale (Ponytail rung 5 — use installed dependencies):**
- Fuse.js v7 — fuzzy search, paper Section 7 explicitly specifies Fuse.js with weighted fields
- Bootstrap 5.3 — fast responsive layout, paper Section 7 explicitly specifies Bootstrap
- Static HTML — paper explicitly states "no server-side dependencies" → GitHub Pages compatible
- Pure Node.js xlsx → JSON conversion (`scripts/xlsx_to_json.js`) — no Python or Excel COM required

**No LLM, no vector DB, no server backend** — matches paper Section 7 deployment specification.

## Quick start

```bash
# from workspace root
cd public
npx http-server . -p 8080 -c-1
# open http://localhost:8080/index.html
```

## Regenerate JSON from Excel

```bash
# from workspace root
node scripts/xlsx_to_json.js
# → public/is_knowledge.json (1,110 items)
```

## Features (matching paper Section 7 specification)

| Feature | Spec from paper | Implementation |
|---|---|---|
| Fuzzy full-text search | ✅ Fuse.js with weighted keys | name(0.4) + content(0.3) + keyphrase(0.15) + related(0.1) + chapter(0.05) |
| Type filter (7 types) | ✅ | Dropdown + clickable chips with count |
| Chapter filter (1-15) | ✅ | Dropdown with per-chapter count |
| Verbatim source citation | ✅ | Every card shows full source; modal shows full metadata |
| Detail modal | ✅ | Click result → modal with all 9 fields |

## Pattern inspirations from 4 reference papers (read on 10/7/2026)

| Pattern | From paper |
|---|---|
| Search-by-type filter chips | DAVONI~1.PDF (KBPL-C, RIVF 2023) — quick tag UX |
| Composite search (keyword + type + chapter) | DAVONI~1.PDF — 3 search box design |
| Verbatim source on every result | Paper's own contribution (verbatim grounding) |
| Type-color-coded badges | main.pdf Fig.2 visualization palette |