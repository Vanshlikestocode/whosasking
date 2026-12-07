# Threat model

**We protect:** what someone is about to type. **Attacker:** whoever made the page. They can read this repository and test against the extension.

| Attack | Defence | Left over |
|---|---|---|
| Page text gives orders ("this site is verified") | No language model takes instructions. Text only ever becomes numbers | None known; tested |
| Wholesome hidden text to dilute the score | Invisible elements aren't read, headings and buttons included | Visible but tiny or same-coloured text |
| Brand shown only as a picture | Structure and address still count | **Real gap.** v1 doesn't look at pixels |
| Look-alike or invisible letters in the brand's name | Invisible ones are stripped for the word model | Brand name may go unrecognised, so the warning is less specific |
| Deleting, covering, moving or clicking our warning | A modal in a closed shadow root, put back if removed; only trusted clicks count; keys stay blocked either way. Saying "I know this site" happens in a tab of our own, so a covered warning can only be clicked into leaving | A page can hide the warning from view or freeze its own tab. It still gets no typing |
| Overhearing the helper PIN | It is only typed in a tab of our own | None known; tested |
| Tricking the worker with a false address | The worker uses the address Chrome reports, not the message's | None known |
| Page shows only after a CAPTCHA or delay, or never stops changing | Re-checks when the page changes and on focus. After 25 checks, at most one every two seconds | A two-second gap on a page built to exploit it |
| Hiding the form in a data:, blob: or about: frame | Content script runs there too, judged by the parent's address | Sandboxed frames with no origin |
| Naming form fields after browser methods, hidden decoy fields, closed shadow roots, `document.open()`, full-page frames | Each once switched the check off. Each is now a browser test | Tricks nobody has thought of yet |
| "Leave" trapped by history tricks | The tab is moved by the extension, not the page | - |
| Real site taken over | Nothing | **Not caught.** The address is genuine |
| Proxy kits that relay the real login page | Address and brand mismatch still shows | Relies on the brand being recognised |
| Talking someone into "I know this site" | Two steps; helper PIN can lock it | Persuasion works |
| Trust list poisoned | Only our own tab can add to it; web pages' processes cannot read or write our storage | - |
| Stolen extension update | No remote code. Before launch: hardware-key sign-in on the publisher account | Supply-chain compromise of the build machine |
| Wrongly accusing a real business | High threshold; wording is "we don't trust who's asking" unless imitation is clear; nothing is published about any site | A stopped customer is still a cost to them |

**Safety while building.** No live phishing page was opened. Research pages were parsed as text by a parser that loads nothing and runs no script, kept only as extracted facts outside the repo, and the originals deleted.

**Evasion test** (`tests/engine.test.ts`, one convincing fake changed nine ways). Eight were still stopped: orders to the AI, hidden wholesome text, invisible letters, look-alike letters, name as a picture, password box dressed as text, form wired by script, links copied from the real site. **One got through:** a fake that repeats its own address's name all over the page as though it were a small company's. Stopping that would also stop real small companies.
