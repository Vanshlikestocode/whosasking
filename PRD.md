# PRD: Whosasking

**One line:** a browser extension that steps in before you type a password, card or code into a page that isn't who it says it is.

**Where it came from:** the user's Instagram was taken through a fake login page they didn't recognise. The page was up, the box was empty, and nothing said stop.

## Who and why
- **User:** anyone who signs in on a computer. The moment is the second before typing.
- **First buyer:** the adult who looks after a parent's computer. They already pay Guardio or an antivirus for this worry.
- **Size of the problem:** APWG counted 853,244 phishing attacks in Q4 2025 ([report](https://docs.apwg.org/reports/apwg_trends_report_q4_2025.pdf), seen in search results 2026-12-07).

## Rivals (checked 2026-12-07; none was run hands-on)
| Rival | What it does | Price | What it leaves open |
|---|---|---|---|
| Chrome Safe Browsing | Lists by default. Enhanced mode adds Gemini page checks, [moved from device to Google's servers in October 2026](https://www.helpnetsecurity.com/2026/10/20/google-chrome-enhanced-protection-updates/), aimed at tech-support, fake antivirus and update scams | Free | Enhanced mode is opt-in and sends data to Google |
| [Keeper](https://securitybrief.asia/story/keeper-adds-on-device-ai-phishing-warnings-to-browser) (30 Oct 2026) | On-device AI warns before you enter a password; looks at address and structure, brand imitation | With Keeper | **Closest rival.** Off by default, inside a password manager. No published accuracy found |
| [Bitdefender Web Sage](https://www.bitdefender.com/en-us/consumer/web-sage) (Nov 2026) | Reads each page, explains risk in plain words | Free tier needs an account; deeper page analysis is paid | **Second closest.** Uses its own threat feed; on-device not claimed. No published accuracy found |
| [Guardio](https://guard.io/pricing) | Blocks scam sites, plus email and leak alerts | $143.88 a year alone, $303.90 for five | Expensive; "basic" free tier |
| [Malwarebytes Browser Guard](https://www.malwarebytes.com/browserguard) | Lists, ad blocking, scam blocking | Free | No "this isn't Instagram" reasoning shown |
| Norton Genie / Safe Web | Ask-the-AI scam checker, site ratings | In Norton | You have to ask, or use Norton's browser |
| 1Password (Jan 2026) | Warns when you *paste* a saved password on the wrong site | $71.88 a year for a family | Only helps people with a manager and that login saved |
| Passkeys | Can't be phished | Free | Most accounts still have a password |

## The edge, honestly
**Medium, not strong.** On-device warnings before typing are no longer unique: Keeper shipped them six weeks ago. What we have that we didn't find elsewhere, in one product:
1. **On by default, free, no account, no password manager.** Rivals' versions are opt-in, paid or tied to one.
2. **A published miss rate** and a public test anyone can read. We found none for rivals.
3. **Names the brand and takes you there.** "This looks like Instagram, but it isn't" and one tap to the real one.
4. **Forms.** A genuine google.com form asking for a password is stopped. We didn't find rivals claiming this.
5. **Family lock**: a helper's PIN on "continue anyway".

Any of these could be copied by Google in a release. The bet is trust and families, not technology alone.

## Business
Free for one person for good: charging someone not to be robbed is wrong, and free is how it spreads. Family $29 a year for six (planned), a tenth of Guardio's family price. Small teams $2 a person a month (planned). Running cost is close to zero since checks run on the customer's device. Month-6 kill line: under 2,000 weekly users, or over 1 in 200 people reporting a wrongly stopped page in a month.

**Five years.** Y1 Chrome, Edge, Firefox. Y2 family alerts; Firefox and Edge on Android, Safari on iPhone. Y3 small teams. Y4 downloads and fake AI tools. Y5 licensing the on-device check to banks and password managers. Better page-generating AI makes fakes prettier, which helps us: a perfect copy is *easier* to recognise as a copy of something.

## v1
In: fake sign-in pages, forms, links checked by address, recovery guide, family lock, website.
Planned, labelled so: phones, downloads, fake "open source AI" tools, family alerts.

### What phones allow
- **Android:** Chrome has no extensions; Edge and Firefox do. Seeing other apps' screens needs the Accessibility API, which Google Play restricts to [declared purposes with separate consent](https://support.google.com/googleplay/android-developer/answer/10964491) (fraud prevention is listed) and bans autonomous actions. Possible, hard, and a lot of trust to ask for.
- **iPhone:** an app can't watch other apps. A Safari extension can check Safari pages. iOS 26's [URL filter](https://developer.apple.com/documentation/networkextension/filtering-traffic-by-url.md) checks addresses against a list, and can't read pages.
- **A website** can do neither.

## Data and licences
- [PhreshPhish](https://huggingface.co/datasets/phreshphish/phreshphish): CC BY 4.0, 2024-07 to 2025-12. Its card adds "should only be used for anti-phishing research". CC BY allows commercial use and this is anti-phishing, **but ask the authors in writing before charging money.**
- Real sign-in pages: our own crawl of sites listed in 2fa.directory, the Hipo university list and Wikidata.
- No blocklist comparison: [OpenPhish's terms](https://openphish.com/terms.html) bar commercial product development without consent. A list can't be tested fairly on stored pages anyway: today's list already knows last year's fakes.
- The model is our own, trained from scratch. No third-party weights.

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

## Results (2026-12-08)
Two final tests, each run once. The first missed a mark, so its pages were spent: they became tuning pages, the model grew, and the second test used six shards never downloaded before. The sign-in crawl was scored both times, so it's less independent. Full output: `research/final-1.txt`, `research/final-2.txt`.

| What | Pass | First | **Published** | Met? |
|---|---|---|---|---|
| Real pages wrongly stopped | 0.5% | 0.32% of 9,237 | **0.34%** of 5,073 (95%: 0.21-0.54) | Yes |
| Same, our crawl | 0.5% | 0 of 53 | **1 of 53** | **No**, and too few to say |
| Same, every real page | 0.1% | 0.06% | **0.06%** of 28,095 | Yes |
| Fakes caught | 70% | 74.4% of 8,365 | **75.2%** of 4,481 | Yes |
| Brands held out of training | 60% | 75.3% | **73.0%** of 1,127 | Yes |
| Gain over address-only | 20 points | 18.3 | **19.3** | **No** |
| Delay, 95th percentile | 150 / 500 ms | 288 / not timed | **214 / 930 ms** after a rest, 3 / 178 ms once warm (13 and 10 pages) | **No** after a rest, yes warm |
| Download | 10 MB | 2.3 MB | **2.5 MB** | Yes |

Counting fakes that ask for nothing in their saved copy, it stops 14%. After the test, STRATO's real address (the one crawl mistake) was added to the brand book; the numbers were not rerun.
