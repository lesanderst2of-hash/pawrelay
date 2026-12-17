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
