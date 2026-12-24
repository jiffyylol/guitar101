# Strum along

A web app that finds the chords in a song and plays along with you on guitar. I wanted one because the apps that do this cost money.

![Strum along showing the current chord, the next chords and scrolling lyrics](docs/screenshot.png)

## What it does

- Finds the chords, beat, key and a suggested strumming pattern from an audio file
- Can also listen to a song through the microphone, or play chords you type in
- Counts down to every chord change
- Scrolls pasted lyrics with each chord above the words
- Keeps your songs on a home screen, saved in your browser
- Has a capo, slow-down, looping, simple chords, a metronome and a tuner
- Lets you fix any chord it gets wrong

Everything runs in the browser. Songs and recordings are never uploaded.

## Run it

There is nothing to install or build. You need Python 3 for the local server.

```
npm start
```

Then open http://localhost:8000.

## How it works

The analysis is in `engine.js`. It is plain JavaScript with no libraries and runs in a Web Worker so the page doesn't freeze.

1. **Beat.** It measures how suddenly the sound gets louder about 86 times a second. Autocorrelation gives the tempo, then dynamic programming picks the beat times.
2. **Notes.** An FFT gives the frequencies in each moment. Real notes have overtones that look like other notes, so it uses non-negative least squares to explain those away.
3. **Chords.** The notes in each beat are compared to templates for major, minor, 7, maj7, m7 and sus4 chords. The Viterbi algorithm picks the most likely sequence, so one noisy beat doesn't cause a wrong chord change.
4. **Bars and key.** It picks the bar lines where chord changes and bass hits line up best, estimates the key, then finds the chords again using both.

## Accuracy

| Test audio                | Right chord (major or minor) | Exact chord type too |
| ------------------------- | ---------------------------- | -------------------- |
| Clean                     | 97%                          | 89%                  |
| Simulated room microphone | 92%                          | 84%                  |

**These numbers come from nine songs made with a synthesizer, not real recordings.** Real songs will score lower. Testing on real recordings is the next step.

To run the tests:

```
npm test                      # quick check, needs only Node
python3 test/make_songs.py    # builds the nine songs, see the file for what it needs
node test/score.js            # scores them
```

## Known problems

- The strumming pattern is a guess from the rhythm of the whole band, and it often misses strums.
- Fast songs can be heard at half speed. There is a button to fix it.
- Lyrics have to be synced by tapping along once, unless they already have timestamps.
- It can't read Spotify or YouTube links.

## Files

| File                      | What's in it                                        |
| ------------------------- | --------------------------------------------------- |
| `engine.js`               | Song analysis                                       |
| `app.js`                  | Interface, playback, lyrics, recording, saved songs |
| `index.html`, `style.css` | Page and styles                                     |
| `test/`                   | Quick test, test song generator and scoring         |

## AI use

The first version was written with Claude, from my idea and design feedback. The commit history shows what changed after that.

## License

MIT
