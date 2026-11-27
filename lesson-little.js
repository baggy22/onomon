/* Little Explorers — Counting 1–10, The Number Line, Adding up to 10 */
(() => {
  const { say, hop, runQuiz, runBuild, opts, rand, pick, range, celebrate, emojis, numLine, seaEmoji, speak } = Shelly;
  const MAXES = [4, 7, 10];
  const nums = (correct, extra, level) => opts(correct, extra.filter((x) => x >= 0 && x <= 10), level === 0 ? 2 : 3);
  const done = (api, el) => ({ onDone: () => { api.complete(); celebrate(el, api.lesson); } });
  const pair = (level) => { const max = [5, 8, 10][level], s = 2 + rand(max - 1), a = 1 + rand(s - 1); return { a, b: s - a, s }; };
  const two = () => { const a = seaEmoji(); let b = seaEmoji(); while (b === a) b = seaEmoji(); return [a, b]; };

  /* ===== generators ===== */
  const howManyQ = (level) => {
    const n = 1 + rand(MAXES[level]), e = seaEmoji(), o = nums(n, [n + 1, n - 1, n + 2, n - 2], level);
    return { prompt: `How many ${e} can you count?`, visual: emojis(n, e), options: o.list, answer: o.answer,
      hint: "Touch each one and count: one, two, three…", help: `<p>Let's count together:</p>${emojis(n, e, { numbered: true })}` };
  };
  const moreQ = (level) => {
    const max = MAXES[level], x = 1 + rand(max); let y = 1 + rand(max); while (y === x || (level === 0 && Math.abs(x - y) < 2 && max > 2)) y = 1 + rand(max);
    const [ea, eb] = two(), more = Math.random() < 0.5, ans = more ? (x > y ? 0 : 1) : (x > y ? 1 : 0);
    return { prompt: `Which group has <b>${more ? "more" : "fewer"}</b>?`,
      visual: `<div class="center">${emojis(x, ea)}<p><b>A</b></p></div><div class="center">${emojis(y, eb)}<p><b>B</b></p></div>`,
      options: ["A", "B"], answer: ans, hint: "Count each group, then compare the numbers.",
      help: `<p>A has <b>${x}</b>. B has <b>${y}</b>.</p>` };
  };
  const nextQ = (level) => {
    let seq, ans;
    if (level === 0) { const s = 1 + rand(5); seq = `${s}, ${s + 1}, ?`; ans = s + 2; }
    else if (level === 1) { const s = 1 + rand(6); seq = `${s}, ?, ${s + 2}`; ans = s + 1; }
    else if (Math.random() < 0.5) { const s = 4 + rand(7); seq = `${s}, ${s - 1}, ?`; ans = s - 2; }
    else { const s = 1 + rand(7); seq = `?, ${s + 1}, ${s + 2}`; ans = s; }
    const o = nums(ans, [ans + 1, ans - 1, ans + 2, ans - 2], level);
    return { prompt: `What number is missing?<br><span class="seq">${seq}</span>`, options: o.list, answer: o.answer,
      hint: "Count in order: 1, 2, 3, 4… Which number fits in the gap?" };
  };
  const putT = (level) => { const n = 1 + rand(MAXES[level]), e = seaEmoji(); return { prompt: `Put <b>${n}</b> ${e} in the tank!`, kind: "count", e, target: n }; };

  const whereQ = (level) => {
    const k = rand([6, 9, 11][level]), o = nums(k, [k + 1, k - 1, k + 2, k - 2], level);
    return { prompt: "Which number is Jelly on? 💜", visual: numLine(10, { marker: k }), options: o.list, answer: o.answer,
      hint: "Look at the number right under the heart!" };
  };
  const tapT = (level) => { const k = rand([6, 9, 11][level]); return { prompt: `Tap the number <b>${k}</b> on the line`, kind: "line", target: k }; };
  const missLineQ = (level) => {
    const k = [1 + rand(5), 1 + rand(8), 1 + rand(9)][level], o = nums(k, [k + 1, k - 1, k + 2, k - 2], level);
    return { prompt: "Which number is hiding under the ? ", visual: numLine(10, { hide: k }), options: o.list, answer: o.answer,
      hint: "Count along the line: what comes before and after the ?" };
  };
  const hopQ = (word = "hops") => (level) => {
    const { a, b, s } = pair(level), o = nums(s, [s + 1, s - 1, a, s + 2], level);
    return { prompt: `Jelly starts on <b>${a}</b> and ${word} <b>${b}</b> forward. Where does Jelly land?`, visual: numLine(10, { marker: a }),
      options: o.list, answer: o.answer, hint: `Hop ${b} times to the right, counting each hop.`,
      help: `<p>Start at ${a}, then count: ${Array.from({ length: b }, (_, i) => a + i + 1).join(", ")}.</p>${numLine(10, { path: [a, s], marker: a })}` };
  };

  const countAllQ = (level) => {
    const { a, b, s } = pair(level), [ea, eb] = two(), o = nums(s, [s + 1, s - 1, s + 2, s - 2], level);
    return { prompt: `<b>${a} + ${b}</b> = ?`, visual: `<div class="emogroups">${emojis(a, ea)}<b class="plus">+</b>${emojis(b, eb)}</div>`,
      options: o.list, answer: o.answer, hint: "Count all of them together!",
      help: `<p>Count them all:</p>${emojis(a, ea, { numbered: true })}${emojis(b, eb, { numbered: false })}<p>Start at ${a}, then count ${b} more.</p>` };
  };
  const addMissQ = (level) => {
    const { a, b, s } = pair(level), [ea] = two(), o = nums(b, [b + 1, b - 1, a, b + 2], level);
    return { prompt: `<b>${a} + ? = ${s}</b> &nbsp; How many more?`,
      visual: `<div class="emogroups">${emojis(a, ea)}<b class="plus">+</b>${emojis(b, "❔")}</div>`,
      options: o.list, answer: o.answer, hint: `Count up from ${a} to ${s}.`,
      help: `<p>Start at <b>${a}</b> and count up to <b>${s}</b>. How many counts?</p>` };
  };
  const addBuildT = (level) => { const { a, b } = pair(level), [ea, eb] = two();
    return { prompt: `Show <b>${a} + ${b}</b>: ${a} ${ea} and ${b} ${eb}`, kind: "emojisum", ea, eb, a, b }; };

  /* ===== lessons ===== */
  Shelly.reg("little", "count", howManyQ, moreQ, nextQ);
  Shelly.reg("little", "nline", whereQ, missLineQ, hopQ());
  Shelly.reg("little", "ladd", countAllQ, hopQ("adds"), addMissQ);
  Shelly.add({
    group: "little", id: "count", order: 10, emoji: "🔢", title: "Counting 1 to 10", badge: "Counting Star",
    blurb: "Tap to count sea friends, put numbers in the tank, more or fewer.",
    pages: [
      // 1 — tap to count
      (el, api) => {
        say("Hi! I'm Jelly! Let's count my sea friends. Touch each one!");
        let groups = 0, n, e, count;
        el.innerHTML = `<h1>Let's Count! 🔢</h1><p class="center">Touch each friend to count it.</p>
          <div class="row" id="grp"></div><p class="center big-eq" id="tot"></p><div class="row" id="after"></div>
          <div id="prog" data-label="Count 3 groups" data-total="3"></div>`;
        const fresh = () => {
          n = 2 + rand(8); e = seaEmoji(); count = 0;
          el.querySelector("#after").innerHTML = ""; el.querySelector("#tot").textContent = "";
          el.querySelector("#grp").innerHTML = emojis(n, e).replace('class="emo"', 'class="emo tap"');
          el.querySelectorAll(".e").forEach((s) => s.addEventListener("click", () => {
            if (s.classList.contains("counted")) return;
            count++; s.classList.add("counted"); s.insertAdjacentHTML("beforeend", `<small>${count}</small>`);
            speak(String(count)); hop();
            if (count === n) {
              groups++; el.querySelector("#tot").innerHTML = `${n} ${e}!`;
              Shelly.prog(el, Math.min(3, groups), 3, "Count 3 groups");
              setTimeout(() => say(`There are ${n}! Great counting!`), 700);
              if (groups >= 3) api.complete();
              el.querySelector("#after").innerHTML = `<button class="btn" id="again">Count another group</button>`;
              el.querySelector("#again").onclick = fresh;
            }
          }));
        };
        fresh();
      },
      (el, api) => { say("How many can you count?"); runQuiz(el, api, [howManyQ, howManyQ, howManyQ, howManyQ], `<h1>How Many? 🐠</h1>`); },
      (el, api) => { say("Fill the tank! Use plus and minus."); runBuild(el, api, [putT, putT, putT], `<h1>Fill the Tank 🐟</h1>`); },
      (el, api) => { say("Which group has more? Count both!"); runQuiz(el, api, [moreQ, moreQ, moreQ], `<h1>More or Fewer? ⚖️</h1>`); },
      (el, api) => { say("What number comes next? Count in order!"); runQuiz(el, api, [nextQ, nextQ, nextQ, nextQ], `<h1>What Comes Next? ➡️</h1>`); },
      (el, api) => { say("Counting challenge! You can do it!"); runQuiz(el, api, [howManyQ, moreQ, nextQ, howManyQ], `<h1>Counting Challenge 🏆</h1>`, done(api, el)); },
    ],
  });

  Shelly.add({
    group: "little", id: "nline", order: 11, emoji: "📏", title: "The Number Line", badge: "Line Hopper",
    blurb: "Hop along the line from 0 to 10 with Jelly.",
    pages: [
      // 1 — hop around
      (el, api) => {
        say("This is a number line! Tap a number, or press the arrows to hop with me!");
        let pos = 0; const seen = new Set();
        el.innerHTML = `<h1>Hop Along! 💜</h1><p class="center">Numbers go in order from 0 to 10.</p>
          <div id="nl"></div><div class="row"><button class="btn choice" id="bk">⬅️</button><span class="big-eq" id="at"></span><button class="btn choice" id="fw">➡️</button></div>
          <div id="prog" data-label="Visit 5 different numbers" data-total="5"></div>`;
        const draw = () => {
          el.querySelector("#nl").innerHTML = numLine(10, { marker: pos, clickable: true });
          el.querySelector("#at").textContent = pos;
          el.querySelectorAll(".tick").forEach((t) => (t.onclick = () => go(+t.dataset.v)));
        };
        const go = (v) => {
          const prev = pos; pos = Math.max(0, Math.min(10, v)); if (pos !== prev) seen.add(pos); draw(); hop(); speak(String(pos));
          Shelly.prog(el, Math.min(5, seen.size), 5, "Visit 5 different numbers");
          if (seen.size >= 5) { api.complete(); }
        };
        el.querySelector("#bk").onclick = () => go(pos - 1);
        el.querySelector("#fw").onclick = () => go(pos + 1);
        draw();
      },
      (el, api) => { say("Which number is Jelly standing on?"); runQuiz(el, api, [whereQ, whereQ, whereQ, whereQ], `<h1>Where is Jelly? 💜</h1>`); },
      (el, api) => { say("Tap the number I ask for!"); runBuild(el, api, [tapT, tapT, tapT], `<h1>Tap the Number 👆</h1>`); },
      (el, api) => { say("A number is hiding! Which one?"); runQuiz(el, api, [missLineQ, missLineQ, missLineQ], `<h1>Hiding Number 🙈</h1>`); },
      (el, api) => { say("Hop forward! Count each hop."); runQuiz(el, api, [hopQ(), hopQ(), hopQ()], `<h1>Hop Forward! 🦘</h1>`); },
      (el, api) => { say("Number line challenge!"); runQuiz(el, api, [whereQ, missLineQ, hopQ(), whereQ], `<h1>Number Line Challenge 🏆</h1>`, done(api, el)); },
    ],
  });

  Shelly.add({
    group: "little", id: "ladd", order: 12, emoji: "🧮", title: "Adding up to 10", badge: "Adding Star",
    blurb: "Put groups together and hop on the number line.",
    pages: [
      (el, api) => {
        say("Adding means putting groups together! Press plus to add friends to each group.");
        const [ea, eb] = two(), seen = new Set();
        el.innerHTML = `<h1>Put Together ➕</h1><div id="ad"></div><div id="prog" data-label="Make 3 different sums" data-total="3"></div>`;
        Shelly.emojiAdder(el.querySelector("#ad"), ea, eb, (v) => {
          if (v.a > 0 && v.b > 0) { seen.add(`${v.a}+${v.b}`); speak(`${v.a} plus ${v.b} is ${v.a + v.b}`); }
          Shelly.prog(el, Math.min(3, seen.size), 3, "Make 3 different sums");
          if (seen.size >= 3) api.complete();
        });
      },
      (el, api) => { say("Count them all together!"); runQuiz(el, api, [countAllQ, countAllQ, countAllQ, countAllQ], `<h1>Count Them All 🐠</h1>`); },
      (el, api) => { say("Adding is hopping forward on the number line!"); runQuiz(el, api, [hopQ("adds"), hopQ("adds"), hopQ("adds")], `<h1>Hop to Add 🦘</h1>`); },
      (el, api) => { say("Your turn! Make the groups."); runBuild(el, api, [addBuildT, addBuildT, addBuildT], `<h1>Make the Sum 🏗️</h1>`); },
      (el, api) => { say("Some friends are hiding! How many?"); runQuiz(el, api, [addMissQ, addMissQ, addMissQ], `<h1>How Many More? 🕵️</h1>`); },
      (el, api) => { say("Adding challenge! You've got this!"); runQuiz(el, api, [countAllQ, hopQ("adds"), addMissQ, countAllQ], `<h1>Adding Challenge 🏆</h1>`, done(api, el)); },
    ],
  });
})();
