import { describe, expect, it, vi } from 'vitest';
import type { ArgumentsHost } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function hostFor() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('AllExceptionsFilter', () => {
  it('answers 413 for a body the JSON parser refused as too large', () => {
    const { host, status, json } = hostFor();
    const tooLarge = Object.assign(new Error('request entity too large'), {
      status: 413,
      type: 'entity.too.large',
    });

    new AllExceptionsFilter().catch(tooLarge, host);

    expect(status).toHaveBeenCalledWith(413);
    expect(json).toHaveBeenCalledWith({ message: 'The request is too large.' });
  });

  it('keeps 500 for other unexpected errors', () => {
    const { host, status } = hostFor();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    new AllExceptionsFilter().catch(new Error('boom'), host);

    expect(status).toHaveBeenCalledWith(500);
  });
});
