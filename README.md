# Daily Quote Feed

A TikTok-style quote app: an endless, full-screen vertical feed of quotes from the belief systems you choose, with a new daily quote.

## Download for Android (test version)

**[Download the APK](https://github.com/AbdurahmanHanifff/Daily-Quotes/releases/latest/download/Daily-Quotes.apk)** · [all releases](https://github.com/AbdurahmanHanifff/Daily-Quotes/releases)

Every push to `main` is tested and published as a new release with the APK attached. Newer builds install over older ones, and the app can check for updates itself (Settings > Check for updates). This is a test build that is not on the Play Store, and many quotes are [still unchecked](docs/SOURCES.md).

## Features
- Endless vertical feed: swipe up for the next quote. When your chosen set is used up it starts again in a fresh order, so a small set repeats
- Autoplay with a progress bar (hold the screen to pause, tap to pause or resume), optional reading aloud
- Double-tap to like, with a heart; the feed leans towards the belief systems you save from, refreshed daily
- Choose one or more belief systems at the start; change them any time
- Daily quote first in the feed, with no repeat until your chosen set is used up
- Save quotes and write your own; search and filter them
- Resumes where you left off in each tab; day streak
- Share a quote as a story-size image, copy it, or have it read aloud where supported
- Text size, backup and restore, erase all data
- Installable web app that works offline; no ads or tracking
- Android and iPhone builds: daily reminders, native storage and sharing

## Run
    npm install
    npm run build
    npm run serve      # http://localhost:3000

## Test
    npm test           # core logic and quote data
    npm run test:e2e   # browser checks (needs Playwright with Chromium)

## Layout
`src/` app code · `public/` web app files · `scripts/` build · `tests/` · `docs/`

See [docs/MOBILE.md](docs/MOBILE.md) for phones and [docs/SOURCES.md](docs/SOURCES.md) for **unfinished quote verification**.
