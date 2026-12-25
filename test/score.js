// Scores the engine on the songs from make_songs.py
const fs = require("fs"),
  engine = require("../engine.js")(),
  truth = JSON.parse(fs.readFileSync(__dirname + "/songs/truth.json"));
const isMinor = (q) => q === "m" || q === "m7",
  pct = (v) => Math.round(v * 100) + "%",
  mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

for (const [kind, suffix] of [
  ["Clean", ""],
  ["Room microphone", ".mic"],
]) {
  const rows = [];
  for (const [name, song] of Object.entries(truth)) {
    const file = fs.readFileSync(`${__dirname}/songs/${name}${suffix}.raw`),
      audio = new Float32Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)),
      r = engine.analyse(audio, 22050);

    let right = 0,
      exact = 0,
      all = 0;
    for (const [from, to, root, quality] of song.tl)
      for (let t = from + 0.05; t < to; t += 0.1) {
        let i = 0;
        while (i + 1 < r.beats.length && r.beats[i + 1] <= t) i++;
        const c = r.chords[i];
        all++;
        // sus chords are neither major nor minor, so only the root has to match
        if (c && c[0] === root && (quality.startsWith("sus") || isMinor(c[1]) === isMinor(quality))) {
          right++;
          if (c[1] === quality) exact++;
        }
      }
    const n = r.beats.length,
      bpm = (60 * (n - 9)) / (r.beats[n - 5] - r.beats[4]);

    // Compare strums on a sixteenth-note grid. A wrong tempo makes the pattern wrong too.
    const grid = (slots, sub) => new Set(slots.map((s) => (s * 4) / sub)),
      // A two-bar answer is compared with the same bar played twice.
      repeats = r.strum.length / (r.meter * r.sub),
      want = grid(
        Array.from({ length: repeats }, (_, k) =>
          song.slots.map((s) => s + k * song.meter * song.sub),
        ).flat(),
        song.sub,
      ),
      got = grid(
        r.strum.flatMap((d, i) => (d && d !== "X" ? [i] : [])),
        r.sub,
      ),
      hit = [...got].filter((s) => want.has(s)).length,
      tempoOk = Math.abs(bpm / song.bpm - 1) < 0.03;
    const strum = tempoOk ? (2 * hit) / (want.size + got.size) : 0;
    rows.push({ right: right / all, exact: exact / all, tempoOk, strum });
    console.log(
      `${(name + suffix).padEnd(12)} chords ${pct(right / all).padStart(4)}  exact ${pct(exact / all).padStart(4)}  bpm ${bpm.toFixed(0)}/${song.bpm}  strum ${pct(strum).padStart(4)}  ${r.strum.map((d) => d || ".").join("")}  want ${Array.from({ length: song.meter * song.sub }, (_, i) => (song.slots.includes(i) ? (i % 2 ? "U" : "D") : ".")).join("")}`,
    );
  }
  console.log(
    `${kind}: chords ${pct(mean(rows.map((r) => r.right)))}, exact ${pct(mean(rows.map((r) => r.exact)))}, tempo ${rows.filter((r) => r.tempoOk).length}/${rows.length}, strumming ${pct(mean(rows.map((r) => r.strum)))}\n`,
  );
}
