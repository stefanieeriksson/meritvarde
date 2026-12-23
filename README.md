# Meritvärde

A calculator for the Swedish merit rating (meritvärde) for university applications: Gy11 course grades and Gy25 subject grades, with
merit points worked out, what the number would have got you into last autumn, and what would raise it. A site of its own that leads on
to Truten. In Swedish. Preview: https://meritvardenu.netlify.app

Plain files, no build step, no framework. Run it locally with `python3 tools/serve.py`.

| File | What it holds |
|---|---|
| `index.html` | the calculator page (`/`, and `/design`): title, description, header, short texts |
| `sa-raknas-det.html`, `meritpoang.html`, `fragor.html` | pages to read, each with its own address without `.html` or `#` (same header and footer as `index.html`: change all four) |
| `js/rules.js` | the rules for the calculation. The original; Truten (repo `syv`, `js/merit.js`) has the same rules |
| `js/app.js` | the calculator on the page, what is saved, and the designs |
| `css/base.css`, `css/look.css` | the plain structure, and Truten's look, shared by every design |
| `css/d1.css` to `css/d4.css` | what is special to designs 1 to 4 |
| `data/gy11.json`, `data/gy25.json` | courses and subjects per programme (from Skolverket) |
| `data/admissions.json` | last autumn's admission figures (UHR), made by `tools/build_admissions.py` |
| `tools/serve.py` | runs the site locally with Netlify's addresses |
| `tools/test_rules.js` | checks the rules: `node tools/test_rules.js` |
| `fonts/` | the fonts and their licences (SIL OFL), hosted here so no visitor data goes to Google |

**The designs**: visitors always get 5. At `/design` (not linked from anywhere) circles 1 to 5 in the header switch between them, or `/design?d=1`. All share Truten's look (`css/look.css`), the questions that fold
away once answered, and the boxes for adding courses, requirements and the working; there are no dropdowns.
1 one course at a time, big grade buttons, moves on by itself. 2 all on one page in subject areas, a colour and an average each. 3 where do
you land: last autumn's figures as a landscape; pick a grade, tap the courses. 4 the worksheet: squared paper, ring your
grades. 5 the list, as in Truten.

**Saved in the browser only** (localStorage): grades in `meritvarde.v1`, the design in `meritvarde.d`. No cookies.

**Before launch:** pick a design and remove the others, the circles and `/design`, take away the `noindex` line in all four pages, change `TRUTEN`
in `js/app.js` to Truten's live address, add Google Analytics (its own property), fill in the missing Gy11 programmes (SA and TE lack
orientations; BF, EE, FT, FS, IN, NB and RL use the shared list), and update the admission figures once a year.
