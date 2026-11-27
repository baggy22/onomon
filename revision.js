/* Revision lessons — mixed questions from lessons the child has started (one per track) */
(() => {
  const { say, runQuiz, celebrate } = Shelly;
  const make = (track, id, group, order, title) => {
    const items = (n) => {
      let pool = Shelly.gens.filter((g) => g.track === track && Shelly.doneCount(g.lesson) > 0);
      if (pool.length < 3) pool = Shelly.gens.filter((g) => g.track === track); // not much started yet: use everything
      const mixed = pool.slice().sort(() => Math.random() - 0.5);
      return Array.from({ length: n }, (_, i) => mixed[i % mixed.length].fn);
    };
    Shelly.add({
      id, group, order, emoji: "🔁", title, badge: "Revision Champion",
      blurb: "Mixed questions from the lessons you've started — a great way to remember.",
      pages: [
        (el, api) => { say("Let's remember what you've learned!"); runQuiz(el, api, items(6), `<h1>Warm-up 🔥</h1><p class="center">Questions from lessons you've started.</p>`); },
        (el, api) => { say("Mixed challenge! Every question is different. 🏆"); runQuiz(el, api, items(8), `<h1>Mixed Challenge 🏆</h1>`, { onDone: () => { api.complete(); celebrate(el, api.lesson); } }); },
      ],
    });
  };
  make("little", "revlittle", "little", 14, "Revision");
  make("fractions", "revfrac", "revf", 40, "Fractions Revision");
  make("numbers", "revnum", "revn", 50, "Number Revision");
  make("mult", "revmult", "revm", 60, "Multiplication Revision");
})();
