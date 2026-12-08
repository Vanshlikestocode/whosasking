# Whosasking

**[Try it live](https://whosasking.vercel.app)**: no sign-up needed.

[![Whosasking home page](docs/images/home.jpg)](https://whosasking.vercel.app)

![Whosasking in use](docs/images/in-use.jpg)

A Chrome extension that checks a page before you type a password, card or code into it, and steps in if the page isn't who it says it is. Everything runs on your computer. Nothing you type is read.

Not in the Chrome Web Store. Results, with what it misses: on 4,481 unseen fake pages that asked for something, it caught 75%. It wrongly stopped 0.34% of 5,073 real ones. It missed three of its own pass marks; see [PRD.md](PRD.md). If it stays quiet, that doesn't mean a page is safe.

## Run it

```bash
npm install
npm run dev
```

`npm test` runs the engine tests. `sh e2e/all.sh` builds everything and runs the browser tests. `npm run ext` builds the extension into `dist/extension`; to try it, use a throwaway Chrome profile and "Load unpacked".

Read [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md), [THREAT-MODEL.md](THREAT-MODEL.md), [PRIVACY.md](PRIVACY.md) and [DESIGN.md](DESIGN.md).

## Credits

- [PhreshPhish](https://huggingface.co/datasets/phreshphish/phreshphish) (Dalton et al.), CC BY 4.0: the pages it was trained and tested on. None are in this repository.
- [React Bits](https://reactbits.dev), in `src/site/reactbits`, under its own licence.
- Fonts: Anybody, Instrument Sans and Big Shoulders Stencil (OFL).

All rights reserved for now. Pondlet is an invented brand.

## Settings

Both optional, read when the site is built. `NEXT_PUBLIC_SITE_URL`: the site's address, for link previews. `NEXT_PUBLIC_REPO_URL`: this repository's address, which adds the build-it-yourself steps.
