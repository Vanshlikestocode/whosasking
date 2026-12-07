# Whosasking

A Chrome extension that checks a page before you type a password, card or code into it, and steps in if the page isn't who it says it is. Everything runs on your computer. Nothing you type is read.

Not in the Chrome Web Store. Results, with what it misses: RESULTS_LINE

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
