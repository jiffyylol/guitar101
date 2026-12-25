const test = require("node:test");
const assert = require("node:assert");
const lyricFinder = require("../lyrics.js");

const rec = (trackName, artistName, duration, synced = true, more = {}) => ({
  trackName,
  artistName,
  duration,
  instrumental: false,
  plainLyrics: "words",
  syncedLyrics: synced ? "[00:01.00] words" : null,
  ...more,
});
// A stand-in for the site that remembers what it was asked.
function site(...answers) {
  const calls = [];
  const get = async (url, options) => {
    calls.push({ query: Object.fromEntries(new URL(url).searchParams), headers: options.headers });
    const a = answers.length > 1 ? answers.shift() : answers[0];
    if (a instanceof Error) throw a;
    return Array.isArray(a) ? { ok: true, status: 200, json: async () => a } : { ok: false, status: a };
  };
  return { calls, ...lyricFinder(get) };
}

test("tidies up file names", () => {
  const { clean } = lyricFinder();
  assert.deepEqual(clean("Some_Band_-_A_Song (Official Video)"), { title: "A Song", artist: "Some Band" });
  assert.deepEqual(clean("03 - Some Band - A Song [HD]"), { title: "A Song", artist: "Some Band" });
  assert.deepEqual(clean("A_Song"), { title: "A Song", artist: "" });
  assert.deepEqual(clean("99 Songs"), { title: "99 Songs", artist: "" });
  assert.deepEqual(clean("A Song (Part 2)", "Band"), { title: "A Song (Part 2)", artist: "Band" });
});

test("puts the right name, artist and length first", async () => {
  const s = site([
    rec("A Song", "Other Band", 200),
    rec("A Song", "Band", 260),
    rec("A Song", "Band", 201, false),
    rec("A Song", "Band", 201),
  ]);
  const found = await s.search("A Song", "Band", 200);
  assert.deepEqual([found[0].artist, found[0].seconds, found[0].synced], ["Band", 201, true]);
  assert.deepEqual(s.calls[0].query, { track_name: "A Song", artist_name: "Band" });
  assert.equal(s.sure(found), found[0]);
});

test("only picks by itself when there's no doubt", async () => {
  const pick = async (list, artist = "") => {
    const s = site(list);
    return s.sure(await s.search("A Song", artist, 200));
  };
  assert.equal((await pick([rec("A Song", "Band", 200)])).artist, "Band");
  assert.equal(await pick([rec("A Song", "Band", 200), rec("A Song", "Other", 201)]), null);
  assert.equal(await pick([rec("A Song", "Band", 215)], "Band"), null);
  assert.equal(await pick([rec("A Song", "Band", 200, false)], "Band"), null);
  assert.equal(await pick([rec("A Song Again", "Band", 200)], "Band"), null);
  assert.equal(await pick([rec("A Song", "Band", null)], "Band"), null);
  assert.equal(await pick([rec("A Song", "Band", 200, true, { instrumental: true })], "Band"), null);
});

test("knows when two artist names are the same", async () => {
  const same = async (a, b) => (await site([rec("A Song", b, 200)]).search("A Song", a, 200))[0].sameArtist;
  assert.ok(await same("Band", "The Band"));
  assert.ok(await same("Band", "Band & Friends"));
  assert.ok(await same("One, Two & Three", "One, Two & Three"));
  assert.ok(!(await same("Band", "Other Band")));
  assert.ok(!(await same("Queen", "Queen Bee")));
  assert.ok(!(await same("", "Band")));
});

test("tries a wider search when the exact one finds nothing", async () => {
  const s = site([], [rec("A Song", "Band", 200)]);
  assert.equal((await s.search("Band - A Song", "", 200)).length, 1);
  assert.deepEqual(s.calls[1].query, { q: "A Song Band" });
});

test("copes with a refused header, a busy site and a broken one", async () => {
  const s = site(new TypeError("Failed to fetch"), [rec("A Song", "Band", 200)]);
  assert.equal((await s.search("A Song", "", 200)).length, 1);
  assert.equal(s.calls[1].headers, undefined);
  await assert.rejects(site(429).search("A Song", "", 0), /busy/);
  await assert.rejects(site(500).search("A Song", "", 0), /failed/);
});
