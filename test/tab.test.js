// Tab files: reading them, writing out repeats, and lining them up with a song.
const test = require("node:test");
const assert = require("node:assert");
const alphaTab = require("../vendor/alphaTab.min.js");
const tabs = require("../tab.js")(alphaTab);

const TUNING = "\\staff { tabs }\n\\tuning (E4 B3 G3 D3 A2 E2)\n";
const G = "(3.1 0.2 0.3 0.4 2.5 3.6)",
  D = "(2.1 3.2 2.3 0.4)",
  Em = "(0.1 0.2 0.3 2.4 2.5 0.6)",
  C = "(0.1 1.2 0.3 2.4 3.5)";
const bar = (chord) => Array(4).fill(`${chord}.4`).join(" ");
// Four bars played three times, then two more.
const TEX = `\\tempo 120
\\track "Drums" { instrument percussion }
\\staff
r.1 | r.1 | r.1 | r.1 | r.1 | r.1
\\track "Rhythm"
${TUNING}\\ro ${bar(G)} | ${bar(D)} | ${bar(Em)} | \\rc 3 ${bar(C)} | ${bar(Em)} | 3.1.1`;
const score = () => {
  // Saved and read back as a Guitar Pro file, the way the app gets it.
  const made = alphaTab.importer.ScoreLoader.loadAlphaTex(TEX);
  return tabs.read(new alphaTab.exporter.Gp7Exporter().export(made, new alphaTab.Settings()));
};
const CHORDS = [
  [7, ""],
  [2, ""],
  [4, "m"],
  [0, ""],
];
// The same song as the app would hear it, with some silence and an extra bar in front.
function heard({ bpm = 120, start = 0.5, extra = 6, up = 0 } = {}) {
  const song = [...CHORDS, ...CHORDS, ...CHORDS, [4, "m"], [7, ""]].flatMap((c) =>
    Array(4).fill([(c[0] + up + 12) % 12, c[1]]),
  );
  const chords = [...Array(extra).fill(null), ...song, null, null];
  return { chords, beats: chords.map((_, i) => start + (i * 60) / bpm), phase: extra % 4, meter: 4 };
}

test("lists the instruments that have strings", () => {
  assert.deepEqual(
    tabs.players(score()).map((t) => t.name),
    ["Rhythm"],
  );
});

test("writes out repeats in the order they are played", () => {
  const s = score(),
    order = tabs.playOrder(s);
  assert.deepEqual(
    order.map((o) => o.bar),
    [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 4, 5],
  );
  const beats = tabs.beats(s, tabs.players(s)[0].index);
  assert.equal(beats.length, 53);
  assert.equal(beats[17].at, 17);
  assert.deepEqual(
    beats[52].notes.map((n) => n.midi),
    [67],
  );
});

test("finds where the tab starts in the song", () => {
  const s = score();
  for (const extra of [0, 6, 8]) {
    const fit = tabs.lineUp(s, heard({ extra }));
    assert.deepEqual([fit.at, fit.by], [extra, 1]);
    assert.ok(fit.fit > 0.9);
  }
});

test("still lines up when the band tuned down a half step", () => {
  assert.equal(tabs.lineUp(score(), heard({ up: -1 })).at, 6);
});

test("notices when the song was heard at the wrong speed", () => {
  const song = heard({ extra: 0 }),
    slow = {
      ...song,
      beats: song.beats.filter((_, i) => i % 2 === 0),
      chords: song.chords.filter((_, i) => i % 2 === 0),
    };
  assert.equal(tabs.lineUp(score(), slow).by, 0.5);
});

test("turns song beats into seconds and back, past both ends", () => {
  const b = [1, 1.5, 2.1, 2.6];
  for (const x of [-2, 0, 0.5, 1.25, 3, 5])
    assert.ok(Math.abs(tabs.beatAtSeconds(b, tabs.secondsAt(b, x)) - x) < 1e-9);
});

// One guitar: strums, a chord held for two bars, picked notes, a silent bar, then sixteenths.
const PARTS = `${G}.4 ${G}.8 ${G}.8 r.8 ${G}.8 ${G}.4 | ${D}.1 {bd 60} | (-.1 -.2 -.3 -.4).1 |
3.1.4 0.2.4 0.3.4 0.2.4 | r.1 | ${G}.8{d} ${G}.16 r.8 ${G}.16 ${G}.16 ${G}.4 {bu 60} (x.1 x.2 x.3).4`;
const plan = (music, by = 1) => {
  const tex = `\\tempo 120\n\\track "Rhythm"\n${TUNING}${music}`,
    s = tabs.read(
      new alphaTab.exporter.Gp7Exporter().export(
        alphaTab.importer.ScoreLoader.loadAlphaTex(tex),
        new alphaTab.Settings(),
      ),
    ),
    spans = tabs.playOrder(s).map((b) => [b.from, b.to]),
    f = tabs.strumBars(tabs.strums(s, 0), by, spans, 4);
  return {
    ...f,
    rows: f.bars.map((b) => b.slots.map((d) => d || ".").join("")),
    kinds: f.bars.map((b) => b.kind),
  };
};

test("gives each bar its own arrows, and says why when there are none", () => {
  const f = plan(PARTS);
  assert.equal(f.u, 4);
  assert.deepEqual(
    [0, 1, 5].map((k) => f.rows[k]),
    ["D...D.U...U.D...", "D...............", "D..U..DUU...X..."],
  );
  assert.deepEqual(f.kinds, ["strum", "strum", "ring", "pick", "rest", "strum"]);
  assert.deepEqual([-0.5, 0, 4, 23.9, 24, 28].map(f.find), [-1, 0, 1, 5, 6, 7]);
  assert.deepEqual([-1, 0, 5, 6, 7].map(f.edge), [-4, 0, 20, 24, 28]);
});

test("a short bar keeps the bars after it in place", () => {
  const f = plan(
    `${G}.4 ${G}.4 ${G}.4 ${G}.4 | \\ts 2 4 ${G}.8 ${G}.8 ${G}.4 | \\ts 4 4 ${G}.4 ${G}.8 ${G}.8 ${G}.2`,
  );
  assert.deepEqual(f.rows, ["D.D.D.D.", "DUD.", "D.DUD..."]);
  assert.deepEqual([4.5, 6].map(f.find), [1, 2]);
});

test("splits bars that would be too long to read when the song was heard at double speed", () => {
  const f = plan(`${G}.4 ${G}.4 ${G}.4 ${G}.4 | ${G}.1`, 2);
  assert.deepEqual(f.rows, ["D...D...", "D...D...", "D.......", "........"]);
  assert.equal(f.kinds[3], "ring");
});

test("knows power chords from pinches, and triplets from sixteenths", () => {
  assert.deepEqual(plan("(3.6 5.5).4 (3.6 5.5).4 (3.6 5.5).2").rows, ["D.D.D..."]);
  assert.deepEqual(plan("(3.6 0.1).4 (3.6 0.1).4 (3.6 0.1).2").kinds, ["pick"]);
  const f = plan(Array(4).fill(`${G}.4{tu 3} ${G}.8{tu 3}`).join(" "));
  assert.deepEqual([f.u, f.rows[0]], [3, "D.UD.UD.UD.U"]);
  assert.ok(Math.abs(f.hits[1].pos - 2 / 3) < 0.01);
});
