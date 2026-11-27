/* Lesson 3 — Equal fractions: 1/2 = 2/4 = 4/8 (bars/blocks, denominators up to 10) */
(() => {
  const { frac, bar, barRow, say, hop, runQuiz, runBuild, opts, rand, pick, range, celebrate } = Shelly;

  const eqBars = (a, b, m) =>
    `<div class="stack">
       ${Shelly.barRow(frac(a, b), bar(b, range(a)))}
       ${Shelly.barRow(frac(a * m, b * m), bar(b * m, range(a * m)))}
     </div>`;

  // [a, b, m] pools: a/b = (a*m)/(b*m), denominators kept ≤ 10
  const POOLS = [
    [[1, 2, 2], [1, 3, 2], [1, 2, 4]],
    [[1, 2, 3], [2, 3, 2], [1, 4, 2], [3, 4, 2], [1, 3, 3]],
    [[2, 5, 2], [1, 5, 2], [1, 2, 5], [3, 5, 2], [2, 3, 3], [1, 4, 2]],
  ];
  const fillQ = (level) => {
    const [a, b, m] = pick(POOLS[level]), t = a * m;
    const o = opts(t, [t + 1, t - 1, a + m, t + 2].filter((x) => x > 0), level === 0 ? 2 : 3);
    return {
      prompt: `${frac(a, b)} = ${frac("?", b * m)} &nbsp; What number goes in the ? spot`,
      visual: `<div class="stack">${barRow(frac(a, b), bar(b, range(a)))}${barRow(frac("?", b * m), bar(b * m, []))}</div>`,
      options: o.list, answer: o.answer,
      hint: `Both bars show the same amount. The bottom is cut into ${b * m} pieces — how many are coloured?`,
      help: `<p>Every piece of the top bar is cut into <b>${m}</b> smaller pieces, so the coloured count is ${a} × ${m}.</p>${eqBars(a, b, m)}`,
    };
  };
  const sameQ = (level) => {
    const [a, b, m] = pick(POOLS[level]);
    const c = frac(a * m, b * m);
    const o = opts(c, [frac(a, b * m), frac(a * m, b * m + 1), frac(a + 1, b * m), frac(a * m + 1, b)], level === 0 ? 2 : 3);
    return {
      prompt: `Which fraction is the <b>same amount</b> as ${frac(a, b)}?`,
      visual: `<div class="stack">${barRow(frac(a, b), bar(b, range(a)))}</div>`,
      options: o.list, answer: o.answer,
      hint: "Multiply the top AND the bottom by the same number.",
      help: `<p>Try <b>×${m}</b> on both numbers: ${frac(`${a}×${m}`, `${b}×${m}`, "sm")} = ${frac(a * m, b * m, "sm")}.</p>`,
    };
  };
  const matchT = (level) => {
    const [a, b, m] = pick(POOLS[level]);
    return {
      prompt: `Colour the bottom bar so it's the <b>same amount</b> as ${frac(a, b)}.`,
      ref: Shelly.barRow(frac(a, b), bar(b, range(a))), kind: "bar", n: b * m, target: a * m,
    };
  };

  Shelly.add({
    id: "equal", group: "learn", order: 3, emoji: "⚖️", title: "Equal Fractions", badge: "Equal Explorer",
    blurb: "See why 1/2 = 2/4 = 4/8 using blocks you can cut smaller.",
    pages: [
      // 1 — cut it smaller
      (el, api) => {
        say("Same amount, different name! Cut every piece into smaller ones with the ✂️ buttons.");
        const seen = new Set();
        el.innerHTML = `<h1>Two Names, One Amount ✂️</h1>
          <p>Start with ${frac(1, 2)}. Cut each piece into <b>smaller equal pieces</b> — the coloured part stays exactly the same size!</p>
          <div id="eq"></div>
          <div class="row">${[1, 2, 3, 4, 5].map((m) => `<button class="btn choice" data-m="${m}">✂️ ×${m}</button>`).join("")}</div>
          <p class="center label" id="prog">Try 3 different cuts (not ×1): 0 / 3</p>`;
        const draw = (m) => { el.querySelector("#eq").innerHTML = eqBars(1, 2, m); };
        draw(1);
        el.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => {
          const m = +b.dataset.m; if (m > 1) seen.add(m); draw(m); hop();
          el.querySelector("#prog").textContent = `Try 3 different cuts (not ×1): ${Math.min(3, seen.size)} / 3`;
          if (m > 1) say(`${frac(1, 2, "sm")} = ${frac(m, 2 * m, "sm")} — same amount of the bar! 🎉`);
          if (seen.size >= 3) api.complete();
        }));
      },
      // 2 — the rule: multiply top and bottom
      (el, api) => {
        say("Pick a fraction, then cut it! Watch what happens to the top and bottom numbers.");
        const bases = [[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [1, 4]];
        const st = { bi: 0, m: 1 }, seen = new Set();
        el.innerHTML = `<h1>The Secret Rule 🗝️</h1>
          <div class="tools" id="bases"></div><div id="eq"></div>
          <div class="row" id="ms"></div><p class="center" id="rule"></p>
          <p class="center label" id="prog">Find 4 equal fractions: 0 / 4</p>`;
        const draw = () => {
          const [a, b] = bases[st.bi], maxM = Math.floor(10 / b);
          if (st.m > maxM) st.m = maxM;
          el.querySelector("#bases").innerHTML = bases.map((x, i) => `<button class="btn chip choice ${i === st.bi ? "right" : ""}" data-b="${i}">${x[0]}/${x[1]}</button>`).join("");
          el.querySelector("#ms").innerHTML = Array.from({ length: maxM }, (_, i) => `<button class="btn choice" data-m="${i + 1}">✂️ ×${i + 1}</button>`).join("");
          el.querySelector("#eq").innerHTML = eqBars(a, b, st.m);
          el.querySelector("#rule").innerHTML = st.m > 1
            ? `Top: ${a} × ${st.m} = <b class="top-c">${a * st.m}</b> &nbsp; Bottom: ${b} × ${st.m} = <b class="bot-c">${b * st.m}</b><br>Multiply <b>top and bottom</b> by the same number!`
            : "Choose a cut to see the rule.";
          el.querySelectorAll("[data-b]").forEach((x) => (x.onclick = () => { st.bi = +x.dataset.b; st.m = 1; draw(); }));
          el.querySelectorAll("[data-m]").forEach((x) => (x.onclick = () => {
            st.m = +x.dataset.m; if (st.m > 1) seen.add(`${a}/${b}x${st.m}`);
            hop(); draw(); el.querySelector("#prog").textContent = `Find 4 equal fractions: ${Math.min(4, seen.size)} / 4`;
            if (seen.size >= 4) { say("You found the secret: multiply top and bottom by the same number and the amount never changes! ⭐"); api.complete(); }
          }));
        };
        draw();
      },
      // 3 — fraction wall
      (el, api) => {
        say("This is a <b>fraction wall</b>. Pick a fraction and see every row that matches it!");
        const rows = [1, 2, 3, 4, 5, 6, 8, 10], picks = [[1, 2], [1, 4], [1, 3], [3, 4], [2, 3], [1, 5]], seen = new Set();
        el.innerHTML = `<h1>The Fraction Wall 🧱</h1>
          <div class="tools" id="pk">${picks.map((p, i) => `<button class="btn chip choice" data-i="${i}">${p[0]}/${p[1]}</button>`).join("")}</div>
          <div id="wall" class="stack"></div><p class="center" id="note">Tap a fraction above.</p>
          <p class="center label" id="prog">Try 3 fractions: 0 / 3</p>`;
        const draw = (a, b) => {
          const match = [];
          el.querySelector("#wall").innerHTML = rows.map((r) => {
            const ok = (a * r) % b === 0, k = ok ? (a * r) / b : 0;
            if (ok && r !== b) match.push(frac(k, r, "sm"));
            return barRow(frac(k || "·", r, "sm"), bar(r, range(k)));
          }).join("");
          el.querySelector("#note").innerHTML = `${frac(a, b, "sm")} = ${match.length ? match.join(" = ") : "(no other row matches)"}`;
        };
        draw(0, 1);
        el.querySelectorAll("[data-i]").forEach((x) => x.addEventListener("click", () => {
          const [a, b] = picks[+x.dataset.i]; seen.add(x.dataset.i); draw(a, b); hop();
          el.querySelector("#prog").textContent = `Try 3 fractions: ${Math.min(3, seen.size)} / 3`;
          if (seen.size >= 3) api.complete();
        }));
      },
      (el, api) => { say("What goes in the ? spot? Use the bars to check."); runQuiz(el, api, [fillQ, fillQ, fillQ, fillQ], `<h1>Fill the Blank ✏️</h1>`); },
      (el, api) => { say("Which fraction is the same amount?"); runQuiz(el, api, [sameQ, sameQ, sameQ, sameQ], `<h1>Same Amount! 🟰</h1>`); },
      (el, api) => { say("Match the top bar by colouring the bottom bar."); runBuild(el, api, [matchT, matchT, matchT], `<h1>Match the Bar 🎨</h1>`); },
      (el, api) => {
        say("Final mix of equal fractions! 🏆");
        runQuiz(el, api, [fillQ, sameQ, fillQ, sameQ], `<h1>Equal Fractions Challenge 🏆</h1>`,
          { onDone: () => { api.complete(); celebrate(el, api.lesson); } });
      },
    ],
  });
})();
