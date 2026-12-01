# Jelly's Math Reef 💜

A small static maths tutor with a jellyfish mascot. Plain HTML, CSS and JS, with no build step.

## Lessons
**Little Explorers**: Counting 1 to 10, The Number Line, Adding up to 10, Adding with Blocks, Revision (Jelly reads aloud).
**Fraction Adventures**: (1) What is a Fraction?, Equal Fractions; (2) Adding Fractions (denominators up to 10), Fraction Lab; (3) Revision.
**Number Adventures**: Place Value, Adding and Subtracting 2- and 3-digit numbers with base-ten blocks and trading, Revision.
**Multiplication Masters**: Multiplication (groups, arrays), Times Tables, Revision.

Each of these is a "book" chosen on the first screen.

**Game Corner**: finishing a whole lesson unlocks two mini-games, Jelly Dash (a sea-themed endless runner, like the Chrome dinosaur) and Sea Memory. Direct links: `#/play/dash`, `#/play/memory` (add `?nolimit` to test without the time limit).
Games have synthesised sounds (jump, pearl, bump, calm background music) with a mute button, and each game is limited to 10 minutes per rolling hour (20 minutes across both). The limit is stored in the browser and cleared by `#/reset`.

Add and subtract questions have a "Show me the steps" button, and step-by-step guided problems. Revision lessons mix questions from the lessons a child has started.

Questions adapt: a wrong answer makes the next ones easier and shows a hint, and a right answer makes them a little harder. Progress is saved in the browser (localStorage). Visit `#/reset` to start over.

## Run locally

    python3 -m http.server 8123   # then open http://localhost:8123

## Deploy on GitHub Pages
Repo → Settings → Pages → Source: "Deploy from a branch" → `main` / `(root)`.
After editing files, bump the `?v=` number on the script and CSS tags in `index.html` so browsers fetch the new versions.

## Weekly Workbooks
Five workbooks of 10 questions (one a day, 50 in all): 1 Understanding Fractions, 2 Common Denominators, 3 Simple Addition, 4 Adding Unlike Fractions, 5 Week Review. The main part is just the questions (no hints); after "Check", each question has a "Show me how" with pies, bars and blocks. Questions are fixed (seeded) so they are the same every time; edit the `gens` lists in `workbook.js` to change a day. Answers and scores save and sync like everything else. Parent views: `workbook_results` and `workbook_questions`.

## Saving progress (Supabase)
Children sign in with a nickname and a 4-digit secret number; one row of state per child is stored in Supabase and merged with what is on the device (progress is never lost). The app keeps working offline and syncs when it can.

- Setup SQL: `supabase/setup.sql` (run once in the Supabase SQL Editor). The table is locked; the public key can only call `kid_login`, `kid_create` and `kid_save`. 8 wrong PINs lock a name for 15 minutes.
- Connection values (public, safe to commit): `config.js`. Leave empty for local-only mode.
- Progress worksheet: Supabase Table Editor, views `progress_worksheet` (per child per lesson) and `kid_summary` (per child). Export as CSV if needed.
- Code: `sync.js` (swap this file to move to another backend, e.g. Cloudflare D1 + a Worker).
