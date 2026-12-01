/* Progress sync with Supabase: username + 4-digit PIN, one row of state per child.
   Local storage stays the source of truth; this pulls, merges (never loses progress) and pushes in the background. */
(() => {
  const S = Shelly, CFG = window.SHELLY_CONFIG || {}, ACCT = "shelly-account";
  const configured = () => !!(CFG.url && CFG.key);
  let acct = null; try { acct = JSON.parse(localStorage.getItem(ACCT)); } catch (e) {}
  let status = "idle", timer = null, dirty = false, busy = false, hello = null;
  const nice = (u) => u.charAt(0).toUpperCase() + u.slice(1);

  const MSG = {
    not_found: "I can't find that name. Tap “I'm new” to make it!",
    bad_pin: "That secret number doesn't match. Try again!",
    locked: "Too many wrong tries. Please wait 15 minutes, then try again.",
    taken: "Someone already has that name. Try another one!",
    bad_name: "Names use 2–20 letters or numbers (no spaces).",
    bad_pin_format: "The secret number must be exactly 4 digits.",
    too_big: "Saved data is too big.", bad_state: "Something went wrong saving.",
  };

  const rpc = async (fn, args, keepalive) => {
    const headers = { apikey: CFG.key, "Content-Type": "application/json" };
    if (/^eyJ/.test(CFG.key)) headers.Authorization = "Bearer " + CFG.key; // legacy JWT keys only
    const res = await fetch(`${CFG.url}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(args), keepalive: !!keepalive });
    if (!res.ok) throw new Error("http " + res.status);
    return res.json();
  };

  const label = () => (!configured() ? "" : !acct ? "👤 Sign in" : `👤 ${acct.u} ${{ saving: "⏳", ok: "✓", offline: "⚠️", auth: "⚠️" }[status] || ""}`);
  const paint = () => {
    const chip = document.getElementById("who"); if (chip) { chip.hidden = !configured(); chip.textContent = label(); chip.href = acct ? "#/" : "#/signin"; }
    const st = document.getElementById("sst"); if (st) st.textContent = { saving: "saving…", ok: "all saved ✓", offline: "offline — saved on this device", auth: "please sign in again", idle: "" }[status] || "";
  };
  const setStatus = (s) => { status = s; paint(); };

  const syncNow = async () => {
    if (!configured() || !acct) return;
    if (busy) { dirty = true; return; }
    busy = true; setStatus("saving");
    try {
      const r = await rpc("kid_login", { p_username: acct.u, p_pin: acct.p });
      if (!r.ok) { setStatus("auth"); busy = false; return; }
      S.merge(r.state);
      const w = await rpc("kid_save", { p_username: acct.u, p_pin: acct.p, p_state: S.snapshot() });
      if (!w.ok) { setStatus("auth"); busy = false; return; }
      dirty = false; setStatus("ok");
    } catch (e) { dirty = true; setStatus("offline"); }
    busy = false;
    if (dirty && status !== "offline") schedule();
  };
  const schedule = () => { if (!timer) timer = setTimeout(() => { timer = null; syncNow(); }, 6000); };
  const flush = () => { // page is closing: send what we have, no waiting
    if (!configured() || !acct || !dirty) return;
    try { rpc("kid_save", { p_username: acct.u, p_pin: acct.p, p_state: S.snapshot() }, true).catch(() => {}); } catch (e) {}
  };

  const api = {
    configured,
    init() {
      paint();
      document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
      window.addEventListener("pagehide", flush);
      window.addEventListener("online", () => { if (dirty) syncNow(); });
      if (configured() && acct) syncNow().then(() => { if (document.body.classList.contains("home")) S.refresh(); });
    },
    // Front door: show sign-in first unless signed in or the child chose to play without saving (asked again next visit).
    needsSignin() { if (!configured() || acct) return false; try { return sessionStorage.getItem("shelly-skip") !== "1"; } catch (e) { return true; } },
    greeting() { return acct ? `Hi ${nice(acct.u)}! 💜 Welcome back! Which book shall we open today?` : null; },
    takeHello() { const h = hello; hello = null; return h; },
    touch() { if (!configured() || !acct) return; dirty = true; schedule(); },
    async signOut(silent) {
      if (!acct) return true;
      if (!silent) { // make sure nothing is lost before this device forgets the child
        if (dirty || status === "offline") await syncNow();
        if (dirty || status === "offline" || status === "auth") { alert("Your latest progress hasn't been saved yet. Please connect to the internet and try again."); return false; }
        S.wipeLocal();
      }
      acct = null; try { localStorage.removeItem(ACCT); } catch (e) {} dirty = false; setStatus("idle");
      return true;
    },
    cardHtml() {
      if (!configured()) return "";
      return acct
        ? `<div class="acct good">👤 Hi <b>${acct.u}</b>! <span id="sst" class="label"></span> <button class="btn ghost chip" id="swp">Switch player</button></div>`
        : `<div class="acct">👤 <b>Save your progress</b> and play on any device <a class="btn chip" href="#/signin">Sign in</a></div>`;
    },
    bindCard(root) {
      paint();
      const b = root.querySelector("#swp");
      if (b) b.onclick = async () => { if (await api.signOut(false)) { location.hash = "#/signin"; } };
    },
    signinPage() {
      S.enterMenu(false);
      const page = document.getElementById("page");
      if (!configured()) { page.innerHTML = `<p><a class="backlink" href="#/">← Back</a></p><h1>👤 Saving isn't switched on yet</h1><p class="center">Progress is saved on this device only.</p>`; return; }
      S.say("Hi! I'm Jelly the jellyfish! What's your name? 💜");
      page.innerHTML = `<p><a class="backlink" href="#/">← Back</a></p><h1>👋 Hi! I'm Jelly. Who's playing?</h1>
        <p class="center">Tell me your name so I can save your progress and say hello next time.</p>
        <form id="sf" autocomplete="off" class="signin">
          <label>Your name<br><input id="su" class="numin txt" maxlength="20" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="a nickname"></label>
          <label>Secret number (4 digits)<br><input id="sp" class="numin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>
          <div class="fb" id="sfb"></div>
          <div class="row"><button class="btn" id="sin" type="submit">✅ Sign in</button><button class="btn ghost" type="button" id="snew">🌟 I'm new — make my name</button></div>
        </form><p class="center label">Please use a nickname, not a real name.</p>
        <p class="center"><a href="#/" id="skip" class="label">Play without saving</a></p>`;
      document.getElementById("skip").onclick = () => { try { sessionStorage.setItem("shelly-skip", "1"); } catch (e) {} };
      const fb = (t) => { const e = document.getElementById("sfb"); e.className = t ? "fb bad" : "fb"; e.textContent = t || ""; };
      const vals = () => ({ u: document.getElementById("su").value.trim().toLowerCase(), p: document.getElementById("sp").value.trim() });
      const finish = async (u, p, state, isNew) => {
        acct = { u, p }; try { localStorage.setItem(ACCT, JSON.stringify(acct)); } catch (e) {}
        if (state) S.merge(state);
        hello = isNew ? `Nice to meet you, ${nice(u)}! 💜 Which book shall we open first?` : `Hi ${nice(u)}! 💜 Welcome back! Which book shall we open today?`;
        S.cheer(true); setStatus("saving"); await syncNow();
        location.hash = "#/";
      };
      const run = async (isNew) => {
        const { u, p } = vals(); fb("");
        if (!/^[a-z0-9_]{2,20}$/.test(u)) return fb(MSG.bad_name);
        if (!/^[0-9]{4}$/.test(p)) return fb(MSG.bad_pin_format);
        document.getElementById("sin").disabled = true; document.getElementById("snew").disabled = true;
        try {
          if (isNew) {
            const r = await rpc("kid_create", { p_username: u, p_pin: p, p_state: S.snapshot() });
            if (!r.ok) fb(MSG[r.error] || "Could not make that name."); else await finish(u, p, null, true);
          } else {
            const r = await rpc("kid_login", { p_username: u, p_pin: p });
            if (!r.ok) fb(MSG[r.error] || "Could not sign in."); else await finish(u, p, r.state, false);
          }
        } catch (e) { fb("Can't reach the internet right now. Try again in a moment."); }
        const a = document.getElementById("sin"), b = document.getElementById("snew"); if (a) { a.disabled = false; b.disabled = false; }
      };
      document.getElementById("sf").onsubmit = (e) => { e.preventDefault(); run(false); };
      document.getElementById("snew").onclick = () => run(true);
    },
  };
  S.sync = api;
})();
