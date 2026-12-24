// Quick check with no dependencies: npm test
const test = require("node:test");
const assert = require("node:assert");
const engine = require("../engine.js")();

const RATE = 22050;
const SHAPES = { "": [0, 4, 7], m: [0, 3, 7] };

// Two decaying strums per beat-pair, each note with a few overtones.
function render(chords, bpm, beatsPerChord = 4) {
  const beat = 60 / bpm;
  const audio = new Float32Array(Math.ceil(chords.length * beatsPerChord * beat * RATE));
  chords.forEach(([root, quality], c) => {
    const notes = [36 + root, ...SHAPES[quality].map((n) => 48 + root + n), 60 + root];
    for (let b = 0; b < beatsPerChord; b++) {
      const start = Math.round((c * beatsPerChord + b) * beat * RATE);
      for (let i = 0; i < beat * RATE && start + i < audio.length; i++) {
        const t = i / RATE;
        for (const midi of notes) {
          const f = 440 * 2 ** ((midi - 69) / 12);
          for (let h = 1; h <= 4; h++)
            audio[start + i] += (Math.sin(2 * Math.PI * f * h * t) * Math.exp(-4 * t)) / h ** 1.5 / 10;
        }
      }
    }
  });
  return audio;
}

test("finds the chords and tempo of G D Em C at 100 bpm", () => {
  const song = [
    [7, ""],
    [2, ""],
    [4, "m"],
    [0, ""],
  ];
  const chords = [...song, ...song, ...song, ...song];
  const r = engine.analyse(render(chords, 100), RATE);
  const bpm = (60 * (r.beats.length - 9)) / (r.beats[r.beats.length - 5] - r.beats[4]);
  assert.ok(Math.abs(bpm - 100) < 2, `tempo was ${bpm.toFixed(1)}`);

  let right = 0;
  r.beats.forEach((t, i) => {
    const want = chords[Math.min(chords.length - 1, Math.floor((t + 0.1) / 2.4))];
    const got = r.chords[i];
    if (got && got[0] === want[0] && (got[1][0] === "m" && got[1] !== "maj7") === (want[1] === "m")) right++;
  });
  assert.ok(right / r.beats.length > 0.9, `only ${right} of ${r.beats.length} beats were right`);
  assert.equal(r.key.major, 7);
});

test("hears three beats in a bar from the strumming alone", () => {
  // One chord the whole way through, so chord changes give no clue. Strums on 1, 2, &, 3, &.
  const beat = 60 / 90,
    audio = new Float32Array(Math.ceil(24 * 3 * beat * RATE));
  for (let bar = 0; bar < 24; bar++)
    for (const at of [0, 1, 1.5, 2, 2.5]) {
      const start = Math.round((bar * 3 + at) * beat * RATE);
      for (let i = 0; i < 0.5 * RATE && start + i < audio.length; i++)
        for (const midi of [43, 55, 59, 62, 67])
          audio[start + i] +=
            Math.sin((2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) * i) / RATE) * Math.exp((-6 * i) / RATE);
    }
  assert.equal(engine.analyse(audio, RATE).meter, 3);
});

test("refuses silence", () => {
  assert.throws(() => engine.analyse(new Float32Array(RATE * 5), RATE), /silent/);
});
