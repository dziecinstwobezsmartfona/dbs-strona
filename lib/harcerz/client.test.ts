import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createAccount,
  decideProposal,
  getAccount,
  getDigestByDate,
  getSummary,
  isHarcerzConfigured,
  listAccounts,
  listDigests,
  listItems,
  listProposals,
  reviewItem,
  reviewItems,
  updateAccount,
} from './client';
import account from './__fixtures__/account.json';
import summary from './__fixtures__/summary.json';

const BASE = 'https://harcerz.test';
const TOKEN = 'test-token-0123456789';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** The URL, method, headers and parsed body of the n-th fetch call. */
function call(n = 0) {
  const [url, init] = fetchMock.mock.calls[n];
  return {
    url: String(url),
    method: init?.method,
    headers: init?.headers as Record<string, string>,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
    init,
  };
}

beforeEach(() => {
  vi.stubEnv('HARCERZ_API_URL', `${BASE}/`);
  vi.stubEnv('HARCERZ_API_TOKEN', TOKEN);
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
});

describe('configuration', () => {
  it.each(['HARCERZ_API_URL', 'HARCERZ_API_TOKEN'])('returns not_configured without calling the API when %s is missing', async (name) => {
    vi.stubEnv(name, '');
    expect(isHarcerzConfigured()).toBe(false);
    expect(await getSummary()).toEqual({ ok: false, kind: 'not_configured' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is configured when both are set', () => {
    expect(isHarcerzConfigured()).toBe(true);
  });
});

describe('requests', () => {
  it('sends the token, asks for fresh data and parses the response', async () => {
    fetchMock.mockResolvedValue(json(summary));
    const result = await getSummary();
    expect(result).toEqual({ ok: true, data: summary });
    const { url, method, headers, init } = call();
    expect(url).toBe(`${BASE}/v1/summary`); // trailing slash of the base URL is dropped
    expect(method).toBe('GET');
    expect(headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(headers['X-Actor']).toBeUndefined();
    expect(init?.cache).toBe('no-store');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('builds query strings and skips empty filters', async () => {
    fetchMock.mockResolvedValue(json({ data: [], next_cursor: null }));
    await listItems({ review_status: 'selected', min_relevance: 0, category: '', since: '2026-11-01', cursor: 'a+b/c=' });
    expect(call().url).toBe(`${BASE}/v1/items?review_status=selected&min_relevance=0&since=2026-11-01&cursor=a%2Bb%2Fc%3D`);

    await listDigests();
    expect(call(1).url).toBe(`${BASE}/v1/digests`);
    await listAccounts({ status: 'active', limit: 200 });
    expect(call(2).url).toBe(`${BASE}/v1/accounts?status=active&limit=200`);
    await listProposals({ status: 'all', kind: 'remove' });
    expect(call(3).url).toBe(`${BASE}/v1/proposals?status=all&kind=remove`);
  });

  it('addresses single resources by date or id', async () => {
    fetchMock.mockResolvedValue(json({}, 404));
    await getDigestByDate('2000-01-01');
    await getAccount(42);
    expect(call(0).url).toBe(`${BASE}/v1/digests/by-date/2000-01-01`);
    expect(call(1).url).toBe(`${BASE}/v1/accounts/42`);
  });

  it.each([
    ['reviewItem', () => reviewItem(7, 'selected', 'ed@example.com'), 'PATCH', '/v1/items/7', { review_status: 'selected' }],
    [
      'reviewItems',
      () => reviewItems([1, 2], 'rejected', 'ed@example.com'),
      'POST',
      '/v1/items/review',
      { ids: [1, 2], review_status: 'rejected' },
    ],
    ['decideProposal', () => decideProposal(3, true, 'ed@example.com'), 'POST', '/v1/proposals/3/decision', { accept: true }],
    [
      'createAccount',
      () => createAccount({ url: 'facebook.com/x', name: 'X' }, 'ed@example.com'),
      'POST',
      '/v1/accounts',
      { url: 'facebook.com/x', name: 'X' },
    ],
    ['updateAccount', () => updateAccount(5, { status: 'paused' }, 'ed@example.com'), 'PATCH', '/v1/accounts/5', { status: 'paused' }],
  ])('%s sends a JSON body and the actor', async (_name, run, method, path, body) => {
    fetchMock.mockResolvedValue(json({}, 404));
    await run();
    const sent = call();
    expect(sent.method).toBe(method);
    expect(sent.url).toBe(`${BASE}${path}`);
    expect(sent.body).toEqual(body);
    expect(sent.headers['Content-Type']).toBe('application/json');
    expect(sent.headers['X-Actor']).toBe('ed@example.com');
  });

  it('keeps the actor header on one line and short', async () => {
    fetchMock.mockResolvedValue(json({}, 404));
    await reviewItem(1, 'pending', `a\r\nb${'x'.repeat(300)}`);
    expect(call().headers['X-Actor']).toMatch(/^abx+$/);
    expect(call().headers['X-Actor']).toHaveLength(200);
  });
});

describe('errors', () => {
  it.each([
    [401, 'unauthorized'],
    [403, 'read_only'],
    [404, 'not_found'],
    [409, 'conflict'],
    [400, 'invalid'],
    [422, 'invalid'],
    [500, 'unavailable'],
    [503, 'unavailable'],
  ] as const)('maps HTTP %i to %s', async (status, kind) => {
    fetchMock.mockResolvedValue(json({ detail: 'nope' }, status));
    expect(await reviewItem(1, 'selected')).toEqual({ ok: false, kind, status, detail: 'nope' });
  });

  it('leaves out a non-string detail (422 validation errors)', async () => {
    fetchMock.mockResolvedValue(json({ detail: [{ loc: ['body'], msg: 'bad' }] }, 422));
    expect(await reviewItems([1], 'selected')).toEqual({ ok: false, kind: 'invalid', status: 422, detail: undefined });
  });

  it('copes with an error response that is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('Bad Gateway', { status: 502 }));
    expect(await getSummary()).toEqual({ ok: false, kind: 'unavailable', status: 502, detail: undefined });
  });

  it('returns unavailable on a network error or timeout', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect(await getSummary()).toEqual({ ok: false, kind: 'unavailable' });
    fetchMock.mockRejectedValueOnce(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
    expect(await getSummary()).toEqual({ ok: false, kind: 'unavailable' });
  });

  it('returns invalid when a 200 response does not match the contract', async () => {
    fetchMock.mockResolvedValue(json({ ...summary, pending_items: 'many' }));
    expect(await getSummary()).toEqual({ ok: false, kind: 'invalid', status: 200 });
  });

  it('parses the existing account from a 409 on createAccount', async () => {
    fetchMock.mockResolvedValue(json({ detail: 'account already exists', account }, 409));
    const result = await createAccount({ url: account.url });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.kind).toBe('conflict');
    expect(result.conflict?.account.id).toBe(account.id);
  });

  it('parses the pending proposal from a 409 on updateAccount', async () => {
    fetchMock.mockResolvedValue(json({ detail: 'a pending proposal decides the status', proposal: { id: 9, kind: 'add' } }, 409));
    const result = await updateAccount(1, { status: 'active' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.conflict).toEqual({ detail: 'a pending proposal decides the status', proposal: { id: 9, kind: 'add' } });
  });

  it('still reports a 409 whose body does not match', async () => {
    fetchMock.mockResolvedValue(json({ detail: 'already decided' }, 409));
    expect(await decideProposal(1, false)).toEqual({ ok: false, kind: 'conflict', status: 409, detail: 'already decided' });
  });
});
