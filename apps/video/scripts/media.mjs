#!/usr/bin/env node
/**
 * Makes the media the Remotion composition plays, from script.json:
 *   1. narration, one clip per segment (`uvx edge-tts`) → public/voice/<id>.mp3
 *   2. the timeline (segment lengths from the narration) → src/timeline.json
 *   3. each tour scene recorded from apps/web/film.html → public/clips/<id>.mp4
 *   4. captions → apps/web/public/landing/pitch.vtt
 * Needs ffmpeg, uv and the web dev server (BASE_URL, default http://localhost:5173). Scenes are
 * recorded on a virtual clock (Playwright clock for timers, CSS animations paused and stepped one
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
const TRANSITION = 15; // frames each pair of segments overlaps
const LEAD = 15; // frames before each line
const TAIL = 27; // frames after each line
const MIN = { title: 150, end: 165 }; // card segments that need time to settle
const CARDS = new Set(['title', 'intro', 'end']);

const { voice, rate, segments } = JSON.parse(readFileSync(join(app, 'script.json'), 'utf8'));
for (const dir of ['public/voice', 'public/clips']) mkdirSync(join(app, dir), { recursive: true });

const seconds = (file) =>
  Number(
    execFileSync('ffprobe', [
      ...['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
    ]).toString(),
  );

// 1–2. Narration (cached by text) and the timeline.
let start = 0;
const timeline = segments.map(({ id, vo }) => {
  const audio = join(app, `public/voice/${id}.mp3`);
  const text = join(app, `public/voice/${id}.txt`);
  if (!existsSync(audio) || !existsSync(text) || readFileSync(text, 'utf8') !== vo) {
    execFileSync('uvx', [
      'edge-tts',
      '--voice',
      voice,
      `--rate=${rate}`,
      '--text',
      vo,
      '--write-media',
      audio,
    ]);
    writeFileSync(text, vo);
  }
  const voiceFrames = Math.ceil(seconds(audio) * FPS);
  const frames = Math.max(LEAD + voiceFrames + TAIL, MIN[id] ?? 0);
  const segment = { id, vo, scene: !CARDS.has(id), start, frames, lead: LEAD, voiceFrames };
  start += frames - TRANSITION;
  return segment;
});
const total = start + TRANSITION;
writeFileSync(
  join(app, 'src/timeline.json'),
  `${JSON.stringify({ fps: FPS, transition: TRANSITION, frames: total, segments: timeline }, null, 2)}\n`,
);

// 3. Scene clips: 1600×1000 CSS px (the 800×500 stage at 2×), captured at 1.25× for zooms.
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
    ...[
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '16',
      join(app, `public/clips/${s.id}.mp4`),
    ],
  ]);
  for (let f = 0; f < s.frames + FPS; f++) {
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
  console.log(`clip ${s.id}: ${(s.frames / FPS).toFixed(1)} s`);
}
await browser.close();

// 4. Captions: each line while it is spoken.
const ts = (frame) => new Date((frame / FPS) * 1000).toISOString().slice(11, 23);
const cues = timeline.map(
  (s, i) =>
    `${i + 1}\n${ts(s.start + s.lead)} --> ${ts(s.start + s.lead + s.voiceFrames)}\n${s.vo}\n`,
);
writeFileSync(join(app, '../web/public/landing/pitch.vtt'), `WEBVTT\n\n${cues.join('\n')}`);
console.log(`timeline: ${(total / FPS).toFixed(1)} s`);
