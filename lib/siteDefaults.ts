// Values that were hard-coded in the pages until MED-9. They are the defaults of the SiteSettings fields,
// so the site looks the same until an editor changes them in "Konfiguracja strony".
export const SITE_DEFAULTS = {
  community: {
    whatsappUrl: 'https://chat.whatsapp.com/KKSz0wyUNaGJQD50908mGz?mode=r_c&source_surface=23',
    faqUrl: 'https://drive.google.com/file/d/1PrCJM6r59RLLpfud7lGpMLLuNJyuOl_t/view?usp=sharing',
  },
  organisation: {
    name: 'Fundacja „Dzieciństwo Bez Smartfona”',
    krs: '0001256605',
    nip: '7011300985',
    regon: '545328052',
    addressLine1: 'Aleje Jerozolimskie 109/70',
    addressLine2: '02-011 Warszawa',
    email: 'kontakt@dziecinstwobezsmartfona.pl',
  },
  social: {
    instagramUrl: 'https://www.instagram.com/dziecinstwobezsmartfona/',
    facebookUrl: 'https://www.facebook.com/profile.php?id=61579059807051',
  },
} as const;
