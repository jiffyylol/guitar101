// Scores the engine on real players, using the labelled strums in Klangio's dataset (Apache 2.0):
//   git clone https://github.com/Klangio/guitar-strumming-transcription
//   node test/score_real.js guitar-strumming-transcription/dataset/klangio-gst-mm-2025
// Needs ffmpeg. The recordings are not part of this repo.
const fs = require("fs"),
  path = require("path"),
  { execFileSync } = require("child_process"),
  engine = require("../engine.js")(),
  dir = process.argv[2];
if (!dir) throw new Error("Give the path to the dataset folder.");

const NOTES = "C C# D D# E F F# G G# A A# B".split(" "),
  FLATS = { Db: 1, Eb: 3, Gb: 6, Ab: 8, Bb: 10 },
  WITHIN = 0.07; // seconds
const total = { any: [0, 0, 0], D: [0, 0, 0], U: [0, 0, 0] };
let right = 0,
  strums = 0,
  files = 0;

// Pairs up two sorted lists of times. Adds [pairs, labelled, found] to the running total.
function compare(want, got, into) {
  let i = 0,
    j = 0;
  while (i < want.length && j < got.length) {
    const gap = got[j] - want[i];
    if (Math.abs(gap) <= WITHIN) {
      into[0]++;
      i++;
      j++;
    } else if (gap < 0) j++;
    else i++;
  }
  into[1] += want.length;
  into[2] += got.length;
}

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".strums"))) {
  const wav = path.join(dir, file.replace(".strums", "_phone.wav"));
  if (!fs.existsSync(wav)) continue;
  const labels = fs
    .readFileSync(path.join(dir, file), "utf8")
    .trim()
    .split("\n")
    .map((line) => line.split("\t"))
    .map(([t, stroke, chord]) => ({ t: +t, stroke: stroke.trim(), chord: (chord || "").trim() }));
  const raw = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", wav, "-ac", "1", "-ar", "22050", "-f", "f32le", "-"],
    { maxBuffer: 1 << 29 },
  );
  const song = engine.analyse(
    new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
    22050,
  );
  files++;

  // Lay the engine's pattern over every bar, then compare it with what the player did.
  const found = [];
  for (let i = 0; i + 1 < song.beats.length; i++)
    for (let s = 0; s < song.sub; s++) {
      const beats = song.strum.length / song.sub, // in the pattern, which may be two bars long
        beat = (((i - song.phase) % beats) + beats) % beats,
        stroke = song.strum[beat * song.sub + s],
        t = song.beats[i] + ((song.beats[i + 1] - song.beats[i]) * s) / song.sub;
      if (stroke && stroke !== "X" && t > labels[0].t - 0.1 && t < labels[labels.length - 1].t + 0.1)
        found.push({ t, stroke });
    }
  const times = (list, stroke) => list.filter((x) => !stroke || x.stroke === stroke).map((x) => x.t);
  compare(times(labels), times(found), total.any);
  for (const s of ["D", "U"]) compare(times(labels, s), times(found, s), total[s]);

  for (const { t, chord } of labels) {
    const [, root, kind] = /^([A-G][#b]?)-(major|minor)/.exec(chord) || [];
    if (!root) continue;
    let i = 0;
    while (i + 1 < song.beats.length && song.beats[i + 1] <= t + 0.05) i++;
    const c = song.chords[i],
      minor = c && c[1][0] === "m" && c[1] !== "maj7";
    strums++;
    if (c && c[0] === (FLATS[root] ?? NOTES.indexOf(root)) && minor === (kind === "minor")) right++;
  }
}

const f1 = ([hit, want, got]) => ((200 * hit) / (want + got)).toFixed(0) + "%";
console.log(`${files} recordings, ${strums} strums`);
console.log(`chords ${((100 * right) / strums).toFixed(0)}%`);
console.log(
  `strums ${f1(total.any)}, down-strokes ${f1(total.D)}, up-strokes ${f1(total.U)} (F1, within ${WITHIN * 1000} ms)`,
);
