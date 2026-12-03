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

/**
 * The pitch video: title and intro cards, the seven landing tour scenes (recorded clips of the
 * coded workspace, example data) with their tour copy, and an end card. Segment lengths come from
 * the narration (src/timeline.json, made by scripts/media.mjs).
 */
type Segment = (typeof timeline.segments)[number];

/** Where the camera moves in on each scene: once the detail appears, towards it (stage fractions). */
const FOCUS: Record<string, { at: number; x: number; y: number; zoom: number }> = {
  extract: { at: 4.4, x: 0.06, y: 0.62, zoom: 1.45 },
  review: { at: 4.6, x: 0.75, y: 0.6, zoom: 1.4 },
  conflicts: { at: 1.4, x: 0.5, y: 0.36, zoom: 1.3 },
  decision: { at: 4.4, x: 0.95, y: 0.5, zoom: 1.25 },
  corrigendum: { at: 2.9, x: 0.68, y: 0.55, zoom: 1.25 },
  evidence: { at: 3.0, x: 0.95, y: 0.5, zoom: 1.2 },
  chat: { at: 4.4, x: 0.8, y: 0.45, zoom: 1.4 },
};

const useEnter = (delay = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 200 } });
};

const Rise: React.FC<{ delay?: number; className?: string; children: React.ReactNode }> = ({
  delay = 0,
  className,
  children,
}) => {
  const p = useEnter(delay);
  return (
    <div className={className} style={{ opacity: p, transform: `translateY(${(1 - p) * 28}px)` }}>
      {children}
    </div>
  );
};

/** Words that rise one after another. */
const Words: React.FC<{ text: string; delay?: number }> = ({ text, delay = 0 }) => (
  <>
    {text.split(' ').map((word, i) => (
      <Rise key={`${word}-${i}`} delay={delay + i * 3} className="inline-block">
        {word}&nbsp;
      </Rise>
    ))}
  </>
);

/** The highlighter stroke, swept left to right. */
const Marked: React.FC<{ delay: number; children: React.ReactNode }> = ({ delay, children }) => {
  const frame = useCurrentFrame();
  const sweep = interpolate(frame - delay, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return (
    <span className="relative inline-block">
      <span
        className="absolute inset-x-[-0.06em] bottom-[0.08em] top-[0.42em] origin-left rounded-sm bg-marker/55"
        style={{ transform: `scaleX(${sweep})` }}
      />
      <span className="relative">{children}</span>
    </span>
  );
};

const Brand: React.FC<{ big?: boolean }> = ({ big = true }) => (
  <span className="flex items-center gap-4">
    <LogoMark className={big ? 'h-20 w-20' : 'h-8 w-8'} />
    <span className={`font-display text-foreground ${big ? 'text-7xl' : 'text-2xl'}`}>
      TenderPulse
    </span>
  </span>
);

const Headline: React.FC<{ delay: number }> = ({ delay }) => (
  <h1 className="m-0 max-w-6xl text-center font-display text-8xl font-normal leading-tight text-foreground">
    <Words text="Catch every" delay={delay} />
    <Rise delay={delay + 6} className="inline-block">
      <Marked delay={delay + 22}>
        <em className="font-normal italic">disqualifying</em>
      </Marked>
      &nbsp;
    </Rise>
    <br />
    <Words text="clause before you submit." delay={delay + 9} />
  </h1>
);

const Title: React.FC = () => (
  <AbsoluteFill className="items-center justify-center gap-16 bg-background">
    <Rise>
      <Brand />
    </Rise>
    <Headline delay={14} />
  </AbsoluteFill>
);

const Intro: React.FC = () => (
  <AbsoluteFill className="items-center justify-center gap-12 bg-background px-40 text-center">
    <Rise className="text-3xl text-muted-foreground">
      <span className="font-display text-primary">§</span> Bid assurance for large works tenders
    </Rise>
    <p className="m-0 font-display text-7xl leading-tight text-foreground">
      <Words text="Every page read." delay={8} />
      <br />
      <Words text="Every requirement" delay={20} />
      <Rise delay={26} className="inline-block">
        <Marked delay={40}>quoted</Marked>,&nbsp;
      </Rise>
      <Words text="with its page." delay={29} />
    </p>
  </AbsoluteFill>
);

const End: React.FC = () => {
  const button = useEnter(42);
  return (
    <AbsoluteFill className="items-center justify-center gap-14 bg-background">
      <Rise>
        <Brand />
      </Rise>
      <Headline delay={10} />
      <span
        className="rounded-lg bg-primary px-10 py-5 text-3xl font-semibold text-primary-foreground"
        style={{ opacity: button, transform: `scale(${0.85 + button * 0.15})` }}
      >
        Start free
      </span>
    </AbsoluteFill>
  );
};

/** One tour scene: its copy on the left, the recorded workspace on the right with a camera move. */
const Shot: React.FC<{ id: string }> = ({ id }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const index = FEATURES.findIndex((f) => f.id === id);
  const feature = FEATURES[index]!;
  const focus = FOCUS[id];
  const push = interpolate(frame, [0, durationInFrames], [1, 1.04]);
  const move = focus
    ? spring({ frame: frame - focus.at * fps, fps, config: { damping: 200 }, durationInFrames: 36 })
    : 0;
  const zoom = push * (1 + ((focus?.zoom ?? 1) - 1) * move);
  const frameIn = useEnter(4);

  return (
    <AbsoluteFill className="bg-background">
      <div className="grid h-full grid-cols-[560px_1fr] items-center gap-20 px-28">
        <div className="space-y-8">
          <Rise className="font-mono text-2xl text-muted-foreground">
            <span className="font-display text-primary">§</span>{' '}
            {String(index + 1).padStart(2, '0')} / {String(FEATURES.length).padStart(2, '0')}
          </Rise>
          <h2 className="m-0 font-display text-7xl font-normal leading-tight text-foreground">
            <Words text={feature.title} delay={4} />
          </h2>
          <Rise delay={14} className="text-3xl leading-snug text-muted-foreground">
            {feature.body}
          </Rise>
        </div>
        <div
          className="space-y-5"
          style={{
            opacity: frameIn,
            transform: `translateX(${(1 - frameIn) * 60}px) scale(${0.96 + frameIn * 0.04})`,
          }}
        >
          <div className="aspect-[8/5] overflow-hidden rounded-2xl border border-border bg-card shadow-page">
            <OffthreadVideo
              muted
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
  const fill = useEnter(6);
  return (
    <div className="absolute inset-x-28 bottom-14 flex gap-3">
      {FEATURES.map((f, i) => (
        <span key={f.id} className="h-1 flex-1 overflow-hidden rounded-full bg-border">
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
  if (segment.id === 'title') return <Title />;
  if (segment.id === 'intro') return <Intro />;
  if (segment.id === 'end') return <End />;
  return <Shot id={segment.id} />;
};

export const Pitch: React.FC = () => (
  <AbsoluteFill className="bg-background">
    <TransitionSeries>
      {timeline.segments.flatMap((segment, i) => {
        const next = timeline.segments[i + 1];
        const items = [
          <TransitionSeries.Sequence key={segment.id} durationInFrames={segment.frames}>
            <Body segment={segment} />
            <Sequence from={segment.lead}>
              <Audio src={staticFile(`voice/${segment.id}.mp3`)} />
            </Sequence>
          </TransitionSeries.Sequence>,
        ];
        if (next)
          items.push(
            <TransitionSeries.Transition
              key={`${segment.id}-to-${next.id}`}
              presentation={
                segment.scene && next.scene ? slide({ direction: 'from-right' }) : fade()
              }
              timing={linearTiming({ durationInFrames: timeline.transition })}
            />,
          );
        return items;
      })}
    </TransitionSeries>
  </AbsoluteFill>
);
