# Sources and verification

The app contains only quotes from the Quran and from hadith graded Sahih or Hasan. Motivational sayings by scholars or others, whose sources cannot be checked the same way, are left out.

`scripts/build-quotes.js` builds `data/quotes.json` from the data in the hidaya-toolkit repository and **refuses to write the file unless every check passes**:

- **Quran:** the text is copied from the Pickthall translation (1930, public domain, via fawazahmed0/quran-api), never typed by hand. An excerpt must be an exact piece of the cited verses. Verses carry no closing punctuation in the source, so the text is shown as given.
- **Hadith:** the English is the HadeethEnc.com translation, shown unaltered (the quoted words of the Prophet ﷺ, or an exact excerpt, marked "excerpt"). HadeethEnc must grade the hadith Authentic (shown as Sahih) or Hasan. The cited collection and number (Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud) must be an entry whose Arabic text matches the HadeethEnc Arabic: contained in it, or at least 75% shared word pairs. One hadith (Bukhari 6018) is checked against the specific Arabic sentence instead.
- Every hadith shows its narrator, grade and translation.

What this does **not** prove: the match is mechanical, not a scholar's review. Please have the list checked by someone qualified before relying on it for teaching. Numbering follows the hidaya-toolkit book data (Sunnah.com style, e.g. Muslim 2553a). Quote selection (what counts as motivational) and themes are the author's choice. Not for use as fatwa.

## Updates
The app fetches `data/quotes.json` from the `main` branch daily and accepts it only if it passes the same shape checks (known source formats, grades Sahih or Hasan, known themes). A push to `main` therefore updates every installed app within a day. Rebuild the file with `scripts/build-quotes.js`; it raises `rev` automatically.

## Credits
Quran English: Pickthall, via fawazahmed0/quran-api. Hadith English: HadeethEnc.com. Source data bundled in hidaya-toolkit.
