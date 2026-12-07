# PRD (working title: fake-site-guard)

## Pass marks (written 2026-12-07, before any model was trained)
"Asks" = the page asks for a password, card, code, recovery phrase or ID number, or is the first step of a sign-in.

| What | Measured on | Pass |
|---|---|---|
| Real pages wrongly stopped (matters most) | Later-dated real pages that ask | at most 0.5% |
| Same, on our own crawl of real sign-in pages, rendered in a browser | Half of the crawl, untouched until the end | at most 0.5% |
| Same, over every real page including ones that ask for nothing | Later-dated real pages | at most 0.1% |
| Fakes caught | Later-dated fakes that ask | at least 70% |
| Fakes caught, brands never in training | Same, unseen targets only | at least 60% |
| Gain over address-only rules at the same false-alarm rate | Same | at least 20 points |
| Delay after the page is ready, 95th percentile | Real crawl pages, this Mac / 4x slowed | 150 ms / 500 ms |
| Extension download | zip | at most 10 MB |
