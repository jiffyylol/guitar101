// Reads the title, artist and any lyrics stored inside a song file (MP3, M4A/MP4 or FLAC).
// Timed lyrics come back as .lrc text, "[00:12.50] words", so the app can line them up by itself.
// If the file times each word, those times come along as "<00:12.50>word".
function readTags(buffer) {
  const bytes = new Uint8Array(buffer),
    view = new DataView(buffer),
    found = {};
  const ascii = (at, n) => String.fromCharCode(...bytes.subarray(at, at + n));
  const stamp = (ms) => {
    const s = ms / 1000;
    return `[${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(2).padStart(5, "0")}]`;
  };
  const isTimed = (text) => /^\s*\[\d+:\d+/m.test(text);
  // Timed lyrics beat plain ones, whichever order they come in.
  const keep = (text) => {
    text = text.replace(/\r\n?/g, "\n").trim();
    if (text && (!found.lyrics || (isTimed(text) && !isTimed(found.lyrics)))) found.lyrics = text;
  };

  function id3() {
    const version = bytes[3],
      synchsafe = (d, at) => (d[at] << 21) | (d[at + 1] << 14) | (d[at + 2] << 7) | d[at + 3],
      plain = (d, at) => ((d[at] << 24) | (d[at + 1] << 16) | (d[at + 2] << 8) | d[at + 3]) >>> 0,
      undo = (d) => d.filter((v, i) => !(v === 0 && i && d[i - 1] === 0xff));
    let tag = bytes.subarray(10, 10 + synchsafe(bytes, 6)),
      at = 0;
    if (bytes[5] & 0x80 && version < 4) tag = undo(tag);
    if (bytes[5] & 0x40) at = version === 4 ? synchsafe(tag, 0) : plain(tag, 0) + 4;
    const short = version === 2,
      head = short ? 6 : 10;

    // Text in the frame's encoding, up to its terminator. Returns [text, where the next field starts].
    const text = (d, from, enc) => {
      const wide = enc === 1 || enc === 2;
      let end = from;
      if (wide) while (end + 1 < d.length && (d[end] || d[end + 1])) end += 2;
      else while (end < d.length && d[end]) end++;
      let name = ["windows-1252", "utf-16le", "utf-16be", "utf-8"][enc] || "utf-8";
      if (enc === 1 && d[from] === 0xfe && d[from + 1] === 0xff) name = "utf-16be";
      return [new TextDecoder(name).decode(d.subarray(from, end)), end + (wide ? 2 : 1)];
    };

    while (at + head < tag.length && tag[at]) {
      const id = String.fromCharCode(...tag.subarray(at, at + (short ? 3 : 4)));
      const size = short
        ? (tag[at + 3] << 16) | (tag[at + 4] << 8) | tag[at + 5]
        : version === 4
          ? synchsafe(tag, at + 4)
          : plain(tag, at + 4);
      if (!size || at + head + size > tag.length) break;
      let d = tag.subarray(at + head, at + head + size);
      if (version === 4) {
        const flags = tag[at + 9];
        if (flags & 1) d = d.subarray(4);
        if (flags & 2) d = undo(d);
      }
      at += head + size;
      const enc = d[0];
      if (id === "TIT2" || id === "TT2") found.title = text(d, 1, enc)[0].trim();
      if (id === "TPE1" || id === "TP1") found.artist = text(d, 1, enc)[0].trim();
      if (id === "USLT" || id === "ULT") keep(text(d, text(d, 4, enc)[1], enc)[0]);
      if (id === "TXXX" || id === "TXX") {
        const [name, next] = text(d, 1, enc);
        if (/^(un)?(synced)?lyrics$/i.test(name)) keep(text(d, next, enc)[0]);
      }
      // SYLT holds one entry per line or per syllable. Times must be in milliseconds (format 2).
      if ((id === "SYLT" || id === "SLT") && d[4] === 2) {
        const parts = [];
        let p = text(d, 6, enc)[1];
        while (p < d.length) {
          const [words, next] = text(d, p, enc);
          if (next + 4 > d.length) break;
          parts.push([words, plain(d, next)]);
          p = next + 4;
        }
        const syllables = parts.some(([w], i) => i && /^[\r\n]/.test(w));
        let out = "";
        parts.forEach(([w, ms], i) => {
          const clean = w.replace(/[\r\n]+/g, "");
          const at = syllables ? stamp(ms).replace("[", "<").replace("]", ">") : "";
          out += (!syllables || !i || /^[\r\n]/.test(w) ? "\n" + stamp(ms) : "") + at + clean;
        });
        keep(out);
      }
    }
  }

  function mp4(from, to) {
    for (let at = from; at + 8 <= to;) {
      let size = view.getUint32(at),
        head = 8;
      const type = ascii(at + 4, 4);
      if (size === 1 && at + 16 <= to) {
        size = Number(view.getBigUint64(at + 8));
        head = 16;
      }
      if (size === 0) size = to - at;
      if (size < head || at + size > to) return;
      const start = at + head,
        end = at + size;
      if (["moov", "udta", "ilst"].includes(type)) mp4(start, end);
      else if (type === "meta") mp4(ascii(start + 4, 4) === "hdlr" ? start : start + 4, end);
      else if (["\xa9lyr", "\xa9nam", "\xa9ART"].includes(type) && ascii(start + 4, 4) === "data") {
        const value = new TextDecoder().decode(bytes.subarray(start + 16, end));
        if (type === "\xa9lyr") keep(value);
        else found[type === "\xa9nam" ? "title" : "artist"] = value.trim();
      }
      at = end;
    }
  }

  function flac() {
    for (let at = 4, last = false; !last && at + 4 < bytes.length;) {
      last = bytes[at] > 127;
      const type = bytes[at] & 127,
        size = (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3];
      let p = at + 4;
      at = p + size;
      if (type !== 4) continue;
      const next = () => {
        const n = view.getUint32(p, true);
        p += 4 + n;
        return new TextDecoder().decode(bytes.subarray(p - n, p));
      };
      next();
      const count = view.getUint32(p, true);
      p += 4;
      for (let i = 0; i < count && p < at; i++) {
        const [, key, value] = /^([^=]*)=([^]*)$/.exec(next()) || [];
        if (/^title$/i.test(key)) found.title = value.trim();
        if (/^artist$/i.test(key)) found.artist ??= value.trim();
        if (/^(un)?(synced)?lyrics$/i.test(key)) keep(value);
      }
    }
  }

  // A broken tag should never stop a song from opening.
  try {
    if (ascii(0, 3) === "ID3") id3();
    else if (ascii(0, 4) === "fLaC") flac();
    else if (ascii(4, 4) === "ftyp") mp4(0, bytes.length);
  } catch {}
  return found;
}
if (typeof module !== "undefined") module.exports = readTags;
