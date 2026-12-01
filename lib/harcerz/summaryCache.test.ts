import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import summary from './__fixtures__/summary.json';

vi.mock('./client', () => ({ getSummary: vi.fn() }));

const client = await import('./client');
const { SUMMARY_TTL_MS, getSummaryCached, invalidateSummary } = await import('./summaryCache');

const ok = { ok: true as const, data: summary };

beforeEach(() => {
  vi.useFakeTimers();
  invalidateSummary();
  vi.mocked(client.getSummary).mockReset();
});

afterEach(() => vi.useRealTimers());

describe('getSummaryCached', () => {
  it('keeps a success for a minute', async () => {
    vi.mocked(client.getSummary).mockResolvedValue(ok as never);
    expect(await getSummaryCached()).toEqual(ok);
    vi.advanceTimersByTime(SUMMARY_TTL_MS - 1);
    expect(await getSummaryCached()).toEqual(ok);
    expect(client.getSummary).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1);
    await getSummaryCached();
    expect(client.getSummary).toHaveBeenCalledTimes(2);
  });

  it('does not keep a failure', async () => {
    vi.mocked(client.getSummary).mockResolvedValueOnce({ ok: false, kind: 'unavailable' }).mockResolvedValueOnce(ok as never);
    expect(await getSummaryCached()).toEqual({ ok: false, kind: 'unavailable' });
    expect(await getSummaryCached()).toEqual(ok);
  });

  it('asks again after invalidateSummary()', async () => {
    vi.mocked(client.getSummary).mockResolvedValue(ok as never);
    await getSummaryCached();
    invalidateSummary();
    await getSummaryCached();
    expect(client.getSummary).toHaveBeenCalledTimes(2);
  });
});
