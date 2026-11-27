# Jelly's Math Reef 💜

A small static maths tutor with a jellyfish mascot. Plain HTML, CSS and JS, with no build step.

## Lessons
**Little Explorers**: Counting 1 to 10, The Number Line, Adding up to 10 (Jelly reads aloud).
**Fraction Adventures**: What is a Fraction?, Adding with Blocks, Equal Fractions, Adding Fractions (denominators up to 10), and a free-play Fraction Lab.

Questions adapt: a wrong answer makes the next ones easier and shows a hint, and a right answer makes them a little harder. Progress is saved in the browser (localStorage). Visit `#/reset` to start over.

## Run locally

    python3 -m http.server 8123   # then open http://localhost:8123

## Deploy on GitHub Pages
Repo → Settings → Pages → Source: "Deploy from a branch" → `main` / `(root)`.
After editing files, bump the `?v=` number on the script and CSS tags in `index.html` so browsers fetch the new versions.
