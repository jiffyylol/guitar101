const fs = require("fs"),
  E = require("../engine.js")(),
  T = JSON.parse(fs.readFileSync(__dirname + "/songs/truth.json"));
const mn = (q) => q == "m" || q == "m7";
let tot = {};
for (const suf of ["", ".mic"])
  for (const n in T) {
    const b = fs.readFileSync(__dirname + "/songs/" + n + suf + ".raw"),
      y = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    const t0 = Date.now(),
      r = E.analyse(y, 22050),
      t = T[n];
    let ok = 0,
      ex = 0,
      all = 0;
    const at = (x) => {
      let i = 0;
      while (i + 1 < r.beats.length && r.beats[i + 1] <= x) i++;
      return r.chords[i];
    };
    for (const [a, b, rt, q] of t.tl)
      for (let x = a + 0.05; x < b; x += 0.1) {
        all++;
        const c = at(x);
        if (c && c[0] == rt && (q == "sus4" || mn(c[1]) == mn(q))) {
          ok++;
          if (c[1] == q) ex++;
        }
      }
    const bl = 60 / t.bpm,
      off = t.tl[0][0];
    const ph = r.beats.map((x) => Math.abs((x - off) / bl - Math.round((x - off) / bl))),
      good = ph.filter((x) => x < 0.12).length / ph.length;
    const iv = (r.beats[r.beats.length - 5] - r.beats[4]) / (r.beats.length - 9);
    const d = ((Math.round((r.beats[r.phase + r.meter * 4] - off) / bl) % t.meter) + t.meter) % t.meter;
    (tot[suf] ??= []).push(ok / all);
    console.log(
      (n + suf).padEnd(12),
      "majmin",
      ((100 * ok) / all).toFixed(0),
      "exact",
      ((100 * ex) / all).toFixed(0),
      "bpm",
      (60 / iv).toFixed(1),
      "/",
      t.bpm,
      "beats ok",
      (good * 100).toFixed(0),
      "meter",
      r.meter,
      "/",
      t.meter,
      "downbeat off",
      d,
      "key",
      r.key.major,
      "/",
      t.key,
      r.key.minor ? "min" : "",
      "strum",
      r.strum.map((x) => x || ".").join(""),
      t.slots.join(""),
      Date.now() - t0 + "ms",
    );
  }
for (const s in tot) console.log("MEAN", s || "clean", tot[s].reduce((a, b) => a + b) / tot[s].length);
