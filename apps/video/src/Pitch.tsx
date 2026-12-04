import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { LogoMark } from '@/components/layout/Logo.js';
import { Badge } from '@/components/common/Badge.js';
import { FEATURES } from '@/components/landing/FeatureShowcase.js';
import timeline from './timeline.json';
import script from '../script.json';

/**
 * The pitch video: a hook on ink, the intro, the seven landing tour scenes (recorded clips of the
 * coded workspace, example data, played at `timeline.playback`) and an end card. Text lands on the
 * narration's sentence timings (src/timeline.json, made by scripts/media.mjs).
 */
type Segment = (typeof timeline.segments)[number];
type Line = Segment['lines'][number];

/** Where the camera moves in on each scene, in landing-tour seconds (stage fractions). */
const FOCUS: Record<string, { at: number; x: number; y: number; zoom: number }> = {
  extract: { at: 4.4, x: 0.06, y: 0.62, zoom: 1.45 },
  review: { at: 4.6, x: 0.75, y: 0.6, zoom: 1.4 },
  conflicts: { at: 1.4, x: 0.5, y: 0.36, zoom: 1.3 },
  decision: { at: 4.4, x: 0.95, y: 0.5, zoom: 1.25 },
  corrigendum: { at: 2.9, x: 0.68, y: 0.55, zoom: 1.25 },
  evidence: { at: 3.0, x: 0.95, y: 0.5, zoom: 1.2 },
  chat: { at: 4.4, x: 0.8, y: 0.45, zoom: 1.4 },
};

const BOUNCY = { damping: 11, stiffness: 170, mass: 0.6 };

const useSpring = (delay = 0, config: Partial<typeof BOUNCY> = BOUNCY) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config });
};

/** A short pop under text as it lands. */
const Pop: React.FC<{ at: number }> = ({ at }) => (
  <Sequence from={at} durationInFrames={6}>
    <Audio src={staticFile('sfx/pop.wav')} volume={0.35} />
  </Sequence>
);

/** Lands with a little overshoot: scales down into place and fades in. */
const Slam: React.FC<{ at: number; className?: string; children: React.ReactNode }> = ({
  at,
  className,
  children,
}) => {
  const p = useSpring(at);
  return (
    <div
      className={className}
      style={{
        opacity: Math.min(1, p * 1.5),
        transform: `translateY(${(1 - p) * 40}px) scale(${1.25 - 0.25 * p})`,
      }}
    >
      {children}
    </div>
  );
};

/** Words that pop in one after another. */
const Words: React.FC<{ text: string; at: number; step?: number }> = ({ text, at, step = 2 }) => (
  <>
    {text.split(' ').map((word, i) => (
      <Slam key={`${word}-${i}`} at={at + i * step} className="inline-block">
        {word}&nbsp;
      </Slam>
    ))}
  </>
);

/** The highlighter stroke, swept left to right. */
const Marked: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const frame = useCurrentFrame();
  const sweep = interpolate(frame - at, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return (
    <span className="relative inline-block">
      <span
        className="absolute inset-x-[-0.06em] bottom-[0.08em] top-[0.42em] origin-left rounded-sm bg-marker/60"
        style={{ transform: `scaleX(${sweep})` }}
      />
      <span className="relative">{children}</span>
    </span>
  );
};

const Brand: React.FC<{ big?: boolean }> = ({ big = true }) => (
  <span className="flex items-center gap-4">
    <LogoMark className={big ? 'h-24 w-24' : 'h-8 w-8'} />
    <span className={`font-display text-foreground ${big ? 'text-8xl' : 'text-2xl'}`}>
      TenderPulse
    </span>
  </span>
);

/** Hook on ink: pages fan out, then the three lines land; the last one gets a rejection stamp. */
const Hook: React.FC<{ lines: Line[] }> = ({ lines }) => {
  const frame = useCurrentFrame();
  const fan = useSpring(0, { damping: 14, stiffness: 90 });
  const [pages, missed, out] = lines;
  const stamp = useSpring((out?.from ?? 0) + 14, { damping: 9, stiffness: 220, mass: 0.6 });
  const dim = (next?: Line) => (next && frame >= next.from ? 'text-muted-foreground' : '');
  return (
    <AbsoluteFill className="dark items-center justify-center bg-background text-foreground">
      {Array.from({ length: 9 }, (_, i) => (
        <div
          key={i}
          className="absolute h-[340px] w-[250px] rounded-lg border border-border bg-card"
          style={{
            opacity: 0.55 * fan,
            transform: `translate(${(i - 4) * 150 * fan}px, ${Math.abs(i - 4) * 26 * fan}px) rotate(${(i - 4) * 7 * fan}deg)`,
          }}
        >
          <div className="space-y-3 p-6">
            {Array.from({ length: 7 }, (_, j) => (
              <div
                key={j}
                className={`h-2 rounded-full ${i === 6 && j === 3 ? 'bg-marker/70' : 'bg-muted'}`}
                style={{ width: `${60 + ((i * 7 + j * 13) % 35)}%` }}
              />
            ))}
          </div>
        </div>
      ))}
      <div className="relative space-y-4 text-center font-display text-8xl leading-tight">
        {pages && (
          <Slam at={pages.from} className={dim(missed)}>
            {pages.text}
          </Slam>
        )}
        {missed && (
          <Slam at={missed.from} className={dim(out)}>
            {missed.text}
          </Slam>
        )}
        {out && (
          <Slam at={out.from}>
            And your bid is <em className="italic text-destructive">out.</em>
          </Slam>
        )}
      </div>
      {out && (
        <div
          className="absolute bottom-40 right-56 rounded-xl border-4 border-destructive px-8 py-3 font-display text-5xl text-destructive"
          style={{
            opacity: stamp,
            transform: `rotate(-9deg) scale(${2.2 - 1.2 * stamp})`,
          }}
        >
          Bid rejected
        </div>
      )}
      {lines.map((l) => (
        <Pop key={l.from} at={l.from} />
      ))}
      {out && <Pop at={out.from + 14} />}
    </AbsoluteFill>
  );
};

const Intro: React.FC<{ lines: Line[] }> = ({ lines }) => {
  const [meet, catchLine] = lines;
  const logo = useSpring(meet?.from ?? 0);
  const at = catchLine?.from ?? 30;
  return (
    <AbsoluteFill className="items-center justify-center gap-16 bg-background">
      <div style={{ opacity: logo, transform: `scale(${0.6 + 0.4 * logo})` }}>
        <Brand />
      </div>
      <h1 className="m-0 max-w-6xl text-center font-display text-8xl font-normal leading-tight text-foreground">
        <Words text="Catch every" at={at} />
        <Slam at={at + 4} className="inline-block">
          <Marked at={at + 10}>
            <em className="font-normal italic">disqualifying</em>
          </Marked>
          &nbsp;
        </Slam>
        <br />
        <Words text="clause before you submit." at={at + 8} />
      </h1>
      {lines.map((l) => (
        <Pop key={l.from} at={l.from} />
      ))}
    </AbsoluteFill>
  );
};

const End: React.FC<{ lines: Line[] }> = ({ lines }) => {
  const frame = useCurrentFrame();
  const startFree = lines[1]?.from ?? 30;
  const button = useSpring(startFree);
  const pulse = 1 + 0.03 * Math.sin(Math.max(0, frame - startFree - 20) / 5);
  return (
    <AbsoluteFill className="items-center justify-center gap-16 bg-background">
      <Slam at={0}>
        <Brand />
      </Slam>
      <p className="m-0 text-center font-display text-6xl text-muted-foreground">
        <Words text="Catch every disqualifying clause before you submit." at={6} step={1} />
      </p>
      <span
        className="rounded-xl bg-primary px-14 py-6 text-4xl font-semibold text-primary-foreground shadow-page"
        style={{ opacity: button, transform: `scale(${(0.7 + 0.3 * button) * pulse})` }}
      >
        Start free
      </span>
      <Pop at={startFree} />
    </AbsoluteFill>
  );
};

/** One tour scene: its title and the spoken line on the left, the workspace on the right. */
const Shot: React.FC<{ id: string; lines: Line[] }> = ({ id, lines }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const index = FEATURES.findIndex((f) => f.id === id);
  const feature = FEATURES[index]!;
  const focus = FOCUS[id];
  const push = interpolate(frame, [0, durationInFrames], [1, 1.05]);
  const move = focus
    ? spring({
        frame: frame - (focus.at / timeline.playback) * fps,
        fps,
        config: { damping: 18, stiffness: 120 },
      })
    : 0;
  const zoom = push * (1 + ((focus?.zoom ?? 1) - 1) * move);
  const whip = useSpring(0, { damping: 15, stiffness: 140 });

  return (
    <AbsoluteFill className="bg-background">
      <div className="grid h-full grid-cols-[500px_1fr] items-center gap-16 px-24">
        <div className="space-y-8">
          <Slam at={0} className="font-mono text-2xl text-primary">
            § {String(index + 1).padStart(2, '0')}
          </Slam>
          <h2 className="m-0 font-display text-7xl font-normal leading-tight text-foreground">
            <Words text={feature.title} at={2} />
          </h2>
          <div className="space-y-2 text-3xl leading-snug text-muted-foreground">
            {lines.map((l) => (
              <Slam key={l.from} at={l.from}>
                {l.text}
              </Slam>
            ))}
          </div>
        </div>
        <div
          className="space-y-5"
          style={{
            opacity: Math.min(1, whip * 2),
            transform: `translateX(${(1 - whip) * 220}px) rotate(${(1 - whip) * 3}deg)`,
          }}
        >
          <div className="aspect-[8/5] overflow-hidden rounded-2xl border border-border bg-card shadow-page">
            <OffthreadVideo
              muted
              playbackRate={timeline.playback}
              src={staticFile(`clips/${id}.mp4`)}
              className="h-full w-full"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: `${(focus?.x ?? 0.5) * 100}% ${(focus?.y ?? 0.5) * 100}%`,
              }}
            />
          </div>
          <div className="flex items-center justify-between">
            <Brand big={false} />
            <Badge variant="neutral" className="text-base">
              Example data
            </Badge>
          </div>
        </div>
      </div>
      <Chapters current={index} />
    </AbsoluteFill>
  );
};

/** Seven ticks along the bottom; the current chapter fills. */
const Chapters: React.FC<{ current: number }> = ({ current }) => {
  const fill = useSpring(4, { damping: 20, stiffness: 100 });
  return (
    <div className="absolute inset-x-24 bottom-12 flex gap-3">
      {FEATURES.map((f, i) => (
        <span key={f.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
          <span
            className="block h-full origin-left bg-primary"
            style={{ transform: `scaleX(${i < current ? 1 : i === current ? fill : 0})` }}
          />
        </span>
      ))}
    </div>
  );
};

const Body: React.FC<{ segment: Segment }> = ({ segment }) => {
  if (segment.id === 'hook') return <Hook lines={segment.lines} />;
  if (segment.id === 'intro') return <Intro lines={segment.lines} />;
  if (segment.id === 'end') return <End lines={segment.lines} />;
  return <Shot id={segment.id} lines={segment.lines} />;
};

/** Frames where the narration speaks, so the music can dip under it. */
const SPEAKING = timeline.segments.flatMap((s) =>
  s.lines.map((l) => [s.start + l.from, s.start + l.to] as const),
);

/** Music level: dips under the voice, fades in at the start and out at the end. */
const musicVolume = (frame: number) => {
  const gap = Math.min(
    ...SPEAKING.map(([a, b]) => (frame < a ? a - frame : frame > b ? frame - b : 0)),
  );
  const duck = interpolate(gap, [0, 8], [0.1, 0.24], { extrapolateRight: 'clamp' });
  const ends = interpolate(frame, [0, 10, timeline.frames - 45, timeline.frames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return duck * ends;
};

export const Pitch: React.FC<{ music?: string }> = ({ music = script.music.file }) => (
  <AbsoluteFill className="bg-background">
    <Audio src={staticFile(`music/${music}`)} volume={musicVolume} />
    <TransitionSeries>
      {timeline.segments.flatMap((segment, i) => {
        const next = timeline.segments[i + 1];
        const items = [
          <TransitionSeries.Sequence key={segment.id} durationInFrames={segment.frames}>
            <Body segment={segment} />
            {segment.lines.map((line) => (
              <Sequence key={line.from} from={line.from}>
                <Audio src={staticFile(line.audio)} />
              </Sequence>
            ))}
          </TransitionSeries.Sequence>,
        ];
        if (next)
          items.push(
            <TransitionSeries.Transition
              key={`${segment.id}-to-${next.id}`}
              presentation={
                segment.scene && next.scene
                  ? slide({ direction: i % 2 ? 'from-bottom' : 'from-right' })
                  : fade()
              }
              timing={linearTiming({ durationInFrames: timeline.transition })}
            />,
          );
        return items;
      })}
    </TransitionSeries>
    {timeline.segments.slice(1).map((s) => (
      <Sequence key={s.id} from={Math.max(0, s.start - 4)} durationInFrames={15}>
        <Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
