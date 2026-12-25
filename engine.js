// Song analysis: audio samples in, beats + chords + strumming out.
// Runs inside a Web Worker (see index.html) and in Node for tests, so it touches no DOM.
function chordEngine() {
  const VERSION = 7; // songs analysed by an older version are analysed again when opened
  const QUALS = {
    "": [0, 4, 7],
    m: [0, 3, 7],
    7: [0, 4, 7, 10],
    maj7: [0, 4, 7, 11],
    m7: [0, 3, 7, 10],
    sus4: [0, 5, 7],
    sus2: [0, 2, 7],
    add9: [0, 4, 7, 2],
  };
  const QNAMES = Object.keys(QUALS).sort((a, b) => QUALS[a].length - QUALS[b].length);
  // Richer chords need clearer evidence than plain ones.
  const COST = { "": 0, m: 0, 7: 0.075, maj7: 0.075, m7: 0.075, sus4: 0.105, sus2: 0.12, add9: 0.15 };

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
      low = new Float32Array(frames),
      mid = new Float32Array(frames),
      high = new Float32Array(frames),
      ring = new Float32Array(frames); // how loud the strings are, whether or not they were just hit
    let prev = new Float32Array(bands),
      cur = new Float32Array(bands);
    for (let f = 0; f < frames; f++) {
      const m = fft(y, f * hop - n / 2);
      for (let k = 7; k < 43; k++) ring[f] += m[k] * m[k];
      for (let b = 0; b < bands; b++) {
        let s = 0;
        for (let k = edge[b]; k < edge[b + 1] && k < n / 2; k++) s += m[k];
        cur[b] = Math.log(1 + 200 * s);
        const d = Math.max(0, cur[b] - prev[b]);
        if (f) {
          env[f] += d;
          if (b < 7) low[f] += d;
          if (b >= 8 && b < 24) mid[f] += d;
          if (b >= 16) high[f] += d;
        }
      }
      [prev, cur] = [cur, prev];
      if (f % 2000 === 0) progress((0.25 * f) / frames);
    }
    // Subtract the local average so a loud section doesn't hide the hits in a quiet one.
    const level = (raw) => {
      const w = 43,
        out = new Float32Array(frames);
      let sum = 0,
        power = 0;
      for (let i = 0; i < Math.min(w, frames); i++) sum += raw[i];
      for (let i = 0; i < frames; i++) {
        if (i + w < frames) sum += raw[i + w];
        if (i - w - 1 >= 0) sum -= raw[i - w - 1];
        out[i] = Math.max(0, raw[i] - sum / (2 * w + 1));
        power += out[i] * out[i];
      }
      const scale = Math.sqrt(power / frames) || 1;
      return out.map((v) => v / scale);
    };
    return { env: level(env), mid: level(mid), high: level(high), low, ring, fps: sr / hop };
  }

  // A known tempo, from a tab file for example, narrows the search to within 3% of it.
  function findBeats(env, fps, known) {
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
    for (let t = known ? known * 0.97 : 55; t <= (known ? known * 1.03 : 200); t += 0.25) {
      const l = (60 * fps) / t,
        s =
          (at(l) + 0.6 * at(2 * l) + 0.4 * at(4 * l) + 0.25 * at(l / 2)) *
          (known ? 1 : Math.exp(-0.5 * Math.pow(Math.log2(t / 105) / 0.75, 2)));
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
    for (let d = lo; d <= hi; d++) pen[d] = -400 * Math.pow(Math.log(d / per), 2);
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
          const wt = m < 38 ? 0 : m < 45 ? (m - 38) / 7 : m < 76 ? 1 : Math.max(0, 1 - (m - 76) / 14);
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

  // How well the strumming repeats every m beats. 1 is a perfect repeat, 0 is none.
  function repeats(env, fps, beats, m) {
    const hits = [],
      peak = (t) => {
        let p = 0;
        for (let k = Math.round((t - 0.045) * fps); k <= Math.round((t + 0.045) * fps); k++)
          p = Math.max(p, env[k] || 0);
        return Math.min(p, 4);
      };
    for (let i = 0; i + 1 < beats.length; i++) hits.push(peak(beats[i]), peak((beats[i] + beats[i + 1]) / 2));
    // Compare like with like: on-beats with on-beats, off-beats with off-beats.
    const avg = [0, 1].map(
        (o) => hits.filter((_, i) => i % 2 === o).reduce((a, b) => a + b, 0) / (hits.length / 2),
      ),
      v = hits.map((h, i) => h - avg[i % 2]);
    let both = 0,
      all = 0;
    for (let i = 0; i + 2 * m < v.length; i++) {
      both += v[i] * v[i + 2 * m];
      all += (v[i] * v[i] + v[i + 2 * m] * v[i + 2 * m]) / 2;
    }
    return all ? both / all : 0;
  }

  // The beat of the bar where the notes change most, comparing the bar before with the bar after.
  function biggestShift(c, m) {
    const sum = (list, from, to) => {
        const v = Array(12).fill(0);
        for (let i = Math.max(0, from); i < Math.min(list.length, to); i++)
          list[i].forEach((x, k) => (v[k] += x));
        return norm(v);
      },
      apart = (list, i) => {
        const a = sum(list, i - m, i),
          b = sum(list, i, i + m);
        return 1 - a.reduce((s, x, k) => s + x * b[k], 0);
      },
      total = Array(m).fill(0);
    for (let i = m; i + m <= c.tre.length; i++) total[i % m] += apart(c.tre, i) + apart(c.bas, i);
    return total.indexOf(Math.max(...total));
  }

  function findBars(ch, on, beats, c) {
    const { low, mid, fps } = on;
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
    // Two kinds of evidence for 3 or 4 beats in a bar: where chords change, and how the strumming repeats.
    // Either one can be thin in a short song, so they are added together.
    const f = go(4),
      t = go(3),
      // A pattern can take one bar or two to come round again.
      best = (m) => Math.max(repeats(mid, fps, beats, m), repeats(mid, fps, beats, 2 * m)),
      strums = best(3) - best(4),
      three = t[0] - f[0] + strums > 0.08 && (t[0] > 0.4 || strums > 0.55);
    if (!three) return { meter: 4, phase: f[1] };
    // Too few clean chord changes to say where the bar starts, so use how much the notes themselves shift.
    return { meter: 3, phase: t[0] > 0.4 ? t[1] : biggestShift(c, 3) };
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
        if (d >= 0 && (c[1].startsWith("sus") || (MQ[d] === "m") === mn)) {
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

  // Which eighth or sixteenth notes get a strum, as a pattern of one bar or two.
  // A slot counts when most bars have a clear hit there, compared with the quiet just before it.
  function strumming(env, fps, beats, meter, phase, { oneBar = false, quick = false } = {}) {
    const bpm = 60 / ((beats[beats.length - 1] - beats[0]) / (beats.length - 1)),
      middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] || 0,
      typical = (bars, n) => Array.from({ length: n }, (_, j) => middle(bars.map((b) => b[j]))),
      measure = (u) => {
        const n = meter * u,
          bars = [];
        for (let i = phase; i + meter < beats.length; i += meter) {
          const bar = [];
          for (let j = 0; j < n; j++) {
            const b = i + Math.floor(j / u),
              gap = (beats[b + 1] - beats[b]) / u,
              t = beats[b] + (j % u) * gap,
              reach = Math.min(0.045, gap * 0.3);
            let peak = 0,
              dip = Infinity;
            for (let k = Math.round((t - reach) * fps); k <= Math.round((t + reach) * fps); k++)
              peak = Math.max(peak, env[k] || 0);
            for (let k = Math.round((t - gap * 0.6) * fps); k <= Math.round((t - gap * 0.3) * fps); k++)
              dip = Math.min(dip, env[k] || 0);
            // What the same measurement gives halfway to the neighbouring slots, where nobody strums.
            let off = 0;
            for (const m of [t - gap / 2, t + gap / 2]) {
              let p = 0;
              for (let k = Math.round((m - reach * 0.6) * fps); k <= Math.round((m + reach * 0.6) * fps); k++)
                p = Math.max(p, env[k] || 0);
              off += p / 2;
            }
            bar.push(Math.max(0, peak - (off + (dip === Infinity ? 0 : dip)) / 2));
          }
          const loud = [...bar].sort((a, b) => b - a)[Math.floor(n / 5)] || 0;
          bars.push(loud > 0.4 ? bar.map((v) => Math.min(1, v / loud)) : null); // null: a bar with nothing to hear
        }
        return bars;
      };
    const heard = (u) => typical(measure(u).filter(Boolean), meter * u);
    let sub = 2,
      level = heard(2);
    if (bpm < 105 || quick) {
      const fine = heard(4);
      if (fine.some((v, i) => i % 2 && v > 0.3)) {
        sub = 4;
        level = fine;
      }
    }
    let from = 0,
      to = Math.floor((beats.length - 1 - phase) / meter),
      clean = null;
    if (!oneBar) {
      const bars = measure(sub),
        n = meter * sub,
        // How far each bar is from what the others predict, so a longer pattern has no head start.
        miss = (part, step, others = 3) => {
          let sum = 0,
            count = 0;
          part.forEach((bar, k) => {
            const rest = part.filter((b, q) => b && q !== k && (q - k) % step === 0);
            if (!bar || rest.length < others) return;
            const guess = typical(rest, n);
            bar.forEach((v, j) => (sum += Math.abs(v - guess[j]) / n));
            count++;
          });
          return count ? sum / count : Infinity;
        },
        pattern = (part, step) =>
          Array.from({ length: step }, (_, half) =>
            typical(
              part.filter((b, k) => b && k % step === half),
              n,
            ),
          ).flat(),
        whole = miss(bars, 1);
      to = bars.length;
      // Many players alternate two bars. Keep both when that describes the song clearly better than one bar does.
      if (bars.filter(Boolean).length > 7 && miss(bars, 2) < whole * 0.85) level = pattern(bars, 2);
      else {
        let least = 0.75;
        for (let k = 0; k + 16 <= bars.length; k += 8) {
          const part = bars.slice(k, k + 16),
            r = miss(part, 2) / miss(part, 1);
          if (part.filter(Boolean).length > 7 && r < least)
            [level, least, from, to] = [pattern(part, 2), r, k, k + 16];
        }
      }
      // Drums and other instruments blur the average. If the guitar is in the clear for a few bars, often in the
      // intro, the same strums come back almost unchanged there. Trust that over the average, as long as it is
      // the same kind of playing: about as busy, and hitting the same places.
      const usual = pattern(bars, 1);
      let best = Math.min(0.06, whole * 0.4);
      for (const size of [4, 8])
        for (let k = 0; k + size <= bars.length; k += 2) {
          const part = bars.slice(k, k + size);
          if (part.includes(null)) continue;
          const one = miss(part, 1, 1),
            two = miss(part, 2, 1),
            step = two < one * 0.6 ? 2 : 1,
            found = pattern(part, step);
          if (Math.min(one, step === 2 ? two : one) >= best || !alike(found, usual)) continue;
          best = step === 2 ? two : one;
          [level, from, to, clean] = [found, k, k + size, best];
        }
    }
    // Strums and leftovers (ringing strings, singing, brushed strings) form two groups.
    // Cut at the widest gap between them instead of at a fixed level.
    const split = (v, usual) => {
      const s = [...v].sort((a, b) => a - b);
      let cut = usual,
        wide = 0.05;
      for (let i = 0; i + 1 < s.length; i++) {
        const mid = (s[i] + s[i + 1]) / 2;
        if (mid > 0.2 && mid < 0.45 && s[i + 1] - s[i] > wide) [wide, cut] = [s[i + 1] - s[i], mid];
      }
      return cut;
    };
    // The hand keeps moving, so the main counts are down-strokes and the ones between are up.
    const need = [
        split(
          level.filter((_, i) => i && i % 2 === 0),
          0.3,
        ),
        split(
          level.filter((_, i) => i % 2),
          0.26,
        ),
      ],
      pattern = level.map((v, i) => (i === 0 || v > need[i % 2] ? (i % 2 ? "U" : "D") : ""));
    if (pattern.filter(Boolean).length < 2) pattern[(meter === 4 ? 2 : 1) * sub] = "D";
    return { pattern, level, sub, from, to, clean };
  }

  // Is a pattern from a few bars the same kind of playing as the song's average bar?
  function alike(part, usual) {
    const n = usual.length,
      sum = (a) => a.reduce((x, y) => x + y, 0),
      busy = sum(part) / (part.length / n) / (sum(usual) || 1),
      a = usual.map((_, j) => sum(part.filter((_, i) => i % n === j)) / (part.length / n)),
      ma = sum(a) / n,
      mb = sum(usual) / n,
      dot = (x, mx, y, my) => sum(x.map((v, i) => (v - mx) * (y[i] - my)));
    return (
      busy > 0.7 && dot(a, ma, usual, mb) > 0.45 * Math.sqrt(dot(a, ma, a, ma) * dot(usual, mb, usual, mb))
    );
  }

  // Marks where the player stops the strings: they were ringing, then suddenly it's quiet.
  // A stop makes a small sound of its own, so without this it can pass for a strum.
  function stops(on, beats, meter, phase, { pattern, sub, from, to }) {
    const n = pattern.length,
      early = Array.from({ length: n }, () => []),
      late = Array.from({ length: n }, () => []),
      loudness = (a, b) => {
        let sum = 0,
          count = 0;
        for (let k = Math.round(a * on.fps); k <= b * on.fps; k++, count++) sum += on.ring[k] || 0;
        return 10 * Math.log10(sum / (count || 1) + 1e-9);
      };
    for (let bar = from; bar < to; bar++)
      for (let j = 0; j < meter * sub; j++) {
        const b = phase + bar * meter + Math.floor(j / sub);
        if (b + 1 >= beats.length) continue;
        const gap = (beats[b + 1] - beats[b]) / sub,
          t = beats[b] + (j % sub) * gap,
          s = ((bar - from) * meter * sub + j) % n;
        early[s].push(loudness(t + gap * 0.3, t + gap * 0.5));
        late[s].push(loudness(t + gap * 0.6, t + gap * 0.8));
      }
    const middle = (list) => list.map((s) => s.sort((a, b) => a - b)[s.length >> 1] ?? 0),
      first = middle(early),
      last = middle(late),
      usual = [...last].sort((a, b) => b - a)[n >> 2],
      rings = (j) => first[(j + n) % n] > usual - 8,
      // Strings fade by themselves too. A stop is a much bigger drop than the usual fade in this song.
      fades = pattern
        .flatMap((d, j) => (d ? [Math.max(0, first[j] - last[j]) / 0.3] : []))
        .sort((a, b) => a - b),
      fade = fades[fades.length >> 1] || 0,
      falls = (j) => {
        const quiet = Math.min(first[j], last[j]);
        return rings(j - 1) && quiet < usual - 12 && first[(j + n - 1) % n] - quiet > 10 + 2 * fade;
      },
      marks = pattern.map((d, j) => (j && falls(j) ? "X" : d));
    // The stop itself can be heard as a hit on the beat, with the quiet starting in the next slot.
    if (sub === 4)
      for (let j = 2; j < n; j += 2)
        if (marks[j] === "D" && marks[j + 1] === "X" && rings(j - 1)) [marks[j], marks[j + 1]] = ["X", ""];
    return marks;
  }

  // Slow songs with quick strumming look twice as fast as they are.
  // If chords usually last eight or more "beats", the real beat is every other one.
  function countedDouble(chords, beats) {
    const bpm = 60 / ((beats[beats.length - 1] - beats[0]) / (beats.length - 1));
    if (bpm > 172) return true;
    if (bpm < 118) return false;
    const runs = [];
    let n = 0;
    chords.forEach((c, i) => {
      n++;
      if (i + 1 === chords.length || !same(c, chords[i + 1])) {
        if (c) runs.push(n);
        n = 0;
      }
    });
    const total = runs.reduce((a, b) => a + b, 0) || 1;
    return runs.filter((r) => r >= 7).reduce((a, b) => a + b, 0) / total > 0.7;
  }

  // Are there regular hits on sixteenth notes at this tempo? If so it can't be a slow song counted double:
  // at half the speed they would be thirty-second notes, and nobody strums those.
  function quickHits(on, beats, phase) {
    const total = Array(16).fill(0),
      peak = (t) => {
        let p = 0;
        for (let k = Math.round((t - 0.035) * on.fps); k <= Math.round((t + 0.035) * on.fps); k++)
          p = Math.max(p, on.mid[k] || 0);
        return Math.min(p, 8);
      };
    for (let i = phase; i + 4 < beats.length; i += 4)
      for (let s = 0; s < 16; s++) {
        const b = i + (s >> 2);
        total[s] += peak(beats[b] + ((beats[b + 1] - beats[b]) * (s % 4)) / 4);
      }
    const beat = (total[0] + total[4] + total[8] + total[12]) / 4 || 1,
      odd = total.filter((_, s) => s % 2).sort((a, b) => b - a);
    return (odd[0] - odd[5]) / beat > 0.3;
  }

  // Bands often change chord half a beat before the bar line, which makes the bar seem to start a beat early.
  // Move it when the changes sit late in that beat and the loud beats (the snare on 2 and 4) agree.
  function pushedBar(on, nf, ch, beats, phase) {
    const bass = (from, to) => {
      const v = Array(12).fill(0);
      for (let f = Math.max(0, Math.round(from * nf.fps)); f < Math.min(nf.notes.length, to * nf.fps); f++)
        for (let k = 0; nf.LO + k < 60; k++) v[(nf.LO + k) % 12] += nf.notes[f][k];
      const s = Math.hypot(...v) || 1;
      return v.map((x) => x / s);
    };
    const move = Array(16).fill(0),
      loud = [0, 0, 0, 0];
    for (let i = phase < 3 ? phase + 4 : phase; i + 4 < beats.length; i += 4) {
      if (same(ch[i], ch[i - 1])) continue;
      for (let s = 0; s < 16; s++) {
        const b = i - 2 + (s >> 2),
          gap = beats[b + 1] - beats[b],
          t = beats[b] + (gap * (s % 4)) / 4,
          was = bass(t - 1.5 * gap, t),
          now = bass(t, t + 1.5 * gap);
        move[s] += 1 - was.reduce((sum, x, k) => sum + x * now[k], 0);
      }
    }
    beats.forEach((t, i) => {
      let p = 0;
      for (let k = Math.round((t - 0.035) * on.fps); k <= Math.round((t + 0.035) * on.fps); k++)
        p = Math.max(p, on.mid[k] || 0);
      loud[(i - phase + 4) % 4] += p;
    });
    const least = Math.min(...move),
      floor = least + 0.4 * (Math.max(...move) - least);
    let sum = 0,
      total = 0;
    move.forEach((v, s) => {
      sum += (Math.max(0, v - floor) * (s - 8)) / 4;
      total += Math.max(0, v - floor);
    });
    return total > 0 && sum / total > 0.2 && loud[1] + loud[3] < 0.9 * (loud[0] + loud[2])
      ? (phase + 1) % 4
      : phase;
  }

  // Songs that really are fast repeat their strumming every bar. If two bars in a row match, the tempo was right.
  // Above 140 the slower count is easier to follow either way.
  function barsMatch(on, beats, phase) {
    if (60 / ((beats[beats.length - 1] - beats[0]) / (beats.length - 1)) >= 140) return false;
    const { level } = strumming(on.mid, on.fps, beats, 8, phase, { oneBar: true }),
      half = level.length / 2;
    return level.slice(0, half).every((v, i) => Math.abs(v - level[i + half]) <= 0.36);
  }

  function analyse(y, sr, progress = () => {}, tempo = 0) {
    let pk = 0;
    for (const v of y) pk = Math.max(pk, Math.abs(v));
    if (pk < 1e-4) throw new Error("silent");
    y = y.map((v) => v / pk);
    const dur = y.length / sr,
      on = onsets(y, sr, progress);
    let beats = findBeats(on.env, on.fps, tempo);
    progress(0.3);
    if (beats.length < 4) throw new Error("short");
    const nf = noteFrames(y, sr, progress);
    let c = beatChroma(nf, beats, dur),
      ch = decode(c, () => 0.5),
      bar = findBars(ch, on, beats, c);
    if (
      !tempo &&
      beats.length > 24 &&
      bar.meter === 4 &&
      countedDouble(ch, beats) &&
      !barsMatch(on, beats, bar.phase) &&
      !quickHits(on, beats, bar.phase)
    ) {
      beats = beats.filter((_, i) => i % 2 === bar.phase % 2);
      c = beatChroma(nf, beats, dur);
      ch = decode(c, () => 0.5);
      bar = findBars(ch, on, beats, c);
    }
    let key = findKey(ch);
    const bonus = STATES.map(([r, q]) => {
      const d = MAJ.indexOf((r - key.major + 12) % 12),
        mn = q === "m" || q === "m7";
      if (d >= 0 && q.startsWith("sus")) return 0.05;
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
    bar = findBars(ch, on, beats, c);
    if (bar.meter === 4) {
      const early = bar.phase;
      bar.phase = pushedBar(on, nf, ch, beats, early);
      // The changes fall between two beats, so write them on the bar line.
      if (bar.phase !== early)
        for (let i = bar.phase || 4; i < ch.length; i += 4)
          if (i > 1 && same(ch[i], ch[i - 1]) && !same(ch[i - 1], ch[i - 2])) ch[i - 1] = ch[i - 2];
    }
    key = findKey(ch);
    const quick = { quick: bar.meter === 4 && quickHits(on, beats, bar.phase) },
      hear = (env) => strumming(env, on.fps, beats, bar.meter, bar.phase, quick);
    // The guitar usually stands out in the middle range. Quick up-strokes can be clearer higher up,
    // but only trust that where a few bars are clean.
    let st = hear(on.mid);
    const alt = hear(on.high);
    if (alt.clean !== null && alt.clean < (st.clean ?? 1)) st = alt;
    st.pattern = stops(on, beats, bar.meter, bar.phase, st);
    progress(1);
    return {
      dur,
      beats,
      chords: ch,
      meter: bar.meter,
      phase: bar.phase,
      key,
      strum: st.pattern,
      sub: st.sub,
      version: VERSION,
      level: st.level,
      cents: Math.round(nf.tune * 100),
    };
  }
  return { analyse, findKey, VERSION };
}
if (typeof module !== "undefined") module.exports = chordEngine;
