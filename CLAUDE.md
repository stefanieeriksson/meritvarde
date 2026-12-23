# Notes for Claude working on Meritvärde

Read `README.md` first: what this is and the map of every file.

Stefanie's rules (the same as in the Truten repo, `syv`):

- **No coding before she has said OK** in the chat for that piece of work, however small. An idea or a question is not an OK: discuss,
  ask, wait. Her OK covers what was agreed and nothing more. No background coding without her OK.
- **Test only what is necessary**, only what the change touched. `node tools/test_rules.js` when the rules change. No tests for the
  design alternatives while they are being tried out.
- **Push to the branch `preview` only.** Never to `main` unless Stefanie says it should go live: each push to `main` is a production deploy that
  costs Netlify credits (15 each, Dec 2026). Branch deploys are free.
- **Don't lie:** never say something is pushed or live without checking the remote.
- The site is in Swedish, for students in their last year applying to university, on phones and Chromebooks. Calm and trustworthy with a
  little warmth. No gull: it lives in Truten. She reads and writes English and Swedish.
- No characters that only AI uses: no curly apostrophe, no arrows, no ellipsis character, no long dash, no spaced dash as a sentence
  break (subject names like "Matematik – fortsättning" are official and fine).
- Every file starts with a line saying what it holds (not JSON). New files go in the README's table.
- The look: Truten's (`css/look.css`). Neutral background, a real header, no dropdowns, choices that fold away once made. No strong
  background colours, no bare enterprise look, nothing sticky except the header.
- Never make the worksheet design look like a real grade certificate.
- Don't rename the localStorage keys: students' saved grades are there.
