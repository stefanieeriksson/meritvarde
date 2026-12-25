# The visitor statistics

No cookies, and nothing is saved on the visitor's device. The page (`js/track.js`) sends notes to our own endpoint (`server.js`, on Google Cloud Run in
europe-west1), which passes them on to BigQuery (`tallai-1.meritvarde_tracking.events`) and Google Analytics 4.

**Never sent:** grades, meritvärde, or anything a visitor types. The IP address is used for the visitor code, and since 25 Dec 2026 it is sent
on to Google Analytics, which makes it into a country and a city. It is not saved in BigQuery, so the country and city are only in Google Analytics.

## The events

Every event also has: time, page, title, language, where they came from (UTMs or the site), browser, system, kind of device, the visit, the order in the visit,
and time in view since the event before.

| Event | When | Details |
|---|---|---|
| `page_view` | a page opens | |
| `page_leave` | they go to another page or away | `seconds`, `scrolled` (percent) |
| `language_switch` | they change language | `from`, `to`, `where` (header or parents page) |
| `link_out` | they go to another site | `to` |
| `site_error` | our script breaks | `message`, `where` |
| `year_picked` | Gy11 or Gy25 | `system` |
| `programme_picked`, `orientation_picked` | | `system`, `programme`, `orientation` |
| `grades_started` | the first grade | the same three |
| `grades_done` | every course in the list has a grade | the same, `courses` (how many), `filled` (the most common grade at the top was used) |
| `course_added` | | the same three, `course`, `how` (suggestion or search). A course that is not in our list is only "(not in our list)" |
| `requirement_opened`, `calculation_opened` | | the same three |
| `cleared` | everything is cleared | |
| `question_opened` | | `question` |
| `button_clicked` | | `button` (parents, programme card, text card, under an answer, bottom of the page, menu, logo, your number, in the text), `to`, `button_language` |

**A new event** is one line in the page: `window.track('name', { detail: 'value' })`. The endpoint and the table need no change. For a new detail to show in Google
Analytics, add it under Admin, Custom definitions. In BigQuery it is there at once: `JSON_VALUE(details, '$.programme')`.

## Visits and visitors

A visit is a number that lives as long as the page is open, so calculator, guide for parents and calculator again is one visit. A reload goes on with the same one.
After 30 minutes without activity a new one starts. The visitor code is made from IP address, browser and language with a secret key, and is new every month.
Classmates with the same kind of computer can share a code: trust the visits, not the number of people or "new and returning".

## Setting it up (Stefanie)

1. In Google Analytics: make a property for Meritvärde with a web stream for `https://meritvarde.nu`. Turn off "Enhanced measurement". The measurement ID is `G-8HH0M3X6QS`.
2. In the same stream: Measurement Protocol API secrets, Create. Copy it. Don't paste it in a chat.
3. Open Cloud Shell in `tallai-1` and run:
   `git clone -b preview https://github.com/stefanieeriksson/meritvarde && bash meritvarde/tracking/setup.sh`
   It asks for the secret and ends with an address. It also makes the service account, `meritvarde-tracking`, which has two permissions: BigQuery Data Editor on
   the table `events`, and Secret Manager Secret Accessor on the two secrets. No key file is needed.
4. The address goes in `TRACK` in `tools/build.js`. Done 24 Dec 2026. Since 25 Dec 2026 only meritvarde.nu is counted, not the preview (`js/track.js`).
5. In Google Analytics, Custom definitions: add `programme`, `orientation`, `system`, `question`, `button`, `course`, `env`.

Older visits to the preview are marked `env = preview`. An event shows under Realtime within a minute or so, in the reports the day after.
