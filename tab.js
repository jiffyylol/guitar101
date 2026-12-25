// Reads Guitar Pro and MusicXML files with alphaTab and works out which moment of the song each note belongs to.
// Nothing here touches the page, so it can be tested in Node.
function tabReader(alphaTab) {
  const QUARTER = 960; // alphaTab counts time in 960ths of a quarter note

  function read(bytes) {
    const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, null);
    // Some files only ask for standard notation. This app always shows the tab.
    for (const t of score.tracks)
      for (const s of t.staves) if (!s.isPercussion && s.tuning.length) s.showTablature = true;
    return score;
  }

  // Instruments with strings, as [index, name], the most useful first: guitars, then basses, then the rest.
  // Guitar Pro gives strings to pianos and singers too, and some tracks have no notes at all.
  function players(score) {
    const list = score.tracks
        .filter((t) => t.staves.some((s) => !s.isPercussion && s.tuning.length))
        .map((t) => {
          const p = t.playbackInfo.program,
            notes = t.staves.flatMap((s) => s.bars.flatMap((b) => b.voices.flatMap((v) => v.beats))),
            played = notes.filter((b) => b.notes.length),
            kind = p >= 24 && p <= 31 ? "Guitar" : p >= 32 && p <= 39 ? "Bass" : "";
          return {
            index: t.index,
            name: t.name.trim() || kind || `Track ${t.index + 1}`,
            rank: !played.length ? 3 : kind === "Guitar" ? 0 : kind === "Bass" ? 1 : 2,
            chords: played.filter((b) => b.notes.length > 2).length / (played.length || 1),
          };
        }),
      seen = {};
    for (const t of list) seen[t.name] = (seen[t.name] || 0) + 1;
    const count = {};
    return list
      .map((t) => ({
        ...t,
        name: seen[t.name] > 1 ? `${t.name} ${(count[t.name] = (count[t.name] || 0) + 1)}` : t.name,
      }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index);
  }

  // The bars in the order they are played, with repeats written out. Times are in quarter notes.
  function playOrder(score) {
    const file = new alphaTab.midi.MidiFile(),
      maker = new alphaTab.midi.MidiFileGenerator(
        score,
        null,
        new alphaTab.midi.AlphaSynthMidiFileHandler(file, true),
      );
    maker.generate();
    return maker.tickLookup.masterBars.map((m) => ({
      bar: m.masterBar.index,
      from: m.start / QUARTER,
      to: m.end / QUARTER,
      base: m.masterBar.start / QUARTER,
      when: m.masterBar.tripletFeel ? starts(m) : new Map(),
    }));
  }

  // Where each beat really starts within its bar. Differs from the page when the tab is swung.
  function starts(m) {
    const out = new Map();
    for (let b = m.firstBeat; b; b = b.nextBeat)
      for (const h of b.highlightedBeats) if (!out.has(h.beat)) out.set(h.beat, h.playbackStart / QUARTER);
    return out;
  }
  // A bar marked % repeats the one (or two) before it. Gives the bar that is really played.
  const source = (bars, i) => {
    for (let k = 0; bars[i]?.simileMark && i > 0 && k < 999; k++) i -= bars[i].simileMark === 1 ? 1 : 2;
    return Math.max(0, i);
  };
  // Every beat of one instrument in the order it is played: where it starts, how long it lasts and its notes.
  function beats(score, track, order = playOrder(score)) {
    const out = [];
    for (const { bar, from, to, base, when } of order) {
      const before = out.length;
      for (const staff of score.tracks[track].staves) {
        const src = source(staff.bars, bar),
          shift = src === bar ? base : score.masterBars[src].start / QUARTER;
        (staff.bars[src]?.voices || []).forEach((voice, v) => {
          if (voice.isEmpty) return;
          for (const b of voice.beats) {
            const at =
              from + ((b.graceType === 0 ? when.get(b) : null) ?? b.absolutePlaybackStart / QUARTER - shift);
            if (at >= to - 0.001) continue;
            out.push({
              at,
              long: b.playbackDuration / QUARTER,
              beat: src === bar ? b : null,
              part: (at - from) / (to - from), // how far into the bar
              bar,
              main: v === 0,
              notes: staff.isPercussion
                ? []
                : b.notes
                    .filter((n) => !n.isTieDestination)
                    .map((n) => ({ midi: n.realValue, muted: n.isDead, long: ring(n) })),
            });
          }
        });
      }
      // A blank bar still needs somewhere for the marker to be.
      if (!out.slice(before).some((b) => b.main))
        out.push({ at: from, long: to - from, beat: null, bar, main: true, notes: [] });
    }
    return out.sort((a, b) => a.at - b.at);
  }
  // How long a note sounds, counting the notes tied on to it.
  function ring(n) {
    let long = n.beat.playbackDuration;
    for (let t = n.tieDestination, k = 0; t && k < 16; t = t.tieDestination, k++)
      long += t.beat.playbackDuration;
    return long / QUARTER;
  }

  // Which of the 12 notes sound in each quarter note, over all the instruments.
  function colours(score, order) {
    const total = Math.ceil(order[order.length - 1].to),
      out = Array.from({ length: total }, () => Array(12).fill(0));
    for (const t of score.tracks)
      for (const b of beats(score, t.index, order))
        for (const n of b.notes) {
          if (n.muted) continue;
          for (let q = Math.max(0, Math.floor(b.at)); q < b.at + n.long && q < total; q++)
            out[q][((n.midi % 12) + 12) % 12] += Math.min(q + 1, b.at + n.long) - Math.max(q, b.at);
        }
    return out;
  }

  const THIRD = { m: 3, m7: 3, sus4: 5, sus2: 2 },
    unit = (v) => {
      const s = Math.hypot(...v);
      return s ? v.map((x) => x / s) : null;
    };
  // Slides the tab along the song until its notes agree best with the chords that were heard.
  // Gives the song beat where the tab starts, and how many song beats one quarter note takes.
  function lineUp(score, song) {
    const order = playOrder(score),
      tab = colours(score, order),
      n = song.beats.length,
      bpm = (60 * (n - 1)) / (song.beats[n - 1] - song.beats[0]),
      off = (by) => Math.abs(Math.log2((score.tempo * by) / bpm)),
      // Normally one song beat per quarter note. The app can mishear a song as twice, half or two thirds as fast.
      speeds = [1, 2, 0.5, 2 / 3, 4 / 3, 1.5, 0.75].sort((a, b) => off(a) - off(b)),
      heard = song.chords.map((c) => {
        if (!c) return null;
        const v = Array(12).fill(0);
        v[c[0]] = 1;
        v[(c[0] + (THIRD[c[1]] ?? 4)) % 12] = 0.8;
        v[(c[0] + 7) % 12] = 0.8;
        return unit(v);
      }),
      first = Math.max(
        0,
        heard.findIndex((c) => c),
      );
    let best = { score: -Infinity, at: first, by: speeds[0], up: 0, fit: 0 };
    const tries = speeds
      .filter((s, i) => !i || s === 1 || off(s) < 0.2) // files often have no tempo, or the wrong one
      .flatMap((by) =>
        (by % 0.5 ? [0, 1 / 3, 2 / 3] : by % 1 && by !== 0.5 ? [0, 0.5] : [0]).map((part) => [by, part]),
      );
    for (const [by, part] of tries) {
      const long = Math.ceil(tab.length * by + part),
        // The tab's notes for each song beat, at five tunings in case the band tuned down.
        slots = Array.from({ length: long }, (_, i) => {
          const sum = Array(12).fill(0),
            from = Math.max(0, (i - part) / by),
            to = (i + 1 - part) / by;
          for (let q = Math.floor(from); q < to; q++) {
            const share = Math.min(q + 1, to) - Math.max(q, from);
            tab[q]?.forEach((x, k) => (sum[k] += x * share));
          }
          return unit(sum);
        });
      for (const up of [0, -1, 1, -2, 2]) {
        const moved = up ? slots.map((v) => v && v.map((_, k) => v[(k - up + 24) % 12])) : slots;
        for (let at = -Math.min(64, long >> 1); at < n - 8; at++) {
          let sum = 0,
            both = 0;
          for (let i = Math.max(0, at); i < Math.min(n, at + long); i++) {
            const a = heard[i],
              b = moved[i - at];
            if (!a !== !b) sum -= 0.15;
            if (!a || !b) continue;
            let dot = 0;
            for (let k = 0; k < 12; k++) dot += a[k] * b[k];
            sum += dot - 0.55; // about what unrelated chords in one key score
            both++;
          }
          const onBar = (((at - song.phase) % song.meter) + song.meter) % song.meter === 0,
            s = sum + (onBar ? 0.02 * both : 0) - 0.01 * Math.abs(at - first) - (up ? 0.03 * both : 0);
          if (both < Math.min(8, song.chords.filter((c) => c).length, slots.filter((v) => v).length))
            continue;
          if (s > best.score) best = { score: s, at: at + part, by, up, fit: both ? sum / both + 0.55 : 0 };
        }
      }
    }
    // Nothing really matches, so start at the first chord and leave the rest to Fix timing.
    if (!(best.fit >= 0.6))
      best = {
        at: first,
        by: [1, 2, 0.5].sort((a, b) => off(a) - off(b))[0],
        up: 0,
        fit: Math.min(best.fit, 0.5),
      };
    return { at: best.at, by: best.by, up: best.up, fit: best.fit };
  }

  // Turns a place in the song, counted in beats, into seconds. Works past both ends too.
  function secondsAt(beatTimes, x) {
    const last = beatTimes.length - 1,
      gap = (beatTimes[last] - beatTimes[0]) / last;
    if (x <= 0) return beatTimes[0] + x * gap;
    if (x >= last) return beatTimes[last] + (x - last) * gap;
    const i = Math.floor(x);
    return beatTimes[i] + (beatTimes[i + 1] - beatTimes[i]) * (x - i);
  }
  function beatAtSeconds(beatTimes, t) {
    const last = beatTimes.length - 1,
      gap = (beatTimes[last] - beatTimes[0]) / last;
    if (t <= beatTimes[0]) return (t - beatTimes[0]) / gap;
    if (t >= beatTimes[last]) return last + (t - beatTimes[last]) / gap;
    const i = beatTimes.findIndex((b) => b > t) - 1;
    return i + (t - beatTimes[i]) / (beatTimes[i + 1] - beatTimes[i]);
  }

  return { read, players, playOrder, beats, lineUp, secondsAt, beatAtSeconds };
}
if (typeof module !== "undefined") module.exports = tabReader;
