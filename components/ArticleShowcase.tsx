import Link from 'next/link';
import { getPayload, type Where } from 'payload';
import configPromise from '@payload-config';
import ArticleCard from './ArticleCard';
import type { Article } from '@/payload-types';
import { shuffle } from '@/lib/shuffle';

/** Cards in the showcase: one featured plus four. */
const SHOWCASE_SIZE = 5;
/** Latest visible articles the random fillers are picked from. */
const FILLER_POOL = 50;

type Props = {
  slugs?: string[];
  title?: string;
  seeAllHref?: string;
  seeAllLabel?: string;
  className?: string;
  category?: string;
};

export default async function ArticleShowcase({
  slugs = [],
  title = 'Odkrywaj DBS',
  seeAllHref = '/wiedza-i-materialy',
  seeAllLabel = 'Wszystkie materiały',
  className = '',
  category,
}: Props) {
  const payload = await getPayload({ config: configPromise });

  let articles: Article[];

  if (category) {
    const result = await payload.find({
      collection: 'articles',
      where: {
        and: [
          { visible: { equals: true } },
          { category: { in: [category] } },
        ],
      },
      depth: 1,
      sort: 'order',
      limit: SHOWCASE_SIZE,
    });
    articles = result.docs;
  } else {
    const providedSlugs = slugs.slice(0, SHOWCASE_SIZE);

    let specifiedArticles: Article[] = [];
    if (providedSlugs.length > 0) {
      const result = await payload.find({
        collection: 'articles',
        where: {
          and: [
            { visible: { equals: true } },
            { slug: { in: providedSlugs } },
          ],
        },
        depth: 1,
        limit: SHOWCASE_SIZE,
      });
      specifiedArticles = result.docs.sort(
        (a, b) => providedSlugs.indexOf(a.slug) - providedSlugs.indexOf(b.slug),
      );
    }

    const specifiedIds = specifiedArticles.map((a) => a.id);
    const needed = SHOWCASE_SIZE - specifiedArticles.length;

    let fillerArticles: Article[] = [];
    if (needed > 0) {
      const andClauses: Where[] = [{ visible: { equals: true } }];
      if (specifiedIds.length > 0) {
        andClauses.push({ id: { not_in: specifiedIds } });
      }

      const result = await payload.find({
        collection: 'articles',
        where: { and: andClauses },
        depth: 1,
        sort: '-createdAt',
        limit: FILLER_POOL,
      });

      fillerArticles = shuffle(result.docs).slice(0, needed);
    }

    articles = [...specifiedArticles, ...fillerArticles];
  }

  if (articles.length === 0) return null;

  const [featured, ...rest] = articles;

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between pb-6 mb-4 border-b border-(--main-accent)">
        <h2 className="text-4xl lg:text-6xl font-title text-foreground">{title}</h2>
        <Link
          href={seeAllHref}
          className="hidden xl:flex items-center bg-(--main-accent) rounded-3xl px-6 py-4 text-xl lg:text-2xl font-title text-(--foreground) hover:bg-(--secondary-accent) transition-colors"
        >
          {seeAllLabel}
        </Link>
      </div>

      {/*
        Narrow  (<md):  1-column stack
        Medium (md–xl): 2-column grid  →  2 + 2 + 1
        Wide    (xl+):  4-column / 2-row grid; featured card spans cols 1–2, rows 1–2
      */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-4 xl:grid-rows-2 xl:gap-12">
        <div className="xl:col-span-2 xl:row-span-2">
          <ArticleCard article={featured} className="xl:!h-full" titleClassName="xl:text-4xl"/>
        </div>
        {rest.map((card) => (
          <ArticleCard key={card.id} article={card} />
        ))}
      </div>

      <div className="xl:hidden mt-4">
        <Link
          href={seeAllHref}
          className="flex items-center justify-center bg-(--main-accent) rounded-full w-full px-6 py-4 text-xl lg:text-2xl font-title text-(--foreground) hover:bg-(--secondary-accent) transition-colors"
        >
          {seeAllLabel}
        </Link>
      </div>
    </div>
  );
}
