import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { AdminViewServerProps } from 'payload';
import { getDigestByDate } from '@/lib/harcerz/client';
import { digestStats } from '@/lib/harcerz/evidence';
import { digestUpdatedLabel, formatDateTime, formatDay } from '@/lib/harcerz/format';
import { digestDateParam } from '@/lib/harcerz/params';
import { HarcerzPage, harcerzContext } from '../HarcerzPage';
import { StoryBlock } from '../ItemCard';
import { DigestAutoRefresh } from '../review/DigestAutoRefresh';
import { Reviewable } from '../review/Reviewable';
import { ApiProblem, CountsPills, Empty, ExternalLink, Facts, JsonDetails, Section } from '../ui';

const IDEA_KEYS = ['title', 'format', 'angle'];

export async function DigestView(props: AdminViewServerProps) {
  const ctx = harcerzContext(props);
  const date = digestDateParam(props.params?.segments as string[] | undefined);
  if (!date) notFound();
  const { paths } = ctx;
  const result = await getDigestByDate(date);
  const crumbs = [{ label: formatDay(date) }];

  if (!result.ok) {
    return (
      <HarcerzPage view={props} ctx={ctx} title={`Digest ${formatDay(date)}`} crumbs={crumbs} tab="overview">
        <ApiProblem
          error={result}
          notFound={
            <>
              Nie ma digestu z {formatDay(date)}. <Link href={paths.overview}>Wróć do listy digestów</Link>.
            </>
          }
        />
      </HarcerzPage>
    );
  }

  const digest = result.data;
  const stats = digestStats(digest.stats);
  const itemCount = digest.counts.pending + digest.counts.selected + digest.counts.rejected;
  // later runs the same day add to the digest
  const updated = digestUpdatedLabel(digest.created_at, digest.updated_at);

  return (
    <HarcerzPage view={props} ctx={ctx} title={`Digest ${formatDay(digest.digest_date)}`} crumbs={crumbs} tab="overview">
      <div className="harcerz-digest-head">
        {digest.headline && <h2 className="harcerz-section__title">{digest.headline}</h2>}
        {digest.summary && <p className="harcerz-digest-head__summary">{digest.summary}</p>}
        <span className="harcerz-pills">
          <CountsPills counts={digest.counts} />
          {updated && (
            <time className="harcerz-muted" dateTime={digest.updated_at} title={formatDateTime(digest.updated_at)}>
              {updated}
            </time>
          )}
        </span>
        <Facts
          items={[
            ['Źródła sprawdzone / z błędem', `${stats.accountsOk ?? '—'} / ${stats.accountsFailed ?? '—'}`],
            ['Odczytane publikacje', stats.postsExtracted ?? '—'],
            ['Istotne publikacje', stats.relevantItems ?? '—'],
            ['Publikacje w digeście', itemCount],
            ['Utworzony', formatDateTime(digest.created_at)],
            [
              'Ślad',
              digest.langsmith_trace_url ? <ExternalLink href={digest.langsmith_trace_url}>LangSmith</ExternalLink> : '—',
            ],
          ]}
        />
      </div>

      {digest.ideas.length > 0 && (
        <Section title="Pomysły na artykuły i posty">
          <div className="harcerz-grid">
            {digest.ideas.map((idea, i) => (
              <div className="harcerz-card" key={i}>
                <p className="harcerz-card__title">{typeof idea.title === 'string' ? idea.title : `Pomysł ${i + 1}`}</p>
                {typeof idea.format === 'string' && <span className="harcerz-card__meta">{idea.format}</span>}
                {typeof idea.angle === 'string' && <p>{idea.angle}</p>}
                <JsonDetails data={idea} omit={IDEA_KEYS} />
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Historie">
        {digest.stories.every((story) => story.items.length === 0) ? (
          <>
            <DigestAutoRefresh />
            <Empty>Ten digest nie ma publikacji.</Empty>
          </>
        ) : (
          <Reviewable canAct={ctx.canAct} keyboard>
            <DigestAutoRefresh />
            {digest.stories
              .filter((story) => story.items.length > 0 || story.title !== null)
              .map((story, i) => (
                <StoryBlock key={story.title ?? `rest-${i}`} story={story} paths={paths} />
              ))}
          </Reviewable>
        )}
      </Section>
    </HarcerzPage>
  );
}
