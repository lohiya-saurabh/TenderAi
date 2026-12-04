#!/usr/bin/env node
/**
 * Makes the media the Remotion composition plays, from script.json:
 *   1. narration, one trimmed clip per sentence (Kokoro, scripts/kokoro_tts.py) → public/voice/
 *   2. the timeline (segment lengths and spoken lines from the narration) → src/timeline.json
 *   3. two synthesised sound effects (whoosh, pop) → public/sfx/
 *   4. each tour scene recorded from apps/web/film.html → public/clips/<id>.mp4
 *   5. captions, one cue per spoken sentence → apps/web/public/landing/pitch.vtt
 * The music (public/music/, see docs/DESIGN.md) is downloaded once by hand.
 * Needs ffmpeg, uv, the Kokoro model files and the web dev server (BASE_URL, default
 * http://localhost:5173). Scenes are recorded on a virtual clock (Playwright clock for timers, CSS animations paused and stepped one
 * frame at a time), so clips do not depend on machine speed. `ONLY=extract` records just that clip.
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.BASE_URL ?? 'http://localhost:5173';
const only = process.env.ONLY?.split(',');
const FPS = 30;
const TRANSITION = 10; // frames each pair of segments overlaps
const LEAD = 6; // frames before the narration
const TAIL = 12; // frames after it
const MIN = { hook: 140, end: 105 }; // the stamp and the end card hold a little longer
const CARDS = new Set(['hook', 'intro', 'end']);
const PLAYBACK = 1.6; // scene clips play faster than the landing tour (Pitch.tsx reads it)

const { voice, speed, segments } = JSON.parse(readFileSync(join(app, 'script.json'), 'utf8'));
for (const dir of ['public/voice', 'public/clips', 'public/sfx'])
  mkdirSync(join(app, dir), { recursive: true });

const run = (cmd, args) => execFileSync(cmd, args).toString();
const seconds = (file) =>
  Number(
    run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]),
  );

// 1–2. Narration and the timeline. Each sentence is spoken separately, trimmed of silence and
// joined with a short gap, so the pace is ours and every line's timing is known.
const GAP = 10; // frames between sentences (a breath)
const TRIM =
  'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse';
let start = 0;
const timeline = segments.map(({ id, vo }) => {
  const sentences = vo.match(/[^.?!]+[.?!]+/g).map((t) => t.trim());
  const lines = [];
  let at = LEAD;
  sentences.forEach((text, i) => {
    const [raw, clip, key] = ['raw.wav', 'wav', 'txt'].map((ext) =>
      join(app, `public/voice/${id}-${i}.${ext}`),
    );
    const stamp = `${voice} ${speed} ${text}`;
    if (![clip, key].every(existsSync) || readFileSync(key, 'utf8') !== stamp) {
      run('uv', [
        ...['run', '-q', '--no-project', '--with', 'kokoro-onnx', '--with', 'soundfile'],
        ...['python', join(app, 'scripts/kokoro_tts.py'), voice, String(speed), text, raw],
      ]);
      run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', TRIM, '-ar', '44100', clip]);
      writeFileSync(key, stamp);
    }
    const length = Math.ceil(seconds(clip) * FPS);
    lines.push({ text, from: at, to: at + length, audio: `voice/${id}-${i}.wav` });
    at += length + GAP;
  });
  const frames = Math.max(at - GAP + TAIL, MIN[id] ?? 0);
  const segment = { id, scene: !CARDS.has(id), start, frames, lead: LEAD, lines };
  start += frames - TRANSITION;
  return segment;
});
const total = start + TRANSITION;
writeFileSync(
  join(app, 'src/timeline.json'),
  `${JSON.stringify({ fps: FPS, transition: TRANSITION, playback: PLAYBACK, frames: total, segments: timeline }, null, 2)}\n`,
);

// 3. Sound effects.
const SFX = {
  whoosh:
    'anoisesrc=d=0.45:c=pink:a=0.6,highpass=f=500,lowpass=f=7000,afade=t=in:d=0.3:curve=exp,afade=t=out:st=0.3:d=0.15',
  pop: 'sine=f=740:d=0.09,afade=t=out:d=0.09:curve=exp,volume=0.5',
};
for (const [name, graph] of Object.entries(SFX))
  run('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', graph],
    ...['-ac', '2', '-ar', '44100', join(app, `public/sfx/${name}.wav`)],
  ]);

// 4. Scene clips: 1600×1000 CSS px (the 800×500 stage at 2×), captured at 1.25× for zooms.
const browser = await chromium.launch();
for (const s of timeline.filter((t) => t.scene && (!only || only.includes(t.id)))) {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 1.25,
  });
  await page.clock.install({ time: 0 });
  await page.goto(`${base}/film.html?seg=${s.id}`);
  await page.evaluate(() => document.fonts.ready);
  const ffmpeg = spawn('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-'],
    ...['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16'],
    join(app, `public/clips/${s.id}.mp4`),
  ]);
  for (let f = 0; f < Math.ceil(s.frames * PLAYBACK) + FPS; f++) {
    if (f > 0) await page.clock.runFor(1000 / FPS);
    // Let React commit what the timers set, then step every CSS animation by one frame.
    await page.evaluate(async (dt) => {
      for (let i = 0; i < 3; i++) {
        await new Promise((r) => {
          const c = new MessageChannel();
          c.port1.onmessage = () => r(null);
          c.port2.postMessage(0);
        });
      }
      for (const a of document.getAnimations()) {
        if (!a.__film) {
          a.__film = true;
          a.pause();
          a.currentTime = 0;
        } else a.currentTime = (a.currentTime ?? 0) + dt;
      }
    }, 1000 / FPS);
    const png = await page.screenshot({ type: 'png' });
    if (!ffmpeg.stdin.write(png)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
  }
  ffmpeg.stdin.end();
  await new Promise((r, j) => ffmpeg.on('close', (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())));
  await page.close();
  console.log(`clip ${s.id}`);
}
await browser.close();

// 5. Captions: each sentence while it is spoken.
const ts = (frame) => new Date((frame / FPS) * 1000).toISOString().slice(11, 23);
const cues = timeline
  .flatMap((s) => s.lines.map((l) => ({ ...l, from: s.start + l.from, to: s.start + l.to })))
  .map((l, i) => `${i + 1}\n${ts(l.from)} --> ${ts(l.to)}\n${l.text}\n`);
writeFileSync(join(app, '../web/public/landing/pitch.vtt'), `WEBVTT\n\n${cues.join('\n')}`);
console.log(`timeline: ${(total / FPS).toFixed(1)} s`);
