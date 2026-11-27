# Onomon: Grade 3 fractions app (starter spec)

## Goal
iPad math app for a grade 3 child. Fractions first, with revision and more modules added over time. A friendly sea creature (octopus or turtle) is the guide. Parent has a login and sees progress.

## Decisions so far
- Static web app / PWA, no native app. Added to the iPad Home Screen via Safari (Share, Add to Home Screen). Works offline.
- Hosting: Cloudflare Pages (free). Not a home computer.
- Parent login (chosen over iPad-only storage), so progress syncs to the cloud and the parent can check it from their own phone.
- Child never logs in or enters personal data. The iPad stays signed in under the parent's account, and a parent PIN gates the dashboard.

## Suggested stack (free tier)
- Frontend: Vite + TypeScript (or plain JS), installable PWA with a service worker.
- Backend: Cloudflare Pages Functions + D1 (or Supabase / Firebase Auth if simpler).
- Auth: email magic link or passkey for the parent.

## Modular design
- Each module is a self-contained folder: `modules/<name>/` with `manifest.json` (id, title, skills), question generators, and assets.
- Shared: guide character, reward system (collectible sea creatures), progress engine, revision scheduler.
- Adding a module = adding a folder, with no core changes.

## Progress tracking
- Log every attempt: skill id, correct or not, time, timestamp.
- Per-skill mastery level plus last-seen date, so weak or stale skills return in a "revision reef".
- Parent dashboard: strengths, struggles, practice frequency, recent sessions.
- Store attempts offline first and sync when online.

## Module 1: Fractions (Ontario grade 3 style, confirm curriculum)
- Name and read fractions with visuals (shells, pizzas, sea-themed shapes).
- Halves, thirds, fourths, sixths, eighths.
- Compare fractions with same numerator or same denominator.
- Equivalent fractions (simple), fractions on a number line.
- Fractions of a set.

## Open items
- Child's name for the guide greeting.
- Confirm curriculum (Ontario?).
- Pick guide creature.
