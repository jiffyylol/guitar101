// Song analysis: audio samples in, beats + chords + strumming out.
// Runs inside a Web Worker (see index.html) and in Node for tests, so it touches no DOM.
function chordEngine() {
  const QUALS = {
    "": [0, 4, 7],
    m: [0, 3, 7],
    7: [0, 4, 7, 10],
    maj7: [0, 4, 7, 11],
    m7: [0, 3, 7, 10],
    sus4: [0, 5, 7],
  };
  const QNAMES = ["", "m", "7", "maj7", "m7", "sus4"];
  const COST = { "": 0, m: 0, 7: 0.075, maj7: 0.075, m7: 0.075, sus4: 0.105 };

  function makeFFT(n) {
    const cos = new Float32Array(n / 2),
      sin = new Float32Array(n / 2),
      rev = new Uint32Array(n),
      bits = Math.log2(n);
    for (let i = 0; i < n / 2; i++) {
      cos[i] = Math.cos((2 * Math.PI * i) / n);
      sin[i] = Math.sin((2 * Math.PI * i) / n);
    }
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      rev[i] = r;
    }
    const re = new Float32Array(n),
      im = new Float32Array(n),
      win = new Float32Array(n),
      mag = new Float32Array(n / 2);
    for (let i = 0; i < n; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
    return (y, start) => {
      for (let i = 0; i < n; i++) {
        const k = start + i;
        re[rev[i]] = k >= 0 && k < y.length ? y[k] * win[i] : 0;
        im[i] = 0;
      }
      for (let size = 2; size <= n; size *= 2) {
        const h = size / 2,
          step = n / size;
        for (let i = 0; i < n; i += size)
          for (let j = 0, k = 0; j < h; j++, k += step) {
            const a = i + j,
              b = a + h,
              tr = re[b] * cos[k] + im[b] * sin[k],
              ti = im[b] * cos[k] - re[b] * sin[k];
            re[b] = re[a] - tr;
            im[b] = im[a] - ti;
            re[a] += tr;
            im[a] += ti;
          }
      }
      for (let i = 0; i < n / 2; i++) mag[i] = (Math.hypot(re[i], im[i]) / n) * 4;
      return mag;
    };
  }

  // How suddenly the sound gets louder, about 86 times a second.
  function onsets(y, sr, progress) {
    const n = 1024,
      hop = 256,
      fft = makeFFT(n),
      frames = Math.floor(y.length / hop) + 1,
      bands = 30;
    const edge = [];
    for (let b = 0; b <= bands; b++) edge.push(Math.round((40 * Math.pow(9000 / 40, b / bands) * n) / sr));
    for (let b = 1; b <= bands; b++) edge[b] = Math.max(edge[b], edge[b - 1] + 1);
    const env = new Float32Array(frames),
      low = new Float32Array(frames);
    let prev = new Float32Array(bands),
      cur = new Float32Array(bands);
    for (let f = 0; f < frames; f++) {
      const m = fft(y, f * hop - n / 2);
      for (let b = 0; b < bands; b++) {
        let s = 0;
        for (let k = edge[b]; k < edge[b + 1] && k < n / 2; k++) s += m[k];
        cur[b] = Math.log(1 + 200 * s);
        const d = Math.max(0, cur[b] - prev[b]);
        if (f) {
          env[f] += d;
          if (b < 7) low[f] += d;
        }
      }
      [prev, cur] = [cur, prev];
      if (f % 2000 === 0) progress((0.25 * f) / frames);
    }
    const w = 43,
      out = new Float32Array(frames);
    let sum = 0;
    for (let i = 0; i < Math.min(w, frames); i++) sum += env[i];
    for (let i = 0; i < frames; i++) {
      if (i + w < frames) sum += env[i + w];
      if (i - w - 1 >= 0) sum -= env[i - w - 1];
      out[i] = Math.max(0, env[i] - sum / (2 * w + 1));
    }
    let sd = 0;
    for (const v of out) sd += v * v;
    sd = Math.sqrt(sd / frames) || 1;
    for (let i = 0; i < frames; i++) out[i] /= sd;
    return { env: out, low, fps: sr / hop };
  }

  function findBeats(env, fps) {
    const maxLag = Math.round(fps * 4.2),
      ac = new Float32Array(maxLag + 1),
      n = env.length;
    for (let l = 1; l <= maxLag; l++) {
      let s = 0;
      for (let i = l; i < n; i++) s += env[i] * env[i - l];
      ac[l] = s / Math.max(1, n - l);
    }
    const at = (l) => {
      const i = Math.floor(l),
        f = l - i;
      return i + 1 > maxLag ? 0 : ac[i] * (1 - f) + ac[i + 1] * f;
    };
    let best = 0,
      bpm = 100;
    for (let t = 55; t <= 200; t += 0.25) {
      const l = (60 * fps) / t,
        s =
          (at(l) + 0.6 * at(2 * l) + 0.4 * at(4 * l) + 0.25 * at(l / 2)) *
          Math.exp(-0.5 * Math.pow(Math.log2(t / 105) / 0.75, 2));
      if (s > best) {
        best = s;
        bpm = t;
      }
    }
    const per = (60 * fps) / bpm,
      score = new Float32Array(n),
      back = new Int32Array(n).fill(-1);
    const sm = new Float32Array(n);
    for (let i = 0; i < n; i++)
      sm[i] =
        env[i] +
        0.6 * ((env[i - 1] || 0) + (env[i + 1] || 0)) +
        0.2 * ((env[i - 2] || 0) + (env[i + 2] || 0));
    const lo = Math.round(per / 2),
      hi = Math.round(per * 2),
      pen = new Float32Array(hi + 1);
    for (let d = lo; d <= hi; d++) pen[d] = -100 * Math.pow(Math.log(d / per), 2);
    for (let i = 0; i < n; i++) {
      let b = 0,
        bi = -1;
      for (let d = lo; d <= hi && d <= i; d++) {
        const s = score[i - d] + pen[d];
        if (s > b) {
          b = s;
          bi = i - d;
        }
      }
      score[i] = sm[i] + b;
      back[i] = bi;
    }
    let e = n - 1;
    for (let i = Math.max(0, n - Math.round(per * 1.5)); i < n; i++) if (score[i] > score[e]) e = i;
    const beats = [];
    while (e >= 0) {
      beats.push(e / fps);
      e = back[e];
    }
    beats.reverse();
    const p = per / fps,
      dur = n / fps;
    while (beats.length && beats[0] - p > -0.02) beats.unshift(Math.max(0, beats[0] - p));
    while (beats.length && beats[beats.length - 1] + p < dur) beats.push(beats[beats.length - 1] + p);
    return beats;
  }

  // Which notes are sounding: a note spectrum with overtones explained away.
  function noteFrames(y, sr, progress) {
    const n = 8192,
      hop = 2048,
      fft = makeFFT(n),
      frames = Math.floor(y.length / hop) + 1,
      LO = 33,
      NN = 60;
    let sx = 0,
      sy = 0;
    for (let f = 0; f < frames; f += Math.max(1, Math.floor(frames / 150))) {
      const m = fft(y, f * hop - n / 2);
      for (let k = 60; k < 700; k++)
        if (m[k] > m[k - 1] && m[k] >= m[k + 1] && m[k] > 1e-4) {
          const a = Math.log(m[k - 1] + 1e-9),
            b = Math.log(m[k] + 1e-9),
            c = Math.log(m[k + 1] + 1e-9),
            p = k + (0.5 * (a - c)) / (a - 2 * b + c || 1);
          const midi = 69 + 12 * Math.log2((p * sr) / n / 440),
            d = midi - Math.round(midi);
          sx += m[k] * Math.cos(2 * Math.PI * d);
          sy += m[k] * Math.sin(2 * Math.PI * d);
        }
    }
    const tune = Math.atan2(sy, sx) / 2 / Math.PI;
    const rng = [];
    for (let i = 0; i < NN; i++) {
      const c = (440 * Math.pow(2, (LO + i + tune - 69) / 12) * n) / sr;
      rng.push([
        Math.floor(c * Math.pow(2, -0.4 / 12) + 0.5),
        Math.max(Math.floor(c * Math.pow(2, -0.4 / 12) + 0.5), Math.floor(c * Math.pow(2, 0.4 / 12) + 0.5)),
      ]);
    }
    const D = [];
    for (let i = 0; i < NN; i++) {
      const d = new Float32Array(NN);
      for (let h = 1; h <= 10; h++) {
        const j = i + Math.round(12 * Math.log2(h));
        if (j < NN) d[j] += Math.pow(0.72, h - 1);
      }
      D.push(d);
    }
    const G = D.map((a) =>
      D.map((b) => {
        let s = 0;
        for (let k = 0; k < NN; k++) s += a[k] * b[k];
        return s;
      }),
    );
    const out = [],
      energy = new Float32Array(frames),
      x = new Float32Array(NN),
      w = new Float32Array(NN);
    for (let f = 0; f < frames; f++) {
      const m = fft(y, f * hop - n / 2);
      for (let i = 0; i < NN; i++) {
        let v = 0;
        for (let k = rng[i][0]; k <= rng[i][1]; k++) if (m[k] > v) v = m[k];
        x[i] = v;
        energy[f] += v;
      }
      // Drums and noise lift whole regions, so keep only what stands out from its neighbours.
      for (let i = 0; i < NN; i++) {
        let s = 0,
          c = 0,
          q = 0;
        for (let j = Math.max(0, i - 8); j <= Math.min(NN - 1, i + 8); j++) {
          s += x[j];
          q += x[j] * x[j];
          c++;
        }
        const mu = s / c,
          sd = Math.sqrt(Math.max(0, q / c - mu * mu));
        w[i] = x[i] > mu * 0.8 ? Math.sqrt(((x[i] - mu * 0.8) * (x[i] - mu * 0.8)) / (sd + 1e-5)) : 0;
      }
      const a = new Float32Array(NN).fill(0.3),
        b = D.map((d) => {
          let s = 0;
          for (let k = 0; k < NN; k++) s += d[k] * w[k];
          return s;
        });
      for (let it = 0; it < 14; it++)
        for (let i = 0; i < NN; i++) {
          let s = 1e-6;
          const g = G[i];
          for (let j = 0; j < NN; j++) s += g[j] * a[j];
          a[i] *= b[i] / s;
        }
      out.push(a);
      if (f % 200 === 0) progress(0.3 + (0.6 * f) / frames);
    }
    return { notes: out, energy, fps: sr / hop, LO, NN, tune };
  }

  const norm = (v) => {
    let s = 0;
    for (const x of v) s += x * x;
    s = Math.sqrt(s) || 1;
    return v.map((x) => x / s);
  };

  function beatChroma(nf, beats, dur) {
    const tre = [],
      bas = [],
      en = [];
    for (let i = 0; i < beats.length; i++) {
      const t0 = beats[i],
        t1 = i + 1 < beats.length ? beats[i + 1] : Math.min(dur, t0 + 0.5);
      let a = Math.round((t0 + 0.04) * nf.fps),
        b = Math.round((t1 - 0.02) * nf.fps);
      a = Math.min(a, nf.notes.length - 1);
      b = Math.max(a + 1, Math.min(b, nf.notes.length));
      const T = Array(12).fill(0),
        B = Array(12).fill(0);
      let e = 0;
      for (let f = a; f < b; f++) {
        e += nf.energy[f];
        for (let k = 0; k < nf.NN; k++) {
          const m = nf.LO + k,
            v = nf.notes[f][k],
            pc = m % 12;
          const wt = m < 45 ? 0 : m < 52 ? (m - 45) / 7 : m < 76 ? 1 : Math.max(0, 1 - (m - 76) / 14);
          T[pc] += v * wt;
          if (m < 57) B[pc] += v * (m < 48 ? 1 : (57 - m) / 9);
        }
      }
      tre.push(norm(T.map(Math.sqrt)));
      bas.push(norm(B));
      en.push(e / (b - a));
    }
    return { tre, bas, en };
  }

  const STATES = [];
  for (let r = 0; r < 12; r++) for (const q of QNAMES) STATES.push([r, q]);
  function decode(c, stay, bonus) {
    const T = c.tre.length,
      S = STATES.length,
      loud = [...c.en].sort((a, b) => a - b)[Math.floor(T * 0.8)] || 1;
    const tpl = STATES.map(([r, q]) => {
      const v = Array(12).fill(0);
      QUALS[q].forEach((i, k) => (v[(r + i) % 12] = k === 3 ? 0.75 : 1));
      return norm(v);
    });
    const back = [];
    let prev = new Float32Array(S + 1);
    for (let t = 0; t < T; t++) {
      const em = new Float32Array(S + 1),
        cur = new Float32Array(S + 1),
        bk = new Int16Array(S + 1);
      for (let s = 0; s < S; s++) {
        const [r, q] = STATES[s];
        let d = 0;
        for (let k = 0; k < 12; k++) d += tpl[s][k] * c.tre[t][k];
        em[s] = d + 0.22 * c.bas[t][r] + 0.05 * c.bas[t][(r + 7) % 12] - COST[q] + (bonus ? bonus[s] : 0);
      }
      em[S] = c.en[t] < loud * 0.04 ? 2 : 0.35;
      let bi = 0;
      for (let s = 1; s <= S; s++) if (prev[s] > prev[bi]) bi = s;
      const jump = prev[bi] - stay(t);
      for (let s = 0; s <= S; s++) {
        if (prev[s] >= jump) {
          cur[s] = prev[s] + em[s];
          bk[s] = s;
        } else {
          cur[s] = jump + em[s];
          bk[s] = bi;
        }
      }
      back.push(bk);
      prev = cur;
    }
    let s = 0;
    for (let i = 1; i <= S; i++) if (prev[i] > prev[s]) s = i;
    const path = Array(T);
    for (let t = T - 1; t >= 0; t--) {
      path[t] = s;
      s = back[t][s];
    }
    return path.map((i) => (i === S ? null : [STATES[i][0], STATES[i][1]]));
  }
  const same = (a, b) => a === b || (a && b && a[0] === b[0] && a[1] === b[1]);

  function findBars(ch, low, fps, beats) {
    const lf = beats.map((t) => {
      let m = 0;
      const i = Math.round(t * fps);
      for (let k = i - 3; k <= i + 4; k++) m = Math.max(m, low[k] || 0);
      return m;
    });
    const mean = lf.reduce((a, b) => a + b, 0) / lf.length || 1;
    const go = (m) => {
      let best = [-1, 0];
      for (let p = 0; p < m; p++) {
        let hit = 0,
          all = 0,
          l = 0,
          c = 0;
        for (let i = 1; i < ch.length; i++) {
          if (!same(ch[i], ch[i - 1])) {
            all++;
            if (i % m === p) hit++;
          }
          if (i % m === p) {
            l += lf[i];
            c++;
          }
        }
        const s = (all ? hit / all : 0) - 1 / m + 0.12 * (l / c / mean - 1);
        if (s > best[0]) best = [s, p];
      }
      return best;
    };
    const f = go(4),
      t = go(3);
    return t[0] > f[0] + 0.12 && t[0] > 0.4 ? { meter: 3, phase: t[1] } : { meter: 4, phase: f[1] };
  }

  const MAJ = [0, 2, 4, 5, 7, 9],
    MQ = ["", "m", "m", "", "", "m"];
  function findKey(ch) {
    let best = [-1, 0, false];
    for (let k = 0; k < 12; k++) {
      let s = 0,
        I = 0,
        vi = 0;
      ch.forEach((c, i) => {
        if (!c) return;
        const d = MAJ.indexOf((c[0] - k + 12) % 12),
          mn = c[1][0] === "m" && c[1] !== "maj7";
        if (d >= 0 && (MQ[d] === "m") === mn) {
          s += 1;
          const w = i < 4 || i > ch.length - 6 ? 3 : 1;
          if (d === 0) {
            s += 0.25;
            I += w;
          }
          if (d === 5) vi += w;
        }
      });
      if (s > best[0]) best = [s, k, vi > I * 1.2];
    }
    return { major: best[1], minor: best[2] };
  }

  // Average hit strength on every eighth note of the bar.
  function strumming(env, fps, beats, meter, phase) {
    const n = meter * 2,
      hits = Array.from({ length: n }, () => []);
    const peak = (t) => {
      let m = 0;
      const i = Math.round(t * fps);
      for (let k = i - 3; k <= i + 3; k++) m = Math.max(m, env[k] || 0);
      return m;
    };
    for (let i = phase; i + meter < beats.length; i += meter)
      for (let j = 0; j < meter; j++) {
        const a = beats[i + j],
          b = beats[i + j + 1];
        hits[2 * j].push(peak(a));
        hits[2 * j + 1].push(peak((a + b) / 2));
      }
    const lv = hits.map((h) => {
        h.sort((a, b) => a - b);
        return h[Math.floor(h.length / 2)] || 0;
      }),
      top = Math.max(...lv) || 1;
    const level = lv.map((v) => v / top);
    const pattern = level.map((v, i) => (i === 0 || v > 0.36 ? (i % 2 ? "U" : "D") : ""));
    if (pattern.filter(Boolean).length < 2) pattern[meter === 4 ? 4 : 2] = "D";
    return { pattern, level };
  }

  function analyse(y, sr, progress = () => {}) {
    let pk = 0;
    for (const v of y) pk = Math.max(pk, Math.abs(v));
    if (pk < 1e-4) throw new Error("silent");
    y = y.map((v) => v / pk);
    const dur = y.length / sr,
      on = onsets(y, sr, progress),
      beats = findBeats(on.env, on.fps);
    progress(0.3);
    if (beats.length < 4) throw new Error("short");
    const nf = noteFrames(y, sr, progress),
      c = beatChroma(nf, beats, dur);
    let ch = decode(c, () => 0.5),
      bar = findBars(ch, on.low, on.fps, beats),
      key = findKey(ch);
    const bonus = STATES.map(([r, q]) => {
      const d = MAJ.indexOf((r - key.major + 12) % 12),
        mn = q === "m" || q === "m7";
      if (
        d >= 0 &&
        (MQ[d] === "m") === mn &&
        !(q === "7" && d !== 4) &&
        !(q === "maj7" && d !== 0 && d !== 3)
      )
        return 0.05;
      return key.minor && d === 2 && !mn ? 0.02 : 0;
    });
    ch = decode(
      c,
      (t) => {
        const p = (((t - bar.phase) % bar.meter) + bar.meter) % bar.meter;
        return p === 0 ? 0.3 : bar.meter === 4 && p === 2 ? 0.45 : 0.75;
      },
      bonus,
    );
    bar = findBars(ch, on.low, on.fps, beats);
    key = findKey(ch);
    const st = strumming(on.env, on.fps, beats, bar.meter, bar.phase);
    progress(1);
    return {
      dur,
      beats,
      chords: ch,
      meter: bar.meter,
      phase: bar.phase,
      key,
      strum: st.pattern,
      level: st.level,
      cents: Math.round(nf.tune * 100),
    };
  }
  return { analyse, findKey };
}
if (typeof module !== "undefined") module.exports = chordEngine;
