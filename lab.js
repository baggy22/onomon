/* Lesson 5 — Fraction Lab: free play */
(() => {
  const { frac, bar, pie, say, hop, range, pick, gcd, lcm } = Shelly;
  const SIZES = [1, 2, 3, 4, 5, 6, 8, 10, 12];
  const TARGETS = [[1, 2], [3, 4], [2, 3], [5, 6], [3, 8], [2, 5], [7, 10], [1, 3]];

  Shelly.add({
    id: "lab", group: "addf", order: 5, emoji: "🧪", title: "Fraction Lab", badge: "Lab Scientist",
    blurb: "Free play! Build bars, spot equal fractions, add them up, take on challenges.",
    pages: [(el, api) => {
      say("Welcome to the Fraction Lab! Add bars, colour them in, and see what Jelly discovers. 🧪");
      const rows = []; // {d, on:Set}
      let target = null, last = -1;
      el.innerHTML = `<h1>🧪 Fraction Lab</h1>
        <p>Tap a size to add a bar. Tap the pieces to colour them. Add as many bars as you like!</p>
        <div class="tools" id="adders">${SIZES.map((d) => `<button class="btn chip choice" data-d="${d}">+ 1/${d}</button>`).join("")}</div>
        <div id="rows"></div><div class="report" id="report">Add a bar to begin!</div>
        <div class="row" id="pv"></div>
        <div class="row"><button class="btn" id="rand">🎲 Challenge me</button><button class="btn ghost" id="clr">Clear all</button></div>
        <div class="center" id="chal"></div>`;
      const q = (s) => el.querySelector(s);

      const report = () => {
        const parts = [], eq = [];
        rows.forEach((r, i) => rows.forEach((s, j) => {
          if (j > i && r.on.size && s.on.size && r.on.size * s.d === s.on.size * r.d)
            eq.push(`<span class="eqtag">${frac(r.on.size, r.d, "sm")} = ${frac(s.on.size, s.d, "sm")} ✨</span>`);
        }));
        const live = rows.filter((r) => r.on.size);
        if (live.length) {
          const L = live.reduce((acc, r) => lcm(acc, r.d), 1);
          const n = live.reduce((acc, r) => acc + (r.on.size * L) / r.d, 0), g = gcd(n, L), nn = n / g, dd = L / g;
          const mixed = nn >= dd ? (nn % dd ? ` = ${Math.floor(nn / dd)} and ${frac(nn % dd, dd, "sm")}` : ` = ${nn / dd}`) : "";
          parts.push(`<p><b>All coloured bars added up:</b> ${live.map((r) => frac(r.on.size, r.d, "sm")).join(" + ")} = ${frac(nn, dd, "sm")}${mixed}</p>`);
        }
        if (eq.length) parts.push(`<p><b>Equal fractions found:</b> ${eq.join("")}</p>`);
        q("#report").innerHTML = parts.join("") || (rows.length ? "Colour some pieces!" : "Add a bar to begin!");
      };
      const checkTarget = () => {
        if (!target) return;
        if (rows.some((r) => r.on.size * target[1] === target[0] * r.d && r.on.size > 0)) {
          Shelly.burst(26); hop(); say(`You made ${target[0]}/${target[1]}! 🎉 Want another challenge?`);
          q("#chal").innerHTML = `<span class="tag">✅ You made ${target[0]}/${target[1]}!</span>`; target = null;
        }
      };
      const draw = () => {
        q("#rows").innerHTML = rows.map((r, i) => `<div class="labrow" data-r="${i}">
          <div class="blabel">${frac(r.on.size, r.d, "mid")}</div>${bar(r.d, [...r.on], { clickable: true })}<button class="x" data-x="${i}" aria-label="remove">✕</button></div>`).join("");
        q("#pv").innerHTML = last >= 0 && rows[last] ? `<div class="center">${pie(rows[last].d, [...rows[last].on], { small: true })}<p class="label">as a pie</p></div>` : "";
        q("#rows").querySelectorAll(".cell").forEach((c) => c.addEventListener("click", () => {
          const i = +c.closest("[data-r]").dataset.r, k = +c.dataset.i, r = rows[i];
          r.on.has(k) ? r.on.delete(k) : r.on.add(k); last = i; draw(); report(); checkTarget();
        }));
        q("#rows").querySelectorAll("[data-x]").forEach((x) => x.addEventListener("click", () => { rows.splice(+x.dataset.x, 1); last = -1; draw(); report(); }));
      };
      q("#adders").querySelectorAll("[data-d]").forEach((b) => b.addEventListener("click", () => {
        if (rows.length >= 6) { say("That's plenty of bars! Remove one with ✕ to add another."); return; }
        rows.push({ d: +b.dataset.d, on: new Set() }); last = rows.length - 1; draw(); report(); hop();
      }));
      q("#clr").onclick = () => { rows.length = 0; last = -1; target = null; q("#chal").innerHTML = ""; draw(); report(); };
      q("#rand").onclick = () => {
        target = pick(TARGETS);
        q("#chal").innerHTML = `<p><b>Challenge:</b> make ${frac(target[0], target[1])} on any bar!</p>`;
        say(`Can you make <b>${target[0]}/${target[1]}</b>? Any bar works — even equal fractions count!`);
        checkTarget();
      };
      draw(); report();
      api.complete({ silent: true });
    }],
  });
})();
