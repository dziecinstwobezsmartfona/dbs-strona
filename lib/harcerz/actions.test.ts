import { beforeEach, describe, expect, it, vi } from 'vitest';
import accountFixture from './__fixtures__/account.json';
import proposalPage from './__fixtures__/proposal-page.json';
import summaryFixture from './__fixtures__/summary.json';

const auth = vi.fn();
const refresh = vi.fn();
const getSummaryCached = vi.fn();
const invalidateSummary = vi.fn();

vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('payload', () => ({ getPayload: vi.fn(async () => ({ auth })) }));
vi.mock('next/headers', () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock('next/cache', () => ({ refresh: () => refresh() }));
vi.mock('./summaryCache', () => ({ getSummaryCached: () => getSummaryCached(), invalidateSummary: () => invalidateSummary() }));
vi.mock('./client', () => ({
  reviewItem: vi.fn(),
  reviewItems: vi.fn(),
  decideProposal: vi.fn(),
  updateAccount: vi.fn(),
  createAccount: vi.fn(),
}));

const client = await import('./client');
const { createAccount, decideProposal, getHarcerzCounts, reviewItems, updateAccount } = await import('./actions');

const as = (roles: string[] | null) =>
  auth.mockResolvedValue({ user: roles ? { id: 'u1', email: 'ed@example.com', roles } : null, permissions: {} });

const ok = <T>(data: T) => ({ ok: true as const, data });
const err = (kind: string, extra: object = {}) => ({ ok: false as const, kind, ...extra });

beforeEach(() => {
  vi.clearAllMocks();
  as(['editor']);
});

describe('who may act', () => {
  it.each([
    ['anonymous', null],
    ['viewer', ['viewer']],
  ])('refuses %s without calling the API', async (_name, roles) => {
    as(roles);
    expect(await reviewItems([1], 'selected')).toMatchObject({ ok: false, kind: 'forbidden' });
    expect(await decideProposal(1, true)).toMatchObject({ ok: false, kind: 'forbidden' });
    expect(await updateAccount(1, { status: 'paused' })).toMatchObject({ ok: false, kind: 'forbidden' });
    expect(await createAccount({ url: 'facebook.com/x' })).toMatchObject({ ok: false, kind: 'forbidden' });
    expect(client.reviewItem).not.toHaveBeenCalled();
    expect(client.decideProposal).not.toHaveBeenCalled();
    expect(client.updateAccount).not.toHaveBeenCalled();
    expect(client.createAccount).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it.each([['editor'], ['admin'], ['viewer', 'editor']])('lets %s act and sends their email as actor', async (...roles) => {
    as(roles);
    vi.mocked(client.reviewItem).mockResolvedValue(ok({}) as never);
    expect(await reviewItems([7], 'selected')).toEqual({ ok: true, updated: 1, missing: 0 });
    expect(client.reviewItem).toHaveBeenCalledWith(7, 'selected', 'ed@example.com');
  });
});

describe('reviewItems', () => {
  it.each([
    ['no ids', [], 'selected'],
    ['too many ids', Array.from({ length: 1001 }, (_, i) => i + 1), 'selected'],
    ['a non-integer id', [1.5], 'selected'],
    ['a negative id', [-1], 'selected'],
    ['an unknown status', [1], 'approved'],
  ])('rejects %s without asking who is logged in', async (_name, ids, status) => {
    expect(await reviewItems(ids as number[], status as never)).toMatchObject({ ok: false, kind: 'invalid_input' });
    expect(auth).not.toHaveBeenCalled();
    expect(client.reviewItem).not.toHaveBeenCalled();
    expect(client.reviewItems).not.toHaveBeenCalled();
  });

  it('fails on a 404 for a single item (a wrong id), without refreshing', async () => {
    vi.mocked(client.reviewItem).mockResolvedValue(err('not_found') as never);
    expect(await reviewItems([7], 'rejected')).toEqual({ ok: false, kind: 'not_found', message: 'Nie ma takiej publikacji.' });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('drops the cached counts after a verdict, so the badge is fresh', async () => {
    vi.mocked(client.reviewItem).mockResolvedValue(ok({}) as never);
    await reviewItems([7], 'selected');
    expect(invalidateSummary).toHaveBeenCalledOnce();
  });

  it('removes duplicate ids, so one id twice is still a single PATCH', async () => {
    vi.mocked(client.reviewItem).mockResolvedValue(ok({}) as never);
    await reviewItems([7, 7], 'pending');
    expect(client.reviewItem).toHaveBeenCalledOnce();
    expect(client.reviewItems).not.toHaveBeenCalled();
  });

  it('sends many ids in chunks of 200 and adds up the results', async () => {
    vi.mocked(client.reviewItems).mockImplementation(async (ids) => ok({ updated: ids.slice(1), missing: ids.slice(0, 1) }) as never);
    const ids = Array.from({ length: 450 }, (_, i) => i + 1);
    expect(await reviewItems(ids, 'selected')).toEqual({ ok: true, updated: 447, missing: 3 });
    expect(vi.mocked(client.reviewItems).mock.calls.map(([chunk]) => chunk.length)).toEqual([200, 200, 50]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    ['read_only', /tylko do odczytu/],
    ['unavailable', /niedostępne/],
  ])('reports %s in Polish and does not refresh', async (kind, message) => {
    vi.mocked(client.reviewItems).mockResolvedValue(err(kind) as never);
    const result = await reviewItems([1, 2], 'selected');
    expect(result).toMatchObject({ ok: false, kind });
    expect(!result.ok && result.message).toMatch(message);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('says when some chunks were saved before a failure, and shows them', async () => {
    vi.mocked(client.reviewItems)
      .mockResolvedValueOnce(ok({ updated: Array.from({ length: 200 }, (_, i) => i + 1), missing: [] }) as never)
      .mockResolvedValueOnce(err('unavailable') as never);
    const result = await reviewItems(
      Array.from({ length: 300 }, (_, i) => i + 1),
      'selected',
    );
    expect(result).toMatchObject({ ok: false, kind: 'unavailable' });
    expect(!result.ok && result.message).toMatch(/Część zmian została zapisana/);
    expect(refresh).toHaveBeenCalledOnce();
  });
});

describe('decideProposal', () => {
  const decided = { ...proposalPage.data[0], status: 'accepted', account: { ...proposalPage.data[0].account, status: 'active' } };

  it('returns the account status afterwards and refreshes', async () => {
    vi.mocked(client.decideProposal).mockResolvedValue(ok(decided) as never);
    expect(await decideProposal(101, true)).toEqual({ ok: true, accountStatus: 'active' });
    expect(client.decideProposal).toHaveBeenCalledWith(101, true, 'ed@example.com');
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    ['conflict', /już rozstrzygnięta/],
    ['not_found', /już nie istnieje/],
  ])('maps %s to a message and refreshes to show the current state', async (kind, message) => {
    vi.mocked(client.decideProposal).mockResolvedValue(err(kind) as never);
    const result = await decideProposal(101, false);
    expect(!result.ok && result.message).toMatch(message);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('rejects a bad id or decision', async () => {
    expect(await decideProposal(0, true)).toMatchObject({ kind: 'invalid_input' });
    expect(await decideProposal(1, 'yes' as never)).toMatchObject({ kind: 'invalid_input' });
  });
});

describe('updateAccount', () => {
  it('saves a manual status and refreshes', async () => {
    vi.mocked(client.updateAccount).mockResolvedValue(ok({ ...accountFixture, status: 'paused' }) as never);
    expect(await updateAccount(8, { status: 'paused' })).toEqual({ ok: true, status: 'paused' });
    expect(client.updateAccount).toHaveBeenCalledWith(8, { status: 'paused' }, 'ed@example.com');
  });

  it('explains a 409: a pending proposal decides the status', async () => {
    vi.mocked(client.updateAccount).mockResolvedValue(err('conflict', { conflict: { detail: 'x', proposal: { id: 9, kind: 'add' } } }) as never);
    const result = await updateAccount(8, { status: 'active' });
    expect(!result.ok && result.message).toMatch(/oczekującej propozycji/);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refuses statuses that only proposals may set', async () => {
    expect(await updateAccount(8, { status: 'candidate' as never })).toMatchObject({ kind: 'invalid_input' });
  });
});

describe('createAccount', () => {
  it('returns the account as stored: id, normalized URL and platform', async () => {
    vi.mocked(client.createAccount).mockResolvedValue(ok({ ...accountFixture, id: 55 }) as never);
    expect(await createAccount({ url: ' facebook.com/nowe ', name: 'Nowe' })).toEqual({
      ok: true,
      accountId: 55,
      url: accountFixture.url,
      platform: 'facebook',
    });
    expect(client.createAccount).toHaveBeenCalledWith({ url: 'facebook.com/nowe', name: 'Nowe' }, 'ed@example.com');
  });

  it('returns the existing account on a 409, so the UI can offer to restore it', async () => {
    vi.mocked(client.createAccount).mockResolvedValue(err('conflict', { conflict: { detail: 'exists', account: accountFixture } }) as never);
    expect(await createAccount({ url: accountFixture.url })).toEqual({
      ok: false,
      kind: 'conflict',
      message: 'To źródło już jest na liście.',
      existing: { id: accountFixture.id, url: accountFixture.url, name: accountFixture.name, status: accountFixture.status },
    });
  });

  it('sends no platform unless one was chosen, so the API picks it from the URL', async () => {
    vi.mocked(client.createAccount).mockResolvedValue(
      ok({ ...accountFixture, id: 56, platform: 'web', url: 'https://afterbabel.com/' }) as never,
    );
    expect(await createAccount({ url: 'https://www.afterbabel.com/' })).toMatchObject({ ok: true, url: 'https://afterbabel.com/', platform: 'web' });
    expect(client.createAccount).toHaveBeenCalledWith({ url: 'https://www.afterbabel.com/' }, 'ed@example.com');
    await createAccount({ url: 'https://example.org/', platform: 'research' });
    expect(client.createAccount).toHaveBeenLastCalledWith({ url: 'https://example.org/', platform: 'research' }, 'ed@example.com');
  });

  it("shows the API's reason on a 422, and a generic message when there is none", async () => {
    vi.mocked(client.createAccount).mockResolvedValueOnce(
      err('invalid', { status: 422, detail: 'not a web account URL: https://www.onet.pl' }) as never,
    );
    expect(await createAccount({ url: 'https://www.onet.pl' })).toEqual({
      ok: false,
      kind: 'invalid',
      message: 'Harcerz API odrzuciło ten adres: not a web account URL: https://www.onet.pl',
    });
    vi.mocked(client.createAccount).mockResolvedValueOnce(err('invalid', { status: 422 }) as never);
    expect(await createAccount({ url: 'x' })).toMatchObject({ message: 'Nieprawidłowe dane.' });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('shows the validation message for a bad URL', async () => {
    expect(await createAccount({ url: '  ' })).toEqual({ ok: false, kind: 'invalid_input', message: 'Podaj adres źródła' });
  });
});

describe('getHarcerzCounts', () => {
  it('is null for anonymous visitors, without asking the API', async () => {
    as(null);
    expect(await getHarcerzCounts()).toBeNull();
    expect(getSummaryCached).not.toHaveBeenCalled();
  });

  it('gives any logged-in user the counts', async () => {
    as(['viewer']);
    getSummaryCached.mockResolvedValue({ ok: true, data: { ...summaryFixture, pending_items: 4, pending_proposals: { add: 1, remove: 2 } } });
    expect(await getHarcerzCounts()).toEqual({ pendingItems: 4, pendingProposals: 3 });
  });

  it('is null when the API can\'t say', async () => {
    getSummaryCached.mockResolvedValue({ ok: false, kind: 'unavailable' });
    expect(await getHarcerzCounts()).toBeNull();
  });
});
