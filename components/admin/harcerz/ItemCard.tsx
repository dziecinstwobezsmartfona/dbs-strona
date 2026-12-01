// A digest item, and a story with its items. Read-only; `actions` is where Step 3 puts the verdict toggle.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatDateTime, formatDay, plural, POSTS } from '@/lib/harcerz/format';
import { relevanceTone, reviewStatusLabel, reviewStatusTone } from '@/lib/harcerz/labels';
import type { Item, Story } from '@/lib/harcerz/types';
import type { HarcerzPaths } from './paths';
import { ExternalLink, Tone } from './ui';

type ItemCardProps = {
  item: Item;
  paths: HarcerzPaths;
  /** Show which digest the item is from (lists across digests). */
  showDigest?: boolean;
  actions?: ReactNode;
};

export function ItemCard({ item, paths, showDigest = false, actions }: ItemCardProps) {
  const author = item.author || item.account_name || 'Nieznany autor';
  return (
    <article className={`harcerz-item harcerz-item--${item.review_status}`} id={`item-${item.id}`}>
      <div className="harcerz-item__main">
        <div className="harcerz-item__meta">
          {item.account_id ? (
            <Link className="harcerz-item__author" href={paths.account(item.account_id)} prefetch={false}>
              {author}
            </Link>
          ) : (
            <span className="harcerz-item__author">{author}</span>
          )}
          <span>{item.platform}</span>
          {item.posted_at && <time dateTime={item.posted_at}>{formatDateTime(item.posted_at)}</time>}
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
          <Tone tone={reviewStatusTone(item.review_status)}>{reviewStatusLabel(item.review_status)}</Tone>
          {showDigest && item.story_title && <span>{item.story_title}</span>}
          <ExternalLink href={item.url}>Otwórz post</ExternalLink>
        </div>
      </div>
      {actions && <div className="harcerz-item__actions">{actions}</div>}
    </article>
  );
}

export function StoryBlock({ story, paths }: { story: Story; paths: HarcerzPaths }) {
  return (
    <section className="harcerz-story">
      <div className="harcerz-story__head">
        <h3 className="harcerz-story__title">{story.title ?? 'Pozostałe'}</h3>
        {story.category && <Tone tone="light-gray">{story.category}</Tone>}
        {story.is_follow_up && <Tone tone="warning">kontynuacja</Tone>}
        <span className="harcerz-muted">{plural(story.items.length, POSTS)}</span>
      </div>
      {story.summary && <p className="harcerz-story__summary">{story.summary}</p>}
      {story.title === null && !story.summary && (
        <p className="harcerz-story__summary">Posty, które nie pasują do żadnej historii.</p>
      )}
      <div className="harcerz-items">
        {story.items.map((item) => (
          <ItemCard key={item.id} item={item} paths={paths} />
        ))}
      </div>
    </section>
  );
}
