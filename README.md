# Work Wrapped

Paste your work notes from the year and get a Wrapped-style recap: headline, big number, themes, superpower, biggest win, growth moment and next-year focus, as cards you click through and share.

**Try it:** https://work-wrapped-year.netlify.app (press "Try sample notes" for a one-click demo)
Built for [Netlify Unwrapped](https://www.netlify.com/unwrapped/), Track 2 (work tools and year in review), using **Netlify AI Gateway**.

![Recap cards](docs/recap.png)

## How it uses Netlify AI Gateway

`netlify/functions/wrap.mjs` is a Netlify Function at `POST /api/wrap`. It calls an Anthropic model (`claude-haiku-5-5`) through the AI Gateway using the `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL` that Netlify sets automatically. There are no API keys in the repo and none to configure.

- The prompt tells the model to use only facts from the notes and treats the notes as untrusted data.
- The reply is parsed and validated (`netlify/functions/lib.mjs`). Bad output never reaches the page.
- Input is capped at 6,000 characters and each visitor gets 6 requests per minute, which protects the free credit balance.
- If the gateway fails, the app shows a plain word-count recap and says clearly that AI was unavailable.
- We do not store your notes. They pass through Netlify AI Gateway to a third-party model to build the recap.
- Copy as text contains only the generated recap, never the raw notes.

## Run locally

```bash
npx netlify dev     # http://localhost:8888, AI Gateway works locally through the CLI
npm test            # unit tests for parsing, validation, fallback and rate limiting
```

## AI use

This app was built by an AI coding assistant working for Ahmed Alsharqwi. Ahmed chose the contest, tracks and theme, and reviews and approves what is submitted. At runtime, the recap text is written by an AI model via Netlify AI Gateway, and the page says so.

## License

MIT
