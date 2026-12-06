import { getPayload } from 'payload';
import configPromise from '@payload-config';
import FanipayWidget from '@/components/FanipayWidget';
import { fanimaniWidgetUrl } from '@/lib/fanimani';

export default async function Wspieram() {
    const payload = await getPayload({ config: configPromise });
    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 });
    const widgetUrl = fanimaniWidgetUrl(settings.donations?.fanimaniWidgetId);

    return (
        <main className="flex w-screen min-h-screen items-start justify-center bg-(--main-accent)">

            {/* Two boxes layout - one for description, one for the fanipay widget */}
            <div className="flex w-full mx-[10%] pt-48 z-1">
                <div className="flex flex-col items-start justify-center md:flex-row md:items-center">
                    <div className="flex flex-col md:w-1/2 md:mr-8 text-(--foreground)">
                        <p className="text-3xl lg:text-5xl/16 font-title pb-8">Dzieciństwo mija tylko raz</p>
                        <p className="text-sm lg:text-lg font-sans pb-4">Wspierając Fundację „Dzieciństwo Bez Smartfona”, pomagasz tworzyć świat, w którym dzieci mogą rozwijać się w swoim tempie, budować prawdziwe relacje i odkrywać rzeczywistość poza ekranem.</p>
                        <p className="text-sm lg:text-lg font-sans pb-4">Wierzymy, że dzieci zasługują na dzieciństwo pełne zabawy, przyjaźni, ruchu i ciekawości świata. Dlatego wspieramy rodziców, edukujemy społeczeństwo i działamy na rzecz ograniczenia zbyt wczesnego dostępu do smartfonów i mediów społecznościowych.</p>
                        <p className="text-sm lg:text-lg font-sans pb-4"><b>Twoja darowizna to realne wsparcie dla działań, które chronią zdrowie i rozwój dzieci i młodzieży.</b></p>
                        <p className="text-sm lg:text-lg font-sans pb-4">Razem możemy sprawić, że więcej dzieci będzie patrzeć na świat własnymi oczami, a nie przez ekran telefonu. ❤️</p>
                    </div>
                    {/* Fanipay widget; the ID is set in the CMS (Konfiguracja strony → Darowizny) */}
                    <div className="my-16 md:my-auto md:w-1/2 md:ml-8">
                        {widgetUrl ? (
                            <FanipayWidget scriptUrl={widgetUrl} />
                        ) : (
                            <p className="text-sm lg:text-lg font-sans text-(--foreground)">Formularz wpłat jest chwilowo niedostępny.</p>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}
