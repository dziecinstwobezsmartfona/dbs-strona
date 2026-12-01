// Harcerz group on the admin dashboard (admin.dashboard.widgets), built like the Collections widget (Payload's
// CollectionCards): the same Card and "+" Button, so it works the same way. The cards render at once; the counts
// stream in from a Suspense child, so a slow harcerz-api never delays the dashboard.
import { Button, Card, Pill } from '@payloadcms/ui';
import Link from 'next/link';
import type { WidgetServerProps } from 'payload';
import { Suspense } from 'react';
import { checkRole } from '@/collections/users/access/checkRole';
import { hrefWith } from '@/lib/harcerz/params';
import { getSummaryCached } from '@/lib/harcerz/summaryCache';
import { harcerzPaths, type HarcerzPaths } from './paths';
import './harcerz.scss';

type Counts = { pendingItems: number; pendingProposals: number; pendingSince: string };

function Count({ value }: { value: number | undefined }) {
  if (value === undefined) return null;
  return (
    <Pill pillStyle={value > 0 ? 'warning' : 'light-gray'} size="small" aria-label={`${value} do decyzji`}>
      {value}
    </Pill>
  );
}

function Cards({ paths, canAct, counts }: { paths: HarcerzPaths; canAct: boolean; counts: Counts | null }) {
  const pendingHref = hrefWith(paths.items, {}, { review_status: 'pending', since: counts?.pendingSince ?? null });
  return (
    <ul className="harcerz-widget__card-list">
      <li>
        <Card
          id="card-harcerz-pending"
          title="Publikacje do przejrzenia"
          titleAs="h3"
          href={pendingHref}
          buttonAriaLabel="Pokaż publikacje do przejrzenia"
          actions={<Count value={counts?.pendingItems} />}
        />
      </li>
      <li>
        <Card
          id="card-harcerz-items"
          title="Do przetworzenia"
          titleAs="h3"
          href={paths.items}
          buttonAriaLabel="Pokaż wybrane publikacje do przetworzenia"
        />
      </li>
      <li>
        <Card
          id="card-harcerz-accounts"
          title="Źródła"
          titleAs="h3"
          href={paths.accounts}
          buttonAriaLabel="Pokaż źródła"
          actions={
            canAct ? (
              <Button
                aria-label="Dodaj źródło"
                buttonStyle="icon-label"
                el="link"
                icon="plus"
                iconStyle="with-border"
                round
                to={hrefWith(paths.accounts, {}, { add: 1 })}
              />
            ) : undefined
          }
        />
      </li>
      <li>
        <Card
          id="card-harcerz-proposals"
          title="Propozycje źródeł"
          titleAs="h3"
          href={paths.proposals}
          buttonAriaLabel="Pokaż propozycje źródeł"
          actions={<Count value={counts?.pendingProposals} />}
        />
      </li>
    </ul>
  );
}

async function CardsWithCounts({ paths, canAct }: { paths: HarcerzPaths; canAct: boolean }) {
  const result = await getSummaryCached();
  if (!result.ok) {
    return (
      <>
        <Cards paths={paths} canAct={canAct} counts={null} />
        <p className="harcerz-muted harcerz-widget__note">Liczniki niedostępne.</p>
      </>
    );
  }
  const { pending_items, pending_proposals, pending_since } = result.data;
  const counts = { pendingItems: pending_items, pendingProposals: pending_proposals.add + pending_proposals.remove, pendingSince: pending_since };
  return <Cards paths={paths} canAct={canAct} counts={counts} />;
}

export function HarcerzWidget({ req }: WidgetServerProps) {
  const paths = harcerzPaths(req.payload.config.routes.admin);
  const canAct = checkRole(['admin', 'editor'], req.user);
  return (
    <div className="harcerz-widget">
      <div className="harcerz-widget__group">
        <h2 className="harcerz-widget__label">
          <Link href={paths.overview} prefetch={false}>
            Harcerz
          </Link>
        </h2>
        <Suspense fallback={<Cards paths={paths} canAct={canAct} counts={null} />}>
          <CardsWithCounts paths={paths} canAct={canAct} />
        </Suspense>
      </div>
    </div>
  );
}
