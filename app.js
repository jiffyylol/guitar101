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
  Object.assign(OPEN, {
    Asus2: [
      [X, 0, 2, 2, 0, 0],
      [0, 0, 1, 2, 0, 0],
    ],
    Csus2: [
      [X, 3, 0, 0, 1, 3],
      [0, 3, 0, 0, 1, 4],
    ],
    Dsus2: [
      [X, X, 0, 2, 3, 0],
      [0, 0, 0, 1, 3, 0],
    ],
    Esus2: [
      [0, 2, 4, 4, 0, 0],
      [0, 1, 3, 4, 0, 0],
    ],
    Gsus2: [
      [3, 0, 0, 0, 3, 3],
      [1, 0, 0, 0, 3, 4],
    ],
    Aadd9: [
      [X, 0, 2, 4, 2, 0],
      [0, 0, 1, 4, 2, 0],
    ],
    Cadd9: [
      [X, 3, 2, 0, 3, 0],
      [0, 2, 1, 0, 3, 0],
    ],
    Dadd9: [
      [X, 5, 4, 2, 3, 0],
      [0, 4, 3, 1, 2, 0],
    ],
    Eadd9: [
      [0, 2, 2, 1, 0, 2],
      [0, 2, 3, 1, 0, 4],
    ],
    Fadd9: [
      [X, X, 3, 2, 1, 3],
      [0, 0, 3, 2, 1, 4],
    ],
    Gadd9: [
      [3, 0, 0, 0, 0, 3],
      [2, 0, 0, 0, 0, 3],
    ],
  });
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
    sus2: [
      [X, 0, 2, 2, 0, 0],
      [0, 1, 3, 4, 1, 1],
    ],
    add9: [
      [X, 0, 2, 4, 2, 0],
      [0, 1, 2, 4, 3, 1],
    ],
  };
  const EASY = new Set(
    "C D E G A Am Em Dm A7 B7 C7 D7 E7 G7 Am7 Dm7 Em7 Cmaj7 Dmaj7 Gmaj7 Amaj7 Emaj7 Fmaj7 Asus4 Dsus4 Esus4 Csus4 Asus2 Dsus2 Cadd9 Gadd9".split(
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
      if (r && T[c[1]])
        b.push({
          f: T[c[1]][0].map((v) => (v < 0 ? v : v + r)),
          g: T[c[1]][1],
          bar: r,
          from: base === 4 ? 0 : 1,
        });
    }
    return l.concat(b.sort((a, b) => a.bar - b.bar));
  }
  // How far the shapes sit from the real pitch: up with a capo, down with the guitar tuned lower.
  const shift = () => S.capo + (S.tune || 0),
    keyMaj = () => mod(S.key.major - shift(), 12),
    names = () => ([1, 3, 5, 8, 10].includes(keyMaj()) ? FL : SH);
  // Simple chords: major and minor only. A sus chord has no third, so the key decides which it becomes.
  const simp = (c) => {
    if (!c || !S.simple) return c;
    const minor = c[1].startsWith("sus")
      ? [2, 4, 9].includes(mod(c[0] - S.key.major, 12))
      : c[1][0] === "m" && c[1] !== "maj7";
    return [c[0], minor ? "m" : ""];
  };
  const shown = (c) => {
    c = simp(c);
    return c && [mod(c[0] - shift(), 12), c[1]];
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
    loopSet = false, // both ends chosen
    lefty = store.get("lefty", false),
    clickOn = false,
    countOn = store.get("count2", true),
    view = "ch",
    hold = 0,
    sy = null,
    dragging = false, // the position slider
    cards = [],
    openC = null,
    rate = 1;
  // Strum slots per beat: 2 for eighth notes, 4 for sixteenths.
  const TUNINGS = ["Standard", "Tune down a half step", "Tune down a whole step"];
  const sub = () => S.sub || 2,
    // A pattern lasts one bar, or two when the player alternates between them.
    barLen = () => S.meter * sub(),
    fits = (p) => !!p && (p.length === barLen() || p.length === barLen() * 2),
    // "rhythm" shows strums, "pick" shows the beat, "ask" is a new song that hasn't been opened yet.
    picking = () => S.part === "pick",
    slotOf = (beat, part) => mod((beat - S.phase) * sub() + part, S.strum.length),
    tuned = ["", "tuned down a half step", "tuned down a whole step"],
    bpmOf = (s) => Math.round((60 * (s.beats.length - 1)) / (s.beats[s.beats.length - 1] - s.beats[0]));
  const PRE = {
    tab: "From the tab",
    song: "Suggested",
    down: "All down",
    eighth: "Down-up",
    pop: "Pop",
    ballad: "Slow",
    mine: "My own",
  };
  const pat = (k) => {
    if (k === "song" || k === "tab") return S.found.slice();
    if (k === "mine") return minePat() || S.found.slice();
    const n = S.meter * 2,
      a = Array(n).fill("");
    let p;
    if (k === "down") p = a.map((_, i) => (i % 2 ? "" : "D"));
    else if (k === "eighth") p = a.map((_, i) => (i % 2 ? "U" : "D"));
    else if (k === "ballad")
      p = a.map((_, i) => (i === 0 || (n === 8 && i === 4) ? "D" : i === n - 1 ? "U" : ""));
    else p = n === 8 ? ["D", "", "D", "U", "", "U", "D", "U"] : ["D", "", "D", "U", "D", "U"];
    return sub() === 4 ? widen(p) : p;
  };
  // The player's own pattern in the current grid, or nothing if it was made for another number of beats.
  const minePat = () => {
    if (!S.mine) return null;
    const p =
      S.mineSub === sub() ? S.mine : sub() === 4 ? widen(S.mine) : S.mine.filter((_, i) => i % 2 === 0);
    return fits(p) ? p.slice() : null;
  };
  // The player's own pattern stays available while trying the others.
  const keepMine = () => Object.assign(S, { mine: S.strum.slice(), mineSub: sub(), preset: "mine" });
  const widen = (p) => p.flatMap((d) => [d, ""]);
  // With a tab, the arrows can change from bar to bar. Gives those bars, or null when one pattern is used throughout.
  const hasStrums = () => !!S.tab?.spans && !!S.tab.strums?.length,
    usual = () => (hasStrums() ? "tab" : "song");
  let plan = null;
  function tabPlan() {
    if (S.preset !== "tab" || picking() || !hasStrums()) return null;
    const { strums, by, spans } = S.tab;
    if (!plan || plan.strums !== strums || plan.by !== by || plan.meter !== S.meter)
      plan = { strums, by, meter: S.meter, ...tabs.strumBars(strums, by, spans, S.meter) };
    return plan;
  }
  // A tab of nearly the whole song leaves out a bar or two because nobody plays there. A shorter one says nothing
  // about the rest, so the pattern the app heard is used for that.
  const covers = (f, x) => (x >= 0 && x < f.total) || f.total > S.beats.length * 0.8;
  function barOf(f, k) {
    if (f.bars[k]) return f.bars[k];
    const from = f.edge(k),
      beat = Math.round(S.tab.at + from),
      heard = !covers(f, from);
    return {
      from,
      to: from + S.meter,
      kind: heard ? "strum" : "rest",
      slots: Array.from({ length: S.meter * f.u }, (_, i) => {
        const part = ((i % f.u) * sub()) / f.u;
        return !heard || part % 1 ? "" : S.strum[slotOf(beat + Math.floor(i / f.u), part)];
      }),
    };
  }
  function mkBars() {
    bars = [];
    const p = mod(S.phase, S.meter);
    if (p) bars.push([0, p]);
    for (let i = p; i < S.beats.length; i += S.meter) bars.push([i, Math.min(S.beats.length, i + S.meter)]);
  }
  function dur() {
    return S.dur;
  }
  let ready = false; // set once the page has started
  function load(song, blob) {
    pause();
    S = song;
    S.capo ??= 0;
    if (!S.v) {
      S.v = 2;
      S.simple = false;
    }
    view = S.view || (S.tab ? "tab" : S.lyr ? "lyr" : "ch");
    sy = null;
    $("sync").hidden = true;
    $("ctl").hidden = false;
    S.preset ??= "song";
    // A tab added before the arrows could follow it.
    if (S.tab && !S.tab.spans)
      withScore((score) => {
        tabStrums(score);
        slots();
        paint(true);
        save();
      });
    undo = [];
    loop = null;
    loopTap = null;
    lining = false;
    tabSay("");
    $("toast").hidden = true;
    if (media) {
      URL.revokeObjectURL(media.src);
      media = null;
    }
    if (blob) {
      media = new Audio(URL.createObjectURL(blob));
      media.preservesPitch = true;
      media.preload = "auto";
      const m = media;
      m.onpause = () => {
        if (m === media && m.paused && playing && !counting && !m.ended) pause(); // headset button or media key
      };
      // Play pressed on a headset: start properly, with the count-in and the chords.
      m.onplay = () => {
        if (m !== media || playing || m.paused) return;
        m.pause();
        if (!document.body.classList.contains("home")) start();
      };
      media.onended = () => {
        if (sy) return syEnd();
        if (loop && playing) {
          seek(loopT()[0]);
          media.play();
          return;
        }
        pause();
        seek(0);
      };
    }
    $("songL").hidden = !blob;
    // Typed songs have no recording, so the guide guitar always plays them.
    guideOn = blob ? store.get("guide", false) || !origOn : true;
    goIn();
    document.body.classList.remove("home");
    clock.pos = 0;
    setRate(S.rate || 1);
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
    S.view = view;
    $("title").textContent = S.title;
    const plain = !S.chords.some((c) => c && c[1] && c[1] !== "m");
    const moved = [S.capo && `capo ${S.capo}`, tuned[-S.tune || 0]].filter(Boolean),
      kind = S.simple
        ? plain
          ? "Simple chords, already simple"
          : "Simple chords"
        : moved.length
          ? ""
          : "Original chords",
      line = [kind, ...moved].filter(Boolean).join(", ");
    $("mode").textContent = line[0].toUpperCase() + line.slice(1);
    $("bpm").textContent = `${bpmOf(S)} bpm`;
    $("bpmN").textContent = `${bpmOf(S)} bpm`;
    for (const b of $("tunes").children) b.setAttribute("aria-pressed", +b.dataset.t === (S.tune || 0));
    $("mode").className = S.simple ? "on" : "";
    press("simple", S.simple);
    press("lefty", lefty);
    press("online", online());
    press("loop", !!loop);
    press("click", clickOn);
    press("count", countOn);
    press("orig", origOn);
    press("guide", guideOn);
    $("nameL").hidden = $("del").hidden = !S.id;
    $("name").value = S.title;
    $("capoV").textContent = S.capo || "None";
    $("capoN").textContent = S.capo || "None";
    $("seek").max = S.dur;
    const k = S.key.minor ? mod(S.key.major + 9, 12) : S.key.major;
    $("facts").textContent =
      `Key of ${([1, 3, 5, 8, 10].includes(S.key.major) ? FL : SH)[k]} ${S.key.minor ? "minor" : "major"}, ${bpmOf(S)} bpm, ${S.meter}/4` +
      (Math.abs(S.cents || 0) > 12
        ? `. The recording is ${Math.abs(S.cents)} cents ${S.cents > 0 ? "sharp" : "flat"}, so tune to match.`
        : "");
    const L = view === "lyr";
    $("tabL").setAttribute("aria-selected", L);
    // A plus sign shows there's nothing there yet.
    $("tabL").textContent = S.lyr ? "Lyrics" : "+ Lyrics";
    $("tabT").textContent = S.tab ? "Tab" : "+ Tab";
    $("tabC").setAttribute("aria-selected", view === "ch");
    $("tabO").setAttribute("aria-selected", view === "ov");
    $("lyr").hidden = !L;
    $("bars").hidden = view !== "ch";
    $("ov").hidden = view !== "ov";
    $("tabT").setAttribute("aria-selected", view === "tab");
    $("tabv").hidden = view !== "tab";
    document.body.classList.toggle("syncing", !!sy);
    document.body.classList.toggle("tabbing", view === "tab" && !!S.tab);
    $("lyTools").hidden = !(L && S.lyr && !S.lyr.sync) || !!sy;
    $("lyMore").hidden = !S.lyr;
    $("hint").classList.toggle("minor", !loop);
    const part = view === "lyr" ? "line" : "bar";
    $("hint").textContent =
      view === "ov"
        ? ""
        : loopSet && loop
          ? `Repeating bar${loop[0] === loop[1] ? "" : "s"} ${loop[0] + 1}${loop[0] === loop[1] ? "" : ` to ${loop[1] + 1}`}. Tap to change`
          : loop
            ? loopTap === null
              ? `Tap the first and last ${part}`
              : `Now tap the last ${part}`
            : S.demo
              ? "Example"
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
            const tight = e - t === 1 && c && label(c).length > 2;
            h += `<span data-t="${t}" class="${tight ? "tight" : ""}" style="grid-column:${t - a + 1}/${e - a + 1}">${c ? label(c) : ""}</span>`;
          }
          prev = c;
        }
        return `<button data-i="${i}" class="${inLoop(i) ? "loop" : ""} ${h.split("<span").length > 3 ? "many" : ""}" aria-label="Bar ${i + 1}" style="grid-template-columns:repeat(${S.meter},minmax(0,1fr))">${h}</button>`;
      })
      .join("");
    drawLyr();
    drawOverview();
    drawTab();
    slots();
    bestCapo();
    curBeat = -2;
    curLine = curWord = -2;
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
  let curLine = -2,
    curWord = -2;
  const sung = () => (S.lyr ? S.lyr.lines.filter((l) => !l.h) : []);
  // Accepts plain words, timed .lrc text, or a chord sheet (its chord rows are dropped, the app has its own).
  const chordish = (w) => {
    w = w.replace(/^\|+|\|+$/g, "");
    return (
      !w || !!parse(w) || /^[A-G][#b]?(maj|min|m|M|dim|aug|sus|add|\d+|[#b+\-°ø()])*(\/[A-G][#b]?)?$/.test(w)
    );
  };
  // Reads word times, as in "<00:12.00>Some <00:12.50>words". Returns the plain text, when each word starts,
  // and when the last one ends if the line says so. A word cut into syllables counts from its first one.
  function wordTimes(s) {
    const starts = [];
    let text = "",
      now = null,
      end = null;
    for (const [, min, sec, part] of s.matchAll(/<(\d+):(\d+(?:[.:]\d+)?)>|([^<]+|<)/g)) {
      if (part === undefined) {
        now = min * 60 + parseFloat(sec.replace(":", "."));
        end = now;
        continue;
      }
      for (const c of part) {
        if (/\S/.test(c) && !/\S$/.test(text)) starts.push(now);
        text += /\s/.test(c) ? " " : c;
      }
      if (part.trim()) end = null;
    }
    return { text: text.replace(/ +/g, " ").trim(), starts: starts.includes(null) ? null : starts, end };
  }
  function readLyr(raw) {
    const out = [];
    let timed = 0,
      offset = 0,
      gap = 0,
      m;
    for (let s of raw.replace(/\r/g, "").split("\n")) {
      s = s.trim();
      if (!s) {
        gap = 1;
        continue;
      }
      if ((m = /^\[offset:\s*([+-]?\d+)\]$/i.exec(s))) offset = m[1] / 1000;
      if (/^\[(ar|ti|al|by|offset|length|re|ve|la|au|tool):.*\]$/i.test(s)) continue;
      const T = [];
      while ((m = /^\[(\d+):(\d+(?:[.:]\d+)?)\]\s*/.exec(s))) {
        T.push(m[1] * 60 + parseFloat(m[2].replace(":", ".")));
        s = s.slice(m[0].length);
      }
      let timing = null;
      if (/<\d+:\d+/.test(s)) {
        timing = wordTimes(s);
        s = timing.text;
        if (!T.length && timing.starts?.length) T.push(timing.starts[0]);
      }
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
      s = s.replace(/\[([^\]]{1,8})\]/g, (a, c) => (chordish(c) ? "" : a)).trim();
      const w = s.split(/\s+/).filter((x) => !/^(\||-+|x\d|\(x\d\)|N\.?C\.?|%)$/i.test(x));
      if (!s || !w.length || w.every(chordish) || /^[A-Ga-g][#b]?\|[-\d|]/.test(s)) continue;
      if (T.length) {
        timed++;
        const line = { x: s, t: 0 };
        // Word times only fit a line that is sung once, and only if no words were dropped along the way.
        if (T.length === 1 && timing?.starts?.length === s.split(/\s+/).length) {
          line.w = timing.starts.map((t) => Math.max(0, t - offset));
          if (timing.end) line.e = Math.max(0, timing.end - offset);
        }
        T.forEach((t) => out.push({ ...line, t: Math.max(0, t - offset) }));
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
      $("chart").scrollTop = 0;
      el.innerHTML = `<div class="empty"><h2>Add the lyrics</h2><p>They scroll as the song plays, with each chord above the words.</p>${
        finder
          ? '<button class="go" id="lyLook">Find lyrics</button> <button id="lyAdd">Paste them</button>'
          : `<button class="go" id="lyAdd">Paste lyrics</button><p class="find"><a target="_blank" rel="noopener" href="https://lrclib.net/search/${encodeURIComponent(S.title)}">Find synced lyrics</a><br />Copy them there, paste them here.</p>`
      }</div>`;
      if (finder) $("lyLook").onclick = openFind;
      $("lyAdd").onclick = lyOpen;
      return;
    }
    const l = sung(),
      ch = [];
    let pr = null;
    // Until the lines are timed, a chord over a word would be a guess.
    if (S.lyr.sync)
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
        // With word times the chord goes on the word being sung. Without them its place is an estimate.
        if (x.w) {
          if (o.t > (x.e ?? x.w[x.w.length - 1] + 1)) tail.push(o);
          else
            on[
              Math.max(
                0,
                x.w.findLastIndex((t) => t <= o.t + 0.15),
              )
            ].push(o);
          continue;
        }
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
        `<button class="line ${x.w ? "timed" : ""} ${loop && inLoop(barAt(t0 + 0.05)) ? "loop" : ""}" data-n="${n}">` +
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
  // Every different chord in the song, in the order they first appear.
  function drawOverview() {
    const seen = new Map();
    for (const c of S.chords.map(shown)) if (c && !seen.has(c.join())) seen.set(c.join(), c);
    $("ov").replaceChildren(
      ...[...seen.values()].map((c) => {
        const b = document.createElement("button");
        b.innerHTML = `<b>${label(c)}</b>${box(c)}`;
        b.onclick = () => showChord(c);
        return b;
      }),
    );
  }
  function follow(el, gap) {
    if (!el || Date.now() < hold) return;
    const c = $("chart");
    c.scrollTo({
      top: Math.max(0, el.offsetTop - (gap ?? c.clientHeight * 0.22)),
      behavior: playing && !matchMedia("(prefers-reduced-motion:reduce)").matches ? "smooth" : "auto",
    });
  }
  // Looking lyrics up online. Off until someone turns it on, and only there if lyrics.js is.
  const finder = typeof lyricFinder === "function" ? lyricFinder() : null,
    online = () => !!finder && store.get("online", false),
    // The length of a microphone recording says nothing about the song's.
    lengthOf = (s) => (/^Recording \S/.test(s.title) ? 0 : s.dur);
  function openFind() {
    pause();
    if ($("dLyr").open) $("dLyr").close();
    $("fdAsk").hidden = online();
    $("fdBox").hidden = !online();
    $("fdQ").value = [S.artist, S.title].filter(Boolean).join(" - ");
    $("fdSay").textContent = "";
    $("fdList").replaceChildren();
    if (!$("dFind").open) $("dFind").showModal();
    if (online()) lookUp();
  }
  let looking = 0;
  async function lookUp() {
    const me = ++looking,
      song = S,
      text = $("fdQ").value.trim();
    if (!text) return;
    $("fdSay").textContent = "Searching";
    $("fdList").replaceChildren();
    let found;
    try {
      found = await finder.search(text, "", lengthOf(S));
    } catch (err) {
      if (me !== looking) return;
      $("fdSay").textContent =
        err.message === "busy"
          ? "LRCLIB is busy. Try again in a minute."
          : "Couldn't reach LRCLIB. Check your connection.";
      return;
    }
    if (me !== looking || song !== S) return;
    $("fdSay").textContent = found.length ? "" : "Nothing found. Try just the song's name.";
    $("fdList").replaceChildren(
      ...found.map((x) => {
        const b = document.createElement("button"),
          s = document.createElement("small");
        b.textContent = x.name;
        s.textContent = [x.artist, x.seconds && mm(x.seconds), x.synced ? "synced" : "not synced"]
          .filter(Boolean)
          .join(", ");
        b.append(s);
        b.onclick = () => {
          if (song === S && setLyrics(x.text)) $("dFind").close();
          else $("fdSay").textContent = "Those couldn't be used. Try another.";
        };
        return b;
      }),
    );
  }
  // For a song that was just added: uses the lyrics only if there's no doubt they're the right ones.
  async function autoLyrics() {
    const song = S;
    if (!online() || S.lyr || !lengthOf(S)) return;
    try {
      const x = finder.sure(await finder.search(S.title, S.artist, S.dur));
      if (!x || song !== S || S.lyr || sy || document.body.classList.contains("home")) return;
      const was = view;
      if (setLyrics(x.text) && was === "tab") {
        view = "tab";
        redraw();
      }
      toast("Lyrics added from LRCLIB");
    } catch {} // the button is still there
  }
  $("onlineL").hidden = $("lyFind").hidden = !finder;
  $("lyFind").onclick = openFind;
  $("online").onclick = () => {
    store.set("online", !online());
    press("online", online());
  };
  $("fdOn").onclick = () => {
    store.set("online", true);
    press("online", true);
    openFind();
  };
  $("fdForm").onsubmit = (e) => {
    e.preventDefault();
    lookUp();
  };
  $("dFind").onclose = () => looking++;
  const lyOpen = () => {
    pause();
    $("lyT").value = S.demo || !S.lyr ? "" : S.lyr.raw || S.lyr.lines.map((l) => l.x).join("\n");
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
    // How awkward the shapes are at each setting, plus a little for the effort of getting there.
    const effort = (n) => (n < 0 ? 0.03 - n * 0.04 : n * 0.035),
      cost = (n) =>
        Object.entries(w).reduce((s, [k, v]) => {
          const [r, q] = k.split(","),
            nm = SH[mod(r - n, 12)] + q;
          return s + v * (EASY.has(nm) ? 0 : nm === "F" ? 0.45 : 1);
        }, 0) /
          tot +
        effort(n);
    let b = 0;
    for (const n of [1, 2, 3, 4, 5, 6, 7, -1, -2]) if (cost(n) < cost(b) - 0.02) b = n;
    const now = shift();
    $("best").hidden = b === now || cost(now) - cost(b) < 0.08;
    $("best").textContent =
      b > 0 ? `Use capo ${b} (easiest)` : b ? `${TUNINGS[-b]} (easiest)` : "Use no capo (easiest)";
    $("best").dataset.n = b;
    // Judged on the shapes alone, not the bother of putting the capo on.
    const shapesAt = (n) => cost(n) - effort(n),
      gain = shapesAt(0) - shapesAt(now);
    $("capoT").textContent = $("best").hidden
      ? "This is a good spot for this song."
      : !now
        ? "Same song, but the shapes could be easier."
        : gain > 0.02
          ? "Same song, easier shapes."
          : gain < -0.02
            ? "Same song, harder shapes."
            : "Same song, different shapes.";
  }

  /* ---------- tabs ---------- */
  let tabs = tabReader(null), // only able to do sums until alphaTab has loaded
    tabLib = null,
    tabFont = "",
    tabNow = null, // the tab being shown: its file, bars, beats and notes
    tabApi = null,
    tabSpots = [], // where each beat is on the page
    tabAt = -2,
    tabNote = 0,
    lining = false;
  const TAB_FILE = /\.(gp|gp3|gp4|gp5|gpx|xml|musicxml|mxl|capx)$/i;
  // alphaTab is large, so it only loads when a tab is opened.
  const loadTabs = () =>
    (tabLib ??= new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "vendor/alphaTab.min.js";
      s.onload = async () => {
        // Built into the page as data, the music font works even where font files are blocked.
        const file = new URL("vendor/Bravura.woff2", document.baseURI).href;
        tabFont = await fetch(file)
          .then((r) => (r.ok ? r.blob() : Promise.reject()))
          .then(
            (b) =>
              new Promise((done) => {
                const f = new FileReader();
                f.onload = () => done(f.result.replace(/^data:[^;,]*/, "data:font/woff2"));
                f.readAsDataURL(b);
              }),
          )
          .catch(() => file);
        ok((tabs = tabReader(window.alphaTab)));
      };
      s.onerror = () => {
        tabLib = null;
        no(new Error("lib"));
      };
      document.head.append(s);
    }));
  const tabOn = () => view === "tab" && !!tabNow && tabNow.file === S.tab,
    // A moment in the tab, in quarter notes, as seconds in the song and back.
    tabTime = (q) => tabs.secondsAt(S.beats, S.tab.at + q * S.tab.by),
    tabPlace = (t) => (tabs.beatAtSeconds(S.beats, t) - S.tab.at) / S.tab.by;
  const tabSay = (text) => {
      $("tbSay").textContent = S.tab ? "" : text;
      $("tbMsg").textContent = S.tab ? text : "";
      $("tbMsg").hidden = !S.tab || !text || view !== "tab";
    },
    // Rhythm players want the guitar with the chords, pickers the one without.
    trackFor = (list, part = S.part) => {
      const last = list.find((t) => t.index === S.tab?.last?.[part]); // the one chosen before
      if (last) return last;
      const g = list.filter((t) => t.rank === list[0].rank),
        named = (re) => g.find((t) => re.test(t.name));
      if (part === "pick") return named(/lead|solo/i) || g.reduce((a, b) => (b.chords < a.chords ? b : a));
      return named(/rhythm|chord|acoustic/i) || g.reduce((a, b) => (b.chords > a.chords ? b : a));
    };
  // What someone reading this instrument is doing.
  const partOf = (t) =>
    /lead|solo/i.test(t.name) || t.rank
      ? "pick"
      : /rhythm|chord|acoustic/i.test(t.name) || t.strums >= 0.3
        ? "rhythm"
        : "pick";
  // Takes the strums out of the tab: the guitar on show if it plays chords, otherwise the one that does.
  function tabStrums(score, list = tabs.players(score)) {
    const mine = list.find((t) => t.index === S.tab.track),
      t = mine && partOf(mine) === "rhythm" ? mine : trackFor(list, "rhythm"),
      order = tabs.playOrder(score),
      hits = t.rank ? [] : tabs.strums(score, t.index, order),
      many = hits.filter((x) => x.many).length;
    S.tab.strums = many >= 8 && many >= hits.length * 0.2 ? hits : [];
    S.tab.spans = order.map((b) => [b.from, b.to]);
    if (S.preset === "song" || S.preset === "tab") S.preset = usual();
  }
  // Runs something that needs the tab itself, which may not have been opened yet.
  async function withScore(run) {
    const file = S.tab;
    if (!file) return;
    try {
      await loadTabs();
      if (S.tab === file) run(tabNow?.file === file ? tabNow.score : tabs.read(file.data));
    } catch {} // the Tab view says what's wrong
  }
  // Changes the beats and leaves the tab at the same moment in the song.
  function withTab(change) {
    const from = S.tab && tabs.secondsAt(S.beats, S.tab.at),
      was = bpmOf(S);
    change();
    if (!S.tab) return;
    const by = (S.tab.by * bpmOf(S)) / was;
    S.tab.by = [0.5, 2 / 3, 0.75, 1, 4 / 3, 1.5, 2].find((s) => Math.abs(by / s - 1) < 0.05) ?? by;
    S.tab.at = tabs.beatAtSeconds(S.beats, from);
  }

  async function addTab(bytes, name) {
    const song = S;
    pause();
    view = "tab";
    redraw();
    tabSay("Reading the tab");
    let score;
    let list, fit;
    try {
      await loadTabs();
      if (song !== S) return false;
      score = tabs.read(bytes);
      list = tabs.players(score);
      if (list.length) fit = tabs.lineUp(score, S);
    } catch (e) {
      tabSay(
        e.message === "lib"
          ? "The tab reader didn't load. Check your connection."
          : "That file couldn't be read.",
      );
      return false;
    }
    if (!list.length) {
      tabSay("There's no guitar tab in that file.");
      return false;
    }
    // The tab knows the real tempo. If the app misheard the song, listen again at that speed.
    if (![0.5, 1, 2].includes(fit.by) && blobNow && !S.edited) {
      const was = fit;
      if (await reanalyse(score.tempo)) {
        if (song !== S) return false;
        fit = tabs.lineUp(score, S);
        // Only believe the tab about the tempo if everything then falls into place.
        if (fit.fit < Math.max(0.6, was.fit + 0.05)) {
          stepBack();
          S.edited = false;
          fit = was;
        }
      }
      if (song !== S) return false;
    }
    S.tab = {
      name,
      data: bytes,
      at: fit.at,
      by: fit.by,
      up: fit.up,
      sure: fit.fit >= 0.75,
    };
    S.tab.track = trackFor(list).index;
    tabStrums(score, list);
    undo = []; // it would bring back the arrows from before the tab
    lining = false;
    redraw();
    keep();
    // A poor match usually means a different version of the song.
    tabSay(fit.fit < 0.75 ? "This tab may not match. Try Fix timing." : "");
    return true;
  }

  const FAILED = "This tab couldn't be opened.";
  async function drawTab() {
    const on = view === "tab",
      file = S.tab;
    $("tbTools").hidden = !on || !file || lining;
    $("tbLine").hidden = !file || file.sure !== false;
    $("tbMove").hidden = !on || !file || !lining;
    $("tbEmpty").hidden = !!file;
    $("tbPage").hidden = !file;
    if (!on || !file) $("tbMsg").hidden = true;
    // It searches song names only, so "Band - Song (Official Video)" has to become "Song".
    const name = S.title
      .replace(/_/g, " ")
      .replace(/[([].*?[)\]]/g, " ")
      .split(" - ")
      .pop()
      .replace(/\s+/g, " ")
      .trim();
    $("tbFind").href = "https://gprotab.net/en/search?type=song&q=" + encodeURIComponent(name || S.title);
    if (!on || !file) return;
    try {
      await loadTabs();
      if (S.tab !== file || view !== "tab") return;
      if (tabNow?.file !== file || tabNow.track !== file.track) {
        const score = tabNow?.file === file ? tabNow.score : tabs.read(file.data),
          order = tabs.playOrder(score),
          beats = tabs.beats(score, file.track, order);
        if (!file.spans) {
          tabStrums(score);
          slots();
        }
        if (ctx && playing) hush(ctx.currentTime);
        tabNote = -1;
        tabNow = {
          file,
          score,
          track: file.track,
          order,
          beats: beats.filter((b) => b.main),
          notes: beats.flatMap((b) =>
            // The guide follows the recording if the band tuned down.
            b.notes.map((n) => ({ ...n, midi: n.midi + (file.up || 0), at: b.at, bar: b.bar })),
          ),
        };
        tabSpots = [];
        $("tbBar").hidden = $("tbCur").hidden = true;
        $("tbLoop").textContent = "";
        $("tbTrack").replaceChildren(
          ...tabs.players(score).map((t) => new Option(t.name, t.index, false, t.index === file.track)),
        );
        showScore();
      }
    } catch {
      tabNow = null;
      tabSay(FAILED);
      return;
    }
    const note = "Take the capo off to play this tab.";
    if (["", note, FAILED].includes($("tbMsg").textContent)) tabSay(shift() > 0 ? note : "");
    else $("tbMsg").hidden = false;
    tabAt = -2;
    tabPaint(pos());
  }
  function showScore() {
    const css = getComputedStyle(document.body),
      ink = alphaTab.model.Color.fromJson(hex(css.color)),
      dim = alphaTab.model.Color.fromJson(hex(getComputedStyle($("hint")).color)),
      font = (size, bold) =>
        alphaTab.model.Font.fromJson(`${bold ? "bold " : ""}${size}px Arial, sans-serif`);
    tabApi?.destroy();
    $("score").replaceChildren();
    const el = $("score").appendChild(document.createElement("div")),
      E2 = alphaTab.NotationElement,
      settings = new alphaTab.Settings();
    Object.assign(settings.core, {
      engine: "svg",
      useWorkers: false,
      enableLazyLoading: false,
      smuflFontSources: new Map([[alphaTab.FontFileFormat.Woff2, tabFont]]),
    });
    settings.player.playerMode = alphaTab.PlayerMode.Disabled;
    settings.display.staveProfile = alphaTab.StaveProfile.Tab;
    settings.display.padding = [12, 24, 4, 0];
    for (const x of [
      E2.ScoreTitle,
      E2.ScoreSubTitle,
      E2.ScoreArtist,
      E2.ScoreAlbum,
      E2.ScoreWords,
      E2.ScoreMusic,
      E2.ScoreWordsAndMusic,
      E2.ScoreCopyright,
      E2.TrackNames,
      E2.GuitarTuning,
      E2.EffectDynamics,
    ])
      settings.notation.elements.set(x, false);
    const r = settings.display.resources;
    r.staffLineColor = r.barSeparatorColor = r.barNumberColor = dim;
    r.mainGlyphColor = r.secondaryGlyphColor = r.scoreInfoColor = ink;
    r.tablatureFont = font(14, true);
    tabApi = new alphaTab.AlphaTabApi(el, settings);
    tabApi.postRenderFinished.on(() => {
      const look = tabApi.boundsLookup;
      if (!look || !tabNow) return;
      const busy = new Set(tabNow.notes.map((n) => n.bar));
      tabSpots = tabNow.beats.map((b) => {
        const s = b.beat && look.findBeat(b.beat),
          bar = (s ? s.barBounds.masterBarBounds : look.findMasterBarByIndex(b.bar))?.visualBounds;
        if (!bar) return null;
        return {
          x: s && busy.has(b.bar) ? s.onNotesX : bar.x + 12 + (b.part || 0) * (bar.w - 12),
          y: bar.y,
          h: bar.h,
          left: bar.x,
          right: bar.x + bar.w,
        };
      });
      tabAt = -2;
      tabPaint(pos());
    });
    $("score").setAttribute("aria-label", "Tab for " + $("tbTrack").selectedOptions[0].textContent);
    const mine = tabApi;
    tabApi.renderScore(tabNow.score, [tabNow.track]);
    setTimeout(() => {
      if (tabApi === mine && tabOn() && !tabSpots.length)
        tabSay("The tab couldn't be drawn. Reload to try again.");
    }, 8000);
  }
  const hex = (rgb) => {
    const c = document.createElement("canvas").getContext("2d");
    c.fillStyle = rgb;
    return c.fillStyle;
  };
  // Moves the marker to the note being played.
  function tabPaint(p) {
    if (!tabOn() || !tabSpots.length) return;
    const list = tabNow.beats,
      q = tabPlace(p) + 0.02;
    let k = -1,
      hi = list.length - 1,
      lo = 0;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      if (list[m].at <= q) [k, lo] = [m, m + 1];
      else hi = m - 1;
    }
    const s = tabSpots[Math.max(0, k)],
      n = tabSpots[k + 1],
      over = k < 0 || q > tabNow.order.at(-1).to;
    $("tbBar").hidden = $("tbCur").hidden = !s || over;
    if (!s) return;
    if (!over) {
      const next = list[k + 1]?.at ?? tabNow.order.at(-1).to,
        part = Math.min(1, Math.max(0, (q - list[k].at) / (next - list[k].at || 1))),
        to = n && n.y === s.y && n.left === s.left && n.x > s.x ? n.x : s.right;
      $("tbCur").style.cssText = `left:${s.x + (to - s.x) * part}px;top:${s.y - 8}px;height:${s.h + 16}px`;
      $("tbBar").style.cssText =
        `left:${s.left}px;width:${s.right - s.left}px;top:${s.y - 8}px;height:${s.h + 16}px`;
    }
    if (tabAt === k) return;
    const moved = tabAt < 0 || tabSpots[tabAt]?.y !== s.y;
    tabAt = k;
    if (moved) follow({ offsetTop: $("tbPage").offsetTop + s.y }, 14);
    drawTabLoop();
  }
  function drawTabLoop() {
    const l = loopT(),
      rows = new Map();
    if (l)
      tabNow.beats.forEach((b, k) => {
        const t = tabTime(b.at),
          s = tabSpots[k];
        if (!s || t < l[0] - 0.05 || t > l[1] - 0.05) return;
        const r = rows.get(s.y) || { ...s };
        rows.set(s.y, { ...r, left: Math.min(r.left, s.left), right: Math.max(r.right, s.right) });
      });
    $("tbLoop").innerHTML = [...rows.values()]
      .map(
        (s) =>
          `<i style="left:${s.left}px;width:${s.right - s.left}px;top:${s.y - 8}px;height:${s.h + 16}px"></i>`,
      )
      .join("");
  }
  // Which beat was tapped. A repeated bar is played several times, so take the time closest to now.
  function tabTap(e) {
    const box = $("score").getBoundingClientRect(),
      x = e.clientX - box.left,
      y = e.clientY - box.top,
      hit = tabApi?.boundsLookup?.getBeatAtPos(x, y),
      now = tabPlace(pos());
    let list = hit ? tabNow.beats.filter((b) => b.beat === hit) : [];
    // A blank bar, or a second voice: take the bar that was tapped.
    if (!list.length)
      list = tabNow.beats.filter((_, k) => {
        const s = tabSpots[k];
        return s && x >= s.left && x <= s.right && y >= s.y - 20 && y <= s.y + s.h + 20;
      });
    if (!list.length) return null;
    return list.reduce((a, b) => (Math.abs(b.at - now) < Math.abs(a.at - now) ? b : a), list[0]);
  }
  $("score").onclick = (e) => {
    const b = tabOn() && tabTap(e);
    if (!b) return;
    hold = 0;
    if (lining) {
      S.tab.at = Math.round(tabs.beatAtSeconds(S.beats, pos()) - b.at * S.tab.by);
      moveTab(0);
    } else if (loop) {
      const i = barAt(tabTime(b.at) + 0.05);
      tapLoop(i, i);
    } else seek(Math.max(0, tabTime(b.at)));
  };
  const moveTab = (by) => {
    S.tab.at += by;
    slots();
    tabAt = -2;
    resync();
    tabPaint(pos());
    save();
  };
  $("tbLess").onclick = () => moveTab(-0.25);
  $("tbMore").onclick = () => moveTab(0.25);
  $("tbLine").onclick =
    $("tbLine2").onclick =
    $("tbDone").onclick =
      () => {
        $("dTab").close();
        lining = !lining;
        redraw();
      };
  $("tbOpts").onclick = () => $("dTab").showModal();
  $("tbDel").onclick = () => {
    $("dTab").close();
    delete S.tab;
    tabNow = null;
    tabSay("");
    redraw();
    save();
  };
  $("tbOpen").onclick = $("tbFile").onclick = () => {
    $("dTab").close();
    $("file").click();
  };
  // Choosing the lead guitar means picking, and the rhythm guitar means strumming.
  $("tbTrack").onchange = (e) => {
    S.tab.track = +e.target.value;
    const list = tabs.players(tabNow.score);
    S.part = partOf(list.find((t) => t.index === S.tab.track));
    S.tab.last = { ...S.tab.last, [S.part]: S.tab.track };
    tabStrums(tabNow.score, list);
    if (ctx) hush(ctx.currentTime);
    slots();
    drawTab();
    resync();
    save();
  };
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => tabOn() && showScore());

  // A short message at the bottom, with Undo when there's something to undo.
  let toastT = 0;
  function toast(text, canUndo) {
    $("toast").querySelector("span").textContent = text;
    $("toastU").hidden = !canUndo;
    $("toast").hidden = false;
    try {
      $("toast").hidePopover();
    } catch {}
    try {
      $("toast").showPopover(); // above any open window
    } catch {}
    clearTimeout(toastT);
    toastT = setTimeout(() => ($("toast").hidden = true), canUndo ? 6000 : 4000);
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
    if (S.preset === "mine" && !S.mine) keepMine(); // saved by an older version
    if (S.preset === "mine" && !minePat()) S.preset = usual();
    if (S.preset === "tab" && !hasStrums()) S.preset = "song";
    S.strum = pat(S.preset);
    const nm = { D: "down", U: "up", X: "stop the strings", "": "rest" };
    const u = sub(),
      n = barLen(),
      two = S.strum.length > n,
      halves = two ? [0, 1] : [0],
      count = (i) => (i % u ? (u === 4 ? ["", "e", "&", "a"][i % 4] : "&") : (i % n) / u + 1),
      each = (h, f) =>
        S.strum
          .slice(h * n, (h + 1) * n)
          .map((d, i) => f(d, h * n + i))
          .join("");
    const f = tabPlan();
    rows = [];
    strumAt = -1;
    const counts = Array.from({ length: S.meter }, (_, i) => `<span>${i + 1}</span>`).join("");
    $("slots").innerHTML = picking()
      ? `<div>${counts}</div>`
      : f
        ? "<div></div><div></div>"
        : halves
            .map((h) => `<div>${each(h, (d) => `<span>${d ? arrow(d) : "<i></i>"}</span>`)}</div>`)
            .join("");
    $("slots").classList.toggle("fine", (f ? f.u : u) > 2);
    $("slots").classList.toggle("two", (!!f || two) && !picking());
    $("slots").classList.toggle("counts", picking());
    $("slots").setAttribute(
      "aria-label",
      picking() ? "Beat, tap to change what you play" : "Strumming pattern, tap to change",
    );
    $("partT").textContent = picking() ? "Picking" : "Strumming";
    $("strumBox").hidden = picking();
    $("tabBox").hidden = S.preset !== "tab";
    $("patBox").hidden = S.preset === "tab";
    $("pickBox").hidden = !picking();
    $("pickBox").textContent = S.tab
      ? "Follow the notes in the tab."
      : "Follow the chord shapes and the beat. The app can't hear which strings to pick.";
    $("partS").textContent = picking() ? "Picking" : "Strumming";
    for (const b of $("part").children)
      b.setAttribute("aria-pressed", (b.dataset.p === "pick") === picking());
    $("pads").style.gridTemplateColumns = `repeat(${S.meter * 2}, minmax(0, 1fr))`;
    $("pads").innerHTML = halves
      .map(
        (h) =>
          (two ? `<h3>Bar ${h + 1}</h3>` : "") +
          each(
            h,
            (d, i) =>
              `<button data-i="${i}" aria-label="${two ? `Bar ${h + 1}, ` : ""}${count(i)}: ${nm[d]}">${d ? arrow(d) : "<svg></svg>"}<span>${count(i) === "&" ? "&amp;" : count(i)}</span></button>`,
          ),
      )
      .join("");
    press("twoB", two);
    press("sixt", u === 4);
    $("trim").hidden = S.level?.length !== S.found.length;
    $("preset").innerHTML = Object.entries(PRE)
      .filter(([k]) => (k === "mine" ? minePat() : k !== "tab" || hasStrums()))
      .map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === S.preset}">${v}</button>`)
      .join("");
    curSlot = -1;
    if (f) drawRows(f, tabs.beatAtSeconds(S.beats, pos()) - S.tab.at);
  }
  // Following a tab: the bar being played is on top and the next one is under it. `x` is where in the tab we are.
  let rows = [];
  const WHY = { ring: "Let it ring", pick: "Picking", rest: "No strumming" };
  function drawRows(f, x) {
    const k = f.find(x),
      b = barOf(f, k),
      at = S.tab.at;
    let next = at + b.to;
    // At the end of a loop the next bar is the first one again.
    if (loop && at + x < bars[loop[1]][1] && next >= bars[loop[1]][1] - 0.01) next = bars[loop[0]][0];
    const k2 = f.find(next - at + 0.01);
    if (rows[0] !== k || rows[1] !== k2) {
      rows = [k, k2];
      $("slots").innerHTML = rows
        .map((n, j) => {
          const { slots, kind } = barOf(f, n),
            why = slots.some((d) => d) ? "" : WHY[kind] || "";
          return `<div class="${why ? "none" : ""}${j ? " wait" : ""}">${slots
            .map((d) => `<span>${d ? arrow(d) : why ? "" : "<i></i>"}</span>`)
            .join("")}${why ? `<em>${why}</em>` : ""}</div>`;
        })
        .join("");
      curSlot = -1;
    }
    return Math.min(b.slots.length - 1, Math.floor((x - b.from) * f.u + 0.03));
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
      rows = Math.max(4, hi - st + 1),
      g = 60 / rows,
      x = (s) => 12 + (lefty ? 5 - s : s) * 10;
    let h = "";
    for (let s = 0; s < 6; s++) h += `<path d="M${x(s)} 14V74"/>`;
    for (let i = 0; i <= rows; i++)
      h += `<path d="M12 ${14 + i * g}H62" ${!i && st === 1 ? 'stroke-width="4"' : ""}/>`;
    v.f.forEach((f, s) => {
      h +=
        f > 0
          ? `<circle cx="${x(s)}" cy="${14 + (f - st + 0.5) * g}" r="${big ? 6 : 4.6}" fill="currentColor" stroke="none"/>${big && v.g[s] ? `<text x="${x(s)}" y="${14 + (f - st + 0.5) * g + 3}" font-size="8.5" font-weight="600" text-anchor="middle" fill="var(--bg)" stroke="none">${v.g[s]}</text>` : ""}`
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
      n = (sr * 5) | 0,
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
    const fade = Math.min(0.04, len / 2);
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + len - fade);
    g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(g).connect(ctx.destination);
    s.start(t);
    s.stop(t + len);
    live.push([g, s, t]);
    if (live.length > 40) live.splice(0, live.length - 40);
  }
  function hush(t) {
    for (const [g] of live)
      try {
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0, t, 0.012);
      } catch {}
    live = [];
  }
  function strum(c, dir, t, vol, len = 1.8) {
    if (!c) return hush(t);
    const v = voice(c);
    hush(t);
    let st = v.f.map((f, s) => (f < 0 ? null : TUNE[s] + f + shift())).filter((x) => x !== null);
    if (dir === "U") st = st.slice(-4).reverse();
    st.forEach((mi, i) =>
      note(
        mi,
        t + i * 0.011,
        vol * (dir === "U" ? 0.32 : 0.42) * (dir === "X" ? 0.7 : 1),
        dir === "X" ? 0.05 : len,
      ),
    );
  }
  const ticks = [];
  function tick(t, hi) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = hi ? 1600 : 1050;
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.07);
    ticks.push(o);
    o.onended = () => ticks.splice(ticks.indexOf(o), 1);
  }
  const slotT = (k) => {
    const u = sub(),
      i = Math.floor(k / u),
      b = S.beats,
      a = b[i];
    if (a === undefined) return Infinity;
    return a + (((b[i + 1] ?? a + (a - b[i - 1])) - a) * (k % u)) / u;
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
  let strumAt = -1; // the next of the tab's strums to play
  let fresh = true; // just started or moved, so a picked chord should sound without waiting for the bar line
  function resync() {
    fresh = true;
    tabNote = strumAt = -1;
    const p = pos();
    nextSlot = Math.max(0, beatAt(p) * sub());
    while (slotT(nextSlot) < p - 0.02) nextSlot++;
  }
  const loopT = () =>
    loop && [S.beats[bars[loop[0]][0]], bars[loop[1] + 1] ? S.beats[bars[loop[1] + 1][0]] : S.dur];
  function playTab(p, end, l, vol) {
    const list = tabNow.notes;
    if (tabNote < 0) tabNote = list.findIndex((n) => tabTime(n.at) >= p - 0.02);
    if (tabNote < 0) tabNote = list.length;
    // Starting in the middle of a held note, so sound what's left of it.
    if (fresh && vol > 0)
      for (const n of list.slice(0, tabNote)) {
        const left = tabTime(n.at + n.long) - p;
        if (left > 0.3 && !n.muted) note(n.midi, ctx.currentTime, vol * 0.42, Math.min(4.8, left / rate));
      }
    fresh = false;
    for (; tabNote < list.length; tabNote++) {
      const n = list[tabNote],
        at = tabTime(n.at);
      if (at >= end || (l && at >= l[1] - 0.02)) return;
      const long = (tabTime(n.at + n.long) - at) / rate,
        t = Math.max(ctx.currentTime, ctx.currentTime + (at - p) / rate);
      if (vol > 0) note(n.midi, t, vol * 0.42, n.muted ? 0.05 : Math.min(4.8, Math.max(0.12, long)));
    }
  }
  // The guide guitar playing the tab's strums, with the chords on screen.
  function playStrums(f, p, end, l, vol) {
    const time = (x) => tabs.secondsAt(S.beats, S.tab.at + x);
    if (strumAt < 0) strumAt = f.hits.findIndex((x) => time(x.pos) >= p - 0.02);
    if (strumAt < 0) strumAt = f.hits.length;
    const chordAt = (x) =>
        shown(S.chords[Math.min(S.chords.length - 1, Math.max(0, Math.floor(S.tab.at + x + 0.02)))]),
      held = fresh && vol > 0 && f.hits[strumAt - 1],
      left = held ? time(held.pos + held.long) - p : 0;
    // Starting in the middle of a held chord, so sound what's left of it.
    if (left > 0.3 && held.dir !== "X")
      strum(chordAt(held.pos), held.dir, ctx.currentTime, vol, Math.min(4.8, left / rate));
    fresh = false;
    for (; strumAt < f.hits.length; strumAt++) {
      const x = f.hits[strumAt],
        at = time(x.pos);
      if (at >= end || (l && at >= l[1] - 0.02)) return;
      const t = Math.max(ctx.currentTime, ctx.currentTime + (at - p) / rate),
        long = (time(x.pos + x.long) - at) / rate;
      if (vol > 0) strum(chordAt(x.pos), x.dir, t, vol, Math.min(4.8, Math.max(0.12, long)));
    }
  }
  function run() {
    if (!playing || counting) return;
    let p = pos();
    const l = loopT();
    if (l && (p >= l[1] - 0.01 || p < l[0] - 0.5)) {
      seek(l[0]);
      p = l[0];
    }
    if (p >= S.dur - 0.02 && !media) {
      if (sy) return syEnd();
      pause();
      seek(0);
      return;
    }
    const end = p + 0.14 * rate,
      vol = guideOn ? $("vGtr").value / 100 : 0;
    const f = tabPlan();
    if (tabOn()) playTab(p, end, l, vol);
    else if (f) playStrums(f, p, end, l, vol);
    while (slotT(nextSlot) < end && (!l || slotT(nextSlot) < l[1] - 0.02)) {
      const k = nextSlot++,
        t = Math.max(ctx.currentTime, ctx.currentTime + (slotT(k) - p) / rate),
        u = sub(),
        i = Math.floor(k / u),
        sl = slotOf(i, k % u);
      if (clickOn && k % u === 0) tick(t, sl % barLen() === 0);
      // Someone picking gets each chord once, on the bar line or where it changes, and it rings.
      if (tabOn()) continue; // the guide plays the tab itself
      if (picking()) {
        if (k % u) continue;
        const c = shown(S.chords[i]);
        if (vol > 0 && (fresh || sl % barLen() === 0 || !eq(c, shown(S.chords[i - 1])))) {
          strum(c, "D", t, vol, Math.min(4.8, (slotT(k + barLen()) - slotT(k)) / rate));
          fresh = false;
        }
      } else if (f && covers(f, i - S.tab.at)) continue;
      else if (vol > 0 && S.strum[sl]) strum(shown(S.chords[i]), S.strum[sl], t, vol);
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
  let nums = [],
    lock = null;
  // Keeps the phone's screen on while playing, where the browser allows it.
  async function awake(on) {
    try {
      if (on && !lock) {
        const l = await navigator.wakeLock?.request("screen");
        if (playing && !lock) lock = l;
        else l?.release();
      } else if (!on && lock) {
        lock.release();
        lock = null;
      }
    } catch {}
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !playing) return;
    lock = null; // the browser drops it while the page is hidden
    awake(true);
  });
  function start() {
    const b = () => {
      counting = null;
      $("num").hidden = true;
      clock.at = ctx.currentTime;
      if (media) {
        media.currentTime = clock.pos;
        media.muted = !origOn;
        media.play().catch((err) => {
          if (err.name === "AbortError") return; // paused again straight away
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
    awake(true);
    timer = setInterval(run, 25);
    if (countOn) {
      if (media) {
        media.muted = true; // only started here so phones allow it to start later
        media
          .play()
          .then(() => {
            if (counting) media.pause();
          })
          .catch(() => {});
      }
      const i = Math.max(0, beatAt(clock.pos));
      let per = ((S.beats[i + 1] ?? S.beats[i] + 0.5) - S.beats[i]) / rate;
      while (per < 0.5) per *= 2;
      per = Math.min(per, 1.3);
      $("num").hidden = false;
      $("num").textContent = 3;
      nums = [1, 2].map((k) => setTimeout(() => ($("num").textContent = 3 - k), (k * per + 0.08) * 1000));
      for (let k = 0; k < 3; k++) tick(ctx.currentTime + 0.08 + k * per, !k);
      counting = setTimeout(b, (3 * per + 0.08) * 1000);
    } else b();
    curLine = curWord = -2;
    paint(true);
    requestAnimationFrame(frame);
  }
  function pause() {
    if (!playing) return;
    clock.pos = pos();
    clearTimeout(counting);
    nums.forEach(clearTimeout);
    ticks.forEach((o) => o.stop());
    $("num").hidden = true;
    counting = null;
    playing = false;
    awake(false);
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
    fresh = true;
    tabNote = strumAt = -1;
    nextSlot = Math.max(0, beatAt(t) * sub());
    while (slotT(nextSlot) < t - 0.02) nextSlot++;
    paint();
  }
  function setRate(r) {
    const p = S ? pos() : 0;
    rate = r;
    if (S) S.rate = r; // each song remembers its speed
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
  let nextHtml = "";
  function paint(force) {
    const p = pos(),
      i = beatAt(p),
      b = S.beats;
    if (!dragging) $("seek").value = p;
    $("t0").textContent = mm(p);
    $("t1").textContent = mm(S.dur);
    let sl = -1;
    const f = tabPlan();
    if (f) sl = drawRows(f, tabs.beatAtSeconds(S.beats, p) - S.tab.at);
    else if (i >= 0) {
      const u = sub();
      let part = u - 1;
      while (part && p < slotT(i * u + part) - 0.01) part--;
      sl = picking() ? mod(i - S.phase, S.meter) : slotOf(i, part);
    }
    if (sl !== curSlot) {
      const el = $("slots"),
        all = el.getElementsByTagName("span"),
        on = playing && !counting;
      all[curSlot]?.classList.remove("on");
      if (on) all[sl]?.classList.add("on");
      if (!f)
        [...el.children].forEach((d, h) => d.classList.toggle("wait", on && Math.floor(sl / barLen()) !== h));
      curSlot = playing ? sl : -1;
    }
    tabPaint(p);
    if (view === "lyr" && S.lyr && (S.lyr.sync || sy)) {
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
        curWord = -2;
      }
      const times = l[n]?.w;
      if (times) {
        const k = times.findLastIndex((t) => t <= p + 0.05);
        if (k !== curWord) {
          $("lyr")
            .querySelectorAll(`[data-n="${n}"] .w:not(.run)`)
            .forEach((e, i) => {
              e.classList.toggle("sung", i <= k);
              e.classList.toggle("now", i === k);
            });
          curWord = k;
        }
      }
    }
    if (i === curBeat && !force) return countdown(p);
    curBeat = i;
    const c = shown(S.chords[Math.max(0, i)]),
      up = [];
    // Walk forward beat by beat, wrapping round when a loop is on.
    const at = Math.max(0, i),
      from = loop ? bars[loop[0]][0] : 0,
      wrap = loop && at < bars[loop[1]][1],
      end = wrap ? bars[loop[1]][1] : b.length;
    for (let d = 1, pr = c; d < b.length && up.length < 3; d++) {
      let t = at + d;
      if (t >= end) {
        if (!wrap) break;
        t = from + ((t - end) % (end - from));
      }
      const q = shown(S.chords[t]);
      if (!eq(q, pr) && q) up.push([q, d, t]);
      pr = q;
    }
    let began = at;
    while (began > from && eq(shown(S.chords[began - 1]), c)) began--;
    turn = up[0] ? { name: label(up[0][0]), beat: at + up[0][1], began, to: up[0][2] } : null;
    const early = !c && at <= S.chords.findIndex(Boolean);
    const late = !c && !early && at > S.chords.findLastIndex(Boolean);
    $("now").textContent = early ? "Intro" : late ? "End" : label(c);
    $("now").classList.toggle("word", early || late);
    $("now").classList.toggle("long", !!c && label(c).length > 3);
    $("nowBox").innerHTML = c ? box(c, 1) : "";
    cards = up.slice(0, 2).map((u) => u[0]);
    const next = cards
      .map(
        (q, k) =>
          `<button class="card" data-c="${k}" aria-label="Next chord ${label(q)}"><b>${label(q)}</b>${box(q)}</button>`,
      )
      .join("");
    // Left alone while it is the same, so a tap that lasts across a beat still counts.
    $("next").style.visibility = next ? "" : "hidden"; // keeps its place, so nothing jumps
    if (next && (next !== nextHtml || !$("next").firstChild)) $("next").innerHTML = nextHtml = next;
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
          : view === "lyr" && $("lyr").querySelector(`b[data-i="${turn.to}"]:not(.held)`);
      if (turn.el) turn.el.classList.add("soon");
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
      // Fast songs count every other beat, so there is time to read the numbers.
      unit = len / rate < 0.5 ? 2 : 1,
      n = Math.max(1, Math.ceil(left / unit - 0.02));
    const say = (id, text) => $(id).textContent !== text && ($(id).textContent = text);
    say("turnI", n > 4 ? "next" : "in");
    say("turnN", n > 4 ? "" : String(n));
    say("turnC", turn.name);
    el.classList.toggle("close", n <= 2);
    el.querySelector("i").style.transform =
      `scaleX(${Math.min(1, left / Math.max(1, turn.beat - turn.began))})`;
    if (turn.el) turn.el.style.setProperty("--p", Math.round(100 - Math.min(1, left / 4) * 100) + "%");
  }
  function showChord(c) {
    if (!c) return;
    pause();
    openC = c;
    $("chT").textContent = label(c);
    $("sounds").hidden = !shift();
    $("sounds").textContent =
      `It sounds as ${SH[mod(c[0] + shift(), 12)]}${c[1]}${S.tune ? " with your guitar tuned down" : ""}${S.capo ? ` with capo ${S.capo}` : ""}.`;
    $("shape").hidden = shapes(c).length < 2;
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
  // Resolves to null if it didn't work. A write only counts once the browser says it's finished.
  const tx = async (m, f) => {
    const d = await idb;
    if (!d) return null;
    return new Promise((r) => {
      try {
        const t = d.transaction("songs", m),
          q = f(t.objectStore("songs"));
        t.oncomplete = () => r(q.result);
        t.onabort = t.onerror = () => r(null);
      } catch {
        r(null);
      }
    });
  };
  let blobNow = null;
  let kept = false; // asked the browser not to clear the songs
  async function save() {
    if (!S.id) return;
    const ok = await tx("readwrite", (s) => s.put({ id: S.id, song: S, blob: blobNow }));
    if (ok === null) toast("Couldn't save. This browser is out of space or blocks storage.");
    else if (!kept) {
      kept = true;
      navigator.storage?.persist?.().catch(() => {});
    }
  }
  // Home screen: every saved song, most recently opened first.
  async function lib() {
    const all = (await tx("readonly", (s) => s.getAll())) || [],
      few = all.length < 6;
    if (few) $("find").value = "";
    const q = $("find").value.trim().toLowerCase();
    $("find").hidden = few;
    const cards = all
      .sort((a, b) => (b.song.opened || b.id) - (a.song.opened || a.id))
      .filter((r) => r.song.title.toLowerCase().includes(q))
      .map((r) => card(r.song, () => openSaved(r.id), r.id));
    if (!q) cards.push(card(example(), demo));
    if (!cards.length) {
      const none = document.createElement("p");
      none.textContent = "No songs match.";
      cards.push(none);
    }
    $("lib").replaceChildren(...cards);
    $("hello").hidden = !!all.length;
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
    add(
      "small",
      (id ? "" : "Example, ") +
        bpmOf(s) +
        " bpm, " +
        mm(s.dur) +
        (s.lyr ? ", lyrics" : "") +
        (s.tab ? ", tab" : ""),
    );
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
          x.setAttribute("aria-label", "Tap again to delete " + s.title);
          setTimeout(() => {
            x.textContent = "×";
            x.setAttribute("aria-label", "Delete " + s.title);
          }, 6000);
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
    dropAsk();
    pause();
    for (const d of document.querySelectorAll("dialog[open]")) d.close();
    $("toast").hidden = true;
    if (!document.body.classList.contains("home")) save();
    document.body.classList.add("home");
    lib();
    if (history.state?.song) {
      leaving = true;
      history.back();
    }
  }
  // The browser's Back button closes a window first, then goes back to the songs.
  let leaving = false; // the step back is our own, not the Back button
  addEventListener("popstate", () => {
    if (leaving) {
      leaving = false;
      // Something opened in the meantime, so Back still needs a step to go back from.
      if (document.querySelector("dialog[open]") || !document.body.classList.contains("home")) goIn();
      return;
    }
    if (history.state?.song) return;
    const open = document.querySelector("dialog[open]"),
      home = document.body.classList.contains("home");
    if (open) {
      open.id === "dBusy" ? $("busyX").onclick() : open.close();
      if (!home) goIn();
    } else if (!home) goHome();
  });
  // Adds a step to the browser's history, so that Back has something to go back from.
  function goIn() {
    if (!ready || history.state?.song) return;
    try {
      history.pushState({ song: 1 }, "");
    } catch {}
  }
  async function openSaved(id) {
    const r = await tx("readonly", (s) => s.get(id));
    if (!r) return false;
    blobNow = r.blob;
    load(r.song, r.blob);
    S.opened = Date.now();
    save();
    // Songs from an older version of the engine get its improvements, unless they were corrected by hand.
    if (r.blob && !S.edited && (S.version || 1) < E.VERSION) await reanalyse();
    askPart();
    return true;
  }

  /* ---------- analysing audio ---------- */
  let worker = null,
    stopRun = null;
  function analyse(y, tempo = 0) {
    return new Promise((ok, no) => {
      stopRun = () => no(new Error("cancelled"));
      const src =
          chordEngine.toString() +
          `;const e=chordEngine();onmessage=m=>{try{postMessage({r:e.analyse(m.data.y,22050,p=>postMessage({p}),m.data.tempo)})}catch(x){postMessage({x:x.message})}}`,
        u = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      worker?.terminate();
      const w = (worker = new Worker(u));
      w.onmessage = (m) => {
        if (w !== worker) return;
        const d = m.data;
        if (d.p !== undefined) $("bar").firstChild.style.width = d.p * 100 + "%";
        else {
          w.terminate();
          worker = null;
          URL.revokeObjectURL(u);
          d.r ? ok(d.r) : no(new Error(d.x));
        }
      };
      w.onerror = (e) => no(new Error(e.message));
      w.postMessage({ y, tempo }, [y.buffer]);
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
  const fromAnalysis = (r) => ({
    dur: r.dur,
    beats: r.beats,
    chords: r.chords,
    meter: r.meter,
    phase: r.phase,
    key: r.key,
    cents: r.cents,
    found: r.strum,
    level: r.level,
    sub: r.sub,
    version: r.version,
  });
  // Runs the open song through the current engine again. Name, lyrics, capo and tuning stay.
  async function reanalyse(tempo = S.tempo || 0) {
    pause();
    const me = ++job;
    $("busyT").textContent = "Updating this song";
    $("busyP").textContent = "Finding the chords and strumming again.";
    $("bar").firstChild.style.width = "0";
    $("bar").hidden = false;
    $("busyX").textContent = "Cancel";
    $("dBusy").showModal();
    try {
      const y = await decode(await blobNow.arrayBuffer(), 22050);
      if (me !== job) return;
      const r = await analyse(y, tempo);
      if (me !== job) return;
      snap();
      clr();
      // A pattern the player made is kept, in sixteenths if that's how they wrote it.
      const mine = S.preset === "mine" && r.meter === S.meter;
      if (mine && S.mineSub === 4 && r.sub === 2)
        Object.assign(r, { sub: 4, strum: widen(r.strum), level: r.level.flatMap((v) => [v, 0]) });
      withTab(() =>
        Object.assign(S, fromAnalysis(r), { edited: false, tempo, preset: mine ? "mine" : usual() }),
      );
      redraw();
      seek(S.beats[0] || 0);
      save();
      $("dBusy").close();
      return true;
    } catch {
      if (me !== job) return;
      $("busyT").textContent = "Couldn't update this song";
      $("busyP").textContent = "It still works the way it was.";
      $("bar").hidden = true;
      $("busyX").textContent = "Close";
    }
  }
  let job = 0;
  async function take(blob, title, recorded, words) {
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
      const tags = readTags(data);
      if (tags.title) title = tags.title;
      let y;
      try {
        y = await decode(data.slice(0), 22050);
      } catch {
        throw new Error("decode");
      }
      if (me !== job) return;
      if (y.length > 22050 * 900) throw new Error("long");
      if (recorded) blob = wav(await decode(data, 44100), 44100);
      if (me !== job) return;
      const r = await analyse(y);
      if (me !== job) return;
      const song = {
        id: Date.now(),
        title,
        artist: tags.artist,
        part: store.get("part", "ask"),
        ...fromAnalysis(r),
      };
      blobNow = blob;
      $("dBusy").close();
      load(song, blob);
      // A lyrics file picked with the song wins over lyrics stored inside it.
      if (!(words && setLyrics(words)) && tags.lyrics) setLyrics(tags.lyrics);
      await save();
      lib();
      return true;
    } catch (e) {
      if (me !== job) return; // cancelled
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
      return false;
    }
  }
  $("busyX").onclick = () => {
    adding = false;
    later = [];
    job++;
    worker?.terminate();
    worker = null;
    stopRun?.();
    $("dBusy").close();
  };
  $("dBusy").oncancel = () => {
    adding = false;
    later = [];
    job++;
    worker?.terminate();
    worker = null;
    stopRun?.();
  };
  $("open").onclick = () => {
    $("dAdd").close();
    $("file").click();
  };
  // Text in the encoding it was saved in: UTF-8, or the older Windows one.
  async function textOf(f) {
    const b = new Uint8Array(await f.arrayBuffer());
    if ((b[0] === 255 && b[1] === 254) || (b[0] === 254 && b[1] === 255))
      return new TextDecoder(b[0] === 255 ? "utf-16le" : "utf-16be").decode(b);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(b);
    } catch {
      return new TextDecoder("windows-1252").decode(b);
    }
  }
  // A message in the box that otherwise shows progress.
  function say(title, text) {
    $("busyT").textContent = title;
    $("busyP").textContent = text;
    $("bar").hidden = true;
    $("busyX").textContent = "Close";
    if (!$("dBusy").open) $("dBusy").showModal();
  }
  // Said once ever, after the first song.
  function tipOnce() {
    if (store.get("tip", false)) return;
    store.set("tip", true);
    toast("Wrong chord? Hold it down to fix it.");
  }
  let later = []; // files dropped while others are being read
  // Takes songs, lyrics files (.lrc or .txt), or both. Lyrics go with the song of the same name.
  async function addFiles(list) {
    const bare = (f) => f.name.replace(/\.[^.]+$/, ""),
      texts = list.filter((f) => /\.(lrc|txt)$/i.test(f.name)),
      tabFiles = list.filter((f) => TAB_FILE.test(f.name)),
      songs = list.filter((f) => !texts.includes(f) && !tabFiles.includes(f)),
      // The file with the song's name, or the only one there is.
      partner = (files, f) =>
        files.find((x) => bare(x).toLowerCase() === bare(f).toLowerCase()) ||
        (songs.length === 1 && files.length === 1 && files[0]),
      openTab = async (f) => addTab(new Uint8Array(await f.arrayBuffer()), f.name);
    if (!list.length) return;
    if (adding) {
      later.push(...list);
      return;
    }
    if (!songs.length) {
      if (document.body.classList.contains("home"))
        return say(
          "Which song is that for?",
          "Open the song first, then add the file. Or pick them together.",
        );
      if (texts.length) {
        if (setLyrics(await textOf(texts[0]))) $("dLyr").close();
        else say("No lyrics in that file", "It's empty, or it only has chords.");
      }
      if (tabFiles.length) await openTab(tabFiles[0]);
      return;
    }
    dropAsk();
    for (const d of document.querySelectorAll("dialog[open]")) d.close();
    adding = true;
    goIn();
    const failed = [],
      used = new Set();
    try {
      for (const f of songs) {
        const words = partner(texts, f),
          tab = partner(tabFiles, f),
          ok = await take(f, bare(f), false, words && (await textOf(words)));
        if (ok === undefined) return; // cancelled
        if (!ok) {
          failed.push(f.name);
          continue;
        }
        if (tab) await openTab(tab);
        used.add(words).add(tab);
        if (songs.length > 1) await autoLyrics(); // one at a time, before moving on
      }
    } finally {
      adding = false;
    }
    const spare = [...texts, ...tabFiles].filter((f) => !used.has(f));
    if (songs.length > 1) {
      goHome();
      if (failed.length)
        say(
          failed.length === 1 ? "One file didn't work" : `${failed.length} files didn't work`,
          failed.join(", ") + ". They may be copy-protected or an unusual format.",
        );
      else if (spare.length)
        say(
          "Some files weren't used",
          `${spare.map((f) => f.name).join(", ")}. Give them the same name as their song.`,
        );
    } else if (!failed.length) {
      if (S.part === "ask") askPart();
      else tipOnce();
      autoLyrics();
    }
    if (later.length) addFiles(later.splice(0));
  }
  $("file").onchange = (e) => {
    const list = [...e.target.files];
    e.target.value = "";
    addFiles(list);
  };
  $("lyFile").onclick = () => $("file").click();
  addEventListener("dragover", (e) => e.preventDefault());
  addEventListener("drop", (e) => {
    e.preventDefault();
    addFiles([...e.dataTransfer.files]);
  });

  /* ---------- microphone ---------- */
  let mic = null;
  let micAsk = 0;
  async function micOn(cb) {
    ac();
    const me = ++micAsk;
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (me !== micAsk) {
      s.getTracks().forEach((t) => t.stop());
      throw new Error("closed");
    }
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
    micAsk++;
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
    recDrop = false;
  $("listen").onclick = () => {
    $("dAdd").close();
    $("rec").textContent = "Start recording";
    $("lisP").textContent = "Nothing is uploaded. The recording stays in this browser.";
    $("dListen").showModal();
  };
  const lisEnd = () => {
    recDrop = true;
    if (rec) rec.stop();
    micOff();
    $("dListen").close();
  };
  $("lisX").onclick = lisEnd;
  $("dListen").addEventListener("close", lisEnd);
  $("dListen").oncancel = lisEnd;
  $("rec").onclick = async () => {
    if (rec) {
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
          if (sec > 720 && rec) rec.stop();
        });
      const parts = [];
      recDrop = false;
      rec = new MediaRecorder(s, { audioBitsPerSecond: 192000 });
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => {
        const b = new Blob(parts, { type: rec.mimeType });
        rec = null;
        micOff();
        $("level").firstChild.style.width = 0;
        $("lisP").textContent = "Nothing is uploaded. The recording stays in this browser.";
        // Also kept if the microphone was unplugged partway.
        if (!recDrop) {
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
          ).then((ok) => ok && askPart());
        }
      };
      rec.start();
      $("rec").textContent = "Stop and find the chords";
    } catch (e) {
      micOff();
      if (e.message !== "closed") $("lisP").textContent = micMsg(e);
    }
    $("rec").disabled = false;
  };

  /* ---------- tuner ---------- */
  // The tuner follows the open song's tuning. From the home screen it is standard.
  let low = 0;
  const strName = (i) => (low ? FL : SH)[mod(TUNE[i] + low, 12)];
  function drawStrings() {
    low = document.body.classList.contains("home") ? 0 : S.tune || 0;
    $("strings").innerHTML = TUNE.map(
      (m, i) => `<button data-m="${m + low}">${strName(i)}<small> ${6 - i}</small></button>`,
    ).join("");
    $("tuneT").textContent = low ? "Tuner, " + tuned[-low] : "Tuner";
  }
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
    pause();
    drawStrings();
    $("tell").textContent = "Tap a string to hear it, or use the microphone.";
    $("note").textContent = "–";
    $("dTune").showModal();
  };
  const tuOff = () => {
    micOff();
    $("tuMic").disabled = false;
    $("dTune").close();
  };
  $("tuX").onclick = tuOff;
  $("dTune").addEventListener("close", tuOff);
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
          if (Math.abs(t + low - m) < Math.abs(TUNE[s] + low - m)) s = i;
        });
        const c = (m - TUNE[s] - low) * 100;
        $("note").textContent = strName(s);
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
      if (e.message !== "closed") $("tell").textContent = micMsg(e);
    }
  };

  /* ---------- typed chords ---------- */
  const RX =
    /^([A-Ga-g])([#b♯♭]?)(maj7|M7|min7|m7|-7|min|m|-|7|sus4|sus2|sus|add9|5|maj|M)?(?:\/[A-G][#b]?)?$/;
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
              : q === "sus2" || q === "add9"
                ? q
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
  let ty = store.get("typed", { text: "", bpm: 90, rep: 2, name: "" });
  $("type").onclick = () => {
    $("dAdd").close();
    $("tChords").value = ty.text;
    $("tBpm").value = ty.bpm;
    $("tRep").value = ty.rep;
    $("tName").value = ty.name;
    $("tChords").placeholder = T0.text;
    $("tName").placeholder = "My chords";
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
    s.part = store.get("part", "rhythm");
    blobNow = null;
    load(s, null);
    save().then?.(lib);
  };

  /* ---------- fixing ---------- */
  let fx = [0, ""];
  const QL = {
      "": "major",
      m: "minor",
      7: "7",
      m7: "m7",
      maj7: "maj7",
      sus4: "sus4",
      sus2: "sus2",
      add9: "add9",
    },
    // Steps with the same tag, such as several taps on the strums, undo together.
    snap = (tag) => {
      $("toast").hidden = true; // its Undo would now undo something else
      if (S.demo) {
        S.demo = false; // the example becomes a song of its own once it's changed
        S.id = Date.now();
      }
      if (tag && undo.tag === tag && undo.length) return;
      undo.tag = tag;
      undo.push(
        JSON.stringify({
          beats: S.beats,
          chords: S.chords,
          meter: S.meter,
          phase: S.phase,
          found: S.found,
          sub: sub(),
          level: S.level,
          strum: S.strum,
          preset: S.preset,
          mine: S.mine || null,
          mineSub: S.mineSub || 0,
          tempo: S.tempo || 0,
        }),
      );
    };
  const here = () => Math.max(0, beatAt(pos()));
  function fixUI() {
    const c = S.chords[here()];
    $("fixP").textContent = c
      ? `At ${mm(pos())} it says ${label(shown(c))}. What should it be?`
      : `There's no chord at ${mm(pos())}. What should it be?`;
    $("roots").innerHTML = names()
      .map((n, i) => `<button data-r="${i}" aria-pressed="${i === fx[0]}">${n}</button>`)
      .join("");
    $("quals").innerHTML = Object.keys(QL)
      .sort((a, b) => a.length - b.length)
      .map((q) => `<button data-q="${q}" aria-pressed="${q === fx[1]}">${QL[q]}</button>`)
      .join("");
    $("fixAll").textContent = `Change every ${label(shown(c))}`;
    $("fixAll").hidden = !c;
    $("meter").textContent = S.meter === 4 ? "Switch to 3/4" : "Switch to 4/4";
    $("undo").hidden = !undo.length;
    $("again").hidden = !blobNow;
  }
  $("wrong").onclick = () => {
    const at = here(),
      is = (c) => eq(shown(c), openC);
    if (!is(S.chords[at])) {
      let k = S.chords.findIndex((c, j) => j > at && is(c));
      if (k < 0) k = S.chords.findIndex(is);
      if (k >= 0) seek(S.beats[k]);
    }
    $("fix").onclick();
  };
  $("fix").onclick = () => {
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
  const done = (what = "Changed") => {
      S.edited = true;
      redraw();
      fixUI();
      save();
      $("dFix").close();
      // Undo can't be reached from under another open window.
      toast(what, undo.length && what !== "Undone" && !document.querySelector("dialog[open]"));
    },
    put = (all) => {
      snap();
      const i = here(),
        old = shown(S.chords[i]),
        n = [mod(fx[0] + shift(), 12), fx[1]];
      if (all) S.chords = S.chords.map((c) => (eq(shown(c), old) ? n : c));
      else {
        // Only as far as this bar, so a missed change inside a long chord can be put in.
        const [from, to] = bars[barAt(pos())];
        let a = i,
          z = i;
        while (a > from && eq(shown(S.chords[a - 1]), old)) a--;
        while (z < to - 1 && eq(shown(S.chords[z + 1]), old)) z++;
        for (let k = a; k <= z; k++) S.chords[k] = n;
      }
      if (!["", "m"].includes(fx[1])) S.simple = false;
      S.key = E.findKey(S.chords);
      done();
    };
  $("toastU").onclick = () => $("undo").onclick();
  $("fixHere").onclick = () => put(false);
  $("fixAll").onclick = () => put(true);
  const clr = () => {
    loop = null;
    loopTap = null;
  };
  $("shift").onclick = () => {
    snap();
    clr();
    S.phase = mod(S.phase + 1, S.meter * 2);
    done();
  };
  // Half tempo: two old bars become one, so its strums become sixteenth notes.
  $("half").onclick = () => {
    if (S.beats.length < 16) return;
    snap();
    clr();
    const o = mod(S.phase, 2),
      two = S.found.length > barLen() ? S.found : [...S.found, ...S.found];
    S.beats = S.beats.filter((_, i) => i % 2 === o);
    S.chords = S.chords.filter((_, i) => i % 2 === o);
    S.phase = mod((S.phase - o) / 2, S.meter);
    if (S.tab) Object.assign(S.tab, { at: (S.tab.at - o) / 2, by: S.tab.by / 2 });
    S.found = sub() === 4 ? two.filter((_, i) => i % 2 === 0) : two;
    S.sub = 4;
    S.preset = usual();
    delete S.fine;
    delete S.level;
    done();
  };
  // Double tempo: one old bar becomes two.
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
    S.phase = mod(S.phase, S.meter) * 2;
    if (S.tab) Object.assign(S.tab, { at: S.tab.at * 2, by: S.tab.by * 2 });
    const bar = S.found.slice(0, barLen()),
      both = sub() === 4 ? bar : widen(bar),
      n = both.length / 2;
    S.found = both.every((d, i) => d === both[(i + n) % both.length]) ? both.slice(0, n) : both;
    S.sub = 2;
    S.preset = usual();
    delete S.fine;
    delete S.level;
    done();
  };
  $("meter").onclick = () => {
    snap();
    clr();
    S.meter = S.meter === 4 ? 3 : 4;
    S.phase = mod(S.phase, S.meter);
    S.found = S.meter === 4 ? ["D", "", "D", "U", "", "U", "D", "U"] : ["D", "", "D", "U", "D", "U"];
    if (sub() === 4) S.found = widen(S.found);
    if (S.preset === "mine") S.preset = usual();
    delete S.fine;
    delete S.level;
    done();
  };
  function stepBack() {
    delete S.level;
    delete S.fine;
    withTab(() => Object.assign(S, JSON.parse(undo.pop())));
    undo.tag = null;
    clr();
    S.key = E.findKey(S.chords);
  }
  $("undo").onclick = () => {
    if (!undo.length) return;
    stepBack();
    done("Undone");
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
    $("dMore").close();
    $("toast").hidden = true;
    blobNow = null;
    demo();
    goHome();
  };

  /* ---------- controls ---------- */
  for (const d of document.querySelectorAll("dialog")) {
    // Tells screen readers what each window is about.
    const h = d.querySelector("h2");
    h.id ||= d.id + "T";
    d.setAttribute("aria-labelledby", h.id);
    for (const b of d.querySelectorAll("[data-x]")) b.onclick = () => d.close();
  }
  $("add").onclick = () => {
    pause();
    goIn();
    $("dAdd").showModal();
  };
  $("more").onclick = () => $("dMore").showModal();
  const capo = (n) => {
    S.capo = Math.max(0, Math.min(9, n));
    redraw();
    save();
  };
  $("capoB").onclick = () => $("dCapo").showModal();
  $("tunes").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    S.tune = +b.dataset.t;
    redraw();
    save();
  };
  $("bpm").onclick = () => $("dTempo").showModal();
  $("tempo").onclick = () => {
    $("dFix").close();
    $("dTempo").showModal();
  };
  $("sixt").onclick = () => {
    snap("strum");
    const to4 = sub() === 2,
      fit = (p) => (to4 ? widen(p) : p.filter((_, i) => i % 2 === 0));
    // Remember the quick strums so switching back brings them along.
    if (!to4) S.fine = S.found;
    S.found = to4 && S.fine?.length === S.found.length * 2 ? S.fine : fit(S.found);
    S.sub = to4 ? 4 : 2;
    slots();
    save();
  };
  $("twoB").onclick = () => {
    snap("strum");
    S.strum = S.strum.length > barLen() ? S.strum.slice(0, barLen()) : [...S.strum, ...S.strum];
    keepMine();
    slots();
    save();
  };
  // Drops the weakest strum the app heard, or adds the strongest one it left out.
  const trim = (more) => {
    const pick = S.found
      .map((d, i) => [S.level[i], i, d])
      .filter(([, i, d]) => i && (more ? !d || d === "X" : d && d !== "X"))
      .sort((a, b) => (more ? b[0] - a[0] : a[0] - b[0]))[0];
    if (!pick) return;
    snap("strum");
    S.found = S.found.slice();
    S.found[pick[1]] = more ? (pick[1] % 2 ? "U" : "D") : "";
    S.preset = "song";
    slots();
    save();
  };
  $("less").onclick = () => trim(false);
  $("moreS").onclick = () => trim(true);
  let sureAgain = 0;
  $("again").onclick = async () => {
    if (S.edited && !sureAgain) {
      sureAgain = setTimeout(() => {
        sureAgain = 0;
        $("again").textContent = "Analyse again";
      }, 4000);
      $("again").textContent = "Drops your fixes. Tap again";
      return;
    }
    clearTimeout(sureAgain);
    sureAgain = 0;
    $("again").textContent = "Analyse again";
    $("dFix").close();
    if (blobNow) reanalyse();
  };
  $("capoM").onclick = () => capo(S.capo - 1);
  $("capoP").onclick = () => capo(S.capo + 1);
  $("best").onclick = (e) => {
    const n = +e.currentTarget.dataset.n;
    S.tune = Math.min(0, n);
    capo(Math.max(0, n));
  };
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
    drawOverview();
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
  // Two guitars can't be told apart in a recording, so ask which one the player wants to follow.
  let asked = null,
    adding = false; // files are being read, so wait
  function askPart() {
    if (
      adding ||
      S.part !== "ask" ||
      document.body.classList.contains("home") ||
      document.querySelector("dialog[open]")
    )
      return;
    const said = store.get("part", null);
    if (said) {
      setPart(said); // answered for another song meanwhile
      return tipOnce();
    }
    asked = S;
    $("dPart").showModal();
  }
  // Takes the question away without counting it as an answer. It comes back when the song is next opened.
  const dropAsk = () => {
    asked = null;
    $("dPart").close();
  };
  $("dBusy").addEventListener("close", askPart);
  const setPart = (part) => {
    store.set("part", part); // only asked once, then the last answer is used for new songs
    if (S.part === part) return;
    fresh = true;
    S.part = part;
    // Show the guitar that plays that part.
    withScore((score) => {
      const list = tabs.players(score);
      const now = list.find((t) => t.index === S.tab.track) || list[0],
        best = trackFor(list);
      if (S.part !== part || best === now || (partOf(now) === part && !S.tab.last?.[part])) return;
      S.tab.track = best.index;
      tabStrums(score, list);
      slots();
      drawTab();
      paint();
      save();
    });
    if (ctx) hush(ctx.currentTime);
    slots();
    paint();
    save();
  };
  $("partS").onclick = () => setPart(picking() ? "rhythm" : "pick");
  $("part").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) setPart(b.dataset.p);
  };
  $("partAsk").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    setPart(b.dataset.p);
    $("dPart").close();
  };
  // Closed without choosing: show strums, and don't ask again.
  $("dPart").onclose = () => {
    if (asked === S && S.part === "ask") setPart("rhythm");
    if (asked) tipOnce();
  };
  $("preset").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) {
      snap("strum");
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
    snap("strum");
    S.strum = S.strum.slice();
    S.strum[i] = o[(o.indexOf(S.strum[i]) + 1) % 4];
    keepMine();
    slots();
    $("pads").querySelector(`[data-i="${i}"]`).focus();
    save();
  };
  const tapLoop = (a, z) => {
    loopSet = loopTap !== null;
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
  // Holding a chord down, or right-clicking it, opens it for fixing.
  let press1 = 0;
  let held = false; // the finger that opened the window is still down
  addEventListener("pointerup", () => setTimeout(() => (held = false), 80), true);
  addEventListener("pointercancel", () => (held = false), true);
  $("dFix").addEventListener(
    "click",
    (e) => {
      if (!held) return;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
  const holdOn = (e) => {
    const s = e.target.closest("#bars span"),
      b = e.target.closest("#bars button");
    if (!b || loop) return;
    seek(S.beats[s ? +s.dataset.t : bars[+b.dataset.i][0]]);
    $("fix").onclick();
  };
  $("bars").onpointerdown = (e) => {
    clearTimeout(press1);
    if (e.button === 0)
      press1 = setTimeout(() => {
        held = true;
        holdOn(e);
      }, 550);
  };
  for (const x of ["pointerup", "pointercancel", "pointerleave", "pointermove"])
    $("bars").addEventListener(
      x,
      (e) => (x !== "pointermove" || Math.hypot(e.movementX, e.movementY) > 4) && clearTimeout(press1),
    );
  $("bars").oncontextmenu = (e) => {
    e.preventDefault();
    clearTimeout(press1);
    if (!$("dFix").open) holdOn(e);
  };
  $("title").onclick = () => {
    if (!S.id) return;
    $("dMore").showModal();
    $("name").focus();
    $("name").select();
  };
  // Dragging the scroll bar counts as scrolling by hand.
  $("chart").onpointerdown = (e) => e.target === $("chart") && (hold = Date.now() + 8000);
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
    if (!S.lyr.sync) return;
    if (loop && n >= 0) tapLoop(...lineBars(n));
    else seek(n < 0 ? 0 : sung()[n].t);
  };
  $("loop").onclick = () => {
    // Only these views have something to tap.
    if (!loop && (view === "ov" || (view === "lyr" && !S.lyr?.sync) || (view === "tab" && !S.tab)))
      view = "ch";
    if (loop) loop = null;
    else if (view === "lyr" && curLine >= 0) loop = lineBars(curLine);
    else {
      const i = barAt(pos());
      loop = [i, Math.min(bars.length - 1, i + 3)];
    }
    loopTap = null;
    loopSet = false;
    redraw();
  };
  $("tabL").onclick = () => {
    view = "lyr";
    hold = 0;
    redraw();
  };
  $("tabO").onclick = () => {
    view = "ov";
    redraw();
    $("chart").scrollTop = 0;
  };
  $("tabT").onclick = () => {
    view = "tab";
    hold = 0;
    redraw();
    resync();
  };
  $("tabC").onclick = () => {
    view = "ch";
    hold = 0;
    redraw();
    follow($("bars").querySelector(".cur"));
  };
  for (const v of ["wheel", "touchmove"])
    $("chart").addEventListener(v, () => (hold = Date.now() + 4000), { passive: true });
  $("lyEdit").onclick = $("lyEdit2").onclick = () => {
    $("dMore").close();
    lyOpen();
  };
  const keep = () => {
    if (S.demo) {
      S.demo = false;
      S.id = Date.now();
    }
    save()?.then?.(lib);
  };
  $("lyGo").onclick = () => {
    if (setLyrics($("lyT").value)) $("dLyr").close();
    else if (!$("lyT").value.trim()) S.lyr && !S.demo ? $("lyDel").onclick() : $("dLyr").close();
    else {
      $("lyT").setCustomValidity("There are no words in that, only chords.");
      $("lyT").reportValidity();
      $("lyT").oninput = () => $("lyT").setCustomValidity("");
    }
  };
  // Stops syncing without keeping the taps, because the lyrics are about to change.
  function syDrop() {
    if (!sy) return;
    pause();
    sy = null;
    $("sync").hidden = true;
    $("ctl").hidden = false;
  }
  // Puts lyrics on the open song. Lines that were already synced keep their times.
  function setLyrics(raw) {
    const n = readLyr(raw);
    if (!n.lines.some((l) => !l.h)) return false;
    syDrop();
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
            if (old[k].w) Object.assign(x, { w: old[k].w, e: old[k].e });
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
    view = "lyr";
    keep();
    redraw();
    $("chart").scrollTop = 0;
    return true;
  }
  $("lyDel").onclick = () => {
    syDrop();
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
    curLine = curWord = -2;
    paint();
  };
  const syEnd = () => {
    pause();
    const k = sy.k;
    if (k) {
      const l = sung();
      // Stopped early: keep good times that were already there, otherwise spread the rest out.
      if (k < l.length) {
        if (S.lyr.sync && sy.was[k] > l[k - 1].t) l.forEach((x, i) => i >= k && (x.t = sy.was[i]));
        else spread(k);
      }
      S.lyr.sync = true;
      S.lyr.raw = S.lyr.lines.map((l) => (l.gap ? "\n" : "") + (l.h ? `[${l.x}]` : l.x)).join("\n");
    } else sung().forEach((l, i) => (l.t = sy.was[i]));
    sy = null;
    $("sync").hidden = true;
    $("ctl").hidden = false;
    if (k) keep();
    redraw();
    seek(0);
    if (k) toast("Lyrics synced");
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
    guideOn = !origOn || store.get("guide", false); // with the song off, the guitar is all there is
    if (media) media.muted = !origOn;
    redraw();
  };
  $("guide").onclick = () => {
    guideOn = !guideOn;
    fresh = true;
    if (media) store.set("guide", guideOn);
    if (!guideOn && ctx) hush(ctx.currentTime);
    redraw();
  };
  $("lySync").onclick = $("lySync2").onclick = () => {
    $("dMore").close();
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
    if (!playing) return start();
    if (counting) return;
    const l = sung();
    const line = l[sy.k++];
    line.t = Math.max(0, pos() - 0.08);
    delete line.w; // the old word times belong to the old line time
    delete line.e;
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
  $("seek").onpointerdown = () => (dragging = true);
  for (const x of ["pointerup", "pointercancel", "change"])
    $("seek").addEventListener(x, () => (dragging = false));
  $("seek").onkeydown = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    seek(pos() + (e.key === "ArrowRight" ? 5 : -5));
  };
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
  $("dRate").onclose = save;
  $("vSong").oninput = (e) => {
    if (media) media.volume = e.target.value / 100;
  };
  let tabbed = false;
  addEventListener("pointerdown", () => (tabbed = false), true);
  addEventListener("keydown", (e) => e.key === "Tab" && (tabbed = true), true);
  addEventListener("keydown", (e) => {
    if (
      document.body.classList.contains("home") ||
      document.querySelector("dialog[open]") ||
      (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== "range") ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    // Space plays, except on a button that was reached with the Tab key, where it presses that button.
    if (e.key === " " && !(tabbed && e.target.tagName === "BUTTON")) {
      e.preventDefault();
      if (e.repeat) return;
      (sy ? $("syTap") : $("play")).click();
    }
    if (!sy && e.target.type !== "range" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      const i = bars.findIndex(([a, z]) => here() >= a && here() < z),
        n = bars[Math.max(0, Math.min(bars.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))];
      seek(S.beats[n[0]]);
    }
  });
  new ResizeObserver(() => openC && $("dChord").open && neck(openC)).observe($("neck"));
  face(false);
  // The example's tab, in alphaTab's own text format: one picked bar for each chord.
  const PICKED = {
    G: "3.6 0.4 0.3 0.2 0.3 0.4 0.3 0.2",
    D: "0.4 2.3 3.2 2.1 3.2 2.3 3.2 2.1",
    D7: "0.4 2.3 1.2 2.1 1.2 2.3 1.2 2.1",
    Em7: "0.6 2.4 0.3 3.2 0.3 2.4 0.3 3.2",
    Cmaj7: "3.5 2.4 0.3 0.2 0.3 2.4 0.3 0.2",
    C: "3.5 2.4 0.3 1.2 0.3 2.4 0.3 1.2",
  };
  function exampleTab() {
    const played = T0.text.split(/[|\n]/).map((c) => PICKED[c.trim()].replace(/ |$/g, ".8 ").trim());
    return `\\title "${T0.name}"
\\tempo ${T0.bpm}
\\track "Guitar" { instrument 25 }
\\staff { tabs }
\\tuning (E4 B3 G3 D3 A2 E2)
\\ro ${played.slice(0, -1).join(" |\n")} |
\\rc ${T0.rep} ${played.at(-1)}`;
  }
  function example() {
    const s = typed(T0.text, T0.bpm, T0.rep, T0.name);
    s.demo = true;
    s.view = "lyr";
    s.tab = { name: "example", data: new TextEncoder().encode(exampleTab()), track: 0, at: 0, by: 1, up: 0 };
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
      ].map((x, i) => {
        const t = (i * 8 * 60) / T0.bpm,
          words = x.split(" ");
        return { x, t, w: words.map((_, k) => t + ((k / words.length) * 6.5 * 60) / T0.bpm) };
      }),
    };
    return s;
  }
  function demo() {
    blobNow = null;
    load(example(), null);
  }
  demo();
  goHome();
  ready = true;
}
