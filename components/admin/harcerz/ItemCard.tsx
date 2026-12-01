// A digest item, and a story with its items. The content is server-rendered; ItemFrame (client) adds the
// verdict state and, inside a ReviewProvider, the Wybierz / Odrzuć toggle.
import Link from 'next/link';
import { formatDay, formatPostedAt, plural, PUBLICATIONS, splitPreprint } from '@/lib/harcerz/format';
import { itemLinkLabel, relevanceTone } from '@/lib/harcerz/labels';
import type { Item, Story } from '@/lib/harcerz/types';
import type { HarcerzPaths } from './paths';
import { ItemFrame } from './review/ItemFrame';
import { StoryBulkActions } from './review/StoryBulkActions';
import { ExternalLink, PlatformTag, Tone } from './ui';

type ItemCardProps = {
  item: Item;
  paths: HarcerzPaths;
  /** Show which digest the item is from (lists across digests). */
  showDigest?: boolean;
};

export function ItemCard({ item, paths, showDigest = false }: ItemCardProps) {
  // `author` is the journal for research items (with " (preprint)" appended) and can differ from the account
  const { author, preprint } = splitPreprint(item.author);
  const accountName = item.account_name || author || 'Nieznane źródło';
  const showAuthor = author !== null && author !== accountName;
  return (
    <ItemFrame id={item.id} status={item.review_status}>
      <div className="harcerz-item__main">
        <div className="harcerz-item__meta">
          {item.account_id ? (
            <Link className="harcerz-item__author" href={paths.account(item.account_id)} prefetch={false}>
              {accountName}
            </Link>
          ) : (
            <span className="harcerz-item__author">{accountName}</span>
          )}
          {showAuthor && <span>{author}</span>}
          {preprint && <Tone tone="warning">preprint</Tone>}
          <PlatformTag platform={item.platform} />
          {item.posted_at && <time dateTime={item.posted_at}>{formatPostedAt(item.posted_at)}</time>}
          {showDigest && (
            <Link href={paths.digest(item.digest_date)} prefetch={false}>
              digest {formatDay(item.digest_date)}
            </Link>
          )}
        </div>
        {item.excerpt && <p className="harcerz-item__excerpt">{item.excerpt}</p>}
        <div className="harcerz-item__meta">
          {item.relevance != null && <Tone tone={relevanceTone(item.relevance)}>istotność {item.relevance}/10</Tone>}
          {item.category && <Tone tone="light-gray">{item.category}</Tone>}
          {showDigest && item.story_title && <span>{item.story_title}</span>}
          <ExternalLink href={item.url}>{itemLinkLabel(item.platform)}</ExternalLink>
        </div>
      </div>
    </ItemFrame>
  );
}

export function StoryBlock({ story, paths }: { story: Story; paths: HarcerzPaths }) {
  return (
    <section className="harcerz-story">
      <div className="harcerz-story__head">
        <h3 className="harcerz-story__title">{story.title ?? 'Pozostałe'}</h3>
        {story.category && <Tone tone="light-gray">{story.category}</Tone>}
        {story.is_follow_up && <Tone tone="warning">kontynuacja</Tone>}
        <span className="harcerz-muted">{plural(story.items.length, PUBLICATIONS)}</span>
        {/* renders nothing outside a ReviewProvider (viewers) */}
        <StoryBulkActions items={story.items.map(({ id, review_status }) => ({ id, review_status }))} />
      </div>
      {story.summary && <p className="harcerz-story__summary">{story.summary}</p>}
      {story.title === null && !story.summary && (
        <p className="harcerz-story__summary">Publikacje, które nie pasują do żadnej historii.</p>
      )}
      <div className="harcerz-items">
        {story.items.map((item) => (
          <ItemCard key={item.id} item={item} paths={paths} />
        ))}
      </div>
    </section>
  );
}
