# Local recording

Use Node 24, pnpm, Playwright Chromium and FFmpeg with libx264. From the project root run the following.

```sh
# On this Mac use the Node runtime that supports native Canvas.
NR="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node"
if [ -x "$NR/bin/node" ]; then export PATH="$NR/bin:$PATH"; fi
pnpm install --frozen-lockfile
pnpm build
pnpm exec playwright install chromium
node ops/ui/record.mjs local-run/take
cd ops/film
mkdir -p film
node overlay.cjs
# Use Python 3.12 with kokoro-onnx 0.6.1 and soundfile.
# Supply speech.onnx and voices.bin locally per the asset register.
python3 voiceover.py
FF="$(command -v ffmpeg)" python3 cut.py ../../local-run/take
```

Keep model files and raw takes outside any release. The original cut uses the two original WebM names and timings.json. For a new take, inspect chapter transitions and revise the timing in cut.py before delivery. Browser navigation speed varies. The MP4 includes hard subtitles. The SRT is a separate transcript timed by chapter.

The phase 13 recording uses the same 15 voice clips and subtitle timings, with fresh footage of the quote, funded update and reversal. The cut contains timing adjustments specific to that take. The public archive omits raw recordings and voice weights. Check each new take for navigation flashes, legible balances and redacted identifiers before using it. Check the exported MP4 with FFmpeg and run the release preflight to match chapters to subtitles.

The current edit opens with three cuts from the recorded two-session checkout, followed by the new profile and a side-by-side crop of the two recorded ranking panels. The first three cues occupy 0–10, 10–20 and 20–31 seconds. The two-panel view is an editorial comparison. Both source frames precede the comparison in the recording. From 0 to 4 seconds an editorial example shows two RM10 gifts falling 40 sen short. From 4 to 6.6 seconds B starts with RM10. A then covers RM10.41. Limits stay fixed but spending rises by 41 sen. Only the second path appears as a completed checkout on video. Reproduce both paths with node ops/judging/funding.mjs from the project root. These are simulated transactions.

For an independent take, use a scratch copy of the film scripts, set PAW_LOGO to the absolute location of web/public/paw.svg and keep the workspace build unchanged. The cold open in cut.py uses frame-checked offsets from the phase 13 clips only. Replace the clip identifiers and review the source times for any new recording. The earlier generic timing fallback cannot reproduce this cut. Run voiceover.py with the local registered assets, then check the full 4,200 frames and audio before copying either file into submission.
