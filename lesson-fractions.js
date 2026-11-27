/* Lesson 1 — What is a fraction? (10 pages) */
(() => {
  const { frac, fracColored, pie, say, hop, runQuiz, runBuild, opts, rand, pick, range, celebrate } = Shelly;
  const school = (total, orange) => `<div class="fish">${"🐠".repeat(orange)}${"🐟".repeat(total - orange)}</div>`;

  // ---- adaptive question generators (level 0 easy … 2 tricky) ----
  const nameQ = (level) => {
    const n = pick([[2, 3, 4], [4, 5, 6], [6, 8, 10]][level]), k = 1 + rand(n - 1);
    const o = opts(frac(k, n), [frac(k + 1, n), frac(k, n + 1), frac(n - k, n), frac(k, k + 1)], level === 0 ? 2 : 3);
    return {
      prompt: "What fraction is coloured?", visual: pie(n, range(k)), options: o.list, answer: o.answer,
      hint: "Count ALL the slices for the bottom, then the coloured ones for the top.",
      help: `<p>There are <b class="bot-c">${n}</b> slices in all (bottom) and <b class="top-c">${k}</b> are coloured (top).</p>`,
    };
  };
  const fishQ = (level) => {
    const total = pick([[3, 4], [4, 5, 6], [6, 7, 8]][level]), orange = 1 + rand(total - 1);
    const o = opts(frac(orange, total), [frac(total - orange, total), frac(orange, total + 1), frac(total, orange)], level === 0 ? 2 : 3);
    return {
      prompt: "What fraction of the fish are <b>orange</b> 🐠?", visual: school(total, orange), options: o.list, answer: o.answer,
      hint: "Total fish = bottom number. Orange fish = top number.",
      help: `<p>There are <b>${total}</b> fish in all and <b>${orange}</b> are orange.</p>`,
    };
  };
  const compareQ = (level) => {
    const pairs = [[[1, 2], [1, 4]], [[1, 4], [1, 2]], [[1, 3], [1, 6]], [[1, 2], [1, 3]]];
    const pairs2 = [[[1, 3], [1, 8]], [[3, 8], [5, 8]], [[1, 5], [1, 10]], [[2, 4], [3, 4]], [[1, 6], [1, 3]]];
    const [x, y] = level === 0 ? pick(pairs.slice(0, 2)) : level === 1 ? pick(pairs) : pick(pairs2);
    const bigger = Math.random() < 0.5, xBig = x[0] * y[1] > y[0] * x[1];
    const ans = bigger ? (xBig ? 0 : 1) : (xBig ? 1 : 0);
    const side = (f) => `<div class="center">${pie(f[1], range(f[0]), { small: true })}<p>${frac(f[0], f[1])}</p></div>`;
    return {
      prompt: `Which fraction is <b>${bigger ? "bigger" : "smaller"}</b>?`, visual: side(x) + side(y),
      options: [frac(x[0], x[1]), frac(y[0], y[1])], answer: ans,
      hint: "Look at the coloured part of each pie. Which takes up more room?",
      help: "<p>Remember: a <b>bigger bottom number</b> means <b>smaller pieces</b>!</p>",
    };
  };
  const topBotQ = (level) => {
    const n = pick([[3, 4], [4, 5, 6], [6, 8, 10]][level]), k = 1 + rand(n - 1);
    const o = opts(frac(k, n), [frac(n, k), frac(k + 1, n), frac(k, n + 1), frac(n - k, n)], level === 0 ? 2 : 3);
    return {
      prompt: `Which fraction means <b>${k} out of ${n}</b> equal parts?`, options: o.list, answer: o.answer,
      hint: "The part we have goes on top. The total number of equal parts goes on the bottom.",
      help: `<p>${k} coloured out of ${n}:</p><div class="row">${pie(n, range(k), { small: true })}</div><p>Top = coloured parts (${k}). Bottom = all the parts (${n}).</p>`,
    };
  };
  const colourT = (level) => {
    const [n, k] = pick([[[2, 1], [4, 1], [3, 1], [4, 2]], [[3, 2], [4, 3], [5, 2], [6, 1]], [[6, 5], [8, 3], [8, 5], [10, 3]]][level]);
    return { prompt: `Colour in ${fracColored(k, n, "mid")}`, kind: "pie", n, target: k };
  };

  Shelly.reg("fractions", "fractions", topBotQ, nameQ, fishQ, compareQ);
  Shelly.add({
    id: "fractions", group: "learn", order: 1, emoji: "🥧", title: "What is a Fraction?", badge: "Fraction Explorer",
    blurb: "Wholes, equal parts, halves, quarters, top & bottom numbers.",
    pages: [
      // 1 — whole
      (el, api) => {
        say("Hi! I'm Jelly the jellyfish! 💜 Today we'll learn about <b>fractions</b>. Ready to dive in?");
        el.innerHTML = `<h1>Meet the Whole 🌊</h1>
          <p>Yesterday I baked one big round <b>kelp pie</b>. All of it together, nothing missing, is called a <b>whole</b>.</p>
          <div class="row">${pie(1)}</div>
          <p class="center"><span class="tag">1 whole pie</span></p>
          <p>A fraction is a way to talk about <b>part of a whole</b>. Let's find out how!</p>`;
        api.complete();
      },
      // 2 — splitting
      (el, api) => {
        say("My friend Crab wants some pie! Tap a number to cut the pie into that many pieces. Try three different ones!");
        const tried = new Set();
        el.innerHTML = `<h1>Cutting the Pie ✂️</h1>
          <p>When we cut a whole into pieces that are all the <b>same size</b>, we call them <b>equal parts</b>.</p>
          <div class="row" id="pv">${pie(1)}</div>
          <p class="center" id="pt"><span class="tag">1 whole</span></p>
          <div class="row">${[2, 3, 4, 6, 8].map((n) => `<button class="btn choice" data-n="${n}">${n}</button>`).join("")}</div>
          <div id="prog" data-label="Try 3 different cuts" data-total="3"></div>`;
        el.querySelectorAll("[data-n]").forEach((b) => b.addEventListener("click", () => {
          const n = +b.dataset.n; tried.add(n);
          el.querySelector("#pv").innerHTML = pie(n);
          el.querySelector("#pt").innerHTML = `<span class="tag">${n} equal parts</span>`;
          Shelly.prog(el, Math.min(tried.size, 3), 3, "Try 3 different cuts");
          hop();
          if (tried.size >= 3) { say("Wow, so many ways to share! Every piece is the same size. That's what makes it fair. ⭐"); api.complete(); }
        }));
      },
      // 3 — equal or not
      (el, api) => {
        say("Fractions only work when the pieces are <b>equal</b>. Can you spot the fair cut?");
        const items = [
          { prompt: "Which pie was cut into <b>equal</b> parts?",
            visual: `<div>${pie(4, [], { angles: [40, 150, 70, 100] })}<p class="center">A</p></div><div>${pie(4)}<p class="center">B</p></div>`,
            options: ["A", "B"], answer: 1, hint: "In A some slices are huge and some tiny. Not fair!" },
          { prompt: "Which pie was cut into <b>equal</b> parts?",
            visual: `<div>${pie(3)}<p class="center">A</p></div><div>${pie(3, [], { angles: [200, 80, 80] })}<p class="center">B</p></div>`,
            options: ["A", "B"], answer: 0, hint: "In B one slice is much bigger than the others." },
          { prompt: "Which pie was cut into <b>equal</b> parts?",
            visual: `<div>${pie(6, [], { angles: [30, 90, 60, 60, 80, 40] })}<p class="center">A</p></div><div>${pie(6)}<p class="center">B</p></div>`,
            options: ["A", "B"], answer: 1, hint: "Look for the pie where every slice looks the same size." },
        ];
        runQuiz(el, api, items, `<h1>Fair Shares ⚖️</h1>`);
      },
      // 4 — halves and quarters
      (el, api) => {
        say("Tap the slices to colour them in. Meet <b>halves</b> and <b>quarters</b>!");
        let h = 0, q = 0;
        const check = () => { if (h === 1 && q === 1) { say("That's it! 1 of 2 is <b>one half</b>. 1 of 4 is <b>one quarter</b>. 🎉"); api.complete(); } };
        el.innerHTML = `<h1>Halves &amp; Quarters</h1>
          <p>Cut a whole into <b>2</b> equal parts: each is a <b>half</b>. Cut it into <b>4</b>: each is a <b>quarter</b>.</p>
          <p class="center label">Colour in <b>exactly one</b> slice of each pie.</p>
          <div class="row">
            <div class="center"><div id="hp"></div><p>${frac(1, 2)} = one half</p></div>
            <div class="center"><div id="qp"></div><p>${frac(1, 4)} = one quarter</p></div>
          </div>`;
        Shelly.shadeWidget(el.querySelector("#hp"), "pie", 2, (s) => { h = s.length; check(); });
        Shelly.shadeWidget(el.querySelector("#qp"), "pie", 4, (s) => { q = s.length; check(); });
      },
      // 5 — numerator / denominator tuner (interactive)
      (el, api) => {
        say("Every fraction has two numbers with special jobs. Use the + and − buttons to play with them!");
        const v = { n: 1, d: 4 }, seenD = new Set([4]);
        let challenge = false;
        el.innerHTML = `<h1>The Two Numbers</h1>
          <div class="row"><div id="pv"></div><div id="fv" class="center"></div></div>
          <div class="row">
            <div class="stepper center"><div class="label top-c">Top = numerator</div>
              <button class="btn choice sm" id="tm">−</button><b class="sval" id="tv"></b><button class="btn choice sm" id="tp">+</button></div>
            <div class="stepper center"><div class="label bot-c">Bottom = denominator</div>
              <button class="btn choice sm" id="bm">−</button><b class="sval" id="bv"></b><button class="btn choice sm" id="bp">+</button></div>
          </div>
          <p class="center" id="expl"></p>
          <p class="label center">Trick: <b>D</b>enominator = <b>D</b>own below. 🐚</p>
          <div id="chal" class="center"></div>`;
        const q = (s) => el.querySelector(s);
        const draw = () => {
          q("#pv").innerHTML = pie(v.d, range(v.n));
          q("#fv").innerHTML = fracColored(v.n, v.d);
          q("#tv").textContent = v.n; q("#bv").textContent = v.d;
          q("#expl").innerHTML = `The whole is cut into <b class="bot-c">${v.d}</b> equal part${v.d > 1 ? "s" : ""}, and we have <b class="top-c">${v.n}</b> of them.`;
        };
        const startChallenge = () => {
          challenge = true;
          say("Great exploring! Now a challenge: can you make <b>3 out of 8</b>?");
          q("#chal").innerHTML = `<hr><p><b>Challenge:</b> make ${frac(3, 8)}</p><button class="btn" id="chk">Check ✓</button><p id="cm" class="label"></p>`;
          q("#chk").onclick = () => {
            if (v.n === 3 && v.d === 8) { hop(); say("Yes! 3 on top (parts we have), 8 on the bottom (parts in the whole)! 🎉"); q("#chk").disabled = true; api.complete(); }
            else q("#cm").textContent = `You have ${v.n}/${v.d}. We need 3 on top and 8 on the bottom.`;
          };
        };
        const change = () => { seenD.add(v.d); draw(); if (seenD.size >= 3 && !challenge) startChallenge(); };
        q("#tp").onclick = () => { v.n = Math.min(v.d, v.n + 1); change(); };
        q("#tm").onclick = () => { v.n = Math.max(0, v.n - 1); change(); };
        q("#bp").onclick = () => { v.d = Math.min(10, v.d + 1); change(); };
        q("#bm").onclick = () => { v.d = Math.max(1, v.d - 1); v.n = Math.min(v.n, v.d); change(); };
        draw();
      },
      // 6 — colour it
      (el, api) => {
        say("Your turn to be the artist! Colour the pie to match the fraction, then press Check.");
        runBuild(el, api, [colourT, colourT, colourT, colourT], `<h1>Colour It In 🎨</h1>`);
      },
      // 7 — read the fraction
      (el, api) => {
        say("Now flip it around. Look at the pie and tell me the fraction!");
        runQuiz(el, api, [nameQ, nameQ, nameQ, nameQ], `<h1>Name That Fraction 🔍</h1>`);
      },
      // 8 — fractions of a group
      (el, api) => {
        say("Fractions aren't only for pies — they work for groups too! Look at my fish friends.");
        runQuiz(el, api, [fishQ, fishQ, fishQ],
          `<h1>Fish Fractions 🐠</h1><p>This school has <b>5</b> fish and <b>2</b> are orange. So ${frac(2, 5)} of the fish are orange!</p><div class="row">${school(5, 2)}</div><hr>`);
      },
      // 9 — comparing
      (el, api) => {
        say("Here's a sneaky secret: the <b>bigger</b> the bottom number, the <b>smaller</b> each piece!");
        runQuiz(el, api, [compareQ, compareQ, compareQ], `<h1>Which is Bigger? 🐋</h1>`);
      },
      // 10 — final challenge
      (el, api) => {
        say("Last page! A little mix of everything. You've got this! 🏆");
        runQuiz(el, api, [topBotQ, nameQ, fishQ, compareQ], `<h1>Final Challenge 🏆</h1>`,
          { onDone: () => { api.complete(); celebrate(el, api.lesson); } });
      },
    ],
  });
})();
