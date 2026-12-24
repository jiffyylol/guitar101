// Interface, playback, lyrics, recording and saved songs. The song analysis is in engine.js.
{
  const $ = (id) => document.getElementById(id),
    mod = (a, b) => ((a % b) + b) % b,
    E = chordEngine();
  const store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem("strum." + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("strum." + k, JSON.stringify(v));
      } catch {}
    },
  };

  /* ---------- chords and shapes ---------- */
  const SH = "C C# D D# E F F# G G# A A# B".split(" "),
    FL = "C Db D Eb E F Gb G Ab A Bb B".split(" "),
    TUNE = [40, 45, 50, 55, 59, 64],
    SN = ["E", "A", "D", "G", "B", "E"];
  const X = -1,
    OPEN = {
      C: [
        [X, 3, 2, 0, 1, 0],
        [0, 3, 2, 0, 1, 0],
      ],
      D: [
        [X, X, 0, 2, 3, 2],
        [0, 0, 0, 1, 3, 2],
      ],
      E: [
        [0, 2, 2, 1, 0, 0],
        [0, 2, 3, 1, 0, 0],
      ],
      G: [
        [3, 2, 0, 0, 0, 3],
        [2, 1, 0, 0, 0, 3],
      ],
      A: [
        [X, 0, 2, 2, 2, 0],
        [0, 0, 1, 2, 3, 0],
      ],
      F: [
        [X, X, 3, 2, 1, 1],
        [0, 0, 3, 2, 1, 1],
      ],
      Am: [
        [X, 0, 2, 2, 1, 0],
        [0, 0, 2, 3, 1, 0],
      ],
      Em: [
        [0, 2, 2, 0, 0, 0],
        [0, 2, 3, 0, 0, 0],
      ],
      Dm: [
        [X, X, 0, 2, 3, 1],
        [0, 0, 0, 2, 3, 1],
      ],
      A7: [
        [X, 0, 2, 0, 2, 0],
        [0, 0, 2, 0, 3, 0],
      ],
      B7: [
        [X, 2, 1, 2, 0, 2],
        [0, 2, 1, 3, 0, 4],
      ],
      C7: [
        [X, 3, 2, 3, 1, 0],
        [0, 3, 2, 4, 1, 0],
      ],
      D7: [
        [X, X, 0, 2, 1, 2],
        [0, 0, 0, 2, 1, 3],
      ],
      E7: [
        [0, 2, 0, 1, 0, 0],
        [0, 2, 0, 1, 0, 0],
      ],
      G7: [
        [3, 2, 0, 0, 0, 1],
        [3, 2, 0, 0, 0, 1],
      ],
      Am7: [
        [X, 0, 2, 0, 1, 0],
        [0, 0, 2, 0, 1, 0],
      ],
      Dm7: [
        [X, X, 0, 2, 1, 1],
        [0, 0, 0, 2, 1, 1],
      ],
      Em7: [
        [0, 2, 2, 0, 3, 0],
        [0, 1, 2, 0, 4, 0],
      ],
      Cmaj7: [
        [X, 3, 2, 0, 0, 0],
        [0, 3, 2, 0, 0, 0],
      ],
      Dmaj7: [
        [X, X, 0, 2, 2, 2],
        [0, 0, 0, 1, 2, 3],
      ],
      Fmaj7: [
        [X, X, 3, 2, 1, 0],
        [0, 0, 3, 2, 1, 0],
      ],
      Gmaj7: [
        [3, 2, 0, 0, 0, 2],
        [3, 1, 0, 0, 0, 2],
      ],
      Amaj7: [
        [X, 0, 2, 1, 2, 0],
        [0, 0, 2, 1, 3, 0],
      ],
      Emaj7: [
        [0, 2, 1, 1, 0, 0],
        [0, 3, 1, 2, 0, 0],
      ],
      Asus4: [
        [X, 0, 2, 2, 3, 0],
        [0, 0, 1, 2, 4, 0],
      ],
      Dsus4: [
        [X, X, 0, 2, 3, 3],
        [0, 0, 0, 1, 3, 4],
      ],
      Esus4: [
        [0, 2, 2, 2, 0, 0],
        [0, 2, 3, 4, 0, 0],
      ],
      Csus4: [
        [X, 3, 3, 0, 1, 1],
        [0, 3, 4, 0, 1, 1],
      ],
    };
  const EB = {
    "": [
      [0, 2, 2, 1, 0, 0],
      [1, 3, 4, 2, 1, 1],
    ],
    m: [
      [0, 2, 2, 0, 0, 0],
      [1, 3, 4, 1, 1, 1],
    ],
    7: [
      [0, 2, 0, 1, 0, 0],
      [1, 3, 1, 2, 1, 1],
    ],
    m7: [
      [0, 2, 0, 0, 0, 0],
      [1, 3, 1, 1, 1, 1],
    ],
    maj7: [
      [0, 2, 1, 1, 0, 0],
      [1, 4, 2, 3, 1, 1],
    ],
    sus4: [
      [0, 2, 2, 2, 0, 0],
      [1, 2, 3, 4, 1, 1],
    ],
  };
  const AB = {
    "": [
      [X, 0, 2, 2, 2, 0],
      [0, 1, 2, 3, 4, 1],
    ],
    m: [
      [X, 0, 2, 2, 1, 0],
      [0, 1, 3, 4, 2, 1],
    ],
    7: [
      [X, 0, 2, 0, 2, 0],
      [0, 1, 3, 1, 4, 1],
    ],
    m7: [
      [X, 0, 2, 0, 1, 0],
      [0, 1, 3, 1, 2, 1],
    ],
    maj7: [
      [X, 0, 2, 1, 2, 0],
      [0, 1, 3, 2, 4, 1],
    ],
    sus4: [
      [X, 0, 2, 2, 3, 0],
      [0, 1, 2, 3, 4, 1],
    ],
  };
  const EASY = new Set(
    "C D E G A Am Em Dm A7 B7 C7 D7 E7 G7 Am7 Dm7 Em7 Cmaj7 Dmaj7 Gmaj7 Amaj7 Emaj7 Fmaj7 Asus4 Dsus4 Esus4 Csus4".split(
      " ",
    ),
  );
  function shapes(c) {
    const o = OPEN[SH[c[0]] + c[1]],
      l = o ? [{ f: o[0], g: o[1] }] : [],
      b = [];
    for (const [T, base] of [
      [EB, 4],
      [AB, 9],
    ]) {
      const r = mod(c[0] - base, 12);
      if (r)
        b.push({
          f: T[c[1]][0].map((v) => (v < 0 ? v : v + r)),
          g: T[c[1]][1],
          bar: r,
          from: base === 4 ? 0 : 1,
        });
    }
    return l.concat(b.sort((a, b) => a.bar - b.bar));
  }
  const keyMaj = () => mod(S.key.major - S.capo, 12),
    names = () => ([1, 3, 5, 8, 10].includes(keyMaj()) ? FL : SH);
  const simp = (c) => (c && S.simple ? [c[0], c[1][0] === "m" && c[1] !== "maj7" ? "m" : ""] : c);
  const shown = (c) => {
    c = simp(c);
    return c && [mod(c[0] - S.capo, 12), c[1]];
  };
  const label = (c) => (c ? names()[c[0]] + c[1] : "–"),
    eq = (a, b) => a === b || !!(a && b && a[0] === b[0] && a[1] === b[1]);
  const pick = {};
  const voice = (c) => {
    const l = shapes(c),
      k = c.join();
    return l[(pick[k] || 0) % l.length];
  };

  /* ---------- song state ---------- */
  let S = null,
    bars = [],
    media = null,
    undo = [],
    curBeat = -2,
    curSlot = -1,
    loop = null,
    loopTap = null,
    lefty = store.get("lefty", false),
    clickOn = false,
    countOn = store.get("count2", true),
    view = "ch",
    hold = 0,
    sy = null,
    cards = [],
    openC = null,
    rate = 1;
  const PRE = {
    song: "Suggested",
    down: "All down",
    eighth: "Down-up",
    pop: "Pop",
    ballad: "Slow",
    mine: "My own",
  };
  const pat = (k) => {
    const n = S.meter * 2,
      a = Array(n).fill("");
    if (k === "song") return S.found.slice();
    if (k === "down") return a.map((_, i) => (i % 2 ? "" : "D"));
    if (k === "eighth") return a.map((_, i) => (i % 2 ? "U" : "D"));
    if (k === "ballad")
      return a.map((_, i) => (i === 0 || (n === 8 && i === 4) ? "D" : i === n - 1 ? "U" : ""));
    return n === 8 ? ["D", "", "D", "U", "", "U", "D", "U"] : ["D", "", "D", "U", "D", "U"];
  };
  function mkBars() {
    bars = [];
    const p = mod(S.phase, S.meter);
    if (p) bars.push([0, p]);
    for (let i = p; i < S.beats.length; i += S.meter) bars.push([i, Math.min(S.beats.length, i + S.meter)]);
  }
  function dur() {
    return S.dur;
  }
  function load(song, blob) {
    pause();
    S = song;
    S.capo ??= 0;
    if (!S.v) {
      S.v = 2;
      S.simple = false;
    }
    view = S.lyr ? "lyr" : "ch";
    sy = null;
    $("sync").hidden = true;
    $("ctl").hidden = false;
    S.preset ??= "song";
    undo = [];
    loop = null;
    loopTap = null;
    if (media) {
      URL.revokeObjectURL(media.src);
      media = null;
    }
    if (blob) {
      media = new Audio(URL.createObjectURL(blob));
      media.preservesPitch = true;
      media.preload = "auto";
      media.onended = () => {
        pause();
        seek(0);
      };
    }
    $("songL").hidden = !blob;
    // Typed songs have no recording, so the guide guitar always plays them.
    guideOn = blob ? store.get("guide", false) || !origOn : true;
    document.body.classList.remove("home");
    clock.pos = 0;
    setRate(rate);
    redraw();
    seek(S.beats[0] || 0);
  }
  let origOn = store.get("orig", true),
    guideOn = true,
    turn = null; // the next chord change, for the countdown
  const press = (id, on) => {
    $(id).setAttribute("aria-pressed", on);
    const s = $(id).querySelector("span");
    if (s) s.textContent = on ? "On" : "Off";
    else $(id).textContent = on ? "On" : "Off";
  };
  function redraw() {
    mkBars();
    $("title").textContent = S.title;
    const plain = !S.chords.some((c) => c && c[1] && c[1] !== "m");
    $("mode").textContent =
      (S.simple
        ? plain
          ? "Simple chords (this song already uses them)"
          : "Simple chords"
        : "Original chords") + (S.capo ? `, capo ${S.capo}` : "");
    $("mode").className = S.simple ? "on" : "";
    press("simple", S.simple);
    press("lefty", lefty);
    press("loop", !!loop);
    press("click", clickOn);
    press("count", countOn);
    press("orig", origOn);
    press("guide", guideOn);
    $("nameL").hidden = !S.id;
    $("name").value = S.title;
    $("capoV").textContent = S.capo || "None";
    $("capoN").textContent = S.capo || "None";
    $("seek").max = S.dur;
    const b = S.beats,
      bpm = Math.round((60 * (b.length - 1)) / (b[b.length - 1] - b[0])),
      k = S.key.minor ? mod(S.key.major + 9, 12) : S.key.major;
    $("facts").textContent =
      `Key of ${([1, 3, 5, 8, 10].includes(S.key.major) ? FL : SH)[k]} ${S.key.minor ? "minor" : "major"}, ${bpm} bpm, ${S.meter}/4` +
      (Math.abs(S.cents || 0) > 12
        ? `. The recording is ${Math.abs(S.cents)} cents ${S.cents > 0 ? "sharp" : "flat"}, so tune to match.`
        : "");
    const L = view === "lyr";
    $("tabL").setAttribute("aria-selected", L);
    $("tabC").setAttribute("aria-selected", !L);
    $("lyr").hidden = !L;
    $("bars").hidden = L;
    $("lyEdit").hidden = $("lySync").hidden = !(L && S.lyr) || !!sy || !!loop;
    $("hint").classList.toggle("minor", !loop);
    $("hint").textContent = loop
      ? loopTap === null
        ? "Tap the first and last part to loop"
        : "Now tap the last part"
      : S.demo
        ? "Example"
        : L && S.lyr && !S.lyr.sync && !sy
          ? "Not synced yet"
          : "";
    $("bars").innerHTML = bars
      .map(([a, z], i) => {
        let h = "",
          prev;
        for (let t = a; t < z; t++) {
          const c = shown(S.chords[t]);
          if (t === a || !eq(c, prev)) {
            let e = t + 1;
            while (e < z && eq(shown(S.chords[e]), c)) e++;
            h += `<span data-t="${t}" style="grid-column:${t - a + 1}/${e - a + 1}">${c ? label(c) : ""}</span>`;
          }
          prev = c;
        }
        return `<button data-i="${i}" class="${inLoop(i) ? "loop" : ""}" aria-label="Bar ${i + 1}" style="grid-template-columns:repeat(${S.meter},minmax(0,1fr))">${h}</button>`;
      })
      .join("");
    drawLyr();
    slots();
    bestCapo();
    curBeat = -2;
    curLine = -2;
    paint(true);
  }
  const inLoop = (i) => loop && i >= loop[0] && i <= loop[1],
    barAt = (t) => {
      const i = Math.max(0, beatAt(t));
      return Math.max(
        0,
        bars.findIndex(([a, z]) => i >= a && i < z),
      );
    };

  /* ---------- lyrics ---------- */
  const esc = (s) => s.replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  let curLine = -2;
  const sung = () => (S.lyr ? S.lyr.lines.filter((l) => !l.h) : []);
  // Accepts plain words, timed .lrc text, or a chord sheet (its chord rows are dropped, the app has its own).
  function readLyr(raw) {
    const out = [];
    let timed = 0,
      gap = 0,
      m;
    for (let s of raw.replace(/\r/g, "").split("\n")) {
      s = s.trim();
      if (!s) {
        gap = 1;
        continue;
      }
      if (/^\[(ar|ti|al|by|offset|length|re|ve|la|au|tool):.*\]$/i.test(s)) continue;
      const T = [];
      while ((m = /^\[(\d+):(\d+(?:[.:]\d+)?)\]\s*/.exec(s))) {
        T.push(m[1] * 60 + parseFloat(m[2].replace(":", ".")));
        s = s.slice(m[0].length);
      }
      s = s.replace(/<\d+:\d+(?:\.\d+)?>/g, "");
      if (
        (m =
          /^\[([^\]]{2,40})\]$/.exec(s) ||
          /^((?:pre-?)?(?:intro|verse|chorus|bridge|outro|solo|hook|refrain|interlude)(?: \d+)?):?$/i.exec(
            s,
          )) &&
        !parse(m[1])
      ) {
        out.push({ h: 1, x: m[1] });
        continue;
      }
      s = s.replace(/\[([^\]]{1,8})\]/g, (a, c) => (parse(c) ? "" : a)).trim();
      const w = s.split(/\s+/).filter((x) => !/^(\||-+|x\d|\(x\d\)|N\.?C\.?|%)$/i.test(x));
      if (!s || !w.length || w.every(parse)) continue;
      if (T.length) {
        timed++;
        T.forEach((t) => out.push({ x: s, t }));
      } else out.push({ x: s, gap });
      gap = 0;
    }
    if (timed) {
      const l = out.filter((o) => o.t !== undefined).sort((a, b) => a.t - b.t);
      return { lines: l, sync: true };
    }
    return { lines: out, sync: false };
  }
  function spread(from = 0) {
    const l = sung(),
      b = S.beats;
    let i = S.chords.findIndex(Boolean),
      j = S.chords.length - 1;
    while (j > 0 && !S.chords[j]) j--;
    let a = from ? l[from - 1].t : b[Math.max(0, i)],
      z = S.beats[j + 1] ?? S.dur;
    const wt = l.slice(Math.max(0, from - 1)).map((x) => x.x.length + 12 + (x.gap ? 8 : 0)),
      tot = wt.reduce((p, c) => p + c, 0);
    let q = a;
    l.slice(Math.max(0, from - 1)).forEach((x, k) => {
      x.t = q;
      q += ((z - a) * wt[k]) / tot;
    });
  }
  function drawLyr() {
    const el = $("lyr");
    if (view !== "lyr") return;
    if (!S.lyr) {
      el.innerHTML =
        '<div class="empty"><h2>Sing along too</h2><p>Paste the lyrics and they scroll as the song plays, with each chord above the words.</p><button class="go" id="lyAdd">Add lyrics</button></div>';
      $("lyAdd").onclick = lyOpen;
      return;
    }
    const l = sung(),
      ch = [];
    let pr = null;
    S.beats.forEach((t, i) => {
      const c = shown(S.chords[i]);
      if (c && !eq(c, pr)) ch.push({ i, t, c });
      if (c) pr = c;
    });
    const chord = (o, held) => `<b data-i="${o.i}" class="${held ? "held" : ""}">${label(o.c)}</b>`,
      row = (cs) => `<span class="w run"><i>${cs.map((o) => chord(o)).join("")}</i></span>`,
      near = 0.35;
    let h = "",
      n = 0;
    const first = l[0]?.t ?? 0,
      intro = ch.filter((o) => o.t < first - near);
    if (intro.length) h += `<button class="line" data-n="-1">${row(intro)}</button>`;
    for (const x of S.lyr.lines) {
      if (x.h) {
        h += `<p class="sec">${esc(x.x)}</p>`;
        continue;
      }
      const t0 = x.t,
        t1 = l[n + 1]?.t ?? S.dur,
        mine = ch.filter((o) => o.t >= t0 - near && o.t < t1 - near),
        before = ch.filter((o) => o.t < t0 - near).pop(),
        words = x.x.split(/\s+/),
        tot = x.x.length || 1,
        len = Math.min((t1 - t0) * 0.92, Math.max(1.5, tot * 0.11));
      let at = 0;
      const st = words.map((w) => {
          const p = at / tot;
          at += w.length + 1;
          return p;
        }),
        on = words.map(() => []),
        tail = [];
      for (const o of mine) {
        const f = (o.t - t0) / (len || 1);
        if (f > 1.02) {
          tail.push(o);
          continue;
        }
        let b = 0;
        st.forEach((p, i) => {
          if (Math.abs(p - f) < Math.abs(st[b] - f)) b = i;
        });
        on[b].push(o);
      }
      h +=
        `<button class="line ${loop && inLoop(barAt(t0 + 0.05)) ? "loop" : ""}" data-n="${n}">` +
        words
          .map(
            (w, i) =>
              `<span class="w"><i${i + 1 < words.length && !on[i + 1].length && on[i].length < 2 && (words[i] + words[i + 1]).length > 4 ? ' class="over"' : ""}>${i === 0 && !on[0].length && before ? chord(before, 1) : on[i].map((o) => chord(o)).join("")}</i>${esc(w)}</span>`,
          )
          .join("") +
        (tail.length ? row(tail) : "") +
        "</button>";
      n++;
    }
    el.innerHTML = h;
  }
  function follow(el) {
    if (!el || Date.now() < hold) return;
    const c = $("chart");
    c.scrollTo({
      top: Math.max(0, el.offsetTop - c.clientHeight * 0.22),
      behavior: playing && !matchMedia("(prefers-reduced-motion:reduce)").matches ? "smooth" : "auto",
    });
  }
  const lyOpen = () => {
    pause();
    $("lyT").value = S.demo ? "" : S.lyr?.raw || "";
    $("lyDel").hidden = !S.lyr || S.demo;
    $("dLyr").showModal();
  };
  function bestCapo() {
    const w = {};
    S.chords.forEach((c) => {
      c = simp(c);
      if (c) {
        const k = c.join();
        w[k] = (w[k] || 0) + 1;
      }
    });
    const tot = Object.values(w).reduce((a, b) => a + b, 0) || 1;
    const cost = (n) =>
      Object.entries(w).reduce((s, [k, v]) => {
        const [r, q] = k.split(","),
          nm = SH[mod(r - n, 12)] + q;
        return s + v * (EASY.has(nm) ? 0 : nm === "F" ? 0.45 : 1);
      }, 0) /
        tot +
      n * 0.035;
    let b = 0;
    for (let n = 1; n < 8; n++) if (cost(n) < cost(b) - 0.02) b = n;
    $("best").hidden = b === S.capo || cost(S.capo) - cost(b) < 0.08;
    $("best").textContent = b ? `Use capo ${b} (easiest)` : "No capo is easiest";
    $("best").dataset.n = b;
    $("capoT").textContent = $("best").hidden
      ? "This is a good spot for this song."
      : "Same song, easier shapes.";
  }

  /* ---------- drawing ---------- */
  const arrow = (d) =>
    d === "D"
      ? '<svg viewBox="0 0 24 34"><path d="M9 2h6v18h7L12 32 2 20h7z" fill="currentColor"/></svg>'
      : d === "U"
        ? '<svg viewBox="0 0 24 34"><path d="M9 32h6V14h7L12 2 2 14h7z" fill="currentColor"/></svg>'
        : d === "X"
          ? '<svg viewBox="0 0 24 34"><path d="M4 9l16 16M20 9L4 25" stroke="currentColor" stroke-width="4"/></svg>'
          : "<svg></svg>";
  function slots() {
    if (S.preset !== "mine" || S.strum?.length !== S.meter * 2)
      S.strum = pat(S.preset === "mine" ? "song" : S.preset);
    const nm = { D: "down", U: "up", X: "mute", "": "rest" };
    $("slots").innerHTML = S.strum.map((d) => `<span>${d ? arrow(d) : "<i></i>"}</span>`).join("");
    $("pads").innerHTML = S.strum
      .map(
        (d, i) =>
          `<button data-i="${i}" aria-label="${i % 2 ? "and" : i / 2 + 1}: ${nm[d]}">${d ? arrow(d) : "<svg></svg>"}<span>${i % 2 ? "&amp;" : i / 2 + 1}</span></button>`,
      )
      .join("");
    $("preset").innerHTML = Object.entries(PRE)
      .filter(([k]) => k !== "mine" || S.preset === "mine")
      .map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === S.preset}">${v}</button>`)
      .join("");
    curSlot = -1;
  }
  function neck(c, nx) {
    const el = $("neck"),
      W = el.clientWidth || 700,
      H = el.clientHeight || 190,
      L = W < 500 ? 46 : 78,
      F = 5,
      m = (v) => (lefty ? W - v : v),
      fw = (W - L - 10) / F,
      top = H * 0.13,
      gap = (H * 0.74) / 5,
      y = (s) => top + (5 - s) * gap;
    const v = c && voice(c),
      hi = v ? Math.max(...v.f) : 0,
      st = hi > 5 ? Math.min(...v.f.filter((f) => f > 0)) : 1,
      fx = (f) => L + (f - st + 0.5) * fw;
    let h = `<defs><linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d3324"/><stop offset=".5" stop-color="#4a271b"/><stop offset="1" stop-color="#32180f"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#wd)"/>`;
    for (let i = 0; i < 9; i++)
      h += `<path d="M0 ${(H * (i + 0.4)) / 9}q${W / 3} ${i % 2 ? 7 : -6} ${W} ${(i % 3) - 1}" stroke="#2b130b" stroke-opacity=".35" fill="none"/>`;
    for (let i = 0; i < F; i++) {
      const f = st + i + S.capo;
      if ([3, 5, 7, 9, 15, 17].includes(f))
        h += `<circle cx="${m(fx(st + i))}" cy="${H / 2}" r="${H * 0.055}" fill="#d9e4e2" opacity=".55"/>`;
      if (f === 12)
        for (const q of [0.3, 0.7])
          h += `<circle cx="${m(fx(st + i))}" cy="${H * q}" r="${H * 0.055}" fill="#d9e4e2" opacity=".55"/>`;
    }
    for (let i = 0; i <= F; i++) {
      const x = m(L + i * fw);
      h +=
        i === 0 && st === 1
          ? S.capo
            ? `<rect x="${x - 9}" y="2" width="18" height="${H - 4}" rx="7" fill="#15181a"/><rect x="${x - 5}" y="6" width="4" height="${H - 12}" rx="2" fill="#596268"/>`
            : `<rect x="${x - 5}" width="10" height="${H}" fill="#f1ecdc"/>`
          : `<rect x="${x - 1.5}" width="3" height="${H}" fill="#c9ced0"/><rect x="${x + 1.5}" width="2" height="${H}" fill="#1d0c06" opacity=".5"/>`;
    }
    for (let s = 0; s < 6; s++)
      h += `<line x1="0" x2="${W}" y1="${y(s)}" y2="${y(s)}" stroke="${s < 3 ? "#c9a66b" : "#e4e7e8"}" stroke-width="${4 - s * 0.5}"/>`;
    const r = Math.min(gap * 0.46, fw * 0.3, 17),
      dot = (x, yy, t, root) =>
        `<circle cx="${x}" cy="${yy + 2}" r="${r}" fill="#0006"/><circle cx="${x}" cy="${yy}" r="${r}" fill="${root ? "#c4562c" : "#fdfdfb"}"/><text x="${x}" y="${yy + r * 0.38}" text-anchor="middle" font-size="${r * 1.1}" font-weight="600" fill="${root ? "#fff" : "#1c1210"}">${t}</text>`;
    if (nx && !eq(nx, c)) {
      const n = voice(nx);
      n.f.forEach((f, s) => {
        if (f >= st && f > 0 && f < st + F)
          h += `<circle cx="${m(fx(f))}" cy="${y(s)}" r="${r}" fill="none" stroke="#f0a868" stroke-width="2.5" stroke-dasharray="5 4"/>`;
      });
    }
    if (v) {
      if (v.bar)
        h += `<rect x="${m(fx(v.bar)) - r * 0.6}" y="${y(5) - r * 0.6}" width="${r * 1.2}" height="${y(v.from) - y(5) + r * 1.2}" rx="${r * 0.6}" fill="#fdfdfb" opacity=".8"/>`;
      v.f.forEach((f, s) => {
        if (f > 0) h += dot(m(fx(f)), y(s), v.g[s] || "", mod(TUNE[s] + f, 12) === c[0]);
        else
          h += `<circle cx="${m(L * 0.42)}" cy="${y(s)}" r="${r * 0.85}" fill="#32180f"/><text x="${m(L * 0.42)}" y="${y(s) + r * 0.4}" text-anchor="middle" font-size="${r * 1.15}" font-weight="600" fill="${f ? "#ff9f90" : "#fdfdfb"}">${f ? "×" : "O"}</text>`;
      });
      if (st > 1)
        h += `<text x="${m(L + fw * 0.5)}" y="${H - 3}" text-anchor="middle" font-size="14" fill="#fdfdfb">fret ${st}</text>`;
    }
    el.setAttribute("viewBox", `0 0 ${W} ${H}`);
    el.innerHTML = h;
    el.setAttribute(
      "aria-label",
      c
        ? `${label(c)}: ${v.f.map((f, s) => SN[s] + (f < 0 ? " muted" : f ? " fret " + f : " open")).join(", ")}`
        : "No chord",
    );
  }
  function box(c, big) {
    const v = voice(c),
      hi = Math.max(...v.f),
      st = hi > 4 ? Math.min(...v.f.filter((f) => f > 0)) : 1,
      x = (s) => 12 + (lefty ? 5 - s : s) * 10;
    let h = "";
    for (let s = 0; s < 6; s++) h += `<path d="M${x(s)} 14V74"/>`;
    for (let i = 0; i < 5; i++)
      h += `<path d="M12 ${14 + i * 15}H62" ${!i && st === 1 ? 'stroke-width="4"' : ""}/>`;
    v.f.forEach((f, s) => {
      h +=
        f > 0
          ? `<circle cx="${x(s)}" cy="${14 + (f - st + 0.5) * 15}" r="${big ? 6 : 4.6}" fill="currentColor" stroke="none"/>${big && v.g[s] ? `<text x="${x(s)}" y="${14 + (f - st + 0.5) * 15 + 3}" font-size="8.5" font-weight="600" text-anchor="middle" fill="var(--bg)" stroke="none">${v.g[s]}</text>` : ""}`
          : `<text x="${x(s)}" y="9" font-size="10" text-anchor="middle" fill="currentColor" stroke="none">${f ? "×" : "o"}</text>`;
    });
    return `<svg viewBox="0 0 74 84" stroke="currentColor" stroke-width="1.2" aria-hidden="true">${h}${st > 1 ? `<text x="67" y="26" font-size="11" fill="currentColor" stroke="none">${st}</text>` : ""}</svg>`;
  }

  /* ---------- clock and sound ---------- */
  let ctx = null,
    playing = false,
    timer = null,
    counting = null,
    nextSlot = 0;
  const clock = { pos: 0, at: 0 },
    bufs = {};
  let live = [];
  const ac = () => {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== "running") ctx.resume();
    return ctx;
  };
  const pos = () =>
    !playing || counting
      ? clock.pos
      : media
        ? media.currentTime
        : clock.pos + (ctx.currentTime - clock.at) * rate;
  function pluck(mi) {
    if (bufs[mi]) return bufs[mi];
    const sr = ctx.sampleRate,
      n = (sr * 2) | 0,
      b = ctx.createBuffer(1, n, sr),
      d = b.getChannelData(0),
      p = sr / (440 * 2 ** ((mi - 69) / 12)),
      N = Math.floor(p - 0.5),
      fr = p - 0.5 - N,
      l = new Float32Array(N + 1);
    let z = 0;
    for (let i = 0; i <= N; i++) {
      z = 0.5 * z + 0.5 * (Math.random() * 2 - 1);
      l[i] = z;
    }
    const y = new Float32Array(n);
    const g = 0.9965 - (mi - 40) * 0.00006;
    for (let i = 0; i < n; i++) {
      if (i <= N) y[i] = l[i];
      else {
        const a = y[i - N],
          c = y[i - N - 1],
          e = i - N - 2 >= 0 ? y[i - N - 2] : 0,
          s0 = 0.5 * (a + c),
          s1 = 0.5 * (c + e);
        y[i] = g * (s0 * (1 - fr) + s1 * fr);
      }
      d[i] = y[i] * Math.min(1, (n - i) / 2000);
    }
    return (bufs[mi] = b);
  }
  function note(mi, t, v, len = 1.8) {
    const s = ctx.createBufferSource(),
      g = ctx.createGain();
    s.buffer = pluck(mi);
    g.gain.value = v;
    s.connect(g).connect(ctx.destination);
    s.start(t);
    s.stop(t + len);
    live.push([g, s, t]);
    if (live.length > 40) live.splice(0, live.length - 40);
  }
  function hush(t) {
    for (const [g] of live)
      try {
        g.gain.setTargetAtTime(0, t, 0.012);
      } catch {}
    live = [];
  }
  function strum(c, dir, t, vol) {
    if (!c) return hush(t);
    const v = voice(c);
    hush(t);
    let st = v.f.map((f, s) => (f < 0 ? null : TUNE[s] + f + S.capo)).filter((x) => x !== null);
    if (dir === "U") st = st.slice(-4).reverse();
    st.forEach((mi, i) =>
      note(
        mi,
        t + i * 0.011,
        vol * (dir === "U" ? 0.32 : 0.42) * (dir === "X" ? 0.7 : 1),
        dir === "X" ? 0.05 : 1.8,
      ),
    );
  }
  function tick(t, hi) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = hi ? 1600 : 1050;
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.07);
  }
  const slotT = (k) => {
    const i = k >> 1,
      b = S.beats,
      a = b[i];
    if (a === undefined) return Infinity;
    return k & 1 ? a + ((b[i + 1] ?? a + (a - b[i - 1])) - a) / 2 : a;
  };
  const beatAt = (t) => {
    const b = S.beats;
    let lo = 0,
      hi = b.length - 1;
    if (t < b[0] - 0.01) return -1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      b[m] <= t + 0.01 ? (lo = m) : (hi = m - 1);
    }
    return lo;
  };
  function resync() {
    const p = pos();
    nextSlot = Math.max(0, beatAt(p) * 2);
    while (slotT(nextSlot) < p - 0.02) nextSlot++;
  }
  const loopT = () =>
    loop && [S.beats[bars[loop[0]][0]], bars[loop[1] + 1] ? S.beats[bars[loop[1] + 1][0]] : S.dur];
  function run() {
    if (!playing || counting) return;
    let p = pos();
    const l = loopT();
    if (l && (p >= l[1] - 0.01 || p < l[0] - 0.5)) {
      seek(l[0]);
      p = l[0];
    }
    if (p >= S.dur - 0.02 && !media) {
      pause();
      seek(0);
      return;
    }
    const end = p + 0.14 * rate,
      vol = guideOn ? $("vGtr").value / 100 : 0;
    while (slotT(nextSlot) < end && (!l || slotT(nextSlot) < l[1] - 0.02)) {
      const k = nextSlot++,
        t = Math.max(ctx.currentTime, ctx.currentTime + (slotT(k) - p) / rate),
        i = k >> 1,
        sl = mod(i - S.phase, S.meter) * 2 + (k & 1);
      if (clickOn && !(k & 1)) tick(t, sl === 0);
      if (vol > 0 && S.strum[sl]) strum(shown(S.chords[i]), S.strum[sl], t, vol);
    }
  }
  const ICON = {
      play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l14 8-14 8z"/></svg>',
      pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    },
    face = (on) => {
      $("play").innerHTML = on ? ICON.pause : ICON.play;
      $("play").setAttribute("aria-label", on ? "Pause" : "Play");
    };
  let nums = [];
  function start() {
    const b = () => {
      counting = null;
      $("num").hidden = true;
      clock.at = ctx.currentTime;
      if (media) {
        media.currentTime = clock.pos;
        media.play().catch(() => {
          pause();
          $("hint").textContent = "The browser blocked playback. Press play again.";
        });
      }
      resync();
      run();
    };
    ac();
    hold = 0;
    if (countOn) {
      const t = S.beats[bars[barAt(clock.pos)][0]];
      if (t < clock.pos) seek(t);
    }
    playing = true;
    face(true);
    timer = setInterval(run, 25);
    if (countOn) {
      if (media)
        media
          .play()
          .then(() => {
            if (counting) media.pause();
          })
          .catch(() => {});
      const i = Math.max(0, beatAt(clock.pos)),
        per = Math.min(1, Math.max(0.4, ((S.beats[i + 1] ?? S.beats[i] + 0.5) - S.beats[i]) / rate));
      $("num").hidden = false;
      $("num").textContent = 3;
      nums = [1, 2].map((k) => setTimeout(() => ($("num").textContent = 3 - k), (k * per + 0.08) * 1000));
      for (let k = 0; k < 3; k++) tick(ctx.currentTime + 0.08 + k * per, !k);
      counting = setTimeout(b, (3 * per + 0.08) * 1000);
    } else b();
    curLine = -2;
    paint(true);
    requestAnimationFrame(frame);
  }
  function pause() {
    if (!playing) return;
    clock.pos = pos();
    clearTimeout(counting);
    nums.forEach(clearTimeout);
    $("num").hidden = true;
    counting = null;
    playing = false;
    clearInterval(timer);
    media?.pause();
    if (ctx) hush(ctx.currentTime);
    face(false);
    if (S) paint();
  }
  function seek(t) {
    t = Math.max(0, Math.min(S.dur - 0.05, t));
    clock.pos = t;
    if (ctx) {
      clock.at = ctx.currentTime;
      hush(ctx.currentTime);
    }
    if (media) media.currentTime = t;
    nextSlot = Math.max(0, beatAt(t) * 2);
    while (slotT(nextSlot) < t - 0.02) nextSlot++;
    paint();
  }
  function setRate(r) {
    const p = S ? pos() : 0;
    rate = r;
    clock.pos = p;
    if (ctx) clock.at = ctx.currentTime;
    if (media) {
      media.playbackRate = r;
      media.volume = $("vSong").value / 100;
      media.muted = !origOn;
    }
    $("rate").value = Math.round(r * 100);
    $("rateV").textContent = $("rateN").textContent = Math.round(r * 100) + "%";
  }
  function frame() {
    if (!playing) return;
    paint();
    requestAnimationFrame(frame);
  }
  const mm = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  function paint(force) {
    const p = pos(),
      i = beatAt(p),
      b = S.beats;
    if (document.activeElement !== $("seek") || playing) $("seek").value = p;
    $("t0").textContent = mm(p);
    $("t1").textContent = mm(S.dur);
    let sl = -1;
    if (i >= 0) {
      sl = mod(i - S.phase, S.meter) * 2 + (p >= slotT(i * 2 + 1) - 0.01 ? 1 : 0);
    }
    if (sl !== curSlot) {
      $("slots").children[curSlot]?.classList.remove("on");
      if (playing && !counting) $("slots").children[sl]?.classList.add("on");
      curSlot = playing ? sl : -1;
    }
    if (view === "lyr" && S.lyr) {
      const l = sung();
      let n = sy ? sy.k - 1 : -1;
      if (!sy) while (n + 1 < l.length && l[n + 1].t <= p + 0.2) n++;
      if (n !== curLine) {
        const L = $("lyr");
        L.querySelector(".line.cur")?.classList.remove("cur");
        const e = L.querySelector(`[data-n="${n}"]`);
        e?.classList.add("cur");
        if (curLine !== n) follow(e || L.firstElementChild);
        curLine = n;
      }
    }
    if (i === curBeat && !force) return countdown(p);
    curBeat = i;
    const c = shown(S.chords[Math.max(0, i)]),
      up = [];
    // Walk forward beat by beat, wrapping round when a loop is on.
    const at = Math.max(0, i),
      from = loop ? bars[loop[0]][0] : 0,
      end = loop && at < bars[loop[1]][1] ? bars[loop[1]][1] : b.length;
    for (let d = 1, pr = c; d < b.length && up.length < 3; d++) {
      let t = at + d;
      if (t >= end) {
        if (!loop || end === b.length) break;
        t = from + ((t - end) % (end - from));
      }
      const q = shown(S.chords[t]);
      if (!eq(q, pr) && q) up.push([q, d, t]);
      pr = q;
    }
    let began = at;
    while (began > from && eq(shown(S.chords[began - 1]), c)) began--;
    turn = up[0] ? { name: label(up[0][0]), beat: at + up[0][1], began, to: up[0][2] } : null;
    $("now").textContent = label(c);
    $("nowBox").innerHTML = c ? box(c, 1) : "";
    cards = up.slice(0, 2).map((u) => u[0]);
    $("next").innerHTML = cards
      .map(
        (q, k) =>
          `<button class="card" data-c="${k}" aria-label="Next chord ${label(q)}"><b>${label(q)}</b>${box(q)}</button>`,
      )
      .join("");
    const el = $("bars").children[barAt(p)],
      old = $("bars").querySelector(".cur");
    if (old !== el) {
      old?.classList.remove("cur");
      el?.classList.add("cur");
    }
    if (view === "ch" && el && old !== el) follow(el);
    for (const e of document.querySelectorAll("#bars .beat,#lyr .beat")) e.classList.remove("beat");
    if (el) {
      let s = null;
      for (const x of el.children) if (+x.dataset.t <= Math.max(0, i)) s = x;
      s?.classList.add("beat");
    }
    if (view === "lyr" && S.lyr) {
      const now = $("lyr").querySelector(".line.cur") || $("lyr").querySelector('[data-n="-1"]');
      let s = null;
      for (const x of $("lyr").querySelectorAll("b:not(.held)")) if (+x.dataset.i <= Math.max(0, i)) s = x;
      const held = now?.querySelector(".held");
      if (held && s && held.dataset.i === s.dataset.i) s = held;
      s?.classList.add("beat");
    }
    for (const e of document.querySelectorAll(".soon")) e.classList.remove("soon");
    if (turn) {
      turn.el =
        view === "ch"
          ? $("bars").querySelector(`[data-t="${turn.to}"]`)
          : $("lyr").querySelector(`b[data-i="${turn.to}"]:not(.held)`);
      turn.el?.classList.add("soon");
    }
    countdown(p);
  }
  // Time left on this chord: the bar drains, and the next chord fills in where you are reading.
  function countdown(p) {
    const el = $("turn");
    el.style.visibility = turn ? "" : "hidden";
    if (!turn) return;
    const b = S.beats,
      i = Math.max(0, beatAt(p)),
      len = (b[i + 1] ?? b[i] + (b[i] - b[i - 1])) - b[i],
      left = Math.max(0, turn.beat - i - Math.min(1, Math.max(0, (p - b[i]) / len))),
      n = Math.max(1, Math.ceil(left - 0.02));
    if ($("turnN").textContent !== String(n)) $("turnN").textContent = n;
    if ($("turnC").textContent !== turn.name) $("turnC").textContent = turn.name;
    el.classList.toggle("close", n <= 2);
    el.querySelector("i").style.transform =
      `scaleX(${Math.min(1, left / Math.max(1, turn.beat - turn.began))})`;
    turn.el?.style.setProperty("--p", Math.round(100 - Math.min(1, left / 4) * 100) + "%");
  }
  function showChord(c) {
    if (!c) return;
    pause();
    openC = c;
    $("chT").textContent = label(c);
    $("sounds").hidden = !S.capo;
    $("sounds").textContent = `With capo ${S.capo} it sounds as ${SH[mod(c[0] + S.capo, 12)]}${c[1]}.`;
    if (!$("dChord").open) $("dChord").showModal();
    neck(c);
  }

  /* ---------- saved songs ---------- */
  const idb = new Promise((r) => {
    try {
      const q = indexedDB.open("strum-along", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("songs", { keyPath: "id" });
      q.onsuccess = () => r(q.result);
      q.onerror = () => r(null);
    } catch {
      r(null);
    }
  });
  const tx = async (m, f) => {
    const d = await idb;
    if (!d) return null;
    return new Promise((r) => {
      try {
        const q = f(d.transaction("songs", m).objectStore("songs"));
        q.onsuccess = () => r(q.result);
        q.onerror = () => r(null);
      } catch {
        r(null);
      }
    });
  };
  let blobNow = null;
  const save = () => S.id && tx("readwrite", (s) => s.put({ id: S.id, song: S, blob: blobNow }));
  // Home screen: every saved song, most recently opened first.
  async function lib() {
    const all = (await tx("readonly", (s) => s.getAll())) || [],
      q = $("find").value.trim().toLowerCase();
    $("find").hidden = all.length < 6;
    const cards = all
      .sort((a, b) => (b.song.opened || b.id) - (a.song.opened || a.id))
      .filter((r) => r.song.title.toLowerCase().includes(q))
      .map((r) => card(r.song, () => openSaved(r.id), r.id));
    if (!q) cards.push(card(example(), demo));
    $("lib").replaceChildren(...cards);
  }
  function card(s, open, id) {
    const flat = [1, 3, 5, 8, 10].includes(s.key.major) ? FL : SH,
      count = {},
      el = document.createElement("div"),
      go = document.createElement("button"),
      add = (tag, text) => {
        const x = document.createElement(tag);
        x.textContent = text;
        go.append(x);
      };
    for (const c of s.chords) if (c) count[c.join()] = (count[c.join()] || 0) + 1;
    const top = Object.keys(count)
      .sort((a, b) => count[b] - count[a])
      .slice(0, 4)
      .map((k) => [+k.split(",")[0], k.split(",")[1]]);
    el.className = "song";
    go.className = "openit";
    go.innerHTML = top[0] ? box(top[0]) : "";
    add("b", s.title);
    add("span", top.map((c) => flat[c[0]] + c[1]).join("  "));
    add("small", (id ? "" : "Example, ") + mm(s.dur) + (s.lyr ? ", lyrics" : ""));
    go.onclick = open;
    el.append(go);
    if (id) {
      const x = document.createElement("button");
      x.className = "bare";
      x.textContent = "×";
      x.setAttribute("aria-label", "Delete " + s.title);
      x.onclick = async () => {
        if (x.textContent === "×") {
          x.textContent = "Delete?";
          setTimeout(() => (x.textContent = "×"), 3000);
          return;
        }
        await tx("readwrite", (t) => t.delete(id));
        lib();
      };
      el.append(x);
    }
    return el;
  }
  function goHome() {
    if (sy) syEnd();
    pause();
    document.body.classList.add("home");
    lib();
  }
  async function openSaved(id) {
    const r = await tx("readonly", (s) => s.get(id));
    if (!r) return false;
    blobNow = r.blob;
    load(r.song, r.blob);
    S.opened = Date.now();
    save();
    return true;
  }

  /* ---------- analysing audio ---------- */
  let worker = null;
  function analyse(y) {
    return new Promise((ok, no) => {
      const src =
          chordEngine.toString() +
          `;const e=chordEngine();onmessage=m=>{try{postMessage({r:e.analyse(m.data,22050,p=>postMessage({p}))})}catch(x){postMessage({x:x.message})}}`,
        u = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      worker = new Worker(u);
      worker.onmessage = (m) => {
        const d = m.data;
        if (d.p !== undefined) $("bar").firstChild.style.width = d.p * 100 + "%";
        else {
          worker.terminate();
          worker = null;
          URL.revokeObjectURL(u);
          d.r ? ok(d.r) : no(new Error(d.x));
        }
      };
      worker.onerror = (e) => no(new Error(e.message));
      worker.postMessage(y, [y.buffer]);
    });
  }
  async function decode(data, sr) {
    const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, sr),
      b = await o.decodeAudioData(data),
      n = b.length,
      y = new Float32Array(n);
    for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) y[i] += d[i] / b.numberOfChannels;
    }
    return y;
  }
  function wav(y, sr) {
    let pk = 0.01;
    for (const v of y) pk = Math.max(pk, Math.abs(v));
    const b = new DataView(new ArrayBuffer(44 + y.length * 2)),
      w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF");
    b.setUint32(4, 36 + y.length * 2, true);
    w(8, "WAVEfmt ");
    b.setUint32(16, 16, true);
    b.setUint16(20, 1, true);
    b.setUint16(22, 1, true);
    b.setUint32(24, sr, true);
    b.setUint32(28, sr * 2, true);
    b.setUint16(32, 2, true);
    b.setUint16(34, 16, true);
    w(36, "data");
    b.setUint32(40, y.length * 2, true);
    for (let i = 0; i < y.length; i++) b.setInt16(44 + i * 2, (y[i] / pk) * 31000, true);
    return new Blob([b.buffer], { type: "audio/wav" });
  }
  let job = 0;
  async function take(blob, title, recorded) {
    pause();
    const me = ++job;
    $("busyT").textContent = "Working out the chords";
    $("busyP").textContent = title;
    $("bar").firstChild.style.width = "0";
    $("bar").hidden = false;
    $("busyX").textContent = "Cancel";
    if (!$("dBusy").open) $("dBusy").showModal();
    try {
      const data = await blob.arrayBuffer();
      let y;
      try {
        y = await decode(data.slice(0), 22050);
      } catch {
        throw new Error("decode");
      }
      if (me !== job) return;
      if (y.length > 22050 * 900) throw new Error("long");
      if (recorded) blob = wav(await decode(data, 44100), 44100);
      const r = await analyse(y);
      if (me !== job) return;
      const n = r.meter * 2;
      const song = {
        id: Date.now(),
        title,
        dur: r.dur,
        beats: r.beats,
        chords: r.chords,
        meter: r.meter,
        phase: r.phase,
        key: r.key,
        cents: r.cents,
        found: r.strum.slice(0, n),
      };
      blobNow = blob;
      $("dBusy").close();
      load(song, blob);
      await save();
      lib();
    } catch (e) {
      if (me !== job) return;
      $("busyT").textContent = "Couldn't read that one";
      $("bar").hidden = true;
      $("busyX").textContent = "Close";
      $("busyP").textContent =
        {
          decode:
            "This browser can't open that file. It may be copy-protected (Spotify and Apple Music downloads are) or an unusual format. Try an MP3 or WAV, or press Listen.",
          long: "That file is over 15 minutes. Trim it to one song.",
          silent: "There was no sound in it. If you recorded, move closer to the speaker and turn it up.",
          short: "That was too short. Use at least 10 seconds.",
        }[e.message] || "Something went wrong while analysing: " + e.message;
    }
  }
  $("busyX").onclick = () => {
    job++;
    worker?.terminate();
    worker = null;
    $("dBusy").close();
  };
  $("dBusy").oncancel = () => {
    job++;
    worker?.terminate();
    worker = null;
  };
  $("open").onclick = () => {
    $("dAdd").close();
    $("file").click();
  };
  $("file").onchange = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) take(f, f.name.replace(/\.[^.]+$/, ""));
  };
  addEventListener("dragover", (e) => e.preventDefault());
  addEventListener("drop", (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) take(f, f.name.replace(/\.[^.]+$/, ""));
  });

  /* ---------- microphone ---------- */
  let mic = null;
  async function micOn(cb) {
    ac();
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const n = ctx.createMediaStreamSource(s),
      a = ctx.createAnalyser();
    a.fftSize = 4096;
    n.connect(a);
    const d = new Float32Array(4096);
    mic = {
      s,
      t: setInterval(() => {
        a.getFloatTimeDomainData(d);
        cb(d);
      }, 60),
    };
    return s;
  }
  function micOff() {
    if (mic) {
      clearInterval(mic.t);
      mic.s.getTracks().forEach((t) => t.stop());
      mic = null;
    }
  }
  const micMsg = (e) =>
    e.name === "NotFoundError"
      ? "No microphone found on this device."
      : "The microphone isn't available here. If you just allowed it, try once more. Otherwise check the site's microphone permission, or open a file instead.";
  let rec = null,
    recKeep = false;
  $("listen").onclick = () => {
    $("dAdd").close();
    $("rec").textContent = "Start recording";
    $("dListen").showModal();
  };
  const lisEnd = () => {
    recKeep = false;
    if (rec) rec.stop();
    micOff();
    $("dListen").close();
  };
  $("lisX").onclick = lisEnd;
  $("dListen").oncancel = lisEnd;
  $("rec").onclick = async () => {
    if (rec) {
      recKeep = true;
      rec.stop();
      return;
    }
    $("rec").disabled = true;
    try {
      const t0 = Date.now(),
        s = await micOn((d) => {
          let m = 0;
          for (const v of d) m = Math.max(m, Math.abs(v));
          $("level").firstChild.style.width = Math.min(100, m * 140) + "%";
          const sec = (Date.now() - t0) / 1000;
          $("lisP").textContent =
            "Recording " + mm(sec) + (sec > 4 && m < 0.01 ? ". Very quiet: turn it up or move closer." : "");
          if (sec > 720 && rec) {
            recKeep = true;
            rec.stop();
          }
        });
      const parts = [];
      rec = new MediaRecorder(s, { audioBitsPerSecond: 192000 });
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => {
        const b = new Blob(parts, { type: rec.mimeType });
        rec = null;
        micOff();
        $("level").firstChild.style.width = 0;
        $("lisP").textContent = "Nothing is uploaded. The recording stays in this browser.";
        if (recKeep) {
          $("dListen").close();
          take(
            b,
            "Recording " +
              new Date().toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              }),
            true,
          );
        }
      };
      rec.start();
      $("rec").textContent = "Stop and find the chords";
    } catch (e) {
      micOff();
      $("lisP").textContent = micMsg(e);
    }
    $("rec").disabled = false;
  };

  /* ---------- tuner ---------- */
  $("strings").innerHTML = TUNE.map(
    (m, i) => `<button data-m="${m}">${SN[i]}<small> ${6 - i}</small></button>`,
  ).join("");
  $("strings").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) {
      ac();
      note(+b.dataset.m, ctx.currentTime, 0.7);
    }
  };
  function pitch(d, sr) {
    let e = 0;
    for (const v of d) e += v * v;
    if (Math.sqrt(e / d.length) < 0.006) return 0;
    const n = 2048,
      lo = Math.floor(sr / 420),
      hi = Math.min(n - 1, Math.floor(sr / 65)),
      c = new Float32Array(hi + 2);
    let sum = 0;
    c[0] = 1;
    for (let l = 1; l <= hi + 1; l++) {
      let s = 0;
      for (let i = 0; i < n; i++) {
        const x = d[i] - d[i + l];
        s += x * x;
      }
      sum += s;
      c[l] = (s * l) / (sum || 1);
    }
    let b = 0;
    for (let l = lo; l <= hi; l++)
      if (c[l] < 0.15) {
        while (l < hi && c[l + 1] < c[l]) l++;
        b = l;
        break;
      }
    if (!b) return 0;
    const x = c[b - 1],
      y = c[b],
      z = c[b + 1];
    return sr / (b + (x - z) / (2 * (x - 2 * y + z) || 1));
  }
  $("tune").onclick = () => {
    $("dMore").close();
    $("dTune").showModal();
  };
  const tuOff = () => {
    micOff();
    $("tuMic").disabled = false;
    $("dTune").close();
  };
  $("tuX").onclick = tuOff;
  $("dTune").oncancel = tuOff;
  $("tuMic").onclick = async () => {
    $("tuMic").disabled = true;
    $("tell").textContent = "Play one string.";
    try {
      await micOn((d) => {
        const f = pitch(d, ctx.sampleRate);
        if (!f) return;
        const m = 69 + 12 * Math.log2(f / 440);
        let s = 0;
        TUNE.forEach((t, i) => {
          if (Math.abs(t - m) < Math.abs(TUNE[s] - m)) s = i;
        });
        const c = (m - TUNE[s]) * 100;
        $("note").textContent = SN[s];
        $("dial").firstChild.style.left = Math.max(3, Math.min(97, 50 + c / 2)) + "%";
        $("tell").textContent =
          `String ${6 - s}: ` +
          (Math.abs(c) < 5
            ? "in tune"
            : c < 0
              ? `too low, tighten (${Math.round(-c)} cents)`
              : `too high, loosen (${Math.round(c)} cents)`);
      });
    } catch (e) {
      micOff();
      $("tuMic").disabled = false;
      $("tell").textContent = micMsg(e);
    }
  };

  /* ---------- typed chords ---------- */
  const RX = /^([A-Ga-g])([#b♯♭]?)(maj7|M7|min7|m7|-7|min|m|-|7|sus4|sus|5|maj|M)?(?:\/[A-G][#b]?)?$/;
  function parse(w) {
    const m = RX.exec(w);
    if (!m) return null;
    let r = "C.D.EF.G.A.B".indexOf(m[1].toUpperCase());
    if (/[#♯]/.test(m[2])) r++;
    if (/[b♭]/.test(m[2])) r--;
    const q = m[3] || "";
    return [
      mod(r, 12),
      /^(maj7|M7)$/.test(q)
        ? "maj7"
        : /^(min7|m7|-7)$/.test(q)
          ? "m7"
          : /^(min|m|-)$/.test(q)
            ? "m"
            : q === "7"
              ? "7"
              : /^sus/.test(q)
                ? "sus4"
                : "",
    ];
  }
  function typed(text, bpm, rep, title) {
    const list = text
        .split(/[|\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
      ch = [],
      bad = [];
    if (!list.length) return { err: "Type at least one chord." };
    for (let r = 0; r < rep; r++)
      for (const b of list) {
        const w = b.split(/[\s,]+/).map((x) => {
          const c = parse(x);
          if (!c && !bad.includes(x)) bad.push(x);
          return c;
        });
        if (w.length > 4) return { err: `"${b}" has more than 4 chords in one bar. Add | between bars.` };
        for (let i = 0; i < 4; i++) ch.push(w[Math.floor((i * w.length) / 4)]);
      }
    if (bad.length)
      return {
        err:
          "Didn't recognise " +
          bad.slice(0, 5).join(", ") +
          ". Use chords like G, F#m, Bb, D7, Cmaj7, Am7 or Asus4.",
      };
    const p = 60 / bpm;
    return {
      title,
      beats: ch.map((_, i) => i * p),
      dur: ch.length * p,
      chords: ch,
      meter: 4,
      phase: 0,
      key: E.findKey(ch),
      found: ["D", "", "D", "U", "", "U", "D", "U"],
    };
  }
  const T0 = { text: "G | D | Em7 | Cmaj7\nG | D7 | Cmaj7 | C", bpm: 92, rep: 2, name: "Six string home" };
  let ty = store.get("typed", T0);
  $("type").onclick = () => {
    $("dAdd").close();
    $("tChords").value = ty.text;
    $("tBpm").value = ty.bpm;
    $("tRep").value = ty.rep;
    $("tName").value = ty.name;
    $("tErr").textContent = "";
    $("dType").showModal();
  };
  $("tX").onclick = () => $("dType").close();
  $("tGo").onclick = () => {
    const bpm = Math.min(220, Math.max(40, +$("tBpm").value || 90)),
      rep = Math.min(20, Math.max(1, $("tRep").value | 0)),
      name = $("tName").value.trim() || "My chords",
      s = typed($("tChords").value, bpm, rep, name);
    if (s.err) {
      $("tErr").textContent = s.err;
      return;
    }
    ty = { text: $("tChords").value, bpm, rep, name };
    store.set("typed", ty);
    $("dType").close();
    s.id = Date.now();
    blobNow = null;
    load(s, null);
    save().then?.(lib);
  };

  /* ---------- fixing ---------- */
  let fx = [0, ""];
  const QL = { "": "major", m: "minor", 7: "7", m7: "m7", maj7: "maj7", sus4: "sus4" },
    snap = () => {
      undo.push(
        JSON.stringify({
          beats: S.beats,
          chords: S.chords,
          meter: S.meter,
          phase: S.phase,
          found: S.found,
          strum: S.strum,
          preset: S.preset,
        }),
      );
    };
  const here = () => Math.max(0, beatAt(pos()));
  function fixUI() {
    const c = S.chords[here()];
    $("fixP").textContent = `At ${mm(pos())} it says ${label(shown(c))}. What should it be?`;
    $("roots").innerHTML = names()
      .map((n, i) => `<button data-r="${i}" aria-pressed="${i === fx[0]}">${n}</button>`)
      .join("");
    $("quals").innerHTML = Object.keys(QL)
      .sort((a, b) => a.length - b.length)
      .map((q) => `<button data-q="${q}" aria-pressed="${q === fx[1]}">${QL[q]}</button>`)
      .join("");
    $("fixAll").textContent = `Change every ${label(shown(c))}`;
    $("meter").textContent = S.meter === 4 ? "Switch to 3/4" : "Switch to 4/4";
    $("undo").disabled = !undo.length;
    $("del").hidden = !S.id;
  }
  $("fix").onclick = $("wrong").onclick = () => {
    $("dMore").close();
    if ($("dChord").open) $("dChord").close();
    pause();
    fx = (shown(S.chords[here()]) || [0, ""]).slice();
    fixUI();
    $("dFix").showModal();
  };
  $("fixX").onclick = () => $("dFix").close();
  $("roots").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) {
      fx[0] = +b.dataset.r;
      fixUI();
    }
  };
  $("quals").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) {
      fx[1] = b.dataset.q;
      fixUI();
    }
  };
  const done = () => {
      redraw();
      fixUI();
      save();
    },
    put = (all) => {
      snap();
      const i = here(),
        old = shown(S.chords[i]),
        n = [mod(fx[0] + S.capo, 12), fx[1]];
      if (all) S.chords = S.chords.map((c) => (eq(shown(c), old) ? n : c));
      else {
        let a = i,
          z = i;
        while (a > 0 && eq(shown(S.chords[a - 1]), old)) a--;
        while (z < S.chords.length - 1 && eq(shown(S.chords[z + 1]), old)) z++;
        for (let k = a; k <= z; k++) S.chords[k] = n;
      }
      if (!["", "m"].includes(fx[1])) S.simple = false;
      S.key = E.findKey(S.chords);
      done();
    };
  $("fixHere").onclick = () => put(false);
  $("fixAll").onclick = () => put(true);
  const clr = () => {
    loop = null;
    loopTap = null;
  };
  $("shift").onclick = () => {
    snap();
    clr();
    S.phase = mod(S.phase + 1, S.meter);
    done();
  };
  $("half").onclick = () => {
    if (S.beats.length < 16) return;
    snap();
    clr();
    const o = mod(S.phase, 2);
    S.beats = S.beats.filter((_, i) => i % 2 === o);
    S.chords = S.chords.filter((_, i) => i % 2 === o);
    S.phase = mod((S.phase - o) / 2, S.meter);
    done();
  };
  $("dbl").onclick = () => {
    if (S.beats.length > 3000) return;
    snap();
    clr();
    const b = [],
      c = [];
    S.beats.forEach((t, i) => {
      const n = S.beats[i + 1] ?? t + (t - S.beats[i - 1]);
      b.push(t, (t + n) / 2);
      c.push(S.chords[i], S.chords[i]);
    });
    S.beats = b;
    S.chords = c;
    S.phase = mod(S.phase * 2, S.meter);
    done();
  };
  $("meter").onclick = () => {
    snap();
    clr();
    S.meter = S.meter === 4 ? 3 : 4;
    S.phase = mod(S.phase, S.meter);
    S.found = S.meter === 4 ? ["D", "", "D", "U", "", "U", "D", "U"] : ["D", "", "D", "U", "D", "U"];
    if (S.preset === "mine") S.preset = "song";
    done();
  };
  $("undo").onclick = () => {
    Object.assign(S, JSON.parse(undo.pop()));
    clr();
    S.key = E.findKey(S.chords);
    done();
  };
  let sure = 0;
  $("del").onclick = async () => {
    if (!sure) {
      sure = 1;
      $("del").textContent = "Tap again to delete";
      setTimeout(() => {
        sure = 0;
        $("del").textContent = "Delete song";
      }, 3000);
      return;
    }
    await tx("readwrite", (s) => s.delete(S.id));
    $("dFix").close();
    blobNow = null;
    demo();
    goHome();
  };

  /* ---------- controls ---------- */
  for (const d of document.querySelectorAll("dialog")) {
    const x = d.querySelector("[data-x]");
    for (const b of d.querySelectorAll("[data-x]")) b.onclick = () => d.close();
  }
  $("add").onclick = () => {
    pause();
    $("dAdd").showModal();
  };
  $("more").onclick = () => $("dMore").showModal();
  const capo = (n) => {
    S.capo = Math.max(0, Math.min(9, n));
    redraw();
    save();
  };
  $("capoB").onclick = () => $("dCapo").showModal();
  $("capoM").onclick = () => capo(S.capo - 1);
  $("capoP").onclick = () => capo(S.capo + 1);
  $("best").onclick = (e) => capo(+e.currentTarget.dataset.n);
  $("rateB").onclick = () => $("dRate").showModal();
  $("dRate").onclick = (e) => {
    const v = e.target.dataset.r;
    if (v) setRate(v / 100);
  };
  $("nowCard").onclick = () => showChord(shown(S.chords[here()]));
  $("next").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) showChord(cards[+b.dataset.c]);
  };
  $("shape").onclick = () => {
    const k = openC.join();
    pick[k] = (pick[k] || 0) + 1;
    neck(openC);
    paint(true);
  };
  $("hear").onclick = () => {
    ac();
    strum(openC, "D", ctx.currentTime + 0.02, 1);
  };
  $("simple").onclick = () => {
    S.simple = !S.simple;
    redraw();
    save();
  };
  $("lefty").onclick = () => {
    lefty = !lefty;
    store.set("lefty", lefty);
    redraw();
  };
  $("slots").onclick = () => $("dStrum").showModal();
  $("preset").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) {
      S.preset = b.dataset.k;
      slots();
      save();
    }
  };
  $("pads").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const i = +b.dataset.i,
      o = ["", "D", "U", "X"];
    S.strum[i] = o[(o.indexOf(S.strum[i]) + 1) % 4];
    S.preset = "mine";
    slots();
    $("pads").children[i].focus();
    save();
  };
  const tapLoop = (a, z) => {
    if (loopTap === null) {
      loopTap = [a, z];
      loop = [a, z];
    } else {
      loop = [Math.min(loopTap[0], a), Math.max(loopTap[1], z)];
      loopTap = null;
    }
    redraw();
    seek(S.beats[bars[loop[0]][0]]);
  };
  $("bars").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const i = +b.dataset.i;
    hold = 0;
    if (loop) tapLoop(i, i);
    else {
      const s = e.target.closest("span");
      seek(S.beats[s ? +s.dataset.t : bars[i][0]]);
    }
  };
  const lineBars = (n) => {
    const l = sung(),
      a = barAt((l[n]?.t ?? 0) + 0.05);
    return [a, Math.max(a, barAt((l[n + 1]?.t ?? S.dur) - 0.4))];
  };
  $("lyr").onclick = (e) => {
    const b = e.target.closest(".line");
    if (!b || sy) return;
    const n = +b.dataset.n;
    hold = 0;
    if (loop && n >= 0) tapLoop(...lineBars(n));
    else seek(n < 0 ? 0 : sung()[n].t);
  };
  $("loop").onclick = () => {
    if (loop) loop = null;
    else if (view === "lyr" && S.lyr && curLine >= 0) loop = lineBars(curLine);
    else {
      const i = barAt(pos());
      loop = [i, Math.min(bars.length - 1, i + 3)];
    }
    loopTap = null;
    redraw();
  };
  $("tabL").onclick = () => {
    view = "lyr";
    hold = 0;
    redraw();
  };
  $("tabC").onclick = () => {
    view = "ch";
    hold = 0;
    redraw();
    follow($("bars").querySelector(".cur"));
  };
  for (const v of ["wheel", "touchmove"])
    $("chart").addEventListener(v, () => (hold = Date.now() + 4000), { passive: true });
  $("lyEdit").onclick = lyOpen;
  const keep = () => {
    if (S.demo) {
      S.demo = false;
      S.id = Date.now();
    }
    save()?.then?.(lib);
  };
  $("lyGo").onclick = () => {
    const raw = $("lyT").value,
      n = readLyr(raw);
    if (!n.lines.some((l) => !l.h)) {
      $("lyT").focus();
      return;
    }
    const old = S.demo ? [] : sung().slice(),
      was = S.lyr?.sync && !S.demo;
    S.lyr = { raw, ...n };
    if (!n.sync) {
      spread();
      if (was) {
        const l = sung();
        let hit = 0;
        l.forEach((x) => {
          const k = old.findIndex((o) => o.x === x.x);
          if (k >= 0) {
            x.t = old[k].t;
            x.k = 1;
            hit++;
            old.splice(0, k + 1);
          }
        });
        if (hit >= l.length * 0.6) {
          l.forEach((x, i) => {
            if (!x.k) {
              const a = l[i - 1]?.t ?? 0,
                z = l.slice(i + 1).find((y) => y.k)?.t ?? S.dur;
              x.t = (a + z) / 2;
            }
          });
          S.lyr.sync = true;
        } else spread();
        l.forEach((x) => delete x.k);
      }
    }
    $("dLyr").close();
    view = "lyr";
    keep();
    redraw();
  };
  $("lyDel").onclick = () => {
    delete S.lyr;
    $("dLyr").close();
    save();
    redraw();
  };
  /* Sync: play the song and tap as each line starts. */
  const syShow = () => {
    const l = sung();
    $("syL").textContent = l[sy.k]?.x || "";
    $("syU").disabled = !sy.k;
    curLine = -2;
    paint();
  };
  const syEnd = () => {
    pause();
    const k = sy.k;
    if (k) {
      if (k < sung().length) spread(k);
      S.lyr.sync = true;
    } else sung().forEach((l, i) => (l.t = sy.was[i]));
    sy = null;
    $("sync").hidden = true;
    $("ctl").hidden = false;
    keep();
    redraw();
    seek(0);
  };
  $("back").onclick = goHome;
  $("tune2").onclick = () => $("tune").click();
  $("find").oninput = lib;
  $("name").onchange = (e) => {
    S.title = e.target.value.trim() || S.title;
    redraw();
    save();
  };
  $("orig").onclick = () => {
    origOn = !origOn;
    store.set("orig", origOn);
    if (!origOn) guideOn = true; // otherwise there would be nothing to hear
    if (media) media.muted = !origOn;
    redraw();
  };
  $("guide").onclick = () => {
    guideOn = !guideOn;
    if (media) store.set("guide", guideOn);
    if (!guideOn && ctx) hush(ctx.currentTime);
    redraw();
  };
  $("lySync").onclick = () => {
    pause();
    $("dSync").showModal();
  };
  $("syGo").onclick = () => {
    $("dSync").close();
    loop = null;
    pause();
    sy = { k: 0, was: sung().map((l) => l.t) };
    $("sync").hidden = false;
    $("ctl").hidden = true;
    redraw();
    seek(0);
    syShow();
    start();
  };
  $("syTap").onclick = () => {
    if (counting || !playing) return;
    const l = sung();
    l[sy.k++].t = Math.max(0, pos() - 0.08);
    if (sy.k >= l.length) syEnd();
    else syShow();
  };
  $("syU").onclick = () => {
    if (sy.k) {
      sy.k--;
      seek(Math.max(0, sung()[sy.k - 1]?.t ?? 0));
      syShow();
    }
  };
  $("syX").onclick = syEnd;
  $("play").onclick = () => (playing ? pause() : start());
  $("seek").oninput = (e) => {
    hold = 0;
    seek(+e.target.value);
  };
  $("click").onclick = () => {
    clickOn = !clickOn;
    press("click", clickOn);
  };
  $("count").onclick = () => {
    countOn = !countOn;
    store.set("count2", countOn);
    press("count", countOn);
  };
  $("rate").oninput = (e) => setRate(e.target.value / 100);
  $("vSong").oninput = (e) => {
    if (media) media.volume = e.target.value / 100;
  };
  addEventListener("keydown", (e) => {
    if (
      document.body.classList.contains("home") ||
      document.querySelector("dialog[open]") ||
      /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
    )
      return;
    if (e.key === " " && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      (sy ? $("syTap") : $("play")).click();
    }
    if (!sy && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      const i = bars.findIndex(([a, z]) => here() >= a && here() < z),
        n = bars[Math.max(0, Math.min(bars.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))];
      seek(S.beats[n[0]]);
    }
  });
  new ResizeObserver(() => openC && $("dChord").open && neck(openC)).observe($("neck"));
  face(false);
  function example() {
    const s = typed(T0.text, T0.bpm, T0.rep, T0.name);
    s.demo = true;
    s.lyr = {
      sync: true,
      lines: [
        "Streetlights humming on the wet road home",
        "I got six strings and a borrowed tone",
        "Count me in and I will find my way",
        "Three small chords at the end of the day",
        "Slow it down till my hands catch on",
        "Same four bars till the fear is gone",
        "Loop it round till it starts to sing",
        "One more time from the bottom string",
      ].map((x, i) => ({ x, t: (i * 8 * 60) / T0.bpm })),
    };
    return s;
  }
  function demo() {
    blobNow = null;
    load(example(), null);
  }
  demo();
  goHome();
}
