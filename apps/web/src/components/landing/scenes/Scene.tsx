import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { LogoMark } from '@/components/layout/Logo.js';

/**
 * Animated workspace scenes for the landing product tour. Each scene is a small, coded copy of a
 * workspace screen (example data) that plays one workflow as a sequence of steps, then holds and
 * loops. Scenes are drawn at a fixed 800×500 stage and scaled to their frame, so they look the
 * same at every width. Motion is transform and opacity only; under reduced motion a scene shows
 * its final step and never ticks.
 */
export interface SceneDef {
  /** Accessible description of the whole workflow (the stage itself is aria-hidden). */
  label: string;
  /** Last breadcrumb segment, after the example tender. */
  crumb: string;
  /** Step bar labels, one per step. */
  steps: readonly string[];
  /** How long each step stays, in ms; the last one is the hold before the loop. */
  durations: readonly number[];
  render: (step: number) => React.ReactNode;
}

export const STAGE_W = 800;
export const STAGE_H = 500;

/** Advances `onStep` through the steps on a timer, looping; returns a stop function. */
export function runSteps(
  durations: readonly number[],
  onStep: (step: number) => void,
  from = 0,
): () => void {
  let step = from;
  let timer: ReturnType<typeof setTimeout>;
  const tick = () => {
    timer = setTimeout(() => {
      step = step >= durations.length - 1 ? 0 : step + 1;
      onStep(step);
      tick();
    }, durations[step]);
  };
  tick();
  return () => clearTimeout(timer);
}

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const subscribeVisibility = (cb: () => void) => {
  document.addEventListener('visibilitychange', cb);
  return () => document.removeEventListener('visibilitychange', cb);
};
const pageVisible = () => document.visibilityState === 'visible';

/** On screen, per IntersectionObserver (true where it is missing). */
function useInView(ref: React.RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), {
      threshold: 0.25,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

/** Scales the fixed stage to the frame width. */
function useStageScale(ref: React.RefObject<HTMLElement | null>) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / STAGE_W || 1);
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return scale;
}

/**
 * Plays `def` while `active`, on screen and in a visible tab. Remount (change `key`) to restart
 * it from the first step.
 */
export const Scene: React.FC<{ def: SceneDef; active: boolean }> = ({ def, active }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const visible = useSyncExternalStore(subscribeVisibility, pageVisible, () => false);
  const scale = useStageScale(ref);
  const last = def.steps.length - 1;
  const [step, setStep] = useState(0);
  const [reduced] = useState(reducedMotion);
  const running = active && inView && visible && !reduced;

  useEffect(() => {
    if (!running) return;
    return runSteps(def.durations, setStep, step);
    // Resume from the current step; `step` changes are driven by this timer itself.
  }, [running, def]);

  const shown = reduced ? last : step;
  return (
    <div
      ref={ref}
      role="img"
      aria-label={def.label}
      className="relative h-full w-full overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute left-0 top-0 flex origin-top-left flex-col bg-background text-foreground"
        style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}
      >
        <SceneChrome crumb={def.crumb} />
        <StepBar steps={def.steps} step={shown} />
        <div className="relative min-h-0 flex-1 px-5 pb-5 pt-4">{def.render(shown)}</div>
      </div>
    </div>
  );
};

const SceneChrome: React.FC<{ crumb: string }> = ({ crumb }) => (
  <>
    <div className="dark flex h-10 shrink-0 items-center gap-5 bg-background px-5 text-foreground">
      <span className="flex items-center gap-2">
        <LogoMark className="h-5 w-5" />
        <span className="text-sm font-semibold tracking-tight">TenderPulse</span>
      </span>
      <span className="text-xs font-medium text-foreground">Bids</span>
      <span className="text-xs text-muted-foreground">Company profile</span>
      <span className="ml-auto text-xs text-muted-foreground">Example Infra Pvt Ltd (example)</span>
    </div>
    <p className="m-0 shrink-0 px-5 pt-3 text-2xs text-muted-foreground">
      Bids / Four-laning of NH-48, Package 3 (example) /{' '}
      <span className="text-foreground">{crumb}</span>
    </p>
  </>
);

/** The workflow as labelled stages; each fills with the primary colour as the scene reaches it. */
const StepBar: React.FC<{ steps: readonly string[]; step: number }> = ({ steps, step }) => (
  <ol className="flex shrink-0 list-none gap-2 px-5 pt-3">
    {steps.map((s, i) => (
      <li key={s} className="flex-1">
        <span className="block h-0.5 overflow-hidden rounded-none bg-border">
          <span
            className={`block h-full origin-left bg-primary transition-transform duration-500 ease-out ${i <= step ? 'scale-x-100' : 'scale-x-0'}`}
          />
        </span>
        <span
          className={`mt-1.5 flex items-baseline gap-1.5 text-2xs transition-colors duration-300 ${i <= step ? 'text-foreground' : 'text-muted-foreground'}`}
        >
          <span className="font-mono tabular-nums">{String(i + 1).padStart(2, '0')}</span>
          {s}
        </span>
      </li>
    ))}
  </ol>
);
