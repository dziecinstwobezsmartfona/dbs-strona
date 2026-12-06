import Image from 'next/image';
import Link from 'next/link';
import type { Article } from '@/payload-types';

type Props = {
  /** A visible article loaded with depth >= 1, so coverImage is populated */
  article: Article;
  className?: string;
  titleClassName?: string;
};

export default function ArticleCard({ article, className = '', titleClassName = 'text-lg' }: Props) {
  // callers only pass visible articles (they query visible: true); without a cover image the card is skipped
  const cover = typeof article.coverImage === 'object' ? article.coverImage : null;
  const imageUrl = cover?.url;
  if (!imageUrl) return null;

  return (
    <Link href={`/${article.slug}`}>
      <div className={`flex flex-col justify-between overflow-hidden h-[400px] bg-gray-100 rounded-3xl shadow-md transition-transform hover:scale-[1.05] hover:bg-background focus:outline-none text-lg ${className}`}>
        <div className="h-1/2 relative">
          <Image
            src={imageUrl}
            alt={cover?.alt || article.title}
            fill={true}
            sizes="50vw"
            className="object-cover"
            priority={false} // ← set true only if above the fold
            loading="eager"
          />
        </div>

        <div className="h-1/2 flex flex-col justify-between">
          <div className="p-4 flex flex-col justify-begin">
            <h3 className={`font-semibold leading-tight mb-auto ${titleClassName}`}>
              {article.title}
            </h3>
          </div>

          <div className="p-4 flex flex-row h-[20%] justify-end items-center">
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>

      </div>
    </Link>
  );
}