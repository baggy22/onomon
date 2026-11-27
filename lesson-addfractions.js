/* Lesson 4 — Adding fractions (same bottoms, then different bottoms up to /10, like 1/2 + 1/3 = 5/6) */
(() => {
  const { frac, bar, barAB, barRow, pie, say, hop, runQuiz, runBuild, opts, rand, pick, range, lcm, celebrate } = Shelly;
  const stack = (...rows) => `<div class="stack">${rows.join("")}</div>`;
  const fb = (n, d) => barRow(frac(n, d), bar(d, range(n)));

  /* ---- same denominator ---- */
  const addQ = (level) => {
    const d = pick([[3, 4, 5], [4, 5, 6, 8], [6, 8, 9, 10]][level]);
    const a = 1 + rand(d - 1), b = 1 + rand(d - a), s = a + b;
    const o = opts(frac(s, d), [frac(s, d + d), frac(s + 1, d), frac(s - 1, d), frac(a * b, d)], level === 0 ? 2 : 3);
    return {
      prompt: `${frac(a, d)} + ${frac(b, d)} = ?`, visual: stack(barRow("", barAB(d, a, b))), options: o.list, answer: o.answer,
      hint: "The pieces are the same size, so just count them. The bottom number stays the same!",
      help: `<p>Purple pieces: <b>${a}</b>. Pink pieces: <b>${b}</b>. Count them all together. Each piece is a ${frac(1, d, "sm")}.</p>`,
    };
  };
  const buildT = (level) => {
    const d = pick([[4, 5], [6, 8], [8, 9, 10]][level]);
    const a = 1 + rand(d - 1), b = 1 + rand(d - a);
    return {
      prompt: `Colour the answer to ${frac(a, d)} + ${frac(b, d)} on the bar.`,
      ref: stack(fb(a, d), fb(b, d)), kind: "bar", n: d, target: a + b,
    };
  };
  const wholeQ = (level) => {
    const d = pick([[2, 3, 4], [4, 5, 6], [8, 10]][level]), a = 1 + rand(d - 1), need = d - a;
    const o = opts(need, [a, d, need + 1, need - 1].filter((x) => x > 0), level === 0 ? 2 : 3);
    return {
      prompt: `${frac(a, d)} + ${frac("?", d)} = <b>1 whole</b> &nbsp;(a whole is ${frac(d, d, "sm")})`,
      visual: stack(fb(a, d)), options: o.list, answer: o.answer,
      hint: `A whole is all ${d} pieces. You have ${a}. How many more?`,
      help: `<p>Count the empty pieces on the bar to fill the whole.</p>`,
    };
  };

  /* ---- different denominators ---- */
  const unlike = (a, b, c, d) => {
    const L = lcm(b, d), A = (a * L) / b, C = (c * L) / d;
    return { a, b, c, d, L, A, C, n: A + C };
  };
  const conv = (u) => stack(barRow(frac(u.A, u.L), bar(u.L, range(u.A))), barRow(frac(u.C, u.L), bar(u.L, range(u.C))));
  const pairQ = (pools) => (level) => {
    const [a, b, c, d] = pick(pools[level]), u = unlike(a, b, c, d);
    const o = opts(frac(u.n, u.L), [frac(a + c, b + d), frac(a + c, u.L), frac(u.n + 1, u.L), frac(u.n, b + d)], level === 0 ? 2 : 3);
    return {
      prompt: `${frac(a, b)} + ${frac(c, d)} = ?`, visual: stack(fb(a, b), fb(c, d)), options: o.list, answer: o.answer,
      hint: "The pieces are different sizes! Cut both into the same size pieces first.",
      help: `<p>Cut both into <b>${u.L}ths</b>: ${frac(a, b, "sm")} = ${frac(u.A, u.L, "sm")} and ${frac(c, d, "sm")} = ${frac(u.C, u.L, "sm")}.</p>${conv(u)}<p>Now add: ${u.A} + ${u.C} pieces.</p>`,
    };
  };
  const MULT = [
    [[1, 2, 1, 4], [1, 4, 1, 2], [1, 3, 1, 6]],
    [[1, 2, 1, 6], [1, 4, 1, 8], [2, 3, 1, 6], [1, 5, 1, 10]],
    [[1, 2, 3, 10], [2, 5, 1, 10], [1, 5, 3, 10], [3, 4, 1, 8], [1, 2, 1, 8]],
  ];
  const UNLIKE = [
    [[1, 2, 1, 3]],
    [[1, 2, 1, 3], [1, 3, 1, 2], [1, 2, 1, 5], [1, 5, 1, 2]],
    [[1, 2, 2, 5], [2, 5, 1, 2], [1, 3, 1, 2], [1, 2, 1, 5], [1, 5, 1, 2], [1, 2, 1, 3]],
  ];
  const multQ = pairQ(MULT), unlikeQ = pairQ(UNLIKE);

  Shelly.reg("fractions", "addfrac", addQ, wholeQ, multQ, unlikeQ);
  Shelly.add({
    id: "addfrac", group: "addf", order: 4, emoji: "➕", title: "Adding Fractions", badge: "Fraction Adder",
    blurb: "Add fractions with blocks — even different bottoms like ½ + ⅓ = ⅚ (up to tenths).",
    pages: [
      // 1 — same-size pieces explorer
      (el, api) => {
        say("Add fractions with blocks! Pick the size of the pieces, then add purple and pink pieces.");
        const vals = { a: 1, b: 1, d: 4 }, seen = new Set();
        el.innerHTML = `<h1>Adding Pieces ➕</h1>
          <p>Pick a piece size, then add pieces together.</p>
          <div class="tools" id="ds"></div><div id="st"></div>
          <div id="prog" data-label="Make 3 different sums" data-total="3"></div>`;
        const clamp = (v, k) => {
          v.a = Math.max(1, v.a); v.b = Math.max(1, v.b);
          while (v.a + v.b > v.d) { if (k === "b" && v.b > 1) v.b--; else if (v.a > 1) v.a--; else v.b--; }
          return v;
        };
        let st;
        const render = (v) => `${stack(barRow("", barAB(v.d, v.a, v.b)))}<p class="big-eq">${frac(v.a, v.d)} + ${frac(v.b, v.d)} = ${frac(v.a + v.b, v.d)}</p>
          <p class="center">Tops add: ${v.a} + ${v.b} = <b>${v.a + v.b}</b>. The bottom stays <b>${v.d}</b>.</p>`;
        const changed = (v) => {
          seen.add(`${v.a},${v.b},${v.d}`);
          Shelly.prog(el, Math.min(3, seen.size), 3, "Make 3 different sums");
          if (seen.size >= 3) { say("You've got it: same-size pieces, so add the tops and keep the bottom! ⭐"); api.complete(); }
        };
        st = Shelly.stepper(el.querySelector("#st"), [{ key: "a", label: "Purple pieces", cls: "bot-c" }, { key: "b", label: "Pink pieces", cls: "top-c" }], vals, clamp, changed, render);
        const drawDs = () => {
          el.querySelector("#ds").innerHTML = [2, 3, 4, 5, 6, 8, 10].map((d) => `<button class="btn chip choice ${d === vals.d ? "right" : ""}" data-d="${d}">1/${d}</button>`).join("");
          el.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => { vals.d = +b.dataset.d; clamp(vals, "a"); st.redraw(); drawDs(); changed(vals); }));
        };
        drawDs();
      },
      // 2 — why the bottom stays
      (el, api) => {
        say("Think of it like blocks: 2 blocks + 3 blocks = 5 blocks. The <i>kind</i> of block doesn't change!");
        el.innerHTML = `<h1>Why the Bottom Stays 🧠</h1>
          <p>${frac(2, 8)} + ${frac(3, 8)}: every piece is an <b>eighth</b>.</p>
          <div class="row"><div class="center">${pie(8, [0, 1], { small: true })}<p>${frac(2, 8)}</p></div><b style="font-size:2rem">+</b>
            <div class="center">${pie(8, [2, 3, 4], { small: true })}<p>${frac(3, 8)}</p></div><b style="font-size:2rem">=</b>
            <div class="center">${pie(8, [0, 1, 2, 3, 4], { small: true })}<p>${frac(5, 8)}</p></div></div>
          <p>2 eighths + 3 eighths = <b>5 eighths</b>. Just like 2 apples + 3 apples = 5 apples 🍎</p>
          <p class="center"><span class="tag">Add the tops. Keep the bottom.</span></p>`;
        api.complete();
      },
      (el, api) => { say("Add the pieces! I'll match the questions to you."); runQuiz(el, api, [addQ, addQ, addQ, addQ], `<h1>Add the Pieces 🍰</h1>`); },
      (el, api) => { say("Colour the bar to show the answer."); runBuild(el, api, [buildT, buildT, buildT], `<h1>Build the Answer 🏗️</h1>`); },
      (el, api) => { say("How many more pieces make a whole?"); runQuiz(el, api, [wholeQ, wholeQ, wholeQ], `<h1>Make a Whole 🌕</h1>`); },
      // 6 — one bottom is a multiple of the other
      (el, api) => {
        say("Now the pieces are <b>different sizes</b>! Remember equal fractions: we can cut the big pieces smaller.");
        runQuiz(el, api, [multQ, multQ, multQ], `<h1>Different Sizes, Easy Match 🔁</h1><p>Use what you know: ${frac(1, 2, "sm")} = ${frac(2, 4, "sm")}. Make the bottoms match, then add!</p><hr>`);
      },
      // 7 — common denominator explorer
      (el, api) => {
        say("Here's the big trick: cut both fractions into the <b>same size pieces</b>, then add. Try the examples!");
        const sets = [[1, 2, 1, 3], [1, 2, 1, 5], [1, 2, 2, 5], [2, 3, 1, 6], [1, 4, 3, 8]], seen = new Set();
        el.innerHTML = `<h1>Common Pieces 🧩</h1><div class="tools" id="tl"></div><div id="ex"></div>
          <div id="prog" data-label="Try 3 examples" data-total="3"></div>`;
        const draw = (i) => {
          const [a, b, c, d] = sets[i], u = unlike(a, b, c, d);
          el.querySelector("#ex").innerHTML = `
            <p><b>1.</b> Different-size pieces:</p>${stack(fb(a, b), fb(c, d))}
            <p><b>2.</b> Cut both into <b>${u.L}ths</b> (the same size):</p>${conv(u)}
            <p class="center">${frac(a, b, "sm")} = ${frac(u.A, u.L, "sm")} &nbsp;&nbsp; ${frac(c, d, "sm")} = ${frac(u.C, u.L, "sm")}</p>
            <p><b>3.</b> Now add the pieces:</p>${stack(barRow("", barAB(u.L, u.A, u.C)))}
            <p class="big-eq center">${frac(a, b)} + ${frac(c, d)} = ${frac(u.n, u.L)}</p>`;
        };
        el.querySelector("#tl").innerHTML = sets.map((s, i) => `<button class="btn chip choice" data-i="${i}">${s[0]}/${s[1]} + ${s[2]}/${s[3]}</button>`).join("");
        el.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => {
          seen.add(b.dataset.i); draw(+b.dataset.i); hop();
          Shelly.prog(el, Math.min(3, seen.size), 3, "Try 3 examples");
          if (seen.size >= 3) { say("Same-size pieces first, then add. That's how ½ + ⅓ = ⅚! 🎉"); api.complete(); }
        }));
        draw(0);
      },
      // 8 — unlike quiz
      (el, api) => { say("Different bottoms! Cut into the same size pieces first."); runQuiz(el, api, [unlikeQ, unlikeQ, unlikeQ, unlikeQ], `<h1>Add the Different Ones 🌈</h1>`); },
      // 9 — final
      (el, api) => {
        say("Final challenge — all kinds of fraction adding! 🏆");
        runQuiz(el, api, [addQ, wholeQ, multQ, unlikeQ, unlikeQ], `<h1>Adding Challenge 🏆</h1>`,
          { onDone: () => { api.complete(); celebrate(el, api.lesson); } });
      },
    ],
  });
})();
