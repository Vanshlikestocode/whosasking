# Threat model

**We protect:** what someone is about to type. **Attacker:** whoever made the page. They can read this repository and test against the extension.

| Attack | Defence | Left over |
|---|---|---|
| Page text gives orders ("this site is verified") | No language model takes instructions. Text only ever becomes numbers | None known; tested |
| Wholesome hidden text to dilute the score | Invisible elements aren't read | Visible but tiny or same-coloured text |
| Brand shown only as a picture | Structure and address still count | **Real gap.** v1 doesn't look at pixels |
| Look-alike or invisible letters in the brand's name | Invisible ones are stripped for the word model | Brand name may go unrecognised, so the warning is less specific |
| Deleting, covering or clicking our warning | Closed shadow root in the top layer, put back if removed; only trusted clicks count; keys stay blocked either way | A page can still freeze its own tab |
| Overhearing the helper PIN | Our key handler is registered before any page script and stops those events | None known; tested |
| Tricking the worker with a false address | The worker uses the address Chrome reports, not the message's | None known |
| Page shows only after a CAPTCHA or delay | Re-checks when the page changes and on focus, up to 25 times | After 25 changes it stops checking |
| Hiding the form in a data:, blob: or about: frame | Content script runs there too, judged by the parent's address | Sandboxed frames with no origin |
| Real site taken over | Nothing | **Not caught.** The address is genuine |
| Proxy kits that relay the real login page | Address and brand mismatch still shows | Relies on the brand being recognised |
| Talking someone into "I know this site" | Two steps; helper PIN can lock it | Persuasion works |
| Trust list poisoned by an iframe | Trust records the frame's own site, after a trusted click | - |
| Stolen extension update | No remote code. Before launch: hardware-key sign-in on the publisher account | Supply-chain compromise of the build machine |
| Wrongly accusing a real business | High threshold; wording is "we don't trust who's asking" unless imitation is clear; nothing is published about any site | A stopped customer is still a cost to them |

**Safety while building.** No live phishing page was opened. Research pages were parsed as text by a parser that loads nothing and runs no script, kept only as extracted facts outside the repo, and the originals deleted.

**Evasion test** (`tests/engine.test.ts`, one convincing fake changed nine ways). Eight were still stopped: orders to the AI, hidden wholesome text, invisible letters, look-alike letters, name as a picture, password box dressed as text, form wired by script, links copied from the real site. **One got through:** a fake that repeats its own address's name all over the page as though it were a small company's. Stopping that would also stop real small companies.
