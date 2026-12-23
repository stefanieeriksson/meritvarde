# Meritvärde

A calculator for the Swedish merit rating (meritvärde) for university applications: Gy11 course grades and Gy25 subject grades, with
merit points worked out, what the number would have got you into last autumn, and what would raise it. A site of its own that leads on
to Truten. In Swedish, with an English version at `/en` that has more for parents.
Preview: https://preview--meritvardenu.netlify.app (branch `preview`, free). `main` is the live site, https://meritvardenu.netlify.app: every push
there is a Netlify production deploy and costs credits.

Plain files, no build step, no framework. Run it locally with `python3 tools/serve.py`.

| File | What it holds |
|---|---|
| `index.html` | the whole app: title, description, header, the calculator's place, and the texts to read |
| `js/rules.js` | the rules for the calculation. The original; Truten (repo `syv`, `js/merit.js`) has the same rules |
| `js/app.js` | the calculator on the page, what is saved, and the designs |
| `js/pages.js` | one app, an address for each part without `#` (`/sa-raknas-det`, `/en/parents` ...), and the switch between Swedish and English; also in `netlify.toml` |
| `css/base.css`, `css/look.css` | the plain structure, and Truten's look, shared by every design |
| `css/d1.css` to `css/d4.css` | what is special to designs 1 to 4 |
| `data/gy11.json`, `data/gy25.json` | courses and subjects per programme (from Skolverket) |
| `data/en.json` | course and programme names in English, shown beside the Swedish ones (our own translations, not official) |
| `data/admissions.json` | last autumn's admission figures (UHR), made by `tools/build_admissions.py` |
| `tools/serve.py` | runs the site locally with Netlify's addresses |
| `tools/test_rules.js` | checks the rules: `node tools/test_rules.js` |
| `icon.svg`, `icon-180.png` | the icon in the header, the browser tab and on a phone's home screen (number 24: an M that runs into a V as a data line) |
| `icon-v4.svg` | number 23, a comma as three bars: the same two places while design 4 is showing at `/design` |
| `fonts/` | the fonts and their licences (SIL OFL), hosted here so no visitor data goes to Google |

**The designs**: visitors always get 5. At `/design` (not linked from anywhere) circles 1 to 5 in the header switch between them, or `/design?d=1`. All share Truten's look (`css/look.css`), the questions that fold
away once answered, and the boxes for adding courses, requirements and the working; there are no dropdowns.
1 one course at a time, big grade buttons, moves on by itself. 2 all on one page in subject areas, a colour and an average each. 3 where do
you land: last autumn's figures as a landscape; pick a grade, tap the courses. 4 the worksheet: squared paper, ring your
grades. 5 the list, as in Truten.

**Saved in the browser only** (localStorage): grades in `meritvarde.v1`, the design in `meritvarde.d`. No cookies.

**Before launch:** pick a design and remove the others, the circles and `/design`, take away the `noindex` line in `index.html`, change `TRUTEN`
in `js/app.js` to Truten's live address, add Google Analytics (its own property), fill in the missing Gy11 programmes (SA and TE lack
orientations; BF, EE, FT, FS, IN, NB and RL use the shared list), and update the admission figures once a year.

**Two languages:** calculator texts are `L('svenska', 'English')` in `js/app.js`; the texts in `index.html` come twice, in `.in-sv` and `.in-en`.
Change both. Course names are always saved in Swedish.
