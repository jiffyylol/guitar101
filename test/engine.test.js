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
  const bpm = tempo(r);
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

// Repeats a strumming pattern, given as the slots that get a strum, under a list of chords.
// Strums on the beat are louder, as people play them. A drum can tap every beat too.
function strummed({ slots, perBeat, beatsLong, bpm, times, chords, drum = 0 }) {
  const beat = 60 / bpm,
    audio = new Float32Array(Math.ceil(times * beatsLong * beat * RATE));
  for (let n = 0; n < times; n++)
    for (const s of slots) {
      const start = Math.round((n * beatsLong + s / perBeat) * beat * RATE),
        [root, quality] = chords[n % chords.length],
        loud = s % perBeat ? 1 : 1.5;
      for (let i = 0; i < 0.5 * RATE && start + i < audio.length; i++)
        for (const midi of [36 + root, ...SHAPES[quality].map((k) => 48 + root + k)])
          audio[start + i] +=
            loud *
            Math.sin((2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) * i) / RATE) *
            Math.exp((-6 * i) / RATE);
    }
  let noise = 1;
  for (let b = 0; drum && b < times * beatsLong; b++)
    for (let i = 0, start = Math.round(b * beat * RATE); i < 0.08 * RATE; i++) {
      noise = (noise * 16807) % 2147483647;
      audio[start + i] += drum * (noise / 1073741824 - 1) * Math.exp((-60 * i) / RATE);
    }
  return audio;
}
const picture = (r) => r.strum.map((d) => d || ".").join(""),
  tempo = (r) => (60 * (r.beats.length - 9)) / (r.beats[r.beats.length - 5] - r.beats[4]);

test("keeps both bars of a two-bar strumming pattern", () => {
  // 4/4, chord changes every two bars. The strums in bar two differ from bar one.
  const r = engine.analyse(
    strummed({
      slots: [0, 3, 4, 5, 9, 10, 11, 12, 14, 15],
      perBeat: 2,
      beatsLong: 8,
      bpm: 100,
      times: 12,
      chords: [
        [7, ""],
        [0, ""],
        [2, ""],
        [7, ""],
      ],
    }),
    RATE,
  );
  assert.equal(r.meter, 4);
  assert.equal(r.strum.length, 16);
  assert.equal(picture(r), "D..UDU...UDUD.DU");
});

test("gives one bar when every bar is the same", () => {
  const r = engine.analyse(
    strummed({
      slots: [0, 2, 3, 5, 6, 7],
      perBeat: 2,
      beatsLong: 4,
      bpm: 100,
      times: 24,
      chords: [
        [7, ""],
        [2, ""],
        [4, "m"],
        [0, ""],
      ],
    }),
    RATE,
  );
  assert.equal(picture(r), "D.DU.UDU");
});

test("does not halve a fast song that has sixteenth-note strums", () => {
  // Chords last two bars, which on its own looks like a slow song counted double.
  const r = engine.analyse(
    strummed({
      slots: [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 28],
      perBeat: 4,
      beatsLong: 8,
      bpm: 139,
      times: 16,
      drum: 4,
      chords: [
        [6, "m"],
        [9, ""],
        [2, ""],
        [6, "m"],
      ],
    }),
    RATE,
  );
  assert.ok(Math.abs(tempo(r) - 139) < 3, `tempo was ${tempo(r).toFixed(1)}`);
  assert.equal(r.sub, 4);
});

// Strums whose strings are held still after "ring" slots, the way a player stops them.
function stopped({ strums, bpm, bars, chords }) {
  const slot = 60 / bpm / 4,
    audio = new Float32Array(Math.ceil(bars * 16 * slot * RATE));
  for (let bar = 0; bar < bars; bar++)
    for (const [s, ring] of strums) {
      const start = Math.round((bar * 16 + s) * slot * RATE),
        [root, quality] = chords[bar % chords.length],
        loud = s % 4 ? 0.7 : 1;
      for (let i = 0; i < ring * slot * RATE && start + i < audio.length; i++)
        for (const k of [36 + root, ...SHAPES[quality].map((m) => 48 + root + m)])
          for (let h = 1; h < 6; h++)
            audio[start + i] +=
              (loud / h) *
              Math.sin((2 * Math.PI * 440 * 2 ** ((k - 69) / 12) * h * i) / RATE) *
              Math.exp((-2 * i) / RATE);
    }
  return audio;
}
const LOOP = [
  [7, ""],
  [2, ""],
  [4, "m"],
  [0, ""],
];

test("marks where the strings are stopped", () => {
  // Strums on 0, 4, 6 and 10. The last one is stopped at 12.
  const strums = [
    [0, 4],
    [4, 2],
    [6, 4],
    [10, 2],
  ];
  const r = engine.analyse(stopped({ strums, bpm: 90, bars: 24, chords: LOOP }), RATE);
  // In eighth notes: down on 1, 2 and the "and" of 2, up on the "and" of 3, stop on 4.
  assert.equal(r.sub, 2);
  assert.match(picture(r), /^(D\.DU\.UX\.)+$/);
});

test("keeps short choppy strums as strums", () => {
  const strums = [0, 2, 4, 6, 8, 10, 12, 14].map((s) => [s, 0.9]);
  const r = engine.analyse(stopped({ strums, bpm: 80, bars: 24, chords: LOOP }), RATE);
  assert.ok(!picture(r).startsWith("X") && picture(r).split(/[DU]/).length - 1 >= 8, `heard ${picture(r)}`);
});

test("refuses silence", () => {
  assert.throws(() => engine.analyse(new Float32Array(RATE * 5), RATE), /silent/);
});
