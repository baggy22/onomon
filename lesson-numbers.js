/* Number Adventures — Place value, adding & subtracting 2- and 3-digit numbers (base-ten blocks, trading) */
(() => {
  const { say, hop, runQuiz, runBuild, runGuided, opts, rand, pick, celebrate, baseTen, baseTenOf, digits: dg, vert, stepper } = Shelly;
  const rnd = (lo, hi) => lo + rand(hi - lo + 1);
  const pos = (arr) => arr.filter((x) => x > 0);
  const done = (api, el) => ({ onDone: () => { api.complete(); celebrate(el, api.lesson); } });
  const near = (x) => [x + 1, x - 1, x + 2, x - 2, x + 10, x - 10].filter((y) => y >= 0 && y !== x);

  /* ================= place value ================= */
  const readQ = (level) => {
    let h, t, o;
    if (level === 0) { h = 0; t = 1 + rand(9); o = rand(10); }
    else if (level === 1) { h = 1 + rand(9); t = 1 + rand(9); o = 1 + rand(9); }
    else { h = 1 + rand(9); t = rand(10); o = rand(10); if (t && o) { if (rand(2)) t = 0; else o = 0; } }
    const n = h * 100 + t * 10 + o, swap = h * 100 + o * 10 + t, w = opts(String(n), pos([swap, n + 10, n - 10, n + 100, n - 100]).map(String), 3);
    return { prompt: "What number do these blocks show?", visual: baseTen(h, t, o, { hundreds: h > 0 }), options: w.list, answer: w.answer,
      hint: "Count the hundreds, then the tens, then the ones. A big square is 100, a long rod is 10, a little cube is 1.",
      help: `<p>${h} hundreds = ${h * 100}, ${t} tens = ${t * 10}, ${o} ones = ${o}.</p><p>${h * 100} + ${t * 10} + ${o} = <b>${n}</b></p>` };
  };
  const worthQ = (level) => {
    let n;
    do { n = level === 0 ? rnd(10, 99) : rnd(100, 999); } while (new Set(String(n)).size < String(n).length || String(n).includes("0"));
    const s = String(n), idx = rand(s.length), d = +s[idx], place = s.length - 1 - idx, names = ["ones", "tens", "hundreds"];
    const all = [...Array(s.length).keys()].map((k) => d * 10 ** k), w = opts(String(d * 10 ** place), [...all, d].map(String), 3);
    return { prompt: `In <b>${n}</b>, what is the digit <b>${d}</b> worth?`, options: w.list, answer: w.answer,
      hint: "Which column is it in: ones, tens or hundreds?",
      help: `<p>The ${d} is in the <b>${names[place]}</b> place, so it is worth ${d} × ${10 ** place} = ${d * 10 ** place}.</p>${baseTenOf(n, { hundreds: n > 99 })}` };
  };
  const expandedQ = (level) => {
    const h = level === 0 ? 0 : 1 + rand(9), t = level === 2 && rand(2) ? 0 : 1 + rand(9), o = level === 2 && !rand(3) ? 0 : 1 + rand(9);
    const n = h * 100 + t * 10 + o, text = (h ? `${h * 100} + ` : "") + `${t * 10} + ${o}`, swap = h * 100 + o * 10 + t;
    const w = opts(String(n), pos([swap, n + 10, n - 10, n + 100]).map(String), 3);
    return { prompt: `<span class="seq">${text}</span><br>Which number is this?`, options: w.list, answer: w.answer,
      hint: "Add the parts together: hundreds, tens and ones." };
  };
  const placeT = (level) => {
    const n = level === 0 ? rnd(11, 99) : level === 1 ? rnd(111, 999) : pick([205, 340, 508, 760, 902, 430, 107]);
    return { prompt: `Build the number <b>${n}</b> with blocks.`, kind: "place", target: n };
  };

  /* ================= adding & subtracting ================= */
  function mkNums(op, d, level) {
    const od = (x) => x % 10, td = (x) => Math.floor(x / 10) % 10;
    for (let k = 0; k < 800; k++) {
      const lo = d === 2 ? 10 : 100, hi = d === 2 ? 99 : 999;
      let a = rnd(lo, hi), b = rnd(lo, hi);
      if (op === "+") {
        if (d === 3 && a + b > 999) continue;
        const c1 = od(a) + od(b) >= 10, c2 = td(a) + td(b) + (c1 ? 1 : 0) >= 10;
        if (level === 0 ? (!c1 && !c2) : level === 1 ? (c1 && !c2) : (c1 && c2)) return { a, b, r: a + b };
      } else {
        if (a < b) [a, b] = [b, a];
        if (a === b) continue;
        const b1 = od(a) < od(b), b2 = td(a) - (b1 ? 1 : 0) < td(b);
        if (b1 && td(a) === 0) continue;
        const ok = level === 0 ? (!b1 && !b2) : level === 1 ? (b1 && !b2) : (d === 2 ? (b1 && a - b < 25) : (b1 && b2));
        if (ok) return { a, b, r: a - b };
      }
    }
    return op === "+" ? { a: d === 2 ? 38 : 245, b: d === 2 ? 27 : 178, r: d === 2 ? 65 : 423 } : { a: d === 2 ? 52 : 452, b: d === 2 ? 27 : 178, r: d === 2 ? 25 : 274 };
  }
  const noCarry = (a, b) => { const A = dg(a), B = dg(b); return ((A.h + B.h) % 10) * 100 + ((A.t + B.t) % 10) * 10 + ((A.o + B.o) % 10); };
  const noBorrow = (a, b) => { const A = dg(a), B = dg(b); return Math.abs(A.h - B.h) * 100 + Math.abs(A.t - B.t) * 10 + Math.abs(A.o - B.o); };

  function explain(op, a, b) {
    const A = dg(a), B = dg(b), L = [];
    if (op === "+") {
      const s1 = A.o + B.o, c1 = s1 >= 10 ? 1 : 0, s2 = A.t + B.t + c1, c2 = s2 >= 10 ? 1 : 0;
      L.push(`Ones: ${A.o} + ${B.o} = ${s1}${c1 ? ` → write ${s1 - 10}, trade 10 ones for 1 ten` : ""}`);
      L.push(`Tens: ${A.t} + ${B.t}${c1 ? " + 1" : ""} = ${s2}${c2 ? ` → write ${s2 - 10}, trade 10 tens for 1 hundred` : ""}`);
      if (a > 99 || b > 99 || c2) L.push(`Hundreds: ${A.h} + ${B.h}${c2 ? " + 1" : ""} = ${A.h + B.h + c2}`);
    } else {
      let o = A.o, t = A.t, h = A.h;
      const b1 = o < B.o;
      if (b1) { L.push(`Ones: ${o} is smaller than ${B.o}, so trade 1 ten for 10 ones → ${o + 10} − ${B.o} = ${o + 10 - B.o}`); t -= 1; }
      else L.push(`Ones: ${o} − ${B.o} = ${o - B.o}`);
      const b2 = t < B.t;
      if (b2) { L.push(`Tens: ${t} is smaller than ${B.t}, so trade 1 hundred for 10 tens → ${t + 10} − ${B.t} = ${t + 10 - B.t}`); h -= 1; }
      else L.push(`Tens: ${t} − ${B.t} = ${t - B.t}${b1 ? " (after trading 1 ten)" : ""}`);
      if (a > 99) L.push(`Hundreds: ${h} − ${B.h} = ${h - B.h}${b2 ? " (after trading 1 hundred)" : ""}`);
    }
    return L.map((x, i) => `<li><span class="stepno">${i + 1}</span>${x}</li>`).join("");
  }

  const WORDS = {
    "+": [(a, b) => `Jelly collected <b>${a}</b> shells in the morning and <b>${b}</b> more in the afternoon. How many shells in all?`,
      (a, b) => `A reef has <b>${a}</b> red fish and <b>${b}</b> blue fish. How many fish altogether?`,
      (a, b) => `Crab found <b>${a}</b> pebbles, then <b>${b}</b> more. How many pebbles now?`],
    "−": [(a, b) => `There were <b>${a}</b> fish in the reef. <b>${b}</b> swam away. How many are left?`,
      (a, b) => `Jelly had <b>${a}</b> bubbles and popped <b>${b}</b>. How many bubbles are left?`,
      (a, b) => `A shop had <b>${a}</b> shells and sold <b>${b}</b>. How many shells are left?`],
  };

  const arithQ = (op, d, mode) => (level) => {
    const { a, b, r } = mkNums(op, d, level);
    const hint = op === "+" ? "Add the ones first. If you get 10 or more, trade 10 ones for 1 ten." : "Start with the ones. If the top is too small, trade 1 ten for 10 ones.";
    const steps = `<ol class="stepslist">${explain(op, a, b)}</ol>`, help = steps;
    if (mode === "type") return { prompt: "Work it out. Type your answer:", visual: vert(a, b, op), input: true, answer: r, hint, help, steps };
    const w = opts(String(r), pos([op === "+" ? noCarry(a, b) : noBorrow(a, b), r + 10, r - 10, r + 1, r - 1]).map(String), level === 0 ? 3 : 4);
    if (mode === "word") { const ws = `<p>The story is the sum <b>${a} ${op} ${b}</b>.</p>${steps}`; return { prompt: pick(WORDS[op])(a, b), options: w.list, answer: w.answer, hint, help: ws, steps: ws }; }
    return { prompt: `${a} ${op} ${b} = ?`, visual: vert(a, b, op), options: w.list, answer: w.answer, hint, help, steps };
  };

  const guidedGen = (op, d) => (level) => {
    const { a, b, r } = mkNums(op, d, Math.max(1, level)), A = dg(a), B = dg(b), steps = [];
    if (op === "+") {
      const s1 = A.o + B.o, c1 = s1 >= 10 ? 1 : 0;
      steps.push({ prompt: `Ones: ${A.o} + ${B.o} = ?`, answer: s1, distract: near(s1), note: `Ones: ${A.o} + ${B.o} = ${s1}`, hint: `Count on from ${A.o}.` });
      if (c1) steps.push({ prompt: `${s1} ones is 1 ten and ? ones. How many ones do we write down?`, answer: s1 - 10, distract: [s1, 1, s1 - 9, s1 - 11].filter((x) => x >= 0), note: `Write ${s1 - 10}, trade 10 ones for 1 ten`, hint: `${s1} is 10 and ${s1 - 10} more.` });
      const s2 = A.t + B.t + c1, c2 = s2 >= 10 ? 1 : 0;
      steps.push({ prompt: `Tens: ${A.t} + ${B.t}${c1 ? " + 1 (the ten we traded)" : ""} = ?`, answer: s2, distract: near(s2), note: `Tens: ${A.t} + ${B.t}${c1 ? " + 1" : ""} = ${s2}`, hint: c1 ? "Don't forget the 1 ten we traded!" : "Add the tens." });
      if (c2) steps.push({ prompt: `${s2} tens is 1 hundred and ? tens. How many tens do we write down?`, answer: s2 - 10, distract: [s2, 1, s2 - 9].filter((x) => x >= 0), note: `Write ${s2 - 10}, trade 10 tens for 1 hundred`, hint: `${s2} is 10 and ${s2 - 10} more.` });
      if (d === 3) { const s3 = A.h + B.h + c2; steps.push({ prompt: `Hundreds: ${A.h} + ${B.h}${c2 ? " + 1 (traded)" : ""} = ?`, answer: s3, distract: near(s3), note: `Hundreds: ${A.h} + ${B.h}${c2 ? " + 1" : ""} = ${s3}`, hint: c2 ? "Add the traded hundred too." : "Add the hundreds." }); }
    } else {
      let o = A.o, t = A.t, h = A.h;
      if (o < B.o) {
        steps.push({ prompt: `Can we take ${B.o} ones from ${o} ones?`, answer: "No", distract: ["Yes"], note: `${o} is smaller than ${B.o}`, hint: `${o} is less than ${B.o}.` });
        steps.push({ prompt: `Trade 1 ten for 10 ones. Now ${o + 10} − ${B.o} = ?`, answer: o + 10 - B.o, distract: near(o + 10 - B.o), note: `Trade 1 ten: ${o + 10} − ${B.o} = ${o + 10 - B.o}`, hint: `Now we have ${o + 10} ones.` });
        t -= 1;
      } else steps.push({ prompt: `Ones: ${o} − ${B.o} = ?`, answer: o - B.o, distract: near(o - B.o), note: `Ones: ${o} − ${B.o} = ${o - B.o}`, hint: "Take away the ones." });
      if (t < B.t) {
        steps.push({ prompt: `Can we take ${B.t} tens from ${t} tens?`, answer: "No", distract: ["Yes"], note: `${t} is smaller than ${B.t}`, hint: `${t} is less than ${B.t}.` });
        steps.push({ prompt: `Trade 1 hundred for 10 tens. Now ${t + 10} − ${B.t} = ?`, answer: t + 10 - B.t, distract: near(t + 10 - B.t), note: `Trade 1 hundred: ${t + 10} − ${B.t} = ${t + 10 - B.t}`, hint: `Now we have ${t + 10} tens.` });
        h -= 1;
      } else steps.push({ prompt: `Tens: ${t} − ${B.t} = ?${A.o < B.o ? " (we traded 1 ten already)" : ""}`, answer: t - B.t, distract: near(t - B.t), note: `Tens: ${t} − ${B.t} = ${t - B.t}`, hint: "Take away the tens." });
      if (d === 3) steps.push({ prompt: `Hundreds: ${h} − ${B.h} = ?`, answer: h - B.h, distract: near(h - B.h), note: `Hundreds: ${h} − ${B.h} = ${h - B.h}`, hint: "Take away the hundreds." });
    }
    steps.push({ prompt: `So ${a} ${op} ${b} = ?`, answer: r, distract: pos([op === "+" ? noCarry(a, b) : noBorrow(a, b), r + 10, r - 10, r + 1, r - 1]), note: `${a} ${op} ${b} = ${r}`, hint: "Put the hundreds, tens and ones together." });
    return { vert: vert(a, b, op), steps };
  };

  function explorer(op, d) {
    return (el, api) => {
      const max = d === 2 ? 99 : 999, steps = d === 2 ? [-10, -1, 1, 10] : [-100, -10, -1, 1, 10, 100];
      const vals = op === "+" ? (d === 2 ? { A: 23, B: 14 } : { A: 234, B: 125 }) : (d === 2 ? { A: 47, B: 23 } : { A: 453, B: 128 });
      const seen = new Set();
      say(op === "+" ? "Build the numbers with blocks! Watch what happens when you have 10 or more." : "Build the number, then take blocks away. Watch for trades!");
      el.innerHTML = `<h1>${op === "+" ? "Add" : "Subtract"} with Blocks 🧱</h1>
        <p>A big square is <b>100</b>, a rod is <b>10</b>, a cube is <b>1</b>. Change the numbers and watch the blocks!</p>
        <div id="ex"></div><div id="prog" data-label="Try 3 different problems" data-total="3"></div>`;
      const clamp = (v, k) => {
        v.A = Math.max(0, Math.min(max, v.A)); v.B = Math.max(0, Math.min(max, v.B));
        if (op === "+" && v.A + v.B > max) v[k] -= v.A + v.B - max;
        if (op === "−" && v.B > v.A) { if (k === "A") v.A = v.B; else v.B = v.A; }
        return v;
      };
      const render = (v) => {
        const hx = (n) => ({ hundreds: d === 3 || n > 99 });
        const res = op === "+" ? v.A + v.B : v.A - v.B;
        return `<div class="row">${baseTenOf(v.A, hx(v.A))}<b class="opbig">${op}</b>${baseTenOf(v.B, { ...hx(v.B), cls: "pink" })}</div>
          <div class="row">${vert(v.A, v.B, op, res)}</div>
          <div class="helpbox"><b>Steps:</b><ol class="stepslist">${explain(op, v.A, v.B)}</ol></div>
          <p class="center"><b>= ${res}</b></p><div class="row">${baseTenOf(res, hx(res))}</div>`;
      };
      stepper(el.querySelector("#ex"), [{ key: "A", label: "First number", cls: "bot-c", steps }, { key: "B", label: "Second number", cls: "top-c", steps }], vals, clamp, (v) => {
        seen.add(`${v.A},${v.B}`); Shelly.prog(el, Math.min(3, seen.size), 3, "Try 3 different problems"); hop();
        if (seen.size >= 3) { say("You're a block master! Trade 10 of one block for 1 of the next size up. ⭐"); api.complete(); }
      }, render);
    };
  }

  function arithLesson(cfg) {
    const { id, order, op, d, emoji, title, blurb, badge } = cfg;
    const choose = arithQ(op, d, "choose"), type = arithQ(op, d, "type"), word = arithQ(op, d, "word");
    Shelly.reg("numbers", id, choose, type, word);
    Shelly.add({
      id, group: "num", order, emoji, title, badge, blurb,
      pages: [
        explorer(op, d),
        (el, api) => { say("Let's solve one step at a time, trading blocks when we need to."); runGuided(el, api, guidedGen(op, d), 3, `<h1>Step by Step 🪜</h1>`); },
        (el, api) => { say("Which answer is right? Watch out for tricky wrong answers!"); runQuiz(el, api, [choose, choose, choose, choose], `<h1>Choose the Answer ✅</h1>`); },
        (el, api) => { say("Now type the answer yourself!"); runQuiz(el, api, [type, type, type, type], `<h1>Type the Answer ⌨️</h1>`); },
        (el, api) => { say("Story time! Work out the sum hiding in each story."); runQuiz(el, api, [word, word, word], `<h1>Story Problems 📖</h1>`); },
        (el, api) => { say("Final challenge! 🏆"); runQuiz(el, api, [choose, type, word, type, type], `<h1>${title} Challenge 🏆</h1>`, done(api, el)); },
      ],
    });
  }

  /* ================= lessons ================= */
  Shelly.reg("numbers", "place", readQ, worthQ, expandedQ);
  Shelly.add({
    id: "place", group: "num", order: 20, emoji: "🔟", title: "Place Value", badge: "Place Value Pro",
    blurb: "Hundreds, tens and ones with blocks — the key to big-number maths.",
    pages: [
      (el, api) => {
        say("Numbers are built from blocks! Make some numbers.");
        const seen = new Set();
        el.innerHTML = `<h1>Hundreds, Tens, Ones 🔟</h1><p>10 ones make 1 ten. 10 tens make 1 hundred.</p><div id="pb"></div><div id="prog" data-label="Build 4 different numbers" data-total="4"></div>`;
        const host = el.querySelector("#pb");
        const st = stepper(host, [{ key: "h", label: "Hundreds", cls: "bot-c" }, { key: "t", label: "Tens", cls: "top-c" }, { key: "o", label: "Ones", cls: "bot-c" }],
          { h: 1, t: 2, o: 3 }, (v) => { for (const k of ["h", "t", "o"]) v[k] = Math.max(0, Math.min(9, v[k])); return v; },
          (v) => { const n = v.h * 100 + v.t * 10 + v.o; seen.add(n); Shelly.prog(el, Math.min(4, seen.size), 4, "Build 4 different numbers"); hop(); if (seen.size >= 4) api.complete(); },
          (v) => `${baseTen(v.h, v.t, v.o)}<p class="center big-eq">${v.h * 100 + v.t * 10 + v.o}</p><p class="center">${v.h * 100} + ${v.t * 10} + ${v.o}</p>`);
      },
      (el, api) => { say("Read the blocks and tell me the number!"); runQuiz(el, api, [readQ, readQ, readQ, readQ], `<h1>Read the Blocks 👀</h1>`); },
      (el, api) => { say("Now you build the number!"); runBuild(el, api, [placeT, placeT, placeT], `<h1>Build the Number 🏗️</h1>`); },
      (el, api) => { say("A digit is worth different amounts in different places!"); runQuiz(el, api, [worthQ, worthQ, worthQ, worthQ], `<h1>What is the Digit Worth? 💎</h1>`); },
      (el, api) => { say("Add the parts together to find the number."); runQuiz(el, api, [expandedQ, expandedQ, expandedQ], `<h1>Put It Together ➕</h1>`); },
      (el, api) => { say("Place value challenge!"); runQuiz(el, api, [readQ, worthQ, expandedQ, readQ], `<h1>Place Value Challenge 🏆</h1>`, done(api, el)); },
    ],
  });
  arithLesson({ id: "add2", order: 21, op: "+", d: 2, emoji: "➕", title: "Adding 2-Digit Numbers", badge: "Adding Ace", blurb: "Add with blocks and trade 10 ones for 1 ten." });
  arithLesson({ id: "add3", order: 22, op: "+", d: 3, emoji: "➕", title: "Adding 3-Digit Numbers", badge: "Big Adder", blurb: "Hundreds, tens and ones — trade up as you add." });
  arithLesson({ id: "sub2", order: 23, op: "−", d: 2, emoji: "➖", title: "Subtracting 2-Digit Numbers", badge: "Subtracting Star", blurb: "Take away with blocks and trade 1 ten for 10 ones." });
  arithLesson({ id: "sub3", order: 24, op: "−", d: 3, emoji: "➖", title: "Subtracting 3-Digit Numbers", badge: "Big Subtractor", blurb: "Trade hundreds and tens when you need more." });
})();
