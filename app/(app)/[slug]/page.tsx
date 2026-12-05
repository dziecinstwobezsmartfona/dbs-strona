import Article from '@/components/Article';

export const dynamic = 'force-dynamic';

export default async function ZasobyArtykul({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;

    return (
        <Article slug={slug} />
    );
}
