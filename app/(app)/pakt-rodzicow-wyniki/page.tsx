import Link from 'next/link';
import PactCounter from '@/components/PactCounter';
import PactStatsTable from '@/components/PactStatsTable';
import { getCachedPactStats, statsQuery, type PactStats } from '@/lib/stats';
import { errorSummary } from '@/lib/log';

const capitalize = (name: string) => name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();

/** Link to an upper drill-down level; URLSearchParams encodes names containing &, # or spaces. */
const levelHref = (params: Record<string, string>) => {
  const query = new URLSearchParams(params).toString();
  return `/pakt-rodzicow-wyniki${query ? `?${query}` : ''}`;
};

export default async function PaktRodzicowWyniki({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = statsQuery(await searchParams);
  const { voivodship, district, county } = query;

  let stats: PactStats | null = null;
  try {
    stats = await getCachedPactStats(query);
  } catch (error) {
    console.error('Error getting statistics:', errorSummary(error));
  }
  // a new position gets fresh counters, so they count up again
  const counterKey = levelHref(query);

  const getBackTo = () => {
    if (!voivodship) {
      return null;
    } else if (!district) {
      return <Link href={levelHref({})}>← Cofnij do: Cała Polska</Link>;
    } else if (!county) {
      return <Link href={levelHref({ voivodship })}>← Cofnij do: Województwo {capitalize(voivodship)}</Link>;
    } else {
      return <Link href={levelHref({ voivodship, district })}>← Cofnij do: Powiat {capitalize(district)}</Link>;
    }
  };

  const getDrillDownTitle = () => {
    if (!voivodship) {
      return "Cała Polska";
    } else if (!district) {
      return `Województwo ${capitalize(voivodship)}`;
    } else if (!county) {
      return `Powiat ${capitalize(district)}`;
    } else {
      return `Gmina ${capitalize(county)}`;
    }
  };

  return (
    <main className="bg-white">
      {/* Large tile with totals */}
      <section className="mt-32 mb-16">
        <div className="flex flex-col items-center justify-between bg-[url(/images/card-bg-02.webp)] bg-auto bg-top text-(--main-accent) w-[90%] lg:w-3/4 mx-auto my-8 rounded-[50px]">
          <div className="flex flex-col items-center justify-between w-[90%] lg:w-3/4 my-8 lg:my-24">
            <p className="text-5xl lg:text-8xl font-title text-center">PAKT RODZICÓW</p>
            <p className="text-sm lg:text-xl font-sans pb-12">Statystyki</p>
            <p className="text-sm lg:text-xl font-sans pb-8"><b>{getBackTo()}</b></p>
            <p className="text-3xl lg:text-6xl font-title text-white pb-8">{getDrillDownTitle()}</p>
            <div className="flex flex-col lg:flex-row items-center justify-between w-full pb-8 lg:space-x-8">
              <div className="my-4 w-full">
                <PactCounter
                  key={`children${counterKey}`}
                  value={stats?.numberOfChildren}
                  font="font-title"
                  fontSize="text-8xl"
                  background="bg-white"
                  foreground="text-(--foreground)"
                  subtext="dzieci objętych Paktem"
                  subtextFont="font-menu"
                  type="children"
                  voivodship={voivodship}
                  district={district}
                  county={county}
                />
              </div>
              <div className="my-4 w-full">
                <PactCounter
                  key={`schools${counterKey}`}
                  value={stats?.numberOfSchools}
                  type="schools"
                  font="font-title"
                  fontSize="text-8xl"
                  background="bg-white"
                  foreground="text-(--foreground)"
                  subtext="zarejestrowanych szkół"
                  subtextFont="font-menu"
                  voivodship={voivodship}
                  district={district}
                  county={county}
                />
              </div>
            </div>
            <Link className="flex justify-center bg-(--secondary-accent) rounded-3xl mt-4 p-4 hover:bg-(--background) w-full" href="pakt-rodzicow">
              <span className="text-lg lg:text-2xl font-title text-(--foreground) text-center">Podpisz PAKT</span>
            </Link>
          </div>
        </div>
      </section>
      {/* Ranking województw */}
      <section className="flex flex-col items-center bg-(--main-accent) rounded-3xl w-[90%] lg:w-3/4 mx-auto mb-16">
        <div className="text-(--foreground) w-[90%] lg:w-3/4 my-8 lg:my-24">
          {stats ? (
            <PactStatsTable stats={stats.breakdown} voivodship={voivodship} district={district} county={county} />
          ) : (
            <div className="py-8 text-center">
              <p className="text-xl font-menu text-red-500">Nie udało się pobrać statystyk</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
