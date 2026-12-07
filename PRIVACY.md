# Privacy

- **Reads:** what a page shows, its address, and that a password, card or code box exists. Not what's in it: the page code never touches a field's value or a key's identity (it cancels keys while a warning is up). The one exception is our own PIN box inside our own warning and menu.
- **Sends:** nothing. The extension makes no network request; a test checks it.
- **Keeps, on this device:** sites the person chose to trust, and a salted hash of the helper PIN.
- **Permissions:** `storage`, and a content script on http and https pages. No history, tabs, webRequest, cookies or downloads. Chrome still shows "read and change all your data on all websites": there is no smaller permission that can check any page.
- **Website:** demo and link checker run in the browser. No cookies, no analytics.
