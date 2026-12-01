/* Mini-games unlocked by finishing a lesson: Bubble Pop and Sea Memory */
(() => {
  const S = Shelly;
  const getBest = (k, dflt) => { try { const v = localStorage.getItem(k); return v === null ? dflt : +v; } catch (e) { return dflt; } };
  const setBest = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} try { Shelly.onChange(); } catch (e) {} };


  /* ---------- tiny synthesised sounds (Web Audio, no files) ---------- */
  const Sfx = (() => {
    let ctx = null, master = null, bg = null, step = 0, on = true, hidden = null;
    try { on = localStorage.getItem("shelly-sfx") !== "off"; } catch (e) {}
    const PENT = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
    let note = 2;
    const ensure = () => { // must be called from a tap/click so iPad allows sound
      try {
        if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination); }
        if (ctx.state === "suspended") ctx.resume();
      } catch (e) { return null; }
      return ctx;
    };
    const tone = (f, dur, { type = "sine", vol = 0.25, to = null, at = 0 } = {}) => {
      if (!on || !ensure()) return;
      const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    };
    const bgBeat = () => {
      if (!on || !ctx) return;
      const bar = step % 8;
      if (bar % 4 === 0) tone([130.81, 98.0][(step / 4) % 2 | 0], 0.9, { type: "triangle", vol: 0.07 });          // soft bass
      if (Math.random() < 0.8) { note = Math.max(0, Math.min(PENT.length - 1, note + pickStep())); tone(PENT[note], 0.55, { type: "sine", vol: 0.06 }); } // gentle melody
      if (Math.random() < 0.18) tone(1200 + Math.random() * 500, 0.12, { type: "sine", vol: 0.035, to: 1800 });        // little bubble blip
      step++;
    };
    const pickStep = () => [-1, 0, 1, 1, -2, 2][Math.floor(Math.random() * 6)];
    const onVis = () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (bg) ctx.resume(); };
    return {
      ensure,
      isOn: () => on,
      setOn(v) { on = v; try { localStorage.setItem("shelly-sfx", v ? "on" : "off"); } catch (e) {} if (!v) this.stopBg(); },
      startBg() { if (!on || bg || !ensure()) return; step = 0; bg = setInterval(bgBeat, 430); document.addEventListener("visibilitychange", onVis); },
      stopBg() { if (bg) { clearInterval(bg); bg = null; } document.removeEventListener("visibilitychange", onVis); },
      jump() { tone(330, 0.16, { to: 760, vol: 0.28 }); },
      pearl() { tone(988, 0.12, { vol: 0.22 }); tone(1480, 0.2, { vol: 0.2, at: 0.08 }); },
      crash() { tone(240, 0.45, { type: "sawtooth", to: 70, vol: 0.2 }); },
      win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { vol: 0.22, at: i * 0.12 })); },
      flip() { tone(620, 0.07, { type: "triangle", vol: 0.18 }); },
      match() { tone(784, 0.12, { vol: 0.22 }); tone(1175, 0.22, { vol: 0.2, at: 0.09 }); },
      nope() { tone(220, 0.18, { type: "triangle", vol: 0.15, to: 170 }); },
    };
  })();
  S.sfx = Sfx;
  const soundChip = (host, onTurnOn) => {
    const row = document.createElement("p"); row.className = "center";
    const b = document.createElement("button"); b.className = "btn ghost chip";
    const paint = () => { b.textContent = Sfx.isOn() ? "🔊 Sound on" : "🔇 Sound off"; };
    b.onclick = () => { Sfx.setOn(!Sfx.isOn()); Sfx.ensure(); paint(); if (Sfx.isOn() && onTurnOn) onTurnOn(); };
    paint(); row.appendChild(b); host.prepend(row);
  };

  /* ---------- Jelly Dash (endless runner, like the Chrome dinosaur) ---------- */
  S.addGame({
    id: "dash", emoji: "🪼", title: "Jelly Dash", desc: "Tap (or press Space) to jump over rocks, coral and crabs. Collect pearls! How far can Jelly swim?",
    start(host) {
      const W = 640, H = 240, GROUND = 190;
      const MODES = { gentle: { name: "🐢 Gentle", v: 4.4, max: 8 }, normal: { name: "🐠 Normal", v: 5.6, max: 10.5 }, speedy: { name: "🦈 Speedy", v: 7, max: 13 } };
      let raf = 0, keyH = null, stopped = false;
      const stop = () => { stopped = true; Sfx.stopBg(); cancelAnimationFrame(raf); if (keyH) { window.removeEventListener("keydown", keyH); keyH = null; } };
      const bestOf = (m) => getBest("shelly-best-dash-" + m, 0);

      host.innerHTML = `<div class="gstat" id="gs"></div>
        <div class="dashbox"><canvas class="dash" width="${W}" height="${H}"></canvas><div class="gover" id="ov"></div></div>
        <button class="jumpbtn" id="jb" aria-label="Jump">⬆️ JUMP<small>tap here, tap the sea, or press Space</small></button>`;
      const cv = host.querySelector("canvas"), ctx = cv.getContext("2d"), ov = host.querySelector("#ov");

      /* scenery that exists in every state */
      const bubbles = Array.from({ length: 16 }, () => ({ x: Math.random() * W, y: Math.random() * GROUND, r: 2 + Math.random() * 6, f: 0.15 + Math.random() * 0.35 }));
      const weeds = Array.from({ length: 7 }, (_, i) => ({ x: i * 110 + Math.random() * 60, h: 40 + Math.random() * 50 }));
      let t = 0;

      const J = { x: 70, y: GROUND, vy: 0, w: 40, h: 46, ground: true };
      let obs = [], pearls = [], dist = 0, score = 0, pearlPts = 0, speed = 5, state = "ready", M = MODES.normal, mode = "normal", gap = 300, pearlGap = 400, last = 0;

      const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };

      const drawJelly = () => {
        const { x, y } = J, cx = x + 20, top = y - J.h, cyD = top + 20;
        ctx.strokeStyle = "#e7b8f0"; ctx.lineWidth = 4; ctx.lineCap = "round";
        for (let i = 0; i < 4; i++) {
          const tx = x + 8 + i * 8; ctx.beginPath(); ctx.moveTo(tx, cyD + 6);
          for (let k = 1; k <= 4; k++) ctx.lineTo(tx + Math.sin(t * 0.25 + i + k) * 3 * (J.ground ? 1 : 1.6), cyD + 6 + k * 5.5 + (J.ground ? 0 : k));
          ctx.stroke();
        }
        ctx.fillStyle = "#d9c9f5"; ctx.strokeStyle = "#9b86d6"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cyD, 20, Math.PI, 0); ctx.lineTo(cx + 20, cyD + 6);
        for (let i = 4; i >= 0; i--) ctx.quadraticCurveTo(cx - 20 + i * 8 + 4, cyD + 12, cx - 20 + i * 8, cyD + 6);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx - 7, cyD - 2, 4.5, 0, 7); ctx.arc(cx + 7, cyD - 2, 4.5, 0, 7); ctx.fill();
        ctx.fillStyle = "#3b3358"; ctx.beginPath(); ctx.arc(cx - 6, cyD - 1, 2.3, 0, 7); ctx.arc(cx + 8, cyD - 1, 2.3, 0, 7); ctx.fill();
        ctx.strokeStyle = "#3b3358"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cyD + 3, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        ctx.fillStyle = "#f4a6c066"; ctx.beginPath(); ctx.arc(cx - 13, cyD + 3, 3.5, 0, 7); ctx.arc(cx + 13, cyD + 3, 3.5, 0, 7); ctx.fill();
      };
      const drawObs = (o) => {
        const bx = o.x, by = GROUND;
        if (o.type === "rock") { ctx.fillStyle = "#a89bc4"; ctx.strokeStyle = "#7c6fa3"; ctx.lineWidth = 3; rr(bx, by - o.h, o.w, o.h, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#ffffff55"; ctx.beginPath(); ctx.arc(bx + 12, by - o.h + 10, 4, 0, 7); ctx.fill(); }
        else if (o.type === "coral") {
          ctx.strokeStyle = "#f08fb0"; ctx.lineWidth = 8; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(bx + o.w / 2, by); ctx.lineTo(bx + o.w / 2, by - o.h); ctx.moveTo(bx + o.w / 2, by - o.h * 0.45); ctx.lineTo(bx + 4, by - o.h * 0.75); ctx.moveTo(bx + o.w / 2, by - o.h * 0.35); ctx.lineTo(bx + o.w - 4, by - o.h * 0.65); ctx.stroke();
        } else if (o.type === "urchin") {
          const cx = bx + o.w / 2, cy = by - o.h / 2; ctx.strokeStyle = "#6d5aa6"; ctx.lineWidth = 3; ctx.lineCap = "round";
          for (let a = 0; a < 12; a++) { ctx.beginPath(); ctx.moveTo(cx + Math.cos(a * 0.5236) * 10, cy + Math.sin(a * 0.5236) * 10); ctx.lineTo(cx + Math.cos(a * 0.5236) * 18, cy + Math.sin(a * 0.5236) * 18); ctx.stroke(); }
          ctx.fillStyle = "#8e7cc3"; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.fill();
        } else { ctx.font = "36px serif"; ctx.textBaseline = "alphabetic"; ctx.fillText("🦀", bx, by); }
      };
      const draw = () => {
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#eaf7ff"); g.addColorStop(0.65, "#cbb9f1"); g.addColorStop(1, "#b79fe6");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#ffffff66"; bubbles.forEach((b) => { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); });
        ctx.strokeStyle = "#8fd1b0"; ctx.lineWidth = 6; ctx.lineCap = "round";
        weeds.forEach((w) => { ctx.beginPath(); ctx.moveTo(w.x, GROUND); ctx.quadraticCurveTo(w.x + Math.sin(t * 0.05 + w.x) * 8, GROUND - w.h / 2, w.x + Math.sin(t * 0.05 + w.x + 1) * 10, GROUND - w.h); ctx.stroke(); });
        ctx.fillStyle = "#f6e6b8"; ctx.fillRect(0, GROUND, W, H - GROUND);
        ctx.fillStyle = "#e6d29a"; for (let i = 0; i < 14; i++) ctx.fillRect(((i * 53 - dist * 0.9) % (W + 40) + W + 40) % (W + 40) - 20, GROUND + 14 + (i % 3) * 12, 14, 4);
        pearls.forEach((p) => { ctx.fillStyle = "#fff"; ctx.strokeStyle = "#cdbdea"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#ffffffaa"; ctx.beginPath(); ctx.arc(p.x - 3, p.y - 3, 3, 0, 7); ctx.fill(); });
        obs.forEach(drawObs);
        drawJelly();
        ctx.fillStyle = "#3b3358"; ctx.font = "bold 18px system-ui, sans-serif"; ctx.textAlign = "right";
        ctx.fillText(`🏆 ${bestOf(mode)}   ⭐ ${score}`, W - 12, 26); ctx.textAlign = "left";
      };

      const updateStats = () => { host.querySelector("#gs").innerHTML = `<span>🐢 ${bestOf("gentle")}</span><span>🐠 ${bestOf("normal")}</span><span>🦈 ${bestOf("speedy")}</span><span class="label">best scores</span>`; };
      const modeButtons = () => Object.entries(MODES).map(([k, m]) => `<button class="btn choice" data-m="${k}">${m.name}</button>`).join("");
      const showMenu = (html) => { ov.style.display = "flex"; ov.innerHTML = `${html}<div class="row">${modeButtons()}</div>`; ov.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => play(b.dataset.m))); updateStats(); };

      const jump = () => { if (state === "run" && J.ground) { J.vy = -12.6; J.ground = false; Sfx.jump(); } };
      const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

      const end = () => {
        state = "over"; stop(); Sfx.crash();
        const best = bestOf(mode), isBest = score > best;
        if (isBest) setBest("shelly-best-dash-" + mode, score);
        S.say(isBest ? `NEW BEST! Jelly swam to ${score} points! 🎉` : `Oh no, a bump! Jelly scored ${score}. Try again! 💪`);
        if (isBest) { S.burst(28); S.hop(); Sfx.win(); }
        draw();
        showMenu(`<p class="big-eq">${isBest ? "🏆 New best! " : ""}${score} points</p><p>Play again?</p>`);
      };
      const frame = (now) => {
        if (stopped || !host.isConnected) { stop(); return; }
        const dt = Math.min(2, (now - last) / 16.67); last = now; t += dt;
        speed = Math.min(M.max, M.v + dist * 0.00045); dist += speed * dt;
        if (!J.ground) { J.vy += 0.7 * dt; J.y += J.vy * dt; if (J.y >= GROUND) { J.y = GROUND; J.vy = 0; J.ground = true; } }
        bubbles.forEach((b) => { b.x -= speed * b.f * dt; if (b.x < -10) { b.x = W + 10; b.y = Math.random() * GROUND; } });
        weeds.forEach((w) => { w.x -= speed * 0.6 * dt; if (w.x < -20) w.x = W + 20 + Math.random() * 80; });
        obs.forEach((o) => (o.x -= speed * dt)); obs = obs.filter((o) => o.x + o.w > -20);
        pearls.forEach((p) => (p.x -= speed * dt)); pearls = pearls.filter((p) => p.x > -20);
        gap -= speed * dt; pearlGap -= speed * dt;
        if (gap <= 0) {
          const T = pick([{ type: "rock", w: 46, h: 30 }, { type: "coral", w: 34, h: 58 }, { type: "urchin", w: 36, h: 36 }, { type: "crab", w: 40, h: 32 }]);
          obs.push({ ...T, x: W + 20 });
          if (Math.random() < 0.22) obs.push({ ...pick([{ type: "rock", w: 46, h: 30 }, { type: "crab", w: 40, h: 32 }]), x: W + 20 + T.w + 6 });
          gap = speed * 40 * 1.2 + 70 + Math.random() * 190;
        }
        if (pearlGap <= 0) { pearls.push({ x: W + 20, y: GROUND - 45 - Math.random() * 60 }); pearlGap = 260 + Math.random() * 300; }
        const jb = { x: J.x + 9, y: J.y - J.h + 6, w: J.w - 18, h: J.h - 12 };
        for (const p of pearls) if (!p.got && hit(jb, { x: p.x - 9, y: p.y - 9, w: 18, h: 18 })) { p.got = true; pearlPts += 10; Sfx.pearl(); }
        pearls = pearls.filter((p) => !p.got);
        score = Math.floor(dist / 8) + pearlPts;
        draw();
        for (const o of obs) if (hit(jb, { x: o.x + 5, y: GROUND - o.h + 5, w: o.w - 10, h: o.h - 8 })) { end(); return; }
        raf = requestAnimationFrame(frame);
      };

      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      const play = (m) => {
        stop(); stopped = false; mode = m; M = MODES[m];
        obs = []; pearls = []; dist = 0; score = 0; pearlPts = 0; speed = M.v; gap = 320; pearlGap = 380; t = 0;
        Object.assign(J, { y: GROUND, vy: 0, ground: true });
        state = "run"; ov.style.display = "none"; updateStats(); Sfx.ensure(); Sfx.startBg();
        keyH = (e) => { if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); jump(); } };
        window.addEventListener("keydown", keyH);
        last = performance.now(); raf = requestAnimationFrame(frame);
      };
      cv.addEventListener("pointerdown", (e) => { e.preventDefault(); jump(); });
      const jb = host.querySelector("#jb");
      jb.addEventListener("pointerdown", (e) => { e.preventDefault(); jump(); jb.classList.add("down"); });
      ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => jb.addEventListener(ev, () => jb.classList.remove("down")));
      jb.addEventListener("contextmenu", (e) => e.preventDefault());
      cv.addEventListener("contextmenu", (e) => e.preventDefault());
      showMenu(`<p class="big-eq">Ready to dash?</p><p>Choose a speed:</p>`);
      draw();
      soundChip(host, () => { if (state === "run") Sfx.startBg(); });
    },
  });

  /* ---------- Sea Memory ---------- */
  const SEA = ["🐠", "🐙", "🦀", "🐬", "🐢", "🦑", "🐡", "🦞", "🐳", "🐚", "🦈", "🪼", "⭐", "🐟"];
  S.addGame({
    id: "memory", emoji: "🃏", title: "Sea Memory", desc: "Flip two cards. Find all the matching sea friends!",
    start(host) {
      const choose = () => {
        host.innerHTML = `<div class="row"><button class="btn choice" data-p="4">Easy<br><small>4 pairs</small></button><button class="btn choice" data-p="6">Medium<br><small>6 pairs</small></button><button class="btn choice" data-p="8">Hard<br><small>8 pairs</small></button></div>`;
        host.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => play(+b.dataset.p)));
      };
      const play = (pairs) => {
        const pick = SEA.slice().sort(() => Math.random() - 0.5).slice(0, pairs), deck = [...pick, ...pick].sort(() => Math.random() - 0.5);
        let first = null, lock = false, moves = 0, found = 0;
        const key = `shelly-best-memory-${pairs}`, best = getBest(key, 0);
        host.innerHTML = `<div class="gstat"><span>👣 Moves: <b id="mv">0</b></span><span>🏆 Best: <b>${best || "–"}</b></span></div>
          <div class="memgrid cols${pairs === 4 ? 4 : 4}">${deck.map((e, i) => `<button class="mem" data-i="${i}" aria-label="card">?</button>`).join("")}</div>`;
        host.querySelectorAll(".mem").forEach((c) => c.addEventListener("click", () => {
          if (lock || c.classList.contains("up") || c.classList.contains("done")) return;
          Sfx.ensure(); Sfx.flip();
          const i = +c.dataset.i; c.classList.add("up"); c.textContent = deck[i];
          if (first === null) { first = c; return; }
          moves++; host.querySelector("#mv").textContent = moves;
          const a = first, b = c; first = null;
          if (deck[+a.dataset.i] === deck[+b.dataset.i]) {
            a.classList.add("done"); b.classList.add("done"); found++; S.hop(); Sfx.match();
            if (found === pairs) {
              const isBest = !best || moves < best; if (isBest) setBest(key, moves);
              S.burst(28); setTimeout(Sfx.win, 300); S.say(`You found them all in ${moves} moves! ${isBest ? "New best! 🏆" : "🎉"}`);
              host.insertAdjacentHTML("beforeend", `<p class="big-eq center">All matched in ${moves} moves! ${isBest ? "🏆 New best!" : ""}</p><div class="row"><button class="btn" id="again">▶ Play again</button></div>`);
              host.querySelector("#again").onclick = choose;
            }
          } else {
            lock = true; setTimeout(Sfx.nope, 250);
            setTimeout(() => { [a, b].forEach((x) => { x.classList.remove("up"); x.textContent = "?"; }); lock = false; }, 800);
          }
        }));
      };
      choose();
      soundChip(host);
    },
  });
})();
