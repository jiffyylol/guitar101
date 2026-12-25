// Looks up lyrics on LRCLIB (https://lrclib.net), a free lyrics database. Only used once someone turns it on.
// It sends the song's name and artist, never the recording. Leave this file out and the feature disappears.
function lyricFinder(get = (...a) => fetch(...a)) {
  const API = "https://lrclib.net/api/search?",
    ME = "Strum along (https://github.com/jiffyylol/guitar101)";

  // "Some_Band_-_A_Song (Official Video)" becomes { artist: "Some Band", title: "A Song" }.
  function clean(title, artist = "") {
    let t = title
      .replace(/_/g, " ")
      .replace(
        /[([][^)\]]*(official|video|audio|lyrics?|remaster|visuali[sz]er|hd|hq|\d+ ?kbps)[^)\]]*[)\]]/gi,
        " ",
      )
      .replace(/^\s*(\d{1,2}([.)]|\s+-)|0\d)\s+(?=\S)/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!artist) {
      const at = t.indexOf(" - ");
      if (at > 0) [artist, t] = [t.slice(0, at).trim(), t.slice(at + 3).trim()];
    }
    return { title: t || title, artist: artist.trim() };
  }
  const plain = (s) =>
    (s || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\b(feat|ft|featuring)\b.*$/, "")
      .replace(/[([].*?[)\]]/g, " ")
      .replace(/&/g, " and ")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();

  // "The Band" and "Band & Friends" are both by Band. "Other Band" isn't.
  function sameBy(a, b) {
    const names = (s) => {
      const name = (x) => plain(x).replace(/^the /, "");
      return [name(s), name((s || "").split(/,|;|\/|&|\sx\s|\sand\s|\sfeat|\sft/i)[0])];
    };
    return names(a).some((x) => x && names(b).includes(x));
  }

  async function ask(params) {
    const url = API + new URLSearchParams(params),
      signal = () => AbortSignal.timeout(9000);
    let r;
    try {
      r = await get(url, { headers: { "Lrclib-Client": ME }, signal: signal() });
    } catch (e) {
      if (e.name === "TimeoutError") throw e;
      r = await get(url, { signal: signal() }); // some browsers refuse the extra header
    }
    if (r.status === 429) throw new Error("busy");
    if (!r.ok) throw new Error("failed");
    return r.json();
  }

  // Best matches first. `seconds` is how long the recording is, or 0 if that says nothing.
  function rank(list, { title, artist }, seconds) {
    const want = plain(title),
      seen = new Set();
    return list
      .filter((x) => !x.instrumental && (x.syncedLyrics || x.plainLyrics))
      .map((x) => {
        const name = plain(x.trackName || x.name),
          off = seconds && x.duration ? Math.abs(x.duration - seconds) : null,
          sameName = name === want,
          sameArtist = sameBy(artist, x.artistName);
        return {
          name: x.trackName || x.name || "",
          artist: x.artistName || "",
          seconds: x.duration || 0,
          synced: !!x.syncedLyrics,
          text: x.syncedLyrics || x.plainLyrics,
          sameName,
          sameArtist,
          off,
          score:
            (sameName ? 4 : name.includes(want) || want.includes(name) ? 1 : 0) +
            (sameArtist ? 4 : 0) +
            (x.syncedLyrics ? 2 : 0) +
            (off === null ? 0 : off <= 3 ? 4 : off <= 10 ? 1 : -2),
        };
      })
      .sort((a, b) => b.score - a.score || (a.off ?? 99) - (b.off ?? 99))
      .filter((x) => {
        const key = [plain(x.name), plain(x.artist), Math.round(x.seconds / 3), x.synced].join();
        return !seen.has(key) && seen.add(key);
      });
  }

  // Everything that might be the song.
  async function search(text, artist, seconds) {
    const song = clean(text, artist);
    let list = song.artist ? await ask({ track_name: song.title, artist_name: song.artist }) : [];
    if (!list.length) list = await ask({ q: [song.title, song.artist].filter(Boolean).join(" ") });
    return rank(list, song, seconds).slice(0, 8);
  }

  // The one to use without asking, or null. Timed, the same name and length, and no doubt about who it's by.
  function sure(found) {
    const good = found.filter((x) => x.synced && x.sameName && x.off !== null && x.off <= 3),
      known = good.filter((x) => x.sameArtist);
    if (known.length) return known[0];
    return new Set(good.map((x) => plain(x.artist))).size === 1 ? good[0] : null;
  }

  return { clean, search, sure };
}
if (typeof module !== "undefined") module.exports = lyricFinder;
