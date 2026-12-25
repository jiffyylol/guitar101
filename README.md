# Strum along

A web app that finds the chords in a song and plays along with you on guitar. I wanted one because the apps that do this cost money.

![Strum along showing the current chord, the next chords and scrolling lyrics](docs/screenshot.png)

## What it does

- Finds the chords, beat, key and a suggested strumming pattern from an audio file
- Works for strumming (shows the strums) or picking (shows the beat and chord shapes)
- Can also listen to a song through the microphone, or play chords you type in
- Opens Guitar Pro and MusicXML tab files (you don't need the Guitar Pro program), lines them up with the recording and follows along
- Takes the strumming from the tab when there is one, bar by bar, and shows where the rhythm guitar rests
- Counts down to every chord change
- Scrolls pasted lyrics with each chord above the words
- Picks up lyrics stored inside MP3, M4A and FLAC files, or from a `.lrc` file picked with the song
- Can look up synced lyrics on [LRCLIB](https://lrclib.net), if you turn that on
- Keeps your songs on a home screen, saved in your browser
- Shows every chord in the song on one page
- Has a capo, lower tunings, slow-down, looping, simple chords, a metronome and a tuner
- Lets you fix any chord it gets wrong: hold it down

Everything runs in the browser. Songs and recordings are never uploaded. Looking up lyrics is off until you turn it on. It sends the song's name and artist to LRCLIB, and nothing else about the song.

## Use it

https://jiffyylol.github.io/guitar101/

Songs are saved in the browser you added them with, so they don't move between devices.

## Run it yourself

There is nothing to install or build. You need Python 3 for the local server.

```
npm start
```

Then open http://localhost:8000.

## How it works

The analysis is in `engine.js`. It is plain JavaScript with no libraries and runs in a Web Worker so the page doesn't freeze.

1. **Beat.** It measures how suddenly the sound gets louder about 86 times a second. Autocorrelation gives the tempo, then dynamic programming picks the beat times.
2. **Notes.** An FFT gives the frequencies in each moment. Real notes have overtones that look like other notes, so it uses non-negative least squares to explain those away.
3. **Chords.** The notes in each beat are compared to templates for major, minor, 7, maj7, m7, sus2, sus4 and add9 chords. The Viterbi algorithm picks the most likely sequence, so one noisy beat doesn't cause a wrong chord change.
4. **Bars and key.** It picks the bar lines where chord changes and bass hits line up best, estimates the key, then finds the chords again using both.
5. **Strumming.** It averages how hard each eighth or sixteenth note is hit across every bar, listening only in the range where a guitar is loudest. If a section clearly alternates between two different bars, it keeps both. If the guitar is on its own for a few bars, those count more than the rest of the song. Where ringing strings suddenly go quiet it marks a stop.

## Accuracy

| Test songs                            | Chord (major or minor) | Exact chord type | Tempo    | Strumming |
| ------------------------------------- | ---------------------- | ---------------- | -------- | --------- |
| 15 songs used while building it       | 99%                    | 92%              | 15 of 15 | 86%       |
| Same songs, simulated room microphone | 94%                    | 86%              | 14 of 15 | 83%       |
| 46 harder songs, checked afterwards   | 92%                    | 89%              | 40 of 46 | 78%       |

Those songs were all made with a synthesizer. Real players are harder. On 82 phone recordings of real people strumming, from [Klangio's labelled dataset](https://github.com/Klangio/guitar-strumming-transcription):

| Real recordings        | Score |
| ---------------------- | ----- |
| Chord (major or minor) | 87%   |
| Strums, any direction  | 90%   |
| Down-strokes           | 87%   |
| Up-strokes             | 72%   |

These are solo guitar, so a full band will score lower. Strum scores are F1, which counts both missed and extra strums.

To run the tests:

```
npm test                      # quick check, needs only Node
python3 test/make_songs.py    # builds the test songs, see the file for what it needs
node test/score.js            # scores them
node test/score_real.js PATH  # scores real recordings, see the file for the download
```

## Known problems

- Strumming works best on songs that are mostly guitar. Drums hide the guitar, so expect mistakes with a full band.
- With two guitars it can't tell the lead from the rhythm. It mixes them together, may miss quick strums, and doesn't show which strings to pick.
- It can mark where the strings are stopped (×), but only where the guitar is clear.
- It can follow a tab but not write one. In tests on made-up full-band songs, the open-source Basic Pitch model scored about 70% on the lead guitar's notes, which isn't good enough to learn from.
- A tab for a different version of the song won't line up. In tests, 41 of 46 lined up by themselves. The Fix timing button helps with the rest.
- Songs that change speed partway drift out of time, and so do their tabs.
- Without a tab, one strumming pattern is used for the whole song, even if the verse and chorus differ, or the guitar stops. Finding those places from the sound alone didn't work in tests with a full band playing.
- Some songs are heard at half or double speed. Tap the bpm to fix it.
- Not every song has lyrics on LRCLIB or inside its file, and plain lyrics have to be synced by tapping along once.
- 6/8 songs are read as 3/4 or 4/4. A pause in the middle of a song can shift the bar lines after it.
- It can't read Spotify or YouTube links.

## Files

| File                      | What's in it                                        |
| ------------------------- | --------------------------------------------------- |
| `engine.js`               | Song analysis                                       |
| `app.js`                  | Interface, playback, lyrics, recording, saved songs |
| `tags.js`                 | Reads the title, artist and lyrics in a song file   |
| `tab.js`                  | Reads tab files and lines them up with the song     |
| `lyrics.js`               | Looks up lyrics on LRCLIB                           |
| `vendor/`                 | alphaTab and its music font                         |
| `index.html`, `style.css` | Page and styles                                     |
| `test/`                   | Quick test, test song generator and scoring         |

## AI use

The first version was written with Claude, from my idea and design feedback. The commit history shows what changed after that.

## License

Lyrics belong to their songwriters and publishers. None are included here.

MIT, except `vendor/`: [alphaTab](https://alphatab.net) draws the tabs and is under the MPL 2.0. The Bravura font is under the SIL Open Font License. alphaTab's credit in the score has to stay visible.
