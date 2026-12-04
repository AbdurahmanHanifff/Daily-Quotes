# Daily Quote Feed

A TikTok-style quote app: an endless, full-screen vertical feed of motivational quotes from the Quran and authentic hadith, with a new daily quote. Every quote cites its source.

## Download for Android (test version)

**[Download the APK](https://github.com/AbdurahmanHanifff/Daily-Quotes/releases/latest/download/Daily-Quotes.apk)** · [all releases](https://github.com/AbdurahmanHanifff/Daily-Quotes/releases)

Every push to `main` is tested and published as a new release with the APK attached. Newer builds install over older ones, and the app checks for updates itself. New quotes arrive without a new app: the app fetches `data/quotes.json` from this repository once a day and checks it before use. A new app version shows an Update banner; Android still asks you to tap and install the file. This is a test build that is not on the Play Store. How each quote was checked is in [docs/SOURCES.md](docs/SOURCES.md).

## Features
- Endless vertical feed: swipe up for the next quote. When your chosen set is used up it starts again in a fresh order
- Autoplay with a progress bar (hold the screen to pause, tap to pause or resume), optional reading aloud
- Double-tap to like, with a heart; the feed leans towards the themes you save from, refreshed daily
- Islamic content only: Quran (Pickthall) and hadith graded Sahih or Hasan (Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud), with theme chips (Hope, Patience, Trust in Allah, Effort and more)
- Daily quote first in the feed, with no repeat until the library is used up
- Updates sent to the app: new quotes daily and app updates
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
    node scripts/build-quotes.js path/to/hidaya-toolkit/public   # rebuild data/quotes.json (see docs/SOURCES.md)
    npm run test:e2e   # browser checks (needs Playwright with Chromium)

## Layout
`data/quotes.json` the quote library (also delivered to installed apps) · `src/` app code · `public/` web app files · `scripts/` build · `tests/` · `docs/`

See [docs/MOBILE.md](docs/MOBILE.md) for phones and [docs/SOURCES.md](docs/SOURCES.md) for **unfinished quote verification**.
