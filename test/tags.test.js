const test = require("node:test");
const assert = require("node:assert");
const readTags = require("../tags.js");

const latin = (s) => [...s].map((c) => c.charCodeAt(0));
const frame = (id, body) => [...latin(id), 0, 0, body.length >> 8, body.length & 255, 0, 0, ...body];
function mp3(...frames) {
  const body = frames.flat();
  return new Uint8Array([...latin("ID3"), 3, 0, 0, 0, 0, body.length >> 7, body.length & 127, ...body])
    .buffer;
}

test("reads the title, artist and plain lyrics from an MP3", () => {
  const r = readTags(
    mp3(
      frame("TIT2", [0, ...latin("My song")]),
      frame("TPE1", [0, ...latin("My band")]),
      frame("USLT", [0, ...latin("eng"), 0, ...latin("one\ntwo")]),
    ),
  );
  assert.deepEqual(r, { title: "My song", artist: "My band", lyrics: "one\ntwo" });
});

test("prefers timed lyrics and turns them into .lrc lines", () => {
  const line = (s, ms) => [...latin(s), 0, 0, 0, ms >> 8, ms & 255];
  const timed = frame("SYLT", [0, ...latin("eng"), 2, 1, 0, ...line("one", 1500), ...line("two", 4000)]);
  const plain = frame("USLT", [0, ...latin("eng"), 0, ...latin("one\ntwo")]);
  assert.equal(readTags(mp3(plain, timed)).lyrics, "[00:01.50]one\n[00:04.00]two");
});

test("a damaged or untagged file gives nothing instead of failing", () => {
  assert.deepEqual(readTags(new Uint8Array([...latin("ID3"), 3, 0, 0, 9, 9, 9, 9, 1]).buffer), {});
  assert.deepEqual(readTags(new ArrayBuffer(0)), {});
});

test("keeps the time of each word when the file has them", () => {
  const bit = (s, ms) => [...latin(s), 0, 0, 0, ms >> 8, ms & 255];
  const timed = frame("SYLT", [
    0,
    ...latin("eng"),
    2,
    1,
    0,
    ...bit("One ", 1000),
    ...bit("two", 1500),
    ...bit("\nThree", 3000),
  ]);
  assert.equal(
    readTags(mp3(timed)).lyrics,
    "[00:01.00]<00:01.00>One <00:01.50>two\n[00:03.00]<00:03.00>Three",
  );
});
