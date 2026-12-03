import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { runSteps } from '../Scene.js';
import { SCENES } from '../index.js';
import { FEATURES } from '../../FeatureShowcase.js';

describe('runSteps', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('advances by each step duration and loops after the hold', () => {
    const seen: number[] = [];
    const stop = runSteps([100, 200, 300], (s) => seen.push(s));
    vi.advanceTimersByTime(99);
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual([1]);
    vi.advanceTimersByTime(200);
    expect(seen).toEqual([1, 2]);
    vi.advanceTimersByTime(300);
    expect(seen).toEqual([1, 2, 0]);
    stop();
  });

  it('resumes from the given step', () => {
    const seen: number[] = [];
    const stop = runSteps([100, 200, 300], (s) => seen.push(s), 2);
    vi.advanceTimersByTime(300);
    expect(seen).toEqual([0]);
    stop();
  });

  it('never ticks again once stopped', () => {
    const onStep = vi.fn();
    const stop = runSteps([100, 100], onStep);
    stop();
    vi.advanceTimersByTime(1000);
    expect(onStep).not.toHaveBeenCalled();
  });
});

describe('scenes', () => {
  it('has one scene per tour feature', () => {
    expect(Object.keys(SCENES).sort()).toEqual(FEATURES.map((f) => f.id).sort());
  });

  it.each(Object.entries(SCENES))('%s: one duration per step, labelled as an example', (_, def) => {
    expect(def.durations).toHaveLength(def.steps.length);
    expect(def.label.startsWith('Example:')).toBe(true);
  });

  it.each(Object.entries(SCENES))('%s renders every step', (_, def) => {
    for (let step = 0; step < def.steps.length; step++) {
      expect(renderToString(<>{def.render(step)}</>).length).toBeGreaterThan(0);
    }
  });
});
