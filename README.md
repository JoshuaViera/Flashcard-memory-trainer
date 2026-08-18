# Flashcard Memory Trainer

Build your own deck, drill it one card at a time, and let the app sort every card into
Memorized or Not memorized so the next pass covers only what you missed.

## Why

Adult learners re-read their notes instead of testing themselves, so they mistake
recognition for recall and have no reliable read on which terms are shaky. This sorts
the deck on the first pass and shrinks every pass after it.

## Running it

```bash
npm install
npm run dev
```

## What is in here

| Path | What it does |
|---|---|
| `src/App.jsx` | The whole app. Browse grid, practice session, add and edit cards. |
| `src/storage.js` | Persistence. Swap this one file to move decks off the device. |
| `.github/workflows/deploy.yml` | Builds and publishes to GitHub Pages on every push to `main`. |

## Adding cards in bulk

Open **Add cards**, scroll to the paste box, and use one card per line with the front and
back separated by a vertical bar:

```
Token | The unit a model actually reads and writes.
Deploy | Putting your code somewhere the public can reach it.
```

Lines starting with `#` are ignored, so you can leave yourself section headers.

## Deploying

Pushing to `main` runs the workflow above. In the repo, go to **Settings → Pages** and set
the source to **GitHub Actions** once. The site lands at
`https://<username>.github.io/<repo-name>/`.

## Not built yet

Multiple decks, spaced repetition scheduling, typed answers instead of self-grading, and
sharing a deck by link. Self-grading honesty is the real open risk; typed answers are the fix.
