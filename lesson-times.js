/* Number Adventures — Multiplication (groups & arrays) and Times Tables */
(() => {
  const { say, hop, runQuiz, opts, rand, pick, celebrate, emojis, seaEmoji, stepper } = Shelly;
  const rnd = (lo, hi) => lo + rand(hi - lo + 1);
  const pos = (arr) => arr.filter((x) => x > 0);
  const done = (api, el) => ({ onDone: () => { api.complete(); celebrate(el, api.lesson); } });
  const plus = (n, g) => Array(g).fill(n).join(" + ");

  const groupsHtml = (g, n, e) => `<div class="groups">${Array.from({ length: g }, () => `<div class="grp">${emojis(n, e)}</div>`).join("")}</div>`;
  const arrayHtml = (r, c) => `<div class="arr" style="grid-template-columns:repeat(${c}, 30px)">${"<i></i>".repeat(r * c)}</div>`;

  /* ---------- generators ---------- */
  const groupsQ = (level) => {
    const g = rnd(...[[2, 3], [2, 5], [3, 6]][level]), n = rnd(...[[2, 4], [2, 5], [3, 6]][level]), e = seaEmoji(), p = g * n;
    const w = opts(String(p), pos([p + n, p - n, g + n, p + g, p + 1]).map(String), level === 0 ? 3 : 4);
    return { prompt: `<b>${g} groups of ${n}</b>. How many in all?`, visual: groupsHtml(g, n, e), options: w.list, answer: w.answer,
      hint: `Count the groups: ${g} groups, ${n} in each. Add ${n} again and again.`,
      help: `<p>${plus(n, g)} = <b>${p}</b></p><p>That is ${g} × ${n} = ${p}.</p>` };
  };
  const repAddQ = (level) => {
    const g = rnd(...[[2, 3], [3, 4], [3, 6]][level]), n = rnd(...[[2, 4], [2, 6], [3, 9]][level]), w = opts(String(n), pos([g, g * n, n + 1, n - 1]).map(String), 3);
    return { prompt: `<span class="seq">${plus(n, g)} = ${g} × ?</span>`, options: w.list, answer: w.answer,
      hint: `The same number is added ${g} times. Which number is it?`, help: `<p>${g} groups of ${n} → ${g} × ${n}.</p>` };
  };
  const arrayQ = (level) => {
    const r = rnd(...[[2, 3], [2, 5], [3, 6]][level]), c = rnd(...[[2, 4], [3, 5], [4, 8]][level]), p = r * c;
    const w = opts(String(p), pos([p + c, p - c, r + c, p + r, p + 1]).map(String), level === 0 ? 3 : 4);
    return { prompt: `This array has <b>${r} rows</b> and <b>${c} columns</b>. How many dots?`, visual: arrayHtml(r, c), options: w.list, answer: w.answer,
      hint: "Count the dots in one row, then add that for every row.",
      help: `<p>${c} in each row, ${r} rows: ${plus(c, r)} = <b>${p}</b>. So ${r} × ${c} = ${p}.</p>` };
  };
  const wordTemplates = [
    (g, n) => `Jelly has <b>${g}</b> bags with <b>${n}</b> shells in each bag. How many shells in all?`,
    (g, n) => `There are <b>${g}</b> tanks with <b>${n}</b> fish in each tank. How many fish altogether?`,
    (g, n) => `<b>${g}</b> crabs each carry <b>${n}</b> pebbles. How many pebbles in all?`,
  ];
  const wordMulQ = (level) => {
    const g = rnd(...[[2, 4], [2, 6], [3, 9]][level]), n = rnd(...[[2, 5], [2, 6], [3, 9]][level]), p = g * n;
    const w = opts(String(p), pos([g + n, p + n, p - n, p + g]).map(String), 3);
    return { prompt: pick(wordTemplates)(g, n), options: w.list, answer: w.answer, hint: `Groups of the same size: ${g} × ${n}.`,
      help: `<p>${plus(n, g)} = <b>${p}</b>, or ${g} × ${n} = ${p}.</p>` };
  };
  const TABLES = [[2, 5, 10], [2, 3, 4, 5, 10], [2, 3, 4, 5, 6, 7, 8, 9, 10]];
  const timesQ = (typed) => (level) => {
    const t = pick(TABLES[level]), f = rnd(1, level === 0 ? 6 : 10), p = t * f;
    const help = `<p>${t} × ${f} means ${f} groups of ${t}:</p><p>${plus(t, f)} = <b>${p}</b></p>`, hint = `Think of ${f} groups of ${t}, or count in ${t}s.`;
    if (typed) return { prompt: "Type the answer:", visual: `<span class="seq">${t} × ${f} = ?</span>`, input: true, answer: p, hint, help };
    const w = opts(String(p), pos([p + t, p - t, p + 1, p - 1, t + f]).map(String), level === 0 ? 3 : 4);
    return { prompt: `<span class="seq">${t} × ${f} = ?</span>`, options: w.list, answer: w.answer, hint, help };
  };
  const missFactorQ = (level) => {
    const t = pick(TABLES[level]), f = rnd(2, level === 0 ? 6 : 10), p = t * f;
    const w = opts(String(f), pos([f + 1, f - 1, f + 2, t]).map(String), 3);
    return { prompt: `<span class="seq">? × ${t} = ${p}</span>`, options: w.list, answer: w.answer,
      hint: `How many groups of ${t} make ${p}? Count up in ${t}s.`, help: `<p>Count in ${t}s: ${Array.from({ length: f }, (_, i) => t * (i + 1)).join(", ")}. That took <b>${f}</b> jumps.</p>` };
  };
  Shelly.reg("numbers", "mult", groupsQ, arrayQ, repAddQ, wordMulQ);
  Shelly.reg("numbers", "tables", timesQ(false), timesQ(true), missFactorQ);

  /* ---------- lessons ---------- */
  Shelly.add({
    id: "mult", group: "mul", order: 30, emoji: "✖️", title: "Multiplication", badge: "Multiplication Master",
    blurb: "Equal groups, arrays and repeated adding — what × really means.",
    pages: [
      // 1 — equal groups
      (el, api) => {
        say("Multiplication means equal groups! Change how many groups and how many in each.");
        const seen = new Set();
        el.innerHTML = `<h1>Equal Groups 🫧</h1><div id="ex"></div><div id="prog" data-label="Try 4 different groups" data-total="4"></div>`;
        stepper(el.querySelector("#ex"), [{ key: "g", label: "Groups", cls: "bot-c" }, { key: "n", label: "In each group", cls: "top-c" }], { g: 3, n: 4 },
          (v) => { v.g = Math.max(1, Math.min(5, v.g)); v.n = Math.max(1, Math.min(6, v.n)); return v; },
          (v) => { seen.add(`${v.g}x${v.n}`); Shelly.prog(el, Math.min(4, seen.size), 4, "Try 4 different groups"); hop(); if (seen.size >= 4) api.complete(); },
          (v) => `${groupsHtml(v.g, v.n, "🐠")}<p class="center">${plus(v.n, v.g)} = <b>${v.g * v.n}</b></p><p class="big-eq center">${v.g} × ${v.n} = ${v.g * v.n}</p><p class="center">"${v.g} groups of ${v.n}"</p>`);
      },
      // 2 — arrays
      (el, api) => {
        say("Arrays are rows and columns. Turn them around — what do you notice?");
        const seen = new Set();
        el.innerHTML = `<h1>Arrays 🔲</h1><div id="ex"></div><div id="prog" data-label="Try 4 different arrays" data-total="4"></div>`;
        stepper(el.querySelector("#ex"), [{ key: "r", label: "Rows", cls: "bot-c" }, { key: "c", label: "Columns", cls: "top-c" }], { r: 3, c: 4 },
          (v) => { v.r = Math.max(1, Math.min(6, v.r)); v.c = Math.max(1, Math.min(8, v.c)); return v; },
          (v) => { seen.add(`${v.r}x${v.c}`); Shelly.prog(el, Math.min(4, seen.size), 4, "Try 4 different arrays"); hop(); if (seen.size >= 4) { say("Look: 3 × 4 and 4 × 3 give the same answer! ⭐"); api.complete(); } },
          (v) => `<div class="row">${arrayHtml(v.r, v.c)}</div><p class="big-eq center">${v.r} × ${v.c} = ${v.r * v.c}</p><p class="center">Turn it around: ${v.c} × ${v.r} = ${v.r * v.c} — same answer!</p>`);
      },
      (el, api) => { say("Count the groups and find how many in all."); runQuiz(el, api, [groupsQ, groupsQ, groupsQ, groupsQ], `<h1>How Many in All? 🐠</h1>`); },
      (el, api) => { say("Rows times columns!"); runQuiz(el, api, [arrayQ, arrayQ, arrayQ], `<h1>Count the Array 🔲</h1>`); },
      (el, api) => { say("Repeated adding is the same as multiplying!"); runQuiz(el, api, [repAddQ, repAddQ, repAddQ], `<h1>Adding Again and Again ➕</h1>`); },
      (el, api) => { say("Story time! Find the multiplication in each story."); runQuiz(el, api, [wordMulQ, wordMulQ, wordMulQ], `<h1>Story Problems 📖</h1>`); },
      (el, api) => { say("Multiplication challenge! 🏆"); runQuiz(el, api, [groupsQ, arrayQ, repAddQ, wordMulQ], `<h1>Multiplication Challenge 🏆</h1>`, done(api, el)); },
    ],
  });

  Shelly.add({
    id: "tables", group: "mul", order: 31, emoji: "🔢", title: "Times Tables", badge: "Times Table Champion",
    blurb: "Learn the 2, 3, 4, 5, 6, 7, 8, 9 and 10 times tables.",
    pages: [
      (el, api) => {
        say("Pick a times table. Notice the patterns as you count up!");
        const seen = new Set();
        el.innerHTML = `<h1>Times Tables 📚</h1><div class="tools" id="tt"></div><div id="tb"></div><div id="prog" data-label="Explore 3 tables" data-total="3"></div>`;
        el.querySelector("#tt").innerHTML = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => `<button class="btn chip choice" data-t="${t}">${t}×</button>`).join("");
        el.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => {
          const t = +b.dataset.t; seen.add(t); hop();
          el.querySelector("#tb").innerHTML = `<div class="ttable">${Array.from({ length: 10 }, (_, i) => `<div><span>${t} × ${i + 1}</span><b>${t * (i + 1)}</b></div>`).join("")}</div>
            <p class="center">Count in ${t}s: ${Array.from({ length: 10 }, (_, i) => t * (i + 1)).join(", ")}</p>`;
          Shelly.prog(el, Math.min(3, seen.size), 3, "Explore 3 tables");
          if (seen.size >= 3) api.complete();
        }));
      },
      (el, api) => { say("Start with the easy tables: 2, 5 and 10."); runQuiz(el, api, [timesQ(false), timesQ(false), timesQ(false), timesQ(false), timesQ(false)], `<h1>Pick the Answer ✅</h1>`, { level: 0 }); },
      (el, api) => { say("Now type the answers!"); runQuiz(el, api, [timesQ(true), timesQ(true), timesQ(true), timesQ(true), timesQ(true)], `<h1>Type the Answer ⌨️</h1>`, { level: 0 }); },
      (el, api) => { say("Which number is missing? Count up in groups."); runQuiz(el, api, [missFactorQ, missFactorQ, missFactorQ, missFactorQ], `<h1>The Missing Number 🕵️</h1>`); },
      (el, api) => { say("Fast and fun! Type each answer."); runQuiz(el, api, [timesQ(true), timesQ(true), timesQ(true), timesQ(true), timesQ(true), timesQ(true)], `<h1>Speed Round ⚡</h1>`, { level: 1 }); },
      (el, api) => { say("Times tables challenge! 🏆"); runQuiz(el, api, [timesQ(false), missFactorQ, timesQ(true), wordMulQ, timesQ(true)], `<h1>Times Tables Challenge 🏆</h1>`, { level: 1, ...done(api, el) }); },
    ],
  });
})();
