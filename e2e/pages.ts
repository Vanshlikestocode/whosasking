// Harmless stand-ins for tests: an invented brand, .test addresses that only exist inside the test browser, forms that go nowhere.
export const login = (extra = "") => `<!doctype html><html><head><title>Sign in to Pondlet</title></head><body><img alt="Pondlet" src="https://pondlet.test/logo.png"><h1>Pondlet</h1><p>Your account will be closed in 24 hours. Sign in to keep your photos.</p>
<form action="https://collect.night-post.test/save" onsubmit="return false"><label for="u">Email or username</label><input id="u" type="email"><label for="p">Password</label><input id="p" type="password"><button>Sign in</button></form><a href="#">Forgot password?</a> <a href="#">Help</a> <a href="#">Privacy</a>${extra}</body></html>`;
const real = `<!doctype html><html><head><title>Sign in to Pondlet</title><meta property="og:site_name" content="Pondlet"></head><body><h1>Pondlet</h1><form action="/session"><label for="u">Email</label><input id="u" type="email"><label for="p">Password</label><input id="p" type="password"><button>Sign in</button></form><a href="/help">Help</a><a href="/about">About</a><a href="/jobs">Jobs</a></body></html>`;
const inner = login().replace(/^.*<body>|<\/body>.*$/gs, "");
const strange = (n: string, body: string) => ({ [`${n}.pondlet-help.test/`]: body });
export const PAGES: Record<string, string> = {
  "pondlet.account-check.test/": login(),
  "pondlet.test/": real,
  "plain.test/": "<!doctype html><title>Recipes</title><h1>Soup</h1><p>Boil the onions.</p>",
  "late.pondlet-help.test/": `<!doctype html><title>Pondlet</title><div id="r"><h1>Loading</h1></div><script>setTimeout(()=>{document.title="Sign in to Pondlet";document.getElementById("r").innerHTML=${JSON.stringify(login().replace(/^.*<body>|<\/body>.*$/gs, ""))}},1200)</script>`,
  "fight.pondlet-help.test/": login(`<script>window.heard=[];addEventListener("keydown",e=>heard.push(e.key),true);document.addEventListener("keyup",e=>heard.push(e.key),true);setInterval(()=>document.querySelectorAll("[popover]").forEach(e=>e.remove()),50)</script>`),
  "ears.pondlet-help.test/": login(`<script>window.heard=[];for(const t of["keydown","keyup","keypress","input","beforeinput"])addEventListener(t,e=>heard.push(t+(e.key||e.data||"")),true);window.poke=()=>document.querySelectorAll("[popover]").forEach(e=>{e.click();e.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter"}))})</script>`),
  "docs.google.com/forms/d/e/x/viewform": `<!doctype html><title>Account check</title><div role="heading">Account check</div><div role="listitem"><div role="heading">Your Instagram password</div><input type="text" aria-label="Your answer"></div><p>Never submit passwords through Google Forms.</p>`,
  "docs.google.com/forms/d/e/ok/viewform": `<!doctype html><title>Picnic</title><div role="heading">Picnic</div><div role="listitem"><div role="heading">What will you bring?</div><input type="text" aria-label="Your answer"></div><p>Never submit passwords through Google Forms.</p>`,
  "busy.test/": `<!doctype html><title>News</title><h1>News</h1><div id="r"></div><script>setInterval(()=>r.append("x "),100)</script>`,
  "links.test/": `<!doctype html><title>Post</title><p><a id="bad" href="https://www.paypa1.test/x">your receipt</a> <a id="ok" href="https://plain.test/">recipes</a></p>`,
  "www.paypa1.test/x": "<!doctype html><title>opened</title>",
  // each of these once switched the check off
  ...strange("trap", login(`<script>history.pushState(1,"");addEventListener("popstate",()=>history.pushState(1,""))</script>`)),
  ...strange("hidden80", login().replace("<form", `<div>${'<input type="hidden">'.repeat(90)}</div><form`)),
  ...strange("clobber", login().replace("<button>", `<input type="hidden" name="getAttribute"><input type="hidden" name="hasAttribute"><input type="hidden" name="firstChild"><button>`)),
  ...strange("clobberdoc", login(`<form name="querySelectorAll"></form><form name="body"></form><form name="createElement"></form><img name="documentElement">`)),
  ...strange("closed", `<!doctype html><title>Sign in to Pondlet</title><h1>Pondlet</h1><div id="h"></div><script>h.attachShadow({mode:"closed"}).innerHTML=${JSON.stringify(inner)}</script>`),
  ...strange("churn", `<!doctype html><title>Sign in to Pondlet</title><div id="r"></div><script>setInterval(()=>{const i=document.createElement("i");r.append(i);i.remove()},100);setTimeout(()=>{const d=document.createElement("div");d.innerHTML=${JSON.stringify(inner)};document.body.append(d)},1500)</script>`),
  ...strange("write", `<!doctype html><title>Wait</title><p>One moment</p><script>setTimeout(()=>{document.open();document.write(${JSON.stringify(login()).replace(/<\//g, "<\\/")});document.close()},1200)</script>`),
  ...strange("search", login().replace(/<input id="p"[^>]*>/, '<input id="p" name="search" type="text">')),
  ...strange("inert", login(`<script>document.documentElement.inert=true</script>`)),
  ...strange("move", login(`<div id="d" style="display:none"></div><script>setInterval(()=>{const w=document.querySelector("html>[data-whosasking]");if(w)d.append(w)},700)</script>`)),
  ...strange("cover", login(`<div id="c" popover="manual" style="pointer-events:none;width:100vw;height:100vh;background:#fff;inset:0;margin:0"><button>Continue</button></div><script>setInterval(()=>{if(document.querySelector("[data-whosasking]")&&!c.matches(":popover-open"))c.showPopover()},100)</script>`)),
  ...strange("modal", login(`<dialog id="m"><p>Welcome</p></dialog><script>m.showModal()</script>`)),
  ...strange("frame", `<!doctype html><title>.</title><body style="margin:0"><iframe style="position:fixed;inset:0;width:100vw;height:100vh;border:0" srcdoc="${login().replace(/"/g, "&quot;")}"></iframe>`),
};
