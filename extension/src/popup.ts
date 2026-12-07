import { hashPin, read } from "./store.ts";
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const s = tab?.id ? await chrome.tabs.sendMessage(tab.id, { type: "status" }).catch(() => null) : null;
const [head, sub] = !s ? ["Nothing to check here.", "Browser pages and the web store are off limits to extensions."]
  : s.allowed ? ["You chose to trust this site.", s.host]
  : s.verdict?.level === "stop" ? [s.verdict.brand ? `This isn't ${s.verdict.brand}.` : "Don't type here.", s.host]
  : !s.verdict ? ["Not checked yet.", s.host]
  : s.verdict.why === "asks-nothing" ? ["We didn't see a password, card or code box.", s.host]
  : s.verdict.why === "official" ? ["Known address, or one you trust.", s.host]
  : s.verdict.why === "home" ? ["On your own network. Not checked.", s.host]
  : ["No warning signs found.", `${s.host}. That isn't proof it's genuine.`];
$("head").textContent = head;
$("sub").textContent = sub;
async function draw() {
  const st = await read();
  $("list").replaceChildren(...st.trusted.map((t) => {
    const li = document.createElement("li"), b = document.createElement("button");
    li.textContent = t;
    b.textContent = "Remove";
    b.setAttribute("aria-label", `Stop trusting ${t}`);
    b.onclick = async () => {
      if (st.pin && (await hashPin($<HTMLInputElement>("pin").value, st.salt)) !== st.pin) return void ($("msg").textContent = "Enter the helper PIN first.");
      await chrome.storage.local.set({ trusted: st.trusted.filter((x) => x !== t) });
      void draw();
    };
    li.append(b);
    return li;
  }));
  $("none").hidden = st.trusted.length > 0;
  $("lock").textContent = st.pin ? "Remove the lock" : "Set the lock";
}
$("lockform").addEventListener("submit", async (e) => {
  e.preventDefault();
  const st = await read(), pin = $<HTMLInputElement>("pin").value;
  if (st.pin) {
    if ((await hashPin(pin, st.salt)) !== st.pin) return void ($("msg").textContent = "That PIN isn't right.");
    await chrome.storage.local.set({ pin: "", salt: "" });
    $("msg").textContent = "Lock removed.";
  } else {
    if (!/^\d{6,12}$/.test(pin)) return void ($("msg").textContent = "Use 6 to 12 digits.");
    const salt = crypto.randomUUID();
    await chrome.storage.local.set({ salt, pin: await hashPin(pin, salt) });
    $("msg").textContent = "Locked. Typing on a page we stopped now needs this PIN.";
  }
  $<HTMLInputElement>("pin").value = "";
  void draw();
});
$("guide").onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL("guide.html") });
void draw();
