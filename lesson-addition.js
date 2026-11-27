/* Lesson 2 — Adding with blocks (totals up to 10) */
(() => {
  const { blocks, say, hop, runQuiz, runBuild, opts, rand, pick, celebrate } = Shelly;

  // a + b = s, with the biggest total depending on level
  const pair = (level) => {
    const max = [5, 8, 10][level], s = 2 + rand(max - 1), a = 1 + rand(s - 1);
    return { a, b: s - a, s };
  };
  const near = (s) => [s + 1, s - 1, s + 2, s - 2].filter((x) => x > 0);

  const countQ = (level) => {
    const { a, b, s } = pair(level), o = opts(s, near(s), level === 0 ? 2 : 3);
    return {
      prompt: `How many blocks in all?  <b>${a} + ${b}</b>`, visual: blocks(a, b), options: o.list, answer: o.answer,
      hint: "Count the purple blocks, then keep counting the pink ones!",
      help: `<p>Purple: <b>${a}</b>. Pink: <b>${b}</b>. Start at ${a} and count on ${b} more: ${Array.from({ length: b }, (_, i) => a + i + 1).join(", ")}.</p>`,
    };
  };
  const tenQ = (level) => {
    const a = 1 + rand(9), lo = [6, 3, 1][level], aa = Math.max(a, lo), need = 10 - aa;
    const o = opts(need, [aa, need + 1, need - 1, need + 2].filter((x) => x > 0), level === 0 ? 2 : 3);
    return {
      prompt: `The frame holds 10. You have <b>${aa}</b>. How many more to <b>fill it up</b>?`, visual: blocks(aa, 0),
      options: o.list, answer: o.answer, hint: "Count the empty squares!",
      help: `<p>Count the empty squares in the frame: that's how many more you need.</p>`,
    };
  };
  const missQ = (level) => {
    const { a, b, s } = pair(level), o = opts(b, [b + 1, b - 1, a, b + 2].filter((x) => x > 0), level === 0 ? 2 : 3);
    return {
      prompt: `<b>${a} + ? = ${s}</b> &nbsp; What's the missing number?`, visual: blocks(a, b, { q: true }),
      options: o.list, answer: o.answer, hint: "Count the ? squares — or count up from " + a + " to " + s + ".",
      help: `<p>Start at <b>${a}</b> and count up to <b>${s}</b>. How many steps did you take?</p>`,
    };
  };
  const buildT = (level) => {
    const { a, b } = pair(level);
    return { prompt: `Show <b>${a} + ${b}</b> with blocks: ${a} purple and ${b} pink.`, kind: "blocks", a, b };
  };

  Shelly.reg("little", "addition", countQ, tenQ, missQ);
  Shelly.add({
    id: "addition", group: "little", order: 13, emoji: "🧱", title: "Adding with Blocks", badge: "Block Builder",
    blurb: "Add numbers up to 10 using blocks you can build.",
    pages: [
      (el, api) => {
        say("Let's play with blocks! Use + and − to add purple and pink blocks. Try 4 different sums!");
        const seen = new Set();
        el.innerHTML = `<h1>Block Playground 🧱</h1>
          <p>Adding means putting groups together to find <b>how many in all</b>. The frame holds up to <b>10</b>.</p>
          <div id="bb"></div><div id="prog" data-label="Make 4 different sums" data-total="4"></div>`;
        Shelly.blocksBuilder(el.querySelector("#bb"), (v) => {
          if (v.a > 0 && v.b > 0) seen.add(`${v.a}+${v.b}`);
          Shelly.prog(el, Math.min(4, seen.size), 4, "Make 4 different sums");
          if (seen.size >= 4) { say("You're a block builder! Every sum just counts all the blocks together. ⭐"); api.complete(); }
        });
      },
      (el, api) => { say("Count the blocks. I'll match the questions to you!"); runQuiz(el, api, [countQ, countQ, countQ, countQ], `<h1>Count the Blocks 🔢</h1>`); },
      (el, api) => { say("Making <b>10</b> is a super skill. How many more to fill the frame?"); runQuiz(el, api, [tenQ, tenQ, tenQ], `<h1>Make 10 🔟</h1>`); },
      (el, api) => { say("You be the builder! Make the blocks for each sum, then press Check."); runBuild(el, api, [buildT, buildT, buildT], `<h1>Build the Sum 🏗️</h1>`); },
      (el, api) => { say("Some blocks are hiding! Which number is missing?"); runQuiz(el, api, [missQ, missQ, missQ, missQ], `<h1>The Missing Block 🕵️</h1>`); },
      (el, api) => {
        say("Final mix! Count, fill, find the missing one. 🏆");
        runQuiz(el, api, [countQ, tenQ, missQ, countQ], `<h1>Block Challenge 🏆</h1>`,
          { onDone: () => { api.complete(); celebrate(el, api.lesson); } });
      },
    ],
  });
})();
