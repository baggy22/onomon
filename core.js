/* Jelly's Math Reef — core engine: helpers, mascot, adaptive quiz/build engines, router. */
(() => {
  const S = (window.Shelly = { lessons: [] });
  const STORE = "shelly-math-v2";
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- tiny utils ---------- */
  S.rand = (n) => Math.floor(Math.random() * n);
  S.pick = (a) => a[S.rand(a.length)];
  S.range = (k) => Array.from({ length: k }, (_, i) => i);
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) { const j = S.rand(i + 1);[list[i], list[j]] = [list[j], list[i]]; }
    return list;
  };
  // Build a shuffled option list. correct + distractors are html strings. Returns {list, answer}.
  S.opts = (correct, distractors, count = 3) => {
    const seen = new Set([String(correct)]), ds = [];
    for (const d of distractors) if (!seen.has(String(d))) { seen.add(String(d)); ds.push(d); }
    const list = shuffle([correct, ...ds.slice(0, count - 1)]);
    return { list, answer: list.indexOf(correct) };
  };
  S.gcd = (a, b) => (b ? S.gcd(b, a % b) : a);
  S.lcm = (a, b) => (a * b) / S.gcd(a, b);
  S.add = (lesson) => S.lessons.push({ group: "learn", ...lesson });
  // Two tracks on the first screen; the fraction track has two sets.
  const TRACKS = {
    little: { emoji: "🐠", title: "Little Explorers", blurb: "Counting, the number line and adding up to 10. Jelly reads aloud!", say: "Let's play with numbers! Pick a lesson.", sets: [{ group: "little" }] },
    numbers: { emoji: "🐙", title: "Number Adventures", blurb: "Place value, and adding and subtracting big numbers.", say: "Let's work with big numbers! Start with the first set.",
      sets: [{ group: "num", title: "1 · Place value, adding & subtracting" }, { group: "revn", title: "2 · Revision" }] },
    mult: { emoji: "🦀", title: "Multiplication Masters", blurb: "Equal groups, arrays and the times tables.", say: "Let's become multiplication masters! Start with the first lesson.",
      sets: [{ group: "mul", title: "1 · Multiplication" }, { group: "revm", title: "2 · Revision" }] },
    fractions: { emoji: "🥧", title: "Fraction Adventures", blurb: "Learn what fractions are, then learn to add them.", say: "Let's explore fractions! Start with the first set.",
      sets: [{ group: "learn", title: "1 · Learning about fractions" }, { group: "addf", title: "2 · Adding fractions" }, { group: "revf", title: "3 · Revision" }] },
  };
  const GROUP_TRACK = { little: "little", learn: "fractions", addf: "fractions", revf: "fractions", num: "numbers", mul: "mult", revm: "mult", revn: "numbers", wb: "workbooks" };
  const trackOf = (L) => GROUP_TRACK[L.group] || "fractions";
  S.trackOf = trackOf;
  // Mini-games: unlocked by finishing a lesson (every page done). Direct links always work, so you can test them.
  S.games = [];
  S.addGame = (g) => S.games.push(g);
  const lessonsDone = () => S.lessons.filter((L) => doneOf(L.id).length >= L.pages.length).length;
  /* ---- game-time limit: each game gets at most 10 minutes in any rolling hour (20 minutes across both games) ---- */
  const PLAY_LIMIT = 10 * 60 * 1000, PLAY_WINDOW = 60 * 60 * 1000, PLAY_KEY = "shelly-play-v2";
  const ledger = () => { // entries: {g: game, b: minute number, ms: played in that minute}
    try { return (JSON.parse(localStorage.getItem(PLAY_KEY)) || []).map((s) => ({ g: s.g, b: s.b != null ? s.b : Math.floor(s.t / 60000), ms: s.ms })).filter((s) => Date.now() - (s.b + 1) * 60000 < PLAY_WINDOW); } catch (e) { return []; }
  };
  const forGame = (id) => ledger().filter((s) => s.g === id);
  const addPlay = (id, ms) => {
    const l = ledger(), b = Math.floor(Date.now() / 60000);
    let e = l.find((s) => s.g === id && s.b === b);
    if (!e) { e = { g: id, b, ms: 0 }; l.push(e); }
    e.ms = Math.min(60000, e.ms + ms);
    try { localStorage.setItem(PLAY_KEY, JSON.stringify(l)); } catch (er) {}
    S.onChange();
  };
  const gameLeft = (id) => Math.max(0, PLAY_LIMIT - forGame(id).reduce((a, s) => a + s.ms, 0));
  const waitMs = (id) => { // how long until some time frees up for this game
    const l = forGame(id).sort((a, b) => a.b - b.b); let used = l.reduce((a, s) => a + s.ms, 0);
    for (const s of l) { used -= s.ms; if (used < PLAY_LIMIT) return Math.max(0, (s.b + 1) * 60000 + PLAY_WINDOW - Date.now()); }
    return 0;
  };
  const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  S.gameLeft = gameLeft;
  S.nextGameId = () => (S.games.length ? S.games[lessonsDone() % S.games.length].id : "");

  /* ---------- fraction & shape html ---------- */
  S.frac = (n, d, cls = "mid") => `<span class="frac ${cls}"><span class="n">${n}</span><span class="d">${d}</span></span>`;
  S.fracColored = (n, d, cls = "big") => `<span class="frac ${cls}"><span class="n top-c">${n}</span><span class="d bot-c">${d}</span></span>`;

  const pt = (r, deg) => { const a = (deg * Math.PI) / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; };
  S.pie = (n, shaded = [], o = {}) => {
    const angles = o.angles || Array(n).fill(360 / n);
    let start = -90, out = "";
    angles.forEach((ang, i) => {
      const fill = shaded.includes(i) ? "var(--shade)" : "var(--sand)";
      if (angles.length === 1) out += `<circle class="slice" data-i="0" cx="100" cy="100" r="92" fill="${fill}"/>`;
      else {
        const [x0, y0] = pt(92, start), [x1, y1] = pt(92, start + ang);
        out += `<path data-i="${i}" fill="${fill}" d="M100 100 L${x0} ${y0} A92 92 0 ${ang > 180 ? 1 : 0} 1 ${x1} ${y1} Z"/>`;
      }
      start += ang;
    });
    return `<svg class="pie ${o.clickable ? "click" : ""} ${o.small ? "sm" : ""}" viewBox="0 0 200 200">${out}</svg>`;
  };
  // Fraction bar: d equal cells. shaded = array of indexes; o.cls = {index: 'a'|'b'} for two-colour bars.
  S.bar = (d, shaded = [], o = {}) => {
    let cells = "";
    for (let i = 0; i < d; i++) {
      const c = o.cls && o.cls[i] ? o.cls[i] : shaded.includes(i) ? "on" : "";
      cells += `<div class="cell ${c}" data-i="${i}">${o.numbered ? i + 1 : ""}</div>`;
    }
    return `<div class="bar ${o.clickable ? "click" : ""}">${cells}</div>`;
  };
  S.barAB = (d, a, b) => {
    const cls = {};
    for (let i = 0; i < a; i++) cls[i] = "a";
    for (let i = a; i < a + b; i++) cls[i] = "b";
    return S.bar(d, [], { cls });
  };
  S.barRow = (label, barHtml) => `<div class="barrow"><div class="blabel">${label}</div>${barHtml}</div>`;
  // Ten-frame of blocks: a purple, b pink (or '?' if o.q)
  S.blocks = (a, b, o = {}) => {
    let out = "";
    for (let i = 0; i < 10; i++) {
      const c = i < a ? "a" : i < a + b ? (o.q ? "q" : "b") : "";
      out += `<div class="blk ${c}">${c === "q" ? "?" : ""}</div>`;
    }
    return `<div class="frame">${out}</div>`;
  };

  /* ---------- mascot ---------- */
  const MASCOT = `
  <svg viewBox="0 0 200 160" role="img" aria-label="Jelly the jellyfish">
    <g class="bob">
      <path d="M62 92 Q50 116 62 136 Q70 150 60 158" fill="none" stroke="#e7b8f0" stroke-width="7" stroke-linecap="round"/>
      <path d="M84 96 Q76 122 86 140 Q92 152 84 160" fill="none" stroke="#f4a6c0" stroke-width="7" stroke-linecap="round"/>
      <path d="M116 96 Q124 122 114 140 Q108 152 116 160" fill="none" stroke="#f4a6c0" stroke-width="7" stroke-linecap="round"/>
      <path d="M138 92 Q150 116 138 136 Q130 150 140 158" fill="none" stroke="#e7b8f0" stroke-width="7" stroke-linecap="round"/>
      <path d="M30 96 Q30 14 100 14 Q170 14 170 96 Q155 108 140 96 Q125 108 110 96 Q100 106 90 96 Q75 108 60 96 Q45 108 30 96Z" fill="#d9c9f5" stroke="#9b86d6" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="72" cy="38" rx="16" ry="9" fill="#fff" opacity=".55" transform="rotate(-25 72 38)"/>
      <circle cx="78" cy="66" r="7" fill="#fff"/><circle cx="122" cy="66" r="7" fill="#fff"/>
      <circle cx="79" cy="67" r="3.6" fill="#3b3358"/><circle cx="123" cy="67" r="3.6" fill="#3b3358"/>
      <circle cx="62" cy="80" r="6" fill="#f4a6c0" opacity=".75"/><circle cx="138" cy="80" r="6" fill="#f4a6c0" opacity=".75"/>
      <path d="M90 78 Q100 88 110 78" fill="none" stroke="#3b3358" stroke-width="3.5" stroke-linecap="round"/>
    </g>
  </svg>`;
  let cur = { lesson: null, page: 1 };
  let soundOn = true;
  try { soundOn = localStorage.getItem("shelly-sound") !== "off"; } catch (e) {}
  /* ---- read-aloud: pick the most natural installed voice (user can override on the home screen) ---- */
  const BAD = /compact|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley|novelty/i;
  const GOOD = [[/natural|neural/i, 12], [/premium|enhanced/i, 9], [/google/i, 6], [/samantha|ava|allison|serena|karen|moira|tessa|martha|catherine|libby|sonia|aria|jenny|natasha/i, 5]];
  const langScore = (l) => (/^en[-_]GB/i.test(l) ? 4 : /^en[-_]AU/i.test(l) ? 3 : /^en[-_]/i.test(l) ? 2 : 0);
  const voiceList = () => { try { return speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang) && !BAD.test(v.name)); } catch (e) { return []; } };
  const score = (v) => langScore(v.lang) + GOOD.reduce((s, [re, w]) => s + (re.test(v.name) ? w : 0), 0) + (v.localService ? 0 : 1);
  S.voices = () => voiceList().sort((a, b) => score(b) - score(a));
  S.currentVoice = () => {
    let saved = null; try { saved = localStorage.getItem("shelly-voice"); } catch (e) {}
    const list = S.voices();
    return list.find((v) => v.name === saved) || list[0] || null;
  };
  const spoken = (t) => String(t)
    .replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ")
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, "")
    .replace(/\s*\+\s*/g, " plus ").replace(/\s*[−–]\s*/g, " minus ").replace(/\s*=\s*/g, " equals ").replace(/\s*×\s*/g, " times ")
    .replace(/!{2,}/g, "!").replace(/\s+/g, " ").trim();
  S.speak = (text, force) => {
    try {
      if (!window.speechSynthesis) return;
      if (!force && (!soundOn || !cur.lesson || cur.lesson.group !== "little")) return;
      const clean = spoken(text);
      if (!clean) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean), v = S.currentVoice();
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = 0.92; u.pitch = 1.05; u.volume = 1;
      speechSynthesis.speak(u);
    } catch (e) {}
  };
  S.say = (t) => { $("#bubble").innerHTML = t; S.speak(t); };
  S.hop = () => { const m = $("#mascot"); m.classList.remove("hop"); void m.offsetWidth; m.classList.add("hop"); };

  /* ---------- adaptive quiz ----------
     items: question objects OR functions (level 0..2) => question.
     question: {prompt, visual, options[], answer, hint, help}
     Right first try => next question gets harder. Wrong => easier, and the
     wrong choice is removed and a visual "help" is shown. */
  const LEVELS = ["Easy", "Medium", "Tricky"];
  const segs = (done, total, curIdx) => `<div class="segs">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? "on" : i === curIdx ? "cur" : ""}"></i>`).join("")}</div>`;
  // Header for quizzes/builds: "Question 2 of 4" + a real progress bar + (separate) difficulty label
  S.progHead = (word, idx, total, level) => `<div class="prog2"><div class="pl"><b>${word} ${idx + 1} of ${total}</b><span class="lvl" title="Jelly adjusts the difficulty to you">${LEVELS[level]}</span></div>${segs(idx, total, idx)}</div>`;
  // Explorer counter: S.prog(el, 2, 3, "Try 3 cuts") -> bar with 2 of 3 filled
  S.prog = (el, n, total, label) => {
    const p = el.querySelector("#prog"); if (!p) return;
    n = Math.min(n, total);
    p.innerHTML = `<div class="prog2"><div class="pl"><b>${label}</b><span>${n} of ${total}${n >= total ? " ✅" : ""}</span></div>${segs(n, total, -1)}</div>`;
  };
  S.initProg = (el) => { const p = el.querySelector("#prog[data-total]"); if (p) S.prog(el, 0, +p.dataset.total, p.dataset.label); };
  const BIG = ["YES! Splashtastic! 🌊🎉", "AMAZING! You got it! 🌟", "WOOHOO! That was jelly-fantastic! 🎊", "FANTASTIC! Sea-riously good! 🙌", "BRILLIANT! You're a maths star! ⭐", "HOORAY! Absolutely jelly-licious! 💜", "INCREDIBLE! You're on a roll! 🌈", "SUPER! You nailed it! 🎉", "WOW! You're glowing like a jellyfish! ✨"];
  const POP = ["Yes! 🎉", "Amazing! 🌟", "Woohoo! 🥳", "Brilliant! ✨", "Hooray! 🎊", "Super! 💜"];
  let streak = 0;
  S.burst = (n = 18) => {
    const m = $("#mascot").getBoundingClientRect(), icons = ["⭐", "✨", "💜", "🫧", "🎉", "🌟"];
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.textContent = icons[i % icons.length];
      const dx = (Math.random() - 0.5) * 360, dy = -80 - Math.random() * 220;
      s.style.cssText = `position:fixed;left:${m.left + m.width / 2}px;top:${m.top + m.height / 2}px;font-size:${16 + Math.random() * 18}px;pointer-events:none;z-index:50;transition:transform ${0.9 + Math.random() * 0.7}s cubic-bezier(.2,.8,.3,1),opacity 1.4s;`;
      document.body.appendChild(s);
      requestAnimationFrame(() => { s.style.transform = `translate(${dx}px,${dy}px) rotate(${Math.random() * 360}deg)`; s.style.opacity = 0; });
      setTimeout(() => s.remove(), 1800);
    }
  };
  // Big happy reaction. firstTry=true gives extra-loud praise and builds the streak.
  S.cheer = (firstTry = true) => {
    streak = firstTry ? streak + 1 : 0;
    const m = $("#mascot"); m.classList.remove("hop", "party"); void m.offsetWidth; m.classList.add(firstTry ? "party" : "hop");
    const t = document.createElement("div");
    t.className = "pop"; t.textContent = firstTry ? POP[S.rand(POP.length)] : "You got it! 💜";
    document.body.appendChild(t); setTimeout(() => t.remove(), 1400);
    S.burst(firstTry ? 22 : 8);
    let msg = firstTry ? BIG[S.rand(BIG.length)] : "You got it! Mistakes help us learn — that's how brains grow! 💜";
    if (firstTry && streak >= 2) msg += ` <b>${streak} in a row!</b> 🔥`;
    S.say(msg); S.lastCheer = Date.now();
    return msg;
  };
  S.runQuiz = (el, api, items, intro, o = {}) => {
    let qi = 0, level = o.level ?? 1;
    const show = () => {
      const raw = items[qi], q = typeof raw === "function" ? raw(level) : raw;
      let wrong = 0; const qLevel = level;
      el.innerHTML = `
        ${qi === 0 && intro ? intro : ""}
        ${S.progHead("Question", qi, items.length, level)}
        <p class="center">${q.prompt}</p>
        <div class="row">${q.visual || ""}</div>
        ${q.steps ? `<div class="row"><button class="btn ghost chip" id="steps">💡 Show me the steps</button></div>` : ""}
        <div class="row" id="help"></div>
        ${q.input
          ? `<div class="row"><input id="num" class="numin" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Your answer"><button class="btn" id="go">Check ✓</button></div>`
          : `<div class="row" id="opts">${q.options.map((x, i) => `<button class="btn choice" data-i="${i}">${x}</button>`).join("")}</div>`}
        <div class="fb" id="fb"></div>
        <div class="row" id="after"></div>`;
      const showSteps = (title) => { $("#help", el).innerHTML = `<div class="helpbox"><b>${title}</b>${q.steps}</div>`; };
      if (q.steps) {
        $("#steps", el).onclick = () => showSteps("Here's how to solve it:");
        if (level === 0) showSteps("Here's how to solve it:"); // Easy level: steps are open from the start
      }
      const right = () => {
        if (q.steps && !$("#help", el).innerHTML) showSteps("Here's how it works:");
        el.querySelectorAll(".choice").forEach((x) => (x.disabled = true));
        const inp = $("#num", el); if (inp) { inp.disabled = true; $("#go", el).disabled = true; }
        const cur = el.querySelector(".segs i.cur"); if (cur) cur.className = "on";
        S.recordAnswer(wrong === 0, qLevel);
        let m;
        if (wrong === 0) { level = Math.min(2, level + 1); m = S.cheer(true); if (level === 2) { m += " Ready for trickier ones? 😎"; S.say(m); } }
        else m = S.cheer(false);
        $("#fb", el).className = "fb good"; $("#fb", el).innerHTML = m;
        if (qi < items.length - 1) {
          $("#after", el).innerHTML = `<button class="btn" id="nq">Next question</button>`;
          $("#nq").onclick = () => { qi++; show(); };
        } else (o.onDone || api.complete)();
      };
      const bad = () => {
        if (wrong === 0) level = Math.max(0, level - 1);
        wrong++;
        const hm = (q.hint || "Not quite — look again!") + (wrong === 1 ? " I'll make the next ones a little easier. 💪" : "");
        S.say(hm); $("#fb", el).className = "fb bad"; $("#fb", el).innerHTML = "Not yet! " + hm;
        if (q.help) $("#help", el).innerHTML = `<div class="helpbox">${q.help}</div>`;
      };
      if (q.input) {
        const inp = $("#num", el), submit = () => {
          const v = inp.value.trim();
          if (v === "") { $("#fb", el).className = "fb bad"; $("#fb", el).textContent = "Type your answer first!"; return; }
          Number(v) === q.answer ? right() : bad();
        };
        $("#go", el).onclick = submit;
        inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") submit(); });
        setTimeout(() => { try { inp.focus(); } catch (e) {} }, 50);
      } else {
        el.querySelectorAll(".choice").forEach((b) => b.addEventListener("click", () => {
          if (+b.dataset.i === q.answer) { b.classList.add("right"); right(); }
          else { b.classList.add("wrong"); b.disabled = true; bad(); }
        }));
      }
    };
    show();
  };

  /* ---------- guided problems: step-by-step with blocks-style working ----------
     gen(level) => { vert: html, steps: [{prompt, answer, distract:[...], note}] } */
  S.runGuided = (el, api, gen, n, intro, o = {}) => {
    let pi = 0, level = o.level ?? 1;
    const startProblem = () => {
      const P = gen(level); P.lv = level;
      let si = 0, mistakes = 0;
      const done = [];
      const showStep = () => {
        const st = P.steps[si], op = S.opts(String(st.answer), st.distract.map(String), 3);
        el.innerHTML = `${pi === 0 && si === 0 && intro ? intro : ""}
          ${S.progHead("Problem", pi, n, level)}
          <div class="row">${P.vert}</div>
          ${done.length ? `<div class="steps">${done.map((d) => `<div>✔ ${d}</div>`).join("")}</div>` : ""}
          <p class="center"><b>Step ${si + 1} of ${P.steps.length}:</b> ${st.prompt}</p>
          <div class="row" id="opts">${op.list.map((x, i) => `<button class="btn choice" data-i="${i}">${x}</button>`).join("")}</div>
          <div class="fb" id="fb"></div><div class="row" id="after"></div>`;
        el.querySelectorAll(".choice").forEach((b) => b.addEventListener("click", () => {
          if (+b.dataset.i === op.answer) {
            b.classList.add("right"); el.querySelectorAll(".choice").forEach((x) => (x.disabled = true));
            done.push(st.note);
            if (si < P.steps.length - 1) {
              $("#fb", el).className = "fb good"; $("#fb", el).textContent = "Yes! " + st.note;
              $("#after", el).innerHTML = `<button class="btn" id="ns">Next step</button>`;
              $("#ns").onclick = () => { si++; showStep(); };
            } else {
              const cur = el.querySelector(".segs i.cur"); if (cur) cur.className = "on";
              S.recordAnswer(mistakes === 0, P.lv);
              let m;
              if (mistakes === 0) { level = Math.min(2, level + 1); m = S.cheer(true); } else m = S.cheer(false);
              $("#fb", el).className = "fb good"; $("#fb", el).innerHTML = m;
              if (pi < n - 1) { $("#after", el).innerHTML = `<button class="btn" id="np">Next problem</button>`; $("#np").onclick = () => { pi++; startProblem(); }; }
              else (o.onDone || api.complete)();
            }
          } else {
            b.classList.add("wrong"); b.disabled = true;
            if (mistakes === 0) level = Math.max(0, level - 1);
            mistakes++;
            const hm = st.hint || "Think about the blocks. Try again!";
            S.say(hm); $("#fb", el).className = "fb bad"; $("#fb", el).innerHTML = "Not yet! " + hm;
          }
        }));
      };
      showStep();
    };
    startProblem();
  };

  /* ---------- widgets ---------- */
  // Click-to-shade pie or bar. Returns {get(), number()}.
  S.shadeWidget = (host, kind, n, onChange = () => {}, start = []) => {
    let shaded = [...start], numbered = false;
    const draw = () => {
      host.innerHTML = kind === "pie" ? S.pie(n, shaded, { clickable: true }) : S.bar(n, shaded, { clickable: true, numbered });
      host.querySelectorAll("[data-i]").forEach((s) => s.addEventListener("click", () => {
        const i = +s.dataset.i;
        shaded = shaded.includes(i) ? shaded.filter((x) => x !== i) : [...shaded, i];
        draw(); onChange(shaded);
      }));
    };
    draw();
    return { get: () => shaded, number: () => { numbered = true; draw(); } };
  };
  // Generic +/- stepper row. fields: [{key,label,cls}]; limits handled by clamp(values)->values.
  const stepBtn = (f, d) => `<button class="btn choice sm ${Math.abs(d) > 1 ? "wide" : ""}" data-k="${f.key}" data-d="${d}" aria-label="${d < 0 ? "less" : "more"}">${d < 0 ? "−" : "+"}${Math.abs(d) > 1 ? Math.abs(d) : ""}</button>`;
  S.stepper = (host, fields, vals, clamp, onChange, render) => {
    const draw = () => {
      host.innerHTML = `${render ? `<div class="center">${render(vals)}</div>` : ""}
        <div class="row">${fields.map((f) => `
          <div class="stepper center"><div class="label ${f.cls || ""}">${f.label}</div>
            ${(f.steps || [-1, 1]).filter((d) => d < 0).map((d) => stepBtn(f, d)).join("")}
            <b class="sval">${vals[f.key]}</b>
            ${(f.steps || [-1, 1]).filter((d) => d > 0).map((d) => stepBtn(f, d)).join("")}
          </div>`).join("")}</div>`;
      host.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
        const next = clamp({ ...vals, [b.dataset.k]: vals[b.dataset.k] + +b.dataset.d }, b.dataset.k);
        Object.assign(vals, next); draw(); onChange(vals);
      }));
    };
    draw();
    return { get: () => vals, redraw: draw };
  };
  // Block builder: purple (a) + pink (b), at most 10 in all.
  S.blocksBuilder = (host, onChange = () => {}) =>
    S.stepper(host,
      [{ key: "a", label: "Purple blocks", cls: "bot-c" }, { key: "b", label: "Pink blocks", cls: "top-c" }],
      { a: 0, b: 0 },
      (v, k) => { v.a = Math.max(0, v.a); v.b = Math.max(0, v.b); if (v.a + v.b > 10) v[k] -= v.a + v.b - 10; return v; },
      onChange, (v) => `${S.blocks(v.a, v.b)}<p class="center big-eq">${v.a} + ${v.b} = <b>${v.a + v.b}</b></p>`);


  /* ---------- little-explorer helpers ---------- */
  const SEA = ["🐠", "🐟", "🐙", "🦀", "🐬", "🦑", "🐡", "🦞", "🐳", "🐚"];
  S.seaEmoji = () => S.pick(SEA);
  S.emojis = (n, e, o = {}) =>
    `<div class="emo">${Array.from({ length: n }, (_, i) => `<span class="e" data-i="${i}">${e}${o.numbered ? `<small>${i + 1}</small>` : ""}</span>`).join("")}</div>`;
  // Number line 0..max. o: {marker, path:[from,to], hide, clickable, sel}
  S.numLine = (max = 10, o = {}) => {
    let t = "";
    for (let v = 0; v <= max; v++) {
      const inPath = o.path && v > o.path[0] && v <= o.path[1];
      const cls = [o.clickable ? "click" : "", inPath ? "path" : "", o.sel === v ? "sel" : ""].join(" ");
      t += `<div class="tick ${cls}" data-v="${v}"><div class="mk">${o.marker === v ? "💜" : o.path && o.path[1] === v ? "⭐" : ""}</div><div class="ln"></div><div class="dot"></div><div class="num">${o.hide === v ? "?" : v}</div></div>`;
    }
    return `<div class="nl">${t}</div>`;
  };
  S.countBuilder = (host, e, onChange = () => {}) => {
    let n = 0;
    const draw = () => {
      host.innerHTML = `<div class="center">${S.emojis(n, e)}<div class="row"><button class="btn choice sm" id="cm">−</button><b class="sval big-eq">${n}</b><button class="btn choice sm" id="cp">+</button></div></div>`;
      host.querySelector("#cm").onclick = () => { n = Math.max(0, n - 1); draw(); onChange(n); };
      host.querySelector("#cp").onclick = () => { n = Math.min(10, n + 1); draw(); onChange(n); };
    };
    draw();
    return { get: () => n };
  };
  S.lineBuilder = (host, max = 10) => {
    let sel = -1;
    const draw = () => {
      host.innerHTML = S.numLine(max, { clickable: true, sel });
      host.querySelectorAll(".tick").forEach((t) => t.addEventListener("click", () => { sel = +t.dataset.v; draw(); }));
    };
    draw();
    return { get: () => sel };
  };
  S.emojiAdder = (host, ea, eb, onChange = () => {}) =>
    S.stepper(host, [{ key: "a", label: `${ea} first group`, cls: "bot-c" }, { key: "b", label: `${eb} second group`, cls: "top-c" }],
      { a: 0, b: 0 },
      (v, k) => { v.a = Math.max(0, v.a); v.b = Math.max(0, v.b); if (v.a + v.b > 10) v[k] -= v.a + v.b - 10; return v; },
      onChange, (v) => `<div class="emogroups">${S.emojis(v.a, ea)}<b class="plus">+</b>${S.emojis(v.b, eb)}</div><p class="center big-eq">${v.a} + ${v.b} = <b>${v.a + v.b}</b></p>`);


  /* ---------- number-adventure helpers ---------- */
  S.baseTen = (h, t, o, opt = {}) => {
    const rep_ = (n, cls) => Array.from({ length: n }, () => `<i class="${cls}"></i>`).join("");
    const col = (n, cls, name) => `<div class="btc"><div class="btg ${cls}s">${rep_(n, cls)}</div><small>${n} ${name}</small></div>`;
    return `<div class="bt ${opt.cls || ""}">${opt.hundreds === false ? "" : col(h, "b100", "hundred" + (h === 1 ? "" : "s"))}${col(t, "b10", "ten" + (t === 1 ? "" : "s"))}${col(o, "b1", "one" + (o === 1 ? "" : "s"))}</div>`;
  };
  S.digits = (n) => ({ h: Math.floor(n / 100), t: Math.floor(n / 10) % 10, o: n % 10 });
  S.baseTenOf = (n, opt = {}) => { const d = S.digits(n); return S.baseTen(d.h, d.t, d.o, opt); };
  S.vert = (a, b, op, ans = "?") => `<div class="vert"><div class="vr">${a}</div><div class="vr"><span class="vop">${op}</span>${b}</div><div class="vline"></div><div class="vr vans">${ans}</div></div>`;
  S.placeBuilder = (host, onChange = () => {}) => {
    const st = S.stepper(host,
      [{ key: "h", label: "Hundreds", cls: "bot-c" }, { key: "t", label: "Tens", cls: "top-c" }, { key: "o", label: "Ones", cls: "bot-c" }],
      { h: 0, t: 0, o: 0 }, (v) => { for (const k of ["h", "t", "o"]) v[k] = Math.max(0, Math.min(9, v[k])); return v; }, onChange,
      (v) => `${S.baseTen(v.h, v.t, v.o)}<p class="big-eq center">${v.h * 100 + v.t * 10 + v.o}</p>`);
    return { get: () => { const v = st.get(); return v.h * 100 + v.t * 10 + v.o; } };
  };
  // Question-generator registry so Revision lessons can reuse them. S.reg(track, lessonId, ...fns)
  S.gens = [];
  S.reg = (track, lesson, ...fns) => fns.forEach((fn) => S.gens.push({ track, lesson, fn }));
  S.doneCount = (id) => doneOf(id).length;

  /* ---------- build tasks (colour a pie/bar, or build with blocks) ----------
     task: {prompt, kind:'pie'|'bar'|'blocks', n, target, a, b, ref}  — items may be functions of level. */
  S.runBuild = (el, api, items, intro, o = {}) => {
    let ti = 0, level = o.level ?? 1;
    const show = () => {
      const raw = items[ti], t = typeof raw === "function" ? raw(level) : raw;
      let wrong = 0, widget; const tLevel = level;
      el.innerHTML = `
        ${ti === 0 && intro ? intro : ""}
        ${S.progHead("Task", ti, items.length, level)}
        <p class="center">${t.prompt}</p>
        ${t.ref ? `<div class="stack">${t.ref}</div>` : ""}
        <div id="host" class="row"></div>
        <div id="msg" class="fb"></div>
        <div class="row"><button class="btn" id="chk">Check ✓</button></div>`;
      const host = $("#host", el);
      const two = t.kind === "blocks" || t.kind === "emojisum", single = t.kind === "count" || t.kind === "line" || t.kind === "place";
      if (t.kind === "blocks") widget = S.blocksBuilder(host);
      else if (t.kind === "emojisum") widget = S.emojiAdder(host, t.ea, t.eb);
      else if (t.kind === "count") widget = S.countBuilder(host, t.e);
      else if (t.kind === "place") widget = S.placeBuilder(host);
      else if (t.kind === "line") widget = S.lineBuilder(host, t.max || 10);
      else widget = S.shadeWidget(host, t.kind, t.n);
      const state = () => (two || single ? widget.get() : widget.get().length);
      $("#chk", el).onclick = () => {
        const v = state();
        const ok = two ? v.a === t.a && v.b === t.b : v === t.target;
        if (ok) {
          $("#chk", el).disabled = true;
          { const cur = el.querySelector(".segs i.cur"); if (cur) cur.className = "on"; }
          S.recordAnswer(wrong === 0, tLevel);
          let m;
          if (wrong === 0) { level = Math.min(2, level + 1); m = S.cheer(true); } else m = S.cheer(false);
          $("#msg", el).className = "fb good"; $("#msg", el).innerHTML = m;
          if (ti < items.length - 1) { $("#msg", el).insertAdjacentHTML("afterend", `<div class="row"><button class="btn" id="nt">Next task</button></div>`); $("#nt").onclick = () => { ti++; show(); }; }
          else (o.onDone || api.complete)();
        } else {
          if (wrong === 0) level = Math.max(0, level - 1);
          wrong++;
          let msg;
          if (t.kind === "blocks") msg = `You have ${v.a} purple + ${v.b} pink. We need ${t.a} purple and ${t.b} pink.`;
          else if (t.kind === "emojisum") msg = `You have ${v.a} + ${v.b}. We need ${t.a} in the first group and ${t.b} in the second.`;
          else if (t.kind === "count") msg = v < t.target ? `You have ${v}. Add ${t.target - v} more!` : `You have ${v}. Take away ${v - t.target}!`;
          else if (t.kind === "place") msg = `You built ${v}. We need ${t.target}: ${Math.floor(t.target / 100)} hundreds, ${Math.floor(t.target / 10) % 10} tens, ${t.target % 10} ones.`;
          else if (t.kind === "line") msg = v < 0 ? "Tap a number on the line first!" : `You tapped ${v}. Look for ${t.target}.`;
          else if (v < t.target) msg = `You've coloured ${v}. We need ${t.target} — colour ${t.target - v} more!`;
          else msg = `You've coloured ${v}, but we need ${t.target}. Tap ${v - t.target} to un-colour!`;
          if (wrong >= 2 && t.kind === "bar") { widget.number(); msg += " I numbered the pieces to help you count."; }
          if (wrong >= 2 && t.kind === "pie") msg += ` (Count: ${t.target} slice${t.target > 1 ? "s" : ""} out of ${t.n}.)`;
          $("#msg", el).className = "fb bad"; $("#msg", el).textContent = "Not yet! " + msg;
          S.say(wrong === 1 ? "Almost! Check the message below. I'll make the next one a bit easier. 💪" : "You can do it! Take your time. 💜");
        }
      };
    };
    show();
  };

  /* ---------- celebration ---------- */
  S.celebrate = (el, lesson, text) => {
    S.say(`YOU DID IT! 🎉 ${lesson.title} complete! I'm so proud of you! You unlocked a game! 🎮`);
    const idx = S.lessons.indexOf(lesson), next = S.lessons.slice(idx + 1).find((l) => trackOf(l) === trackOf(lesson));
    const box = document.createElement("div");
    box.className = "center";
    box.innerHTML = `<div class="stars">⭐⭐⭐</div><h1>${lesson.title} complete!</h1>
      <p>${text || `You earned the <b>${lesson.badge || "Explorer"}</b> badge 🏅`}</p>
      <div class="row"><a class="btn ghost" href="#/t/${trackOf(lesson)}">🏠 All lessons</a>
      ${S.games.length ? `<a class="btn" href="#/play/${S.nextGameId()}">🎮 Play a game!</a>` : ""}
      ${next ? `<a class="btn" href="#/${next.id}/1">Next: ${next.title} →</a>` : ""}
      ${trackOf(lesson) === "fractions" && lesson.id !== "lab" ? `<a class="btn ghost" href="#/lab/1">🧪 Play in the Lab</a>` : ""}</div>`;
    el.appendChild(box);
    for (let i = 0; i < 40; i++) {
      const s = document.createElement("span");
      s.textContent = ["⭐", "💜", "🫧", "🎉"][i % 4];
      s.style.cssText = `position:fixed;left:${Math.random() * 100}vw;bottom:-30px;font-size:${18 + Math.random() * 22}px;transition:transform ${2 + Math.random() * 2}s ease-out,opacity 3s;pointer-events:none`;
      document.body.appendChild(s);
      requestAnimationFrame(() => { s.style.transform = `translateY(-${60 + Math.random() * 50}vh)`; s.style.opacity = 0; });
      setTimeout(() => s.remove(), 4500);
    }
  };

  /* ---------- state + routing ---------- */
  let state = { done: {}, tally: {} };
  try { const s = JSON.parse(localStorage.getItem(STORE)); if (s && s.done) state = s; } catch (e) {}
  state.tally = state.tally || {}; state.wb = state.wb || {};
  if (!state.done.fractions) { // migrate v1 progress
    try { const old = JSON.parse(localStorage.getItem("shelly-fractions-v1")); if (old && old.done) state.done.fractions = old.done; } catch (e) {}
  }
  const saveLocal = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} };
  const save = () => { saveLocal(); S.onChange(); };
  S.onChange = () => { try { S.sync && S.sync.touch(); } catch (e) {} }; // tells sync.js something changed

  // One answered question: counts toward the progress worksheet.
  S.recordAnswer = (firstTry, level) => {
    const id = cur.lesson && cur.lesson.id; if (!id) return;
    const t = state.tally[id] || { asked: 0, first: 0, level: 0, last: null };
    t.asked++; if (firstTry) t.first++; t.level = level; t.last = new Date().toISOString();
    state.tally[id] = t; state.last = t.last; save();
  };

  /* ---- snapshot / merge, used by sync.js ---- */
  const bestKeys = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("shelly-best-")) o[k.slice(12)] = +localStorage.getItem(k); } } catch (e) {} return o; };
  const betterOf = (key, a, b) => (key.startsWith("memory") ? ((a && b) ? Math.min(a, b) : (a || b)) : Math.max(a, b)); // memory = fewer moves is better
  S.wb = { // saved answers and scores for the Weekly Workbooks (synced like everything else)
    get: (id) => state.wb[id] || null,
    set: (id, rec) => { rec.upd = new Date().toISOString(); state.wb[id] = rec; save(); },
  };
  S.snapshot = () => ({ v: 1, done: state.done, tally: state.tally, wb: state.wb, last: state.last || null, best: bestKeys(), play: ledger() });
  S.merge = (r) => {
    if (!r || typeof r !== "object") return;
    for (const [id, pages] of Object.entries(r.done || {})) {
      const mine = new Set(state.done[id] || []); (Array.isArray(pages) ? pages : []).forEach((p) => mine.add(p));
      state.done[id] = [...mine].sort((a, b) => a - b);
    }
    for (const [id, t] of Object.entries(r.tally || {})) { const m = state.tally[id]; if (!m || (t.asked || 0) > (m.asked || 0)) state.tally[id] = t; }
    for (const [id, w] of Object.entries(r.wb || {})) { // newest edit wins; best score and tries never go down
      const m = state.wb[id];
      if (!m) { state.wb[id] = w; continue; }
      const best = Math.max(m.best || 0, w.best || 0), tries = Math.max(m.tries || 0, w.tries || 0);
      if ((w.upd || "") > (m.upd || "")) state.wb[id] = w;
      state.wb[id].best = best; state.wb[id].tries = tries;
    }
    if (r.last && (!state.last || r.last > state.last)) state.last = r.last;
    try {
      for (const [k, v] of Object.entries(r.best || {})) { const mine = +localStorage.getItem("shelly-best-" + k) || 0, b = betterOf(k, mine, +v || 0); if (b !== mine) localStorage.setItem("shelly-best-" + k, String(b)); }
      const l = ledger(), idx = new Map(l.map((s) => [s.g + "|" + s.b, s]));
      (r.play || []).forEach((s) => {
        if (!s || typeof s.b !== "number" || Date.now() - (s.b + 1) * 60000 >= PLAY_WINDOW) return;
        const m = idx.get(s.g + "|" + s.b);
        if (m) m.ms = Math.max(m.ms, s.ms); else { const n = { g: s.g, b: s.b, ms: s.ms }; l.push(n); idx.set(s.g + "|" + s.b, n); }
      });
      localStorage.setItem(PLAY_KEY, JSON.stringify(l));
    } catch (e) {}
    saveLocal();
  };
  const doneOf = (id) => state.done[id] || [];
  const isDone = (id, p) => doneOf(id).includes(p);

  const nav = (path) => { if (location.hash !== "#/" + path) location.hash = "/" + path; else route(); };

  function renderDots() {
    const L = cur.lesson;
    $("#dots").innerHTML = L.pages.map((_, i) => {
      const p = i + 1;
      return `<button class="${isDone(L.id, p) ? "done" : ""} ${p === cur.page ? "current" : ""}" data-p="${p}" aria-label="Page ${p}"></button>`;
    }).join("");
    $("#dots").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      const p = +b.dataset.p;
      if (p <= cur.page || isDone(L.id, p) || isDone(L.id, p - 1)) nav(`${L.id}/${p}`);
    }));
  }
  function updateNav() {
    const L = cur.lesson, last = cur.page === L.pages.length;
    $("#counter").textContent = `Page ${cur.page} of ${L.pages.length}`;
    $("#next").textContent = last ? "🏠 Lessons" : "Next →";
    $("#next").disabled = !isDone(L.id, cur.page);
    renderDots();
  }

  S.enterMenu = (little) => enterMenu(little);
  function enterMenu(little) {
    cur = { lesson: null, page: 1 };
    document.body.classList.add("home");
    document.body.classList.toggle("little", !!little); document.body.classList.remove("wb");
    try { speechSynthesis.cancel(); } catch (e) {}
    $("#dots").innerHTML = "";
    window.scrollTo(0, 0);
  }
  const trackProgress = (id) => {
    const ls = S.lessons.filter((l) => TRACKS[id].sets.some((s) => s.group === l.group));
    const total = ls.reduce((a, l) => a + l.pages.length, 0), done = ls.reduce((a, l) => a + doneOf(l.id).length, 0);
    return { total, done };
  };

  // Weekly Workbooks get their own section on the first screen (not a book): one tile per day.
  function workbookSection() {
    const wbs = S.lessons.filter((l) => l.group === "wb");
    if (!wbs.length) return "";
    const done = wbs.filter((l) => doneOf(l.id).length >= l.pages.length).length;
    return `<div class="wbsec"><h1>📓 Weekly Workbooks</h1>
      <p class="center label">One workbook a day · 50 questions this week · <b>${done} of ${wbs.length} done</b></p>
      <div class="wbrow">${wbs.map((l, i) => {
        const fin = doneOf(l.id).length >= l.pages.length;
        return `<a class="wbtile ${fin ? "done" : ""}" href="#/${l.id}/1"><span class="wbday">Day ${l.day || i + 1}</span><span class="wbemoji">${l.emoji}</span><b>${l.short || l.title}</b><small>${l.status ? l.status() : ""}</small></a>`;
      }).join("")}</div></div>`;
  }

  function home() {
    enterMenu(false);
    const hello = S.sync && S.sync.takeHello && S.sync.takeHello();
    S.say(hello || (S.sync && S.sync.greeting && S.sync.greeting()) || "Hi! I'm Jelly the jellyfish! 💜 Which book shall we open today?");
    if (hello && soundOn) S.speak(hello, true); // the sign-in tap lets the browser speak
    $("#page").innerHTML = `${S.sync ? S.sync.cardHtml() : ""}<h1>Pick a book 📚</h1>
      <div class="tracks">${Object.entries(TRACKS).map(([id, T]) => {
        const { total, done } = trackProgress(id);
        return `<a class="tcard" href="#/t/${id}"><div class="temoji">${T.emoji}</div>
          <div class="lbody"><b>${T.title}</b><span>${T.blurb}</span>
          <div class="meter"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div>
          <small>${done ? `${done} of ${total} pages done` : "Start here"}</small></div></a>`;
      }).join("")}</div>
      ${workbookSection()}
      <h2 class="setname">🎮 Game Corner</h2>
      ${lessonsDone() > 0
        ? `<div class="gamerow">${S.games.map((g) => `<a class="gcard" href="#/play/${g.id}"><span>${g.emoji}</span><b>${g.title}</b>
            <small>${gameLeft(g.id) > 0 ? `⏱ ${fmt(gameLeft(g.id))} left this hour` : `⏳ back in ~${Math.ceil(waitMs(g.id) / 60000)} min`}</small></a>`).join("")}</div>`
        : `<p class="center label">🔒 Finish a whole lesson to unlock games!</p>`}
      <details class="settings"><summary>⚙️ Settings</summary>
        <div class="voicebox center"><label for="vsel" class="label">🔊 Jelly's voice:</label> <select id="vsel"></select> <button class="btn ghost chip" id="vtest">▶ Test</button></div>
        <p class="center"><button class="btn ghost chip" id="rst">↺ Start from the beginning</button></p></details>`;
    if (S.sync) S.sync.bindCard($("#page"));
    const fillVoices = () => {
      const sel = $("#vsel"); if (!sel) return;
      const vs = S.voices(), cur_ = S.currentVoice();
      sel.innerHTML = vs.length ? vs.map((v) => `<option value="${v.name}" ${cur_ && v.name === cur_.name ? "selected" : ""}>${v.name} (${v.lang})</option>`).join("") : `<option>Default voice</option>`;
    };
    fillVoices();
    try { speechSynthesis.onvoiceschanged = fillVoices; } catch (e) {}
    $("#vsel").onchange = (ev) => { try { localStorage.setItem("shelly-voice", ev.target.value); } catch (e) {} S.speak("Hi! I'm Jelly. Let's count together: one, two, three!", true); };
    $("#vtest").onclick = () => S.speak("Hi! I'm Jelly. Let's count together: one, two, three!", true);
    $("#rst").onclick = () => { if (confirm("Clear all progress and start from the very first page?")) { S.reset(); home(); } };
  }

  function playPage(id) {
    const G = S.games.find((g) => g.id === id);
    if (!G) return home();
    enterMenu(false);
    const nolimit = /nolimit/.test(location.hash); // testing only: #/play/dash?nolimit
    const timeUp = () => {
      const m = Math.max(1, Math.ceil(waitMs(id) / 60000)), alt = other && gameLeft(other.id) > 0;
      return `<div class="timeup center"><div class="stars">🌙</div><h1>${G.title} time is up for now!</h1>
        <p>You can play ${G.title} again in about <b>${m} minute${m === 1 ? "" : "s"}</b>. ${alt ? `But you still have time for <b>${other.title}</b>!` : "Let's learn something fun!"}</p>
        <p>${alt ? `<a class="btn" href="#/play/${other.id}">${other.emoji} Play ${other.title}</a> ` : ""}<a class="btn ghost" href="#/">📚 Back to books</a></p></div>`;
    };
    const other = S.games.find((g) => g.id !== id);
    const otherOk = other && gameLeft(other.id) > 0;
    if (!nolimit && gameLeft(id) <= 0) {
      S.say(otherOk ? `That's all the ${G.title} time for now! You can still play ${other.title}! 💜` : "That's all the game time for now! Let's do some learning, then play again later. 💜");
      $("#page").innerHTML = `<p><a class="backlink" href="#/">← All books</a></p>${timeUp()}`;
      return;
    }
    S.say("Game time! You earned it! 🎉");
    $("#page").innerHTML = `<p><a class="backlink" href="#/">← All books</a></p><h1>${G.emoji} ${G.title}</h1><p class="center">${G.desc}</p>
      <div class="gtime" id="gt"></div><div id="game"></div>
      ${other ? `<p class="center"><a class="btn ghost" href="#/play/${other.id}${nolimit ? "?nolimit" : ""}">${other.emoji} Try ${other.title}</a></p>` : ""}`;
    const gt = $("#gt"), gameEl = $("#game");
    G.start(gameEl);
    let last = Date.now(), warned = false;
    const paint = () => { const left = gameLeft(id); gt.innerHTML = nolimit ? "⏱ Testing mode: no limit" : `⏱ ${G.title} time left this hour: <b>${fmt(left)}</b>`; gt.classList.toggle("low", !nolimit && left <= 60000); };
    paint();
    const iv = setInterval(() => {
      if (!document.body.contains(gt)) { clearInterval(iv); return; }
      const now = Date.now(), el_ = Math.min(now - last, 2000); last = now;
      if (document.hidden) return;
      if (nolimit) return;
      addPlay(id, el_);
      const left = gameLeft(id); paint();
      if (left <= 30000 && !warned) { warned = true; S.say("30 seconds of game time left! ⏳"); }
      if (left <= 0) {
        clearInterval(iv); try { S.sfx && S.sfx.stopBg(); } catch (e) {}
        const box = document.createElement("div"); box.id = "game"; box.innerHTML = timeUp();
        gameEl.replaceWith(box); gt.remove(); S.say(`Time's up for ${G.title}! Great playing! 💜`);
      }
    }, 1000);
  }

  function trackPage(id) {
    const T = TRACKS[id];
    if (!T) return home();
    enterMenu(id === "little");
    S.say(T.say);
    let firstOpen = true;
    const card = (L, i) => {
      const d = doneOf(L.id).length, n = L.pages.length, isNext = firstOpen && d < n;
      if (isNext) firstOpen = false;
      return `<a class="lcard ${isNext ? "next" : ""}" href="#/${L.id}/${Math.min(n, d + 1) || 1}">
        <div class="lemoji">${L.emoji}</div>
        <div class="lbody"><b>${i + 1}. ${L.title}</b><span>${L.blurb}</span>
          <div class="meter"><i style="width:${(d / n) * 100}%"></i></div>
          <small>${L.status ? L.status(d >= n, isNext) : d >= n ? "✅ Done — play again" : d ? `${d} of ${n} pages — keep going` : isNext ? "👉 Start here" : `${n} page${n > 1 ? "s" : ""}`}</small></div></a>`;
    };
    $("#page").innerHTML = `<p><a class="backlink" href="#/">← All books</a></p><h1>${T.emoji} ${T.title}</h1>` +
      T.sets.map((s) => {
        const ls = S.lessons.filter((l) => l.group === s.group);
        return ls.length ? `${s.title ? `<h2 class="setname">${s.title}</h2>` : ""}<div class="lessons">${ls.map(card).join("")}</div>` : "";
      }).join("");
  }

  function route() {
    try { S.sfx && S.sfx.stopBg(); } catch (e) {}
    if (location.hash === "#/reset") { S.reset(); location.replace(location.pathname + location.search + "#/"); return; }
    // Front door: until someone has signed in (or chosen to play without saving) every address leads to sign-in.
    if (S.sync && S.sync.needsSignin() && !location.hash.startsWith("#/signin")) { location.replace(location.pathname + location.search + "#/signin"); return; }
    if (location.hash.startsWith("#/signin")) return S.sync ? S.sync.signinPage() : home();
    const gm = location.hash.match(/^#\/play\/([a-z0-9]+)/);
    if (gm) return playPage(gm[1]);
    const tm = location.hash.match(/^#\/t\/([a-z]+)/);
    if (tm) return trackPage(tm[1]);
    const m = location.hash.match(/^#\/([a-z0-9]+)\/(\d+)/);
    const L = m && S.lessons.find((l) => l.id === m[1]);
    if (!L) return home();
    let p = Math.max(1, Math.min(L.pages.length, +m[2]));
    if (p > 1 && !isDone(L.id, p) && !isDone(L.id, p - 1)) p = Math.max(1, ...doneOf(L.id).map((x) => x + 1).filter((x) => x <= p), 1);
    cur = { lesson: L, page: p };
    document.body.classList.remove("home");
    document.body.classList.toggle("little", L.group === "little");
    const el = $("#page");
    el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
    el.innerHTML = "";
    const api = {
      lesson: L,
      complete: (opt = {}) => {
        if (!isDone(L.id, p)) { (state.done[L.id] = doneOf(L.id)).push(p); save(); }
        updateNav();
        if (opt.silent || p === L.pages.length || el.querySelector(".donebar")) return; // last pages show the big celebration instead
        const quick = !loading, cheered = Date.now() - (S.lastCheer || 0) < 1500;
        if (quick && !cheered) {
          const t = document.createElement("div"); t.className = "pop"; t.textContent = "Page complete! 🎉";
          document.body.appendChild(t); setTimeout(() => t.remove(), 1400); S.burst(20); S.hop();
        }
        const bar = document.createElement("div");
        bar.className = "donebar";
        bar.innerHTML = quick ? `<div class="stars">✅</div><b>Page complete!</b> <button class="btn" id="dn">Next page →</button>` : `<button class="btn" id="dn">Next page →</button>`;
        el.appendChild(bar);
        bar.querySelector("#dn").onclick = () => nav(`${L.id}/${p + 1}`);
        if (quick) setTimeout(() => bar.scrollIntoView({ behavior: "smooth", block: "center" }), 350);
      },
    };
    let loading = true;
    document.body.classList.toggle("wb", L.kind === "workbook");
    L.pages[p - 1](el, api);
    loading = false;
    S.initProg(el);
    updateNav();
    window.scrollTo(0, 0);
  }

  // Remove everything stored on this device for the child (settings like voice/sound stay).
  S.wipeLocal = () => {
    try {
      localStorage.removeItem(STORE); localStorage.removeItem("shelly-fractions-v1"); localStorage.removeItem(PLAY_KEY); localStorage.removeItem("shelly-play-v1");
      Object.keys(bestKeys()).forEach((k) => localStorage.removeItem("shelly-best-" + k));
    } catch (e) {}
    state = { done: {}, tally: {}, wb: {} };
  };
  S.reset = () => { // clears this device only; a signed-in child's saved row on the server is NOT touched
    S.wipeLocal();
    try { S.sync && S.sync.signOut(true); } catch (e) {}
  };
  S.refresh = () => route();

  S.start = () => {
    S.lessons.sort((a, b) => a.order - b.order);
    $("#mascot").innerHTML = MASCOT;
    const bubbles = $(".bubbles");
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("span"), size = 8 + Math.random() * 22;
      s.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-duration:${10 + Math.random() * 14}s;animation-delay:-${Math.random() * 20}s`;
      bubbles.appendChild(s);
    }
    $("#back").onclick = () => (cur.page > 1 ? nav(`${cur.lesson.id}/${cur.page - 1}`) : nav("t/" + trackOf(cur.lesson)));
    $("#next").onclick = () => (cur.page < cur.lesson.pages.length ? nav(`${cur.lesson.id}/${cur.page + 1}`) : nav("t/" + trackOf(cur.lesson)));
    const snd = $("#snd");
    const paint = () => { snd.textContent = soundOn ? "🔊 Read aloud: on" : "🔇 Read aloud: off"; };
    paint();
    snd.onclick = () => { soundOn = !soundOn; try { localStorage.setItem("shelly-sound", soundOn ? "on" : "off"); speechSynthesis.cancel(); } catch (e) {} paint(); if (soundOn && cur.lesson) S.speak($("#bubble").innerHTML); };
    window.addEventListener("hashchange", route);
    route();
  };
})();
