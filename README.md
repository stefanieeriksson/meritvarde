# Meritvärde

A calculator for the Swedish merit rating (meritvärde) for university applications: Gy11 course grades and Gy25 subject grades, with
merit points worked out, what the number would have got you into last autumn, and what would raise it. A site of its own that leads on
to Truten. In Swedish, with an English version at `/en` that has more for parents.
Preview: https://preview--meritvardenu.netlify.app (branch `preview`, free). `main` is the live site, https://meritvarde.nu: every push
there is a Netlify production deploy and costs credits.

Plain files, no framework. A small build puts texts and figures together into one HTML file per address. Run it locally with `python3 tools/serve.py`.

| File | What it holds |
|---|---|
| `index.html` | the frame around every page: header, the calculator's place, footer |
| `pages/sv/`, `pages/en/` | every text, one file per page and language: the lines on top are for the build (address, title ...), then the heading, then the text. `index.html` is the calculator page, with the explanations and the questions under the calculator |
| `pages/parents/<code>.txt` | the guide for parents in Arabic, Persian/Dari, Somali, Turkish, Telugu, Tamil and Hindi, at `/en/parents/<code>`: only the words, one line per text in the same order as in `pages/en/parents.html` |
| `pages/sections.json` | the parts of the calculator page (`/meritpoang`, `/fragor` ...): address, menu word and title |
| `pages/programs-text.json`, `pages/programs.json` | the programme pages (`/juristprogrammet` ...): the words, and the figures, which `tools/build_programs.py` makes from Truten's data |
| `pages/places.json`, `js/where.js` | the map on a programme page, with autumn or spring figures and how many were admitted (so far only medicine). More to read on such a page: `more` in `pages/programs-text.json` |
| `tools/programs-v2.js`, `css/program-v2.css` | a second version of the medicine page to compare with, at `/lakarprogrammet/v2` and `/en/medicine/v2`: your own number on the map, how people were accepted, jobs. Not for search engines |
| `tools/programs-v3.js`, `css/program-v3.css` | a third version, at `/lakarprogrammet/v3`, on top of the second: green for where you would be accepted, how people were accepted per university, and which gymnasium programme fits |
| `css/program-v4.css` | a fourth version, at `/lakarprogrammet/v4`, on top of the third (`four` in `tools/programs-v3.js`): merit points as a figure at the top instead of a section, both groups with grades beside each other, and gymnasium programmes that lack the same courses as one choice |
| `css/program-v5.css` | a fifth version, at `/lakarprogrammet/v5`, on top of the fourth (`five` in `tools/programs-v3.js`): a university on the map or in the table is chosen in the split below it, the split follows autumn or spring (`splitSpring` in `pages/places.json`), and the gymnasium boxes keep their size |
| `pages/sv/kallor.html`, `pages/en/sources.html` | sources and how we calculate, linked from the bottom of every page. The date at the bottom is `UPDATED` in `tools/build.js`: change both when figures or rules are fetched again |
| `data/gy11.json`, `data/gy25.json` | courses and subjects per programme (from Skolverket: `api.skolverket.se/syllabus/v1/programs/SA`). Gy11 is as for those who started in autumn 2023 or 2024. `"old"` hides a programme from the list but keeps it for grades that are already saved |
| `data/en.json` | course and programme names in English, shown beside the Swedish ones (our own translations, not official) |
| `data/admissions.json` | last autumn's admission figures (UHR) and what every programme requires (Skolverket), made by `tools/build_admissions.py` from Truten's data. `tools/requirements.py` turns the schools' texts into codes (`En6 Ma3 Sh1`); a text it can't read for certain has to be read by hand there |
| `js/rules.js` | the rules for the calculation. The original; Truten (repo `syv`, `js/merit.js`) has the same rules |
| `js/app.js` | the calculator: what is saved, what is drawn, what happens on a click |
| `js/pages.js` | one app, no reloads: the menu scrolls on the calculator page and changes the address; a link to a text page shows that text instead of the calculator |
| `js/tongues.js` | the yellow button for parents in the visitor's language, when the browser has one of ours |
| `css/base.css`, `css/look.css`, `css/pages.css` | fonts and the plain structure; the look and the calculator; what only the text pages have |
| `css/kawaii.css` | the site in a kawaii style, at `/kawaii`: new values for the colours in `css/look.css`, other letters, hearts and bunny ears. Never sizes, spacing or words |
| `css/raiders.css` | the same in the style of an old adventure film, at `/raiders`: map, leather, brass, a torch at the number. |
| `css/jungle.css` | the same as a jungle, at `/jungle`: leaves, a treetop chart, a toucan at the number and eyes at the bottom |
| `css/havet.css`, `css/arcade.css`, `css/norrsken.css`, `css/tacos.css`, `css/himalaya.css` | five more, at `/havet` (the deep sea), `/arcade` (a pixel game), `/norrsken` (a winter night, the only dark one), `/tacos` and `/himalaya` |
| `css/gti.css` | a concept at `/gti`, in the spirit of gti.se. Without its logo or photos |
| `css/aventyr.css` | a fantasy adventure, at `/aventyr`: a castle at night, a map, an old mine and a hamster in armour. Our own world, from no game |
| `css/aventyr2.css`, `css/aventyr2/` | the darker adventure, at `/aventyr2`: a forest seen from above, an old mine and a map. `tools/paint_aventyr2.py` paints the pictures |
| `css/pappersarbete.css` | one more, at `/pappersarbete`: a made-up office from 1978. Never a real authority's look, name or logo |
| `css/v2.css`, `css/v3.css` | the look of the site since 25 Dec 2026, on top of `css/look.css`. `/v2` is without `v3.css`, `/v1` without both |
| `css/polish.css` | another look, only at `/polish` |
| `tools/build.js` | makes `dist/`: one HTML file per address, with its own title, text and language. `LAUNCHED` at the top lets search engines in |
| `tools/programs.js`, `tools/figures.js`, `tools/tongues.js` | parts of the build: the programme pages, the figures in the texts (`{{all}}` ...), the guide for parents in more languages |
| `js/track.js`, `tracking/` | the visitor statistics, without cookies: the script on the page, and the endpoint on Google Cloud that passes the events on. Which events there are and how it is set up: `tracking/README.md` |
| `tools/serve.py` | runs the site locally with Netlify's addresses |
| `tools/test_rules.js` | checks the rules: `node tools/test_rules.js` |
| `icon.svg`, `icon-96.png`, `icon-180.png`, `favicon.ico` | the icon in the header, the browser tab, on Google and on a phone's home screen (an M that runs into a V as a data line) |
| `share/`, `tools/share.py` | the picture that shows when someone shares a link, one per language, and the script that makes it. The words beside it are the page's own title and description |
| `fonts/` | the fonts and their licences (SIL OFL), hosted here so no visitor data goes to Google |

**One design** since 24 Dec 2026 (it was number 29). The others, the circles and `/design` were removed that day; they are in Git, last in commit `6a9225f`.

**The courses** are grouped as on a study plan: gymnasiegemensamma, programgemensamma, inriktning, and what the student has added. By subject only at `/subject`
(not linked from anywhere). `/kawaii` is not linked either: the address stays while you click around.

**The guide for parents:** check its dates and CSN figures every year. When its text changes, change the same line in every file in `pages/parents/`
(`node tools/tongues.js` lists the English lines). The build stops if a line is missing, or a figure or Swedish word differs. The translations were checked in December 2026.

**The grades page** (`/en/grades-needed`, `/vilka-betyg-kravs`): "almost A in everything" and "All E's were enough" are written by hand. Check them when the figures are updated.

**Truten is hidden** until it is out: the box and the footer line only show at `/truten` (not linked from anywhere). `/kawaii` is not linked either: the address stays while you click around.

**Never put a text above the calculator** (Stefanie, 24 Dec 2026).

**The back button** goes back through the questions (`step` in `js/app.js`): the question opens again with the answer marked.

**Saved in the browser only** (localStorage): the grades, in `meritvarde.v1`. No cookies.

**Open to search engines** since 24 Dec 2026 (`LAUNCHED` in `tools/build.js`), but never the preview, `/kawaii`, `/raiders`, `/jungle`, `/havet`, `/arcade`, `/norrsken`, `/tacos`, `/himalaya`, `/pappersarbete`, `/gti`, `/aventyr`, `/aventyr2`, `/polish`, `/v1`, `/v2`, `/v3`, `/truten` or `/subject`. Later: change `TRUTEN`
in `js/app.js` to Truten's live address, write the text about the statistics (`tracking/README.md`), and update the admission figures once a year.

**Two languages:** calculator texts are `L('svenska', 'English')` in `js/app.js`; the pages are in `pages/sv` and `pages/en`, joined by their
`other` line. Course names are always saved in Swedish.
