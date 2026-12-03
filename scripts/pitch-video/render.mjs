#!/usr/bin/env node
/**
 * Renders the landing pitch video (docs/DESIGN.md "Pitch video").
 *
 *   npm run dev -w @tenderpulse/web            # serves apps/web/film.html
 *   node scripts/pitch-video/render.mjs        # BASE_URL=http://localhost:5173 by default
 *
 * Needs ffmpeg and uv (`uvx edge-tts` makes the AI narration from script.json). Each segment of
 * film.html is recorded frame by frame on a virtual clock (timers via Playwright's clock, CSS
 * animations paused and stepped), so the output does not depend on machine speed. Writes
 * apps/web/public/landing/pitch.mp4 and pitch.vtt.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const out = join(root, 'apps/web/public/landing');
const work = join(root, '.e2e/pitch-video');
const base = process.env.BASE_URL ?? 'http://localhost:5173';
const FPS = 30;
const FADE = 0.4; // crossfade between segments, s
const LEAD = 0.5; // silence before each line, s
const TAIL = 0.9; // hold after each line, s
const MIN = { title: 4.5, end: 5 }; // card segments that need time to settle, s

const script = JSON.parse(readFileSync(join(here, 'script.json'), 'utf8'));
const { voice, rate } = script;
// ONLY=title,extract records just those segments (frames only), to check a change quickly.
const only = process.env.ONLY?.split(',');
const segments = only ? script.segments.filter((s) => only.includes(s.id)) : script.segments;
mkdirSync(work, { recursive: true });

const duration = (file) =>
  Number(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      file,
    ])
      .toString()
      .trim(),
  );

// 1. Narration, one clip per segment (cached by text).
for (const s of segments) {
  s.audio = join(work, `${s.id}.mp3`);
  const textFile = join(work, `${s.id}.txt`);
  const cached =
    existsSync(s.audio) && existsSync(textFile) && readFileSync(textFile, 'utf8') === s.vo;
  if (!cached) {
    execFileSync('uvx', [
      'edge-tts',
      '--voice',
      voice,
      `--rate=${rate}`,
      '--text',
      s.vo,
      '--write-media',
      s.audio,
    ]);
    writeFileSync(textFile, s.vo);
  }
  s.voice = duration(s.audio);
  s.length = Math.max(LEAD + s.voice + TAIL, MIN[s.id] ?? 0);
}

// 2. Frames, one video per segment.
const browser = await chromium.launch();
for (const s of segments) {
  s.video = join(work, `${s.id}.mp4`);
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.clock.install({ time: 0 });
  await page.goto(`${base}/film.html?seg=${s.id}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector('main');
  const ffmpeg = spawn('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'image2pipe',
    '-framerate',
    String(FPS),
    '-i',
    '-',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '18',
    '-preset',
    'medium',
    s.video,
  ]);
  const frames = Math.round(s.length * FPS);
  for (let f = 0; f < frames; f++) {
    if (f > 0) await page.clock.runFor(1000 / FPS);
    // Let React commit what the timers set (its scheduler posts messages), then step every
    // CSS animation and transition by exactly one frame.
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
        } else {
          a.currentTime = (a.currentTime ?? 0) + dt;
        }
      }
    }, 1000 / FPS);
    const png = await page.screenshot({ type: 'png' });
    if (!ffmpeg.stdin.write(png)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
  }
  ffmpeg.stdin.end();
  await new Promise((r, j) => ffmpeg.on('close', (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())));
  await page.close();
  console.log(`${s.id}: ${s.length.toFixed(2)} s`);
}
await browser.close();
if (only) process.exit(0);

// 3. Crossfade the segments, lay each line at its segment start, encode.
let start = 0;
for (const [i, s] of segments.entries()) {
  s.start = start;
  start += s.length - (i < segments.length - 1 ? FADE : 0);
}
const inputs = segments.flatMap((s) => ['-i', s.video]);
const audio = segments.flatMap((s) => ['-i', s.audio]);
const n = segments.length;
const chain = [];
let last = '[0:v]';
for (let i = 1; i < n; i++) {
  const label = i === n - 1 ? '[v]' : `[x${i}]`;
  chain.push(
    `${last}[${i}:v]xfade=transition=fade:duration=${FADE}:offset=${segments[i].start.toFixed(3)}${label}`,
  );
  last = label;
}
segments.forEach((s, i) =>
  chain.push(`[${n + i}:a]adelay=${Math.round((s.start + LEAD) * 1000)}:all=1[a${i}]`),
);
chain.push(`${segments.map((_, i) => `[a${i}]`).join('')}amix=inputs=${n}:normalize=0[a]`);
execFileSync('ffmpeg', [
  '-y',
  '-loglevel',
  'error',
  ...inputs,
  ...audio,
  '-filter_complex',
  chain.join(';'),
  '-map',
  '[v]',
  '-map',
  '[a]',
  '-c:v',
  'libx264',
  '-pix_fmt',
  'yuv420p',
  '-crf',
  '24',
  '-preset',
  'slow',
  '-movflags',
  '+faststart',
  '-c:a',
  'aac',
  '-b:a',
  '128k',
  join(out, 'pitch.mp4'),
]);

// 4. Captions: each line while it is spoken.
const ts = (t) => new Date(t * 1000).toISOString().slice(11, 23);
const cues = segments.map(
  (s, i) => `${i + 1}\n${ts(s.start + LEAD)} --> ${ts(s.start + LEAD + s.voice)}\n${s.vo}\n`,
);
writeFileSync(join(out, 'pitch.vtt'), `WEBVTT\n\n${cues.join('\n')}`);
console.log(`pitch.mp4: ${start.toFixed(1)} s`);
