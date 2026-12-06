# Work Wrapped

Paste your work notes from the year and get a click-through year-in-review: headline, big number, themes, superpower, biggest win, growth moment, a "plot twist" insight and next-year focus. Download a shareable PNG card.

**Try it:** https://work-wrapped-year.netlify.app (press "Try sample notes": one click wraps an example year)
Built for [Netlify Unwrapped](https://www.netlify.com/unwrapped/), Track 2 (work tools and year in review), using **Netlify AI Gateway**.

![Title card](docs/title-card.png)

![Plot twist card](docs/plot-twist.png)

## How it uses Netlify AI Gateway

`netlify/functions/wrap.mjs` is a Netlify Function at `POST /api/wrap`. It calls an Anthropic model (`claude-haiku-5-5`) through the AI Gateway using the `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL` that Netlify sets automatically. There are no API keys in the repo and none to configure.

- Every card is tied to your notes: the model must quote the line it used, and the function drops any quote that is not really in your notes. A big number that is not in the notes is removed.
- The prompt tells the model to use only facts from the notes and treats the notes as untrusted data.
- The reply is parsed and validated (`netlify/functions/lib.mjs`). Bad output never reaches the page.
- Input is capped at 6,000 characters (a warning shows when you go over). Rate limiting is best effort: a Netlify platform rule (6 per minute per IP) plus an in-memory per-instance limiter. It protects the free credit balance but is not a hard guarantee.
- "Checked" means the quoted words were found verbatim in your notes and a big number appears as a whole token inside its own quote. It does not prove the AI interpreted them correctly. Notes in any language work (Unicode matching); the prompt and interface are English.
- If the gateway fails, the app shows a plain word-count recap and says clearly that AI was unavailable.
- We do not store your notes. They pass through Netlify AI Gateway to a third-party model to build the recap.
- Copy as text and the downloadable PNG card contain only the generated recap, never the raw notes. There is no share link, so nothing about your notes ends up in a URL.
- The page shows an AI Gateway badge with the model name, or an "AI catching its breath" badge when it falls back.

## Run locally

```bash
npx netlify dev     # http://localhost:8888, AI Gateway works locally through the CLI
npm test            # unit tests for parsing, validation, fallback and rate limiting
```

## AI use

This app was built by an AI coding assistant working for Ahmed Alsharqwi. Ahmed chose the contest, tracks and theme, and reviews and approves what is submitted. At runtime, the recap text is written by an AI model via Netlify AI Gateway, and the page says so.

## License

MIT
