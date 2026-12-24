# Meritvärde

A calculator for the Swedish merit rating (meritvärde) for university applications: Gy11 course grades and Gy25 subject grades, with
merit points worked out, what the number would have got you into last autumn, and what would raise it. A site of its own that leads on
to Truten. In Swedish, with an English version at `/en` that has more for parents.
Preview: https://preview--meritvardenu.netlify.app (branch `preview`, free). `main` is the live site, https://meritvardenu.netlify.app: every push
there is a Netlify production deploy and costs credits.

Plain files, no build step, no framework. Run it locally with `python3 tools/serve.py`.

| File | What it holds |
|---|---|
| `index.html` | the frame around every page: header, the calculator's place, footer |
| `pages/sv/`, `pages/en/` | the calculator page (`index.html`) and the text pages, with title and description for search engines |
| `pages/new/` | what comes under the calculator from design 20 (`sv.html`, `en.html`), how its questions are grouped (`questions.json`), and the text pages as 24 to 26 show them (`sv/`, `en/`) |
| `css/pages24.css` | the questions, the links and the text pages in design 24 (tiles), 25 (lines) and 26 (boxes) |
| `pages/sections.json` | the parts of the calculator page (`/meritpoang`, `/en/parents` ...): address, menu word and title |
| `pages/programs-text.json`, `pages/programs.json` | the programme pages (`/juristprogrammet` ...): the words, and the figures, which `tools/build_programs.py` makes from Truten's data |
| `tools/build.js` | makes `dist/`: one HTML file per address, with its own title, text and language. `LAUNCHED` at the top lets search engines in |
| `js/rules.js` | the rules for the calculation. The original; Truten (repo `syv`, `js/merit.js`) has the same rules |
| `js/app.js` | the calculator on the page, what is saved, and the designs |
| `js/pages.js` | one app, no reloads: the menu scrolls on the calculator page and changes the address; a link to a text page shows that text instead of the calculator |
| `css/base.css`, `css/look.css` | the plain structure, and Truten's look, shared by every design |
| `css/d4.css`, `css/d7.css`, `css/d19.css`, `css/d20.css`, `css/d21.css`, `css/d22.css` (22 to 24), `css/d25.css`, `css/d26.css` | what is special to each design |
| `data/gy11.json`, `data/gy25.json` | courses and subjects per programme (from Skolverket) |
| `data/en.json` | course and programme names in English, shown beside the Swedish ones (our own translations, not official) |
| `data/admissions.json` | last autumn's admission figures (UHR), made by `tools/build_admissions.py` |
| `tools/serve.py` | runs the site locally with Netlify's addresses |
| `tools/test_rules.js` | checks the rules: `node tools/test_rules.js` |
| `icon.svg`, `icon-180.png` | the icon in the header, the browser tab and on a phone's home screen (number 24: an M that runs into a V as a data line) |
| `icon-v4.svg` | number 23, a comma as three bars: the same two places while design 4 is showing at `/design` |
| `fonts/` | the fonts and their licences (SIL OFL), hosted here so no visitor data goes to Google |

**The designs**: visitors always get 5. At `/design` (not linked from anywhere) circles in the header switch between them; `/21` is design 21 on its own,
without circles.
All share Truten's look (`css/look.css`) and the same parts: questions that fold away once answered, adding courses, the requirement line by the
number (`need`) and the working. No dropdowns. 1 to 3, 6 and 8 to 18 were dropped (Dec 2026) and nothing is renumbered.
4 the worksheet: squared paper, ring your grades. 5 the list, as in Truten. 7 the ladder: tiles with programme codes, a shelf and a colour for each area, and a ladder with the
programmes you stand between.
19: only the results have a strip (light grey with the
header's yellow line) and coloured scores, the grades are one box, the choices are filled with colour (yellow for vocational programmes), the rest is plain. 20 is 19 with the details worked through (thin edges, no fake depth, one control per row, a flag on the chart). 21 is 20 with the grades in groups and its own look for the
text and programme pages. 22 is 21 on white, 23 on a lighter grey, 24 is 22 with group headings that stand out a little more and the grade buttons of 25.
25 is 22 with a dark blue line under the group names and separate, filled grade buttons. 26 is 25 with the group names on a light blue strip as well.
**A change goes in the newest design only** (Stefanie, 24 Dec 2026): the older ones must stay as they were, so she can compare. Texts for some designs only
go in a `<template data-new>` before the element they replace (`dress` in `js/app.js`).

**Truten is hidden** until it is out: the box and the footer line only show at `/truten` (not linked from anywhere).

**Stefanie wants small changes to 5, not new concepts** (24 Dec 2026). Never put a text above the calculator.

**The back button** goes back through the questions (`step` in `js/app.js`): the question opens again with the answer marked.

**Saved in the browser only** (localStorage): grades in `meritvarde.v1`, the design in `meritvarde.d`. No cookies.

**Before launch:** pick a design and remove the others, the circles and `/design`, set `LAUNCHED` to true in `tools/build.js`, change `TRUTEN`
in `js/app.js` to Truten's live address, add Google Analytics (its own property), fill in the missing Gy11 programmes (SA and TE lack
orientations; BF, EE, FT, FS, IN, NB and RL use the shared list), and update the admission figures once a year.

**Two languages:** calculator texts are `L('svenska', 'English')` in `js/app.js`; the pages are in `pages/sv` and `pages/en`, joined by their
`other` line. Course names are always saved in Swedish.
