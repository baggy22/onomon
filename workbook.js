/* Weekly Workbooks: 5 workbooks x 10 questions (one a day). The main part is just the questions;
   after pressing Check, each question can show how it works with pies, bars and blocks. */
(() => {
  const S = Shelly, { frac, fracColored, pie, bar, barAB, barRow, range, lcm } = S;

  /* ---------- seeded random: the same 10 questions every time, on every device ---------- */
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const makeR = (seed) => {
    const f = mulberry(seed);
    return {
      int: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)),
      pick: (a) => a[Math.floor(f() * a.length)],
      shuffle: (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    };
  };

  /* ---------- little html helpers for the "show me how" boxes ---------- */
  const stack = (...rows) => `<div class="stack">${rows.join("")}</div>`;
  const fb = (n, d) => barRow(frac(n, d), bar(d, range(n)));
  const conv = (A, C, L) => stack(barRow(frac(A, L), bar(L, range(A))), barRow(frac(C, L), bar(L, range(C))));
  const eqBars = (a, b, m) => stack(fb(a, b), fb(a * m, b * m));
  const sideBySide = (items) => `<div class="row">${items.join("")}</div>`;
  const choice = (R, prompt, visual, right, wrongs, how) => {
    const opts = R.shuffle([{ h: right, ok: true }, ...wrongs.map((h) => ({ h, ok: false }))]);
    return { type: "choice", prompt, visual, options: opts.map((o) => o.h), ans: opts.findIndex((o) => o.ok), how };
  };
  const howAdd = (a, b, c, d) => {
    const L = lcm(b, d), A = (a * L) / b, C = (c * L) / d, same = b === d, sum = A + C;
    return `<p>${frac(a, b, "sm")} + ${frac(c, d, "sm")}</p>` +
      (same
        ? `<div class="row"><div class="center">${pie(L, range(A), { small: true })}<p>${frac(A, L, "sm")}</p></div><b style="font-size:2rem">+</b><div class="center">${pie(L, range(C), { small: true })}<p>${frac(C, L, "sm")}</p></div><b style="font-size:2rem">=</b><div class="center">${pie(L, range(Math.min(sum, L)), { small: true })}<p>${frac(sum, L, "sm")}</p></div></div><p>The pieces are the same size, so just count them: ${A} + ${C} = <b>${sum}</b> pieces. The bottom stays <b>${L}</b>.</p>`
        : `<p><b>1.</b> The pieces are different sizes:</p>${stack(fb(a, b), fb(c, d))}<p><b>2.</b> Cut both into <b>${L}ths</b> so the pieces match: ${frac(a, b, "sm")} = ${frac(A, L, "sm")} and ${frac(c, d, "sm")} = ${frac(C, L, "sm")}</p>${conv(A, C, L)}<p><b>3.</b> Now add the tops and keep the bottom:</p>${stack(barRow("", barAB(L, A, C)))}`) +
      `<p class="center big-eq">${frac(A, L)} + ${frac(C, L)} = ${frac(sum, L)}${sum === L ? " = 1 whole" : ""}</p>`;
  };

  /* ---------- question makers (one per kind of question) ---------- */
  const EQ = [[1, 2, 2], [1, 2, 4], [1, 3, 2], [2, 3, 2], [1, 4, 2], [3, 4, 2], [1, 5, 2], [2, 5, 2], [1, 2, 3], [1, 2, 5], [2, 3, 3], [3, 5, 2]];
  const MULT = [[1, 2, 1, 4], [1, 4, 1, 2], [1, 3, 1, 6], [1, 2, 1, 6], [1, 4, 1, 8], [2, 5, 1, 10], [1, 5, 3, 10], [1, 2, 3, 10], [3, 4, 1, 8]];
  const UNLIKE = [[1, 2, 1, 3], [1, 2, 1, 5], [1, 2, 2, 5], [1, 3, 1, 2], [1, 5, 1, 2], [2, 5, 1, 2]];
  const fracAns = (n, d) => ({ n, d });

  const G = {
    shadePie(R) {
      const n = R.pick([3, 4, 5, 6, 8]), k = R.int(1, n - 1);
      return { type: "frac", exact: true, prompt: "Write the fraction that is <b>coloured</b>.", visual: pie(n, range(k)), ans: fracAns(k, n),
        how: `<div class="row">${pie(n, range(k), { small: true })}</div><p>The pie is cut into <b class="bot-c">${n}</b> equal slices (the bottom number). <b class="top-c">${k}</b> of them are coloured (the top number).</p><p class="center">${fracColored(k, n, "mid")}</p>` };
    },
    shadeBar(R) {
      const n = R.pick([4, 5, 6, 8, 10]), k = R.int(1, n - 1);
      return { type: "frac", exact: true, prompt: "Write the fraction that is <b>coloured</b>.", visual: `<div class="stack">${bar(n, range(k))}</div>`, ans: fracAns(k, n),
        how: `<div class="stack">${bar(n, range(k))}</div><p>The bar has <b class="bot-c">${n}</b> equal parts (bottom). <b class="top-c">${k}</b> are coloured (top).</p><p class="center">${fracColored(k, n, "mid")}</p>` };
    },
    fish(R) {
      const t = R.int(5, 9), o = R.int(1, t - 1), row = `<div class="fish">${"🐠".repeat(o)}${"🐟".repeat(t - o)}</div>`;
      return { type: "frac", exact: true, prompt: "What fraction of the fish are <b>orange</b> (🐠)?", visual: row, ans: fracAns(o, t),
        how: `${row}<p>There are <b class="bot-c">${t}</b> fish altogether (bottom) and <b class="top-c">${o}</b> are orange (top).</p><p class="center">${fracColored(o, t, "mid")}</p>` };
    },
    denom(R) {
      const d = R.int(3, 10), n = R.int(1, d - 1);
      return { type: "num", prompt: `In the fraction ${frac(n, d)}, what is the <b>denominator</b>? (the bottom number)`, ans: d,
        how: `<p class="center">${fracColored(n, d)}</p><div class="row">${pie(d, range(n), { small: true })}</div><p>The <b class="bot-c">bottom</b> number is the denominator: <b>${d}</b>. It says how many equal parts the whole is cut into.</p>` };
    },
    numer(R) {
      const d = R.int(3, 10), n = R.int(1, d - 1);
      return { type: "num", prompt: `In the fraction ${frac(n, d)}, what is the <b>numerator</b>? (the top number)`, ans: n,
        how: `<p class="center">${fracColored(n, d)}</p><div class="row">${pie(d, range(n), { small: true })}</div><p>The <b class="top-c">top</b> number is the numerator: <b>${n}</b>. It says how many of the parts we have.</p>` };
    },
    shadeIt(R) {
      const n = R.pick([4, 5, 6, 8]), k = R.int(1, n - 1);
      return { type: "shade", n, k, prompt: `Colour in ${frac(k, n)} of the pie. (Tap the slices.)`,
        how: `<div class="row">${pie(n, range(k), { small: true })}</div><p>${frac(k, n, "sm")} means ${k} out of ${n} equal slices. So colour <b>${k}</b> of the <b>${n}</b> slices.</p>` };
    },
    cmpSame(R) {
      const [a, b] = R.shuffle([2, 3, 4, 5, 6, 8]).slice(0, 2), bigger = a < b ? a : b, smaller = a < b ? b : a;
      return choice(R, "Which fraction is <b>bigger</b>?", sideBySide([a, b].map((x) => `<div class="center">${pie(x, [0], { small: true })}</div>`)), frac(1, bigger), [frac(1, smaller)],
        `${sideBySide([a, b].map((x) => `<div class="center">${pie(x, [0], { small: true })}<p>${frac(1, x, "sm")}</p></div>`))}<p>The bigger the bottom number, the smaller each piece. So ${frac(1, bigger, "sm")} is bigger.</p>`);
    },
    cmpBottom(R) {
      const d = R.pick([6, 8, 10]), [k1, k2] = R.shuffle(range(d - 1).map((x) => x + 1)).slice(0, 2), big = Math.max(k1, k2), small = Math.min(k1, k2);
      return choice(R, "Which fraction is <b>bigger</b>?", stack(fb(k1, d), fb(k2, d)), frac(big, d), [frac(small, d)],
        `${stack(fb(k1, d), fb(k2, d))}<p>The pieces are the same size, so the one with more pieces coloured is bigger: ${frac(big, d, "sm")}.</p>`);
    },
    cmpUnlike(R) {
      const [a, b, c, d] = R.pick([[1, 2, 3, 8], [3, 4, 5, 8], [2, 3, 1, 2], [2, 5, 1, 2], [1, 2, 2, 5]]), L = lcm(b, d), A = (a * L) / b, C = (c * L) / d, bigFirst = A > C;
      return choice(R, "Which fraction is <b>bigger</b>?", stack(fb(a, b), fb(c, d)), bigFirst ? frac(a, b) : frac(c, d), [bigFirst ? frac(c, d) : frac(a, b)],
        `${conv(A, C, L)}<p>Write both with the same bottom (${L}): ${frac(a, b, "sm")} = ${frac(A, L, "sm")} and ${frac(c, d, "sm")} = ${frac(C, L, "sm")}. ${Math.max(A, C)} is more than ${Math.min(A, C)}, so ${bigFirst ? frac(a, b, "sm") : frac(c, d, "sm")} is bigger.</p>`);
    },
    eqFill(R) {
      const [a, b, m] = R.pick(EQ);
      return { type: "num", prompt: `${frac(a, b)} = ${frac("?", b * m)} &nbsp; What number goes in the ? spot`, ans: a * m,
        how: `${eqBars(a, b, m)}<p>Cut every piece into ${m}: the bottom goes ${b} × ${m} = ${b * m}, and the top goes ${a} × ${m} = <b>${a * m}</b>.</p>` };
    },
    rewrite(R) {
      const [a, b, m] = R.pick(EQ);
      return { type: "num", prompt: `Rewrite ${frac(a, b)} so it has <b>${b * m}</b> on the bottom: ${frac("?", b * m)}`, ans: a * m,
        how: `${eqBars(a, b, m)}<p>Multiply the top and the bottom by ${m}: ${frac(`${a}×${m}`, `${b}×${m}`, "sm")} = ${frac(a * m, b * m, "sm")}.</p>` };
    },
    eqChoice(R) {
      const [a, b, m] = R.pick(EQ), want = a * m, bottom = b * m;
      const wrongs = [frac(a, bottom), frac(want + 1, bottom), frac(want, bottom + 1)].filter((h) => h !== frac(want, bottom));
      return choice(R, `Which fraction is <b>equal</b> to ${frac(a, b)}?`, "", frac(want, bottom), wrongs.slice(0, 3),
        `${eqBars(a, b, m)}<p>Multiply the top and bottom by the same number (${m}): ${frac(a, b, "sm")} = ${frac(want, bottom, "sm")}.</p>`);
    },
    commonDen(R) {
      const [a, b] = R.pick([[2, 3], [2, 5], [2, 4], [3, 6], [4, 8], [5, 10], [2, 6]]), L = lcm(a, b);
      return { type: "num", prompt: `What is the <b>smallest common denominator</b> for ${frac(1, a)} and ${frac(1, b)}? (the smallest number both bottoms go into)`, ans: L,
        how: `${conv(L / a, L / b, L)}<p>${a} goes into ${L} (${L / a} times) and ${b} goes into ${L} (${L / b} times). So both can be written as ${L}ths: ${frac(1, a, "sm")} = ${frac(L / a, L, "sm")} and ${frac(1, b, "sm")} = ${frac(L / b, L, "sm")}.</p>` };
    },
    convPair(R) {
      const [a, b, c, d] = R.pick(UNLIKE), L = lcm(b, d), A = (a * L) / b, C = (c * L) / d;
      return { type: "num", prompt: `To add ${frac(a, b)} + ${frac(c, d)}, use a common denominator of <b>${L}</b>. Fill in: ${frac(a, b)} = ${frac("?", L)}`, ans: A,
        how: `${conv(A, C, L)}<p>${frac(a, b, "sm")} = ${frac(A, L, "sm")} (multiply top and bottom by ${L / b}). And ${frac(c, d, "sm")} = ${frac(C, L, "sm")}.</p>` };
    },
    addSame(R) {
      const d = R.pick([4, 5, 6, 8, 10]), a = R.int(1, d - 2), b = R.int(1, d - a);
      return { type: "frac", prompt: `${frac(a, d)} + ${frac(b, d)} = ?`, ans: fracAns(a + b, d), how: howAdd(a, d, b, d) };
    },
    addMissing(R) {
      const d = R.pick([4, 5, 6, 8, 10]), c = R.int(3, d), a = R.int(1, c - 1);
      return { type: "num", prompt: `${frac(a, d)} + ${frac("?", d)} = ${frac(c, d)} &nbsp; What number goes in the ? spot`, ans: c - a,
        how: `${stack(barRow("", barAB(d, a, c - a)))}<p>${frac(c, d, "sm")} is ${c} pieces. We already have ${a}, so we need <b>${c - a}</b> more: ${a} + ${c - a} = ${c}.</p>` };
    },
    makeWhole(R) {
      const d = R.pick([3, 4, 5, 6, 8, 10]), a = R.int(1, d - 1);
      return { type: "num", prompt: `${frac(a, d)} + ${frac("?", d)} = <b>1 whole</b> &nbsp; What number goes in the ? spot`, ans: d - a,
        how: `${stack(barRow("", barAB(d, a, d - a)))}<p>A whole is ${frac(d, d, "sm")}. We have ${a} pieces, so we need ${d} − ${a} = <b>${d - a}</b> more.</p>` };
    },
    addWord(R) {
      const d = R.pick([4, 5, 6, 8, 10]), a = R.int(1, d - 2), b = R.int(1, d - a);
      const story = R.pick([
        `Jelly ate ${frac(a, d)} of a kelp pie and Crab ate ${frac(b, d)} of the same pie. How much of the pie did they eat altogether?`,
        `Jelly collected ${frac(a, d)} of a bucket of shells in the morning and ${frac(b, d)} in the afternoon. How much of the bucket is full?`,
      ]);
      return { type: "frac", prompt: story, ans: fracAns(a + b, d), how: howAdd(a, d, b, d) };
    },
    addUnlike(pool) {
      return (R) => { const [a, b, c, d] = R.pick(pool), L = lcm(b, d); return { type: "frac", prompt: `${frac(a, b)} + ${frac(c, d)} = ?`, ans: fracAns((a * L) / b + (c * L) / d, L), how: howAdd(a, b, c, d) }; };
    },
    addUnlikeWord(R) {
      const [a, b, c, d] = R.pick([...UNLIKE, ...MULT.slice(0, 4)]), L = lcm(b, d);
      const story = R.pick([
        `Jelly swam ${frac(a, b)} of a mile before lunch and ${frac(c, d)} of a mile after lunch. How far did Jelly swim altogether?`,
        `A tank is ${frac(a, b)} full of water. Crab adds ${frac(c, d)} of a tank more. How full is the tank now?`,
      ]);
      return { type: "frac", prompt: story, ans: fracAns((a * L) / b + (c * L) / d, L), how: howAdd(a, b, c, d) };
    },
  };
  G.addMult = G.addUnlike(MULT);
  G.addCoprime = G.addUnlike(UNLIKE);

  /* ---------- the five workbooks (edit the gens lists to change a day) ---------- */
  const BOOKS = [
    { id: "wb1", day: 1, emoji: "📘", title: "Understanding Fractions", blurb: "Name, colour and compare fractions: top and bottom numbers.",
      gens: ["shadePie", "shadeBar", "shadePie", "fish", "denom", "numer", "shadeIt", "shadeIt", "cmpSame", "cmpBottom"] },
    { id: "wb2", day: 2, emoji: "📗", title: "Common Denominators", blurb: "Equal fractions, and making the bottom numbers match.",
      gens: ["eqFill", "eqFill", "eqFill", "rewrite", "rewrite", "eqChoice", "eqChoice", "commonDen", "convPair", "cmpUnlike"] },
    { id: "wb3", day: 3, emoji: "📙", title: "Simple Addition", blurb: "Add fractions with the same denominator.",
      gens: ["addSame", "addSame", "addSame", "addSame", "addSame", "addMissing", "addMissing", "makeWhole", "addWord", "addWord"] },
    { id: "wb4", day: 4, emoji: "📕", title: "Adding Unlike Fractions", blurb: "Use a common denominator to add, like 1/2 + 1/3.",
      gens: ["addMult", "addMult", "addMult", "convPair", "convPair", "addCoprime", "addCoprime", "addCoprime", "addUnlikeWord", "addUnlikeWord"] },
    { id: "wb5", day: 5, emoji: "📓", title: "Week Review", blurb: "A mix of everything from the week.",
      gens: ["shadePie", "cmpSame", "eqFill", "eqChoice", "addSame", "addSame", "addMissing", "addMult", "addCoprime", "addUnlikeWord"] },
  ];

  const cache = {};
  const build = (b) => {
    if (cache[b.id]) return cache[b.id];
    const R = makeR(hash("onomon-" + b.id)), seen = new Set(), out = [];
    for (const g of b.gens) {
      let q, tries = 0;
      do { q = G[g](R); tries++; } while (seen.has(q.type + q.prompt + (q.visual || "")) && tries < 40);
      seen.add(q.type + q.prompt + (q.visual || "")); out.push(q);
    }
    return (cache[b.id] = out);
  };

  /* ---------- marking ---------- */
  const isRight = (q, a) => {
    a = String(a == null ? "" : a).trim(); if (!a) return false;
    if (q.type === "num") return /^\d+$/.test(a) && +a === q.ans;
    if (q.type === "choice") return +a === q.ans;
    if (q.type === "shade") return a.split(",").filter(Boolean).length === q.k;
    const [ns, ds = ""] = a.split("/"); if (ns === "") return false;
    const n = +ns, d = ds === "" ? 1 : +ds;
    if (!(d > 0) || !Number.isFinite(n)) return false;
    return q.exact ? n === q.ans.n && d === q.ans.d : n * q.ans.d === q.ans.n * d;
  };
  const ansText = (q) => q.type === "frac" ? frac(q.ans.n, q.ans.d, "sm") : q.type === "num" ? q.ans : q.type === "choice" ? q.options[q.ans] : `${q.k} of ${q.n} slices coloured`;

  /* ---------- the worksheet page ---------- */
  function render(el, api, b) {
    const qs = build(b);
    let rec = S.wb.get(b.id) || { a: [], done: false, best: 0, tries: 0 };
    if (!Array.isArray(rec.a)) rec.a = [];
    let results = !!rec.done, warned = false;
    const persist = () => S.wb.set(b.id, rec);
    const blanks = () => qs.filter((q, i) => !String(rec.a[i] || "").replace("/", "").trim()).length;

    const control = (q, i) => {
      const dis = results ? "disabled" : "", v = rec.a[i] == null ? "" : String(rec.a[i]);
      if (q.type === "frac") { const [n = "", d = ""] = v.split("/"); return `<span class="fin"><input class="fn" data-i="${i}" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" aria-label="top number" value="${n}" ${dis}><i></i><input class="fd" data-i="${i}" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" aria-label="bottom number" value="${d}" ${dis}></span>`; }
      if (q.type === "num") return `<input class="numin wn" data-i="${i}" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" aria-label="answer" value="${v}" ${dis}>`;
      if (q.type === "choice") return `<div class="wopts">${q.options.map((o, j) => `<button type="button" class="btn choice wopt ${v === String(j) ? "sel" : ""}" data-i="${i}" data-o="${j}" ${dis}>${o}</button>`).join("")}</div>`;
      return `<div class="wshade" data-i="${i}"></div>`;
    };
    const qHtml = (q, i) => {
      const ok = results && rec.res && rec.res[i] === 1;
      return `<li class="wq ${results ? (ok ? "ok" : "bad") : ""}"><div class="wqn">${i + 1}</div><div class="wqb">
        <div class="wqp">${q.prompt}</div>${q.visual ? `<div class="wqv">${q.visual}</div>` : ""}<div class="wqa">${control(q, i)}</div>
        ${results ? `<div class="wres">${ok ? "✓ Correct!" : `✗ Not quite · Answer: <b>${ansText(q)}</b>`} <button type="button" class="btn ghost chip show" data-i="${i}">👀 Show me how</button></div><div class="how" id="how${i}" hidden>${q.how}</div>` : ""}
      </div></li>`;
    };

    const draw = () => {
      S.say(results ? "Here are your results! Tap “Show me how” to see any answer with pictures. 💜" : "Take your time. Answer all 10, then press Check. 💜");
      el.innerHTML = `<p class="wbtools"><a class="backlink" href="#/t/workbooks">← All workbooks</a> <button type="button" class="btn ghost chip" id="print">🖨️ Print</button></p>
        <h1>${b.emoji} Day ${b.day} · ${b.title}</h1>
        ${results ? `<div class="wscore">⭐ You got <b>${rec.score} / ${qs.length}</b>${rec.best > rec.score ? ` · best so far ${rec.best}` : ""}</div>` : `<p class="center">10 questions. Answer them all, then press <b>Check</b>.</p>`}
        <ol class="wq-list">${qs.map(qHtml).join("")}</ol>
        ${results
          ? `<div class="row"><button class="btn" id="again">🔁 Try again</button><a class="btn ghost" href="#/t/workbooks">📚 All workbooks</a></div>`
          : `<div class="row"><button class="btn" id="check">✅ Check my answers</button></div><p class="center label" id="blank"></p>`}`;
      // pie questions need a widget (or a plain pie when marked)
      el.querySelectorAll(".wshade").forEach((host) => {
        const i = +host.dataset.i, q = qs[i], start = String(rec.a[i] || "").split(",").filter(Boolean).map(Number);
        if (results) host.innerHTML = pie(q.n, start);
        else S.shadeWidget(host, "pie", q.n, (sel) => { rec.a[i] = [...sel].sort((x, y) => x - y).join(","); persist(); }, start);
      });
    };

    el.oninput = (e) => {
      const t = e.target, i = t.dataset && t.dataset.i; if (i === undefined || results) return;
      if (t.classList.contains("fn") || t.classList.contains("fd")) {
        const box = t.closest(".fin"), n = box.querySelector(".fn").value.replace(/\D/g, ""), d = box.querySelector(".fd").value.replace(/\D/g, "");
        rec.a[i] = n || d ? `${n}/${d}` : "";
      } else if (t.classList.contains("wn")) { t.value = t.value.replace(/\D/g, ""); rec.a[i] = t.value; }
      persist();
    };
    el.onclick = (e) => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.id === "print") return window.print();
      if (t.classList.contains("wopt") && !results) {
        const i = +t.dataset.i; rec.a[i] = String(t.dataset.o); persist();
        el.querySelectorAll(`.wopt[data-i="${i}"]`).forEach((x) => x.classList.toggle("sel", x === t));
      } else if (t.id === "check") {
        const n = blanks();
        if (n > 0 && !warned) { warned = true; el.querySelector("#blank").textContent = `You left ${n} blank. Press Check again to mark it anyway, or fill them in first.`; return; }
        const res = qs.map((q, i) => (isRight(q, rec.a[i]) ? 1 : 0)), score = res.reduce((x, y) => x + y, 0);
        Object.assign(rec, { done: true, res, score, at: new Date().toISOString(), tries: (rec.tries || 0) + 1, best: Math.max(rec.best || 0, score) });
        persist(); results = true; api.complete(); draw(); window.scrollTo(0, 0);
        if (score >= 9) { S.cheer(true); S.say(score === 10 ? "PERFECT! 10 out of 10! 🌟🎉" : "Amazing! 9 out of 10! 🎉"); S.burst(26); }
        else if (score >= 7) { S.cheer(false); S.say(`Great work! ${score} out of 10! Tap “Show me how” on any you missed. 💜`); }
        else { S.hop(); S.say(`Good try! ${score} out of 10. Let's look at how the others work. 💜`); }
      } else if (t.id === "again") {
        rec = { a: [], done: false, best: rec.best || 0, tries: rec.tries || 0 }; persist(); results = false; warned = false; draw(); window.scrollTo(0, 0);
      } else if (t.classList.contains("show")) {
        const box = el.querySelector("#how" + t.dataset.i); box.hidden = !box.hidden; t.textContent = box.hidden ? "👀 Show me how" : "🙈 Hide";
      }
    };
    draw();
  }

  BOOKS.forEach((b, k) => S.add({
    id: b.id, group: "wb", kind: "workbook", order: 60 + k, emoji: b.emoji, title: `Day ${b.day} · ${b.title}`, blurb: b.blurb, badge: "Workbook Whiz",
    status: () => { const r = S.wb.get(b.id); return r && r.done ? `✅ ${r.score}/10${r.best > r.score ? ` (best ${r.best})` : ""} · tap to review` : r && (r.a || []).some(Boolean) ? "✏️ In progress" : "10 questions"; },
    pages: [(el, api) => render(el, api, b)],
  }));
  S._wb = { G, makeR, isRight }; // exposed for testing
  S.workbookQuestions = (id) => { const b = BOOKS.find((x) => x.id === id); return b ? build(b) : null; }; // handy for testing
})();
