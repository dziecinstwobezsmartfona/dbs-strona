# Dzieciństwo Bez Smartfona (DBS)

A movement uniting families committed to protecting childhood from smartphones and social media. This is the official website for the DBS initiative, built with modern web technologies.

## Project Overview

**Dzieciństwo Bez Smartfona** is a community-driven movement where families collectively commit to:
- Not giving children smartphones before age 14
- Limiting access to social media before age 16
- Building stronger communities of like-minded parents
- Reclaiming childhood from algorithms and screen time

This website serves as the central hub for the movement, providing information about the initiative, allowing parents to sign the Parents' Pact, and connecting families through community channels.

**Built and maintained by [Maciej Piskorski](https://github.com/strixaestas)**, as a volunteer, in spare time. The site is part of the foundation's technology stack, together with the [harcerz-zwiadowca](https://github.com/dziecinstwobezsmartfona/harcerz-zwiadowca) AI agent and its API. An overview of the whole stack is on [my GitHub profile](https://github.com/strixaestas). Commits come from two accounts, both mine: `dziecinstwobezsmartfona` (the foundation's account) and `strixaestas` (my personal account).

## Architecture

```mermaid
flowchart LR
    visitor["Visitors"] --> site
    editor["Editors (CMS admin)"] --> site

    subgraph railway["Railway"]
        site["dbs-strona<br/>Next.js 16 + Payload CMS 3"]
        api["harcerz-api<br/>FastAPI (other repo)"]
        s3[("S3-compatible storage<br/>media")]
    end

    site -- "DATABASE_URL: CMS content, search index" --> mongo[("MongoDB Atlas<br/>+ Atlas Search")]
    site -- "MONGODB_URI: pacts, subscribers, rate limits" --> mongo
    site -- "website images and videos" --> s3
    site --> brevo["Brevo API<br/>transactional, newsletter and campaign emails"]
    site -- "bearer token, private network<br/>zod-validated /v1 contract" --> api
    api --> supabase[("Supabase Postgres<br/>least-privilege role + RLS")]
    agent["harcerz-zwiadowca agent<br/>LangGraph (other repo), local machine"] --> supabase
```

Main design decisions:

- **Untrusted client on public forms.** `POST /api/pakty` validates with zod, looks up the school on the server (`lib/schoolsRegistry.ts`), uses a honeypot, rate limits per IP and per email, applies a 24-hour cooldown to confirmation emails
- **Concurrency handled in the database.** Unique indexes and atomic upserts; a duplicate-key race counts as success (`lib/subscribers.ts`, `lib/models/Pact.ts`). Rate limits are a fixed-window counter in MongoDB with a TTL index (`lib/rateLimit.ts`), so there is no extra Redis service to run
- **Two database connections on purpose.** Payload content (`DATABASE_URL`) and personal data (`MONGODB_URI`) are kept apart, so the personal data can move to its own database without touching the CMS
- **Fail fast on configuration.** `lib/env.ts` and `instrumentation.ts` stop the process at startup with a list of missing or malformed variables, instead of serving 500s that a deploy would treat as healthy
- **Authorization checked on the server.** A role model (admin / editor / viewer) with an access-matrix test of every role against every collection (`collections/access-matrix.test.ts`), server actions and custom admin views check the role again
- **A typed contract with the agent's API.** `lib/harcerz/client.ts` returns typed results instead of throwing, validates every response with zod and has timeouts, failing API doesn't break the admin panel, `lib/harcerz/contract.test.ts` fails when the zod schemas drift from the API's spec
- **Hardening.** Security headers, report-only CSP with a report endpoint, Payload's CSRF origin check, and no personal data in the logs (`lib/log.ts`).
- **Quality gates.** CI runs `npm audit`, typecheck, lint and 730 unit and integration tests (integration tests use an in-memory MongoDB) on every PR, Dependabot used for updating dependencies

## How this is being built

I set the requirements, architecture, the rules for coding, and I review every change. I have used AI coding agents (mostly Claude Code and Cline) to speed up code generation, that's why some Claude-generated commits carry a `Co-Authored-By` line. I enforce testing and blocking CI.

The site was hardened after a structured internal code review (CRIT / HIGH / MED / LOW findings). Each finding was fixed in its own commit with tests, which is why commit messages read "MED-7 fixed: …". [docs/code-review.md](docs/code-review.md) lists the findings and the commits that fixed them.

---

## Tech Stack

| Category | Technology |
|----------|------------|
| **Full-stack Framework** | [Next.js 16](https://nextjs.org) (App Router) |
| **Language** | [TypeScript](https://www.typescriptlang.org) (strict mode) |
| **CMS** | [Payload CMS 3.x](https://payloadcms.com) |
| **Database** | [MongoDB](https://www.mongodb.com) with [Mongoose](https://mongoosejs.com) |
| **Styling** | [TailwindCSS 4](https://tailwindcss.com) + CSS Variables |
| **Forms** | [React Hook Form](https://react-hook-form.com) + [Zod](https://zod.dev) |
| **Media Storage** | S3-compatible object storage (via Payload plugin) |
| **Email Service** | [Brevo](https://brevo.com) API |
| **UI Components** | Custom React components + [Embla Carousel](https://www.embla-carousel.com) |

## Harcerz panel

The Payload admin has a **Harcerz** section (`/admin/harcerz`, plus a dashboard widget and a nav group) for the posts and accounts collected by the [harcerz-zwiadowca](https://github.com/dziecinstwobezsmartfona/harcerz-zwiadowca) agent. Its data lives in a separate service, **harcerz-api**, not in MongoDB.

- **Screens:** overview with digests, a digest with its stories and posts, the queue of selected posts ("Do przetworzenia"), accounts and one account, and account proposals.
- **Who can do what:** viewers can only read. Editors and admins can select or reject posts, accept or dismiss proposals, and add, pause, remove or restore accounts. Every change is checked again on the server (`lib/harcerz/actions.ts`).
- **Code:** `lib/harcerz/` (API client, zod schemas for the `/v1` contract, server actions) and `components/admin/harcerz/` (views, widget, nav).
- **Configuration:** `HARCERZ_API_URL` and `HARCERZ_API_TOKEN` (a read-write token issued for dbs-strona). In production the URL points at harcerz-api over Railway's private network; locally use its public URL. Without them the section shows a "nie skonfigurowano" banner and the rest of the admin works as usual.
- **API contract:** harcerz-api documents it at `/docs`. `lib/harcerz/__fixtures__/openapi.json` is a copy, and `lib/harcerz/contract.test.ts` fails when the zod schemas drift from it. The test file explains how to refresh the copy.

---

## Running locally

1. **Node 22** (the version production runs; see `engines` in `package.json`), then `npm ci`.
2. Copy `.env.example` to `.env.local` and fill it in. The app checks the variables at startup (`lib/env.ts`) and stops with a list of what is missing or malformed. Two notes:
   - `DATABASE_URL` (Payload content) and `MONGODB_URI` (pacts and subscribers) are deliberately separate. They may point at the same database, but keep both.
   - `FRONTEND_URL` must be the address you open, e.g. `http://localhost:3000`: the admin accepts saves only from that origin.
3. `npm run dev` and open `http://localhost:3000` (the admin is at `/admin`).

Useful commands:

| Command | What it does |
|---|---|
| `npm test` | Unit and integration tests (integration tests start an in-memory MongoDB, no setup needed). `npm run test:unit` / `npm run test:int` run one half. |
| `npm run lint`, `npx tsc --noEmit` | Lint and typecheck. CI runs both, the tests and `npm audit` on every PR. |
| `npm run build` | Production build. It needs a real database, because pages are prerendered from it. |
| `npm run generate:types` | Regenerates `payload-types.ts` after a collection or global changes. |

After pointing the app at a different database, clear Next's data cache with `rm -rf .next/cache/fetch-cache`, or the first statistics requests show the previous database's numbers (the cache is kept on disk across restarts).

## License

This project is **source-available, not open source**. The code is public so that it can be read, reviewed and improved by volunteers, but all rights are reserved by the copyright holder.

- You may view the code, fork it on GitHub, and run it locally to evaluate it.
- You may **not** deploy, reuse, redistribute or build on it, or use the DBS name and content, without prior written permission.

See [LICENSE](LICENSE) for the full terms. To request permission, contact the project maintainers.

## Contributing

Volunteers are warmly welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. It explains how to submit changes and the terms under which contributions are accepted.

---

# Dzieciństwo Bez Smartfona (DBS)

Ruch zrzeszający rodziny, które chcą chronić dzieciństwo przed smartfonami i mediami społecznościowymi. To oficjalna strona inicjatywy DBS, zbudowana z użyciem nowoczesnych technologii webowych.

## O projekcie

**Dzieciństwo Bez Smartfona** to oddolny ruch, w którym rodziny wspólnie zobowiązują się do:
- nieprzekazywania dzieciom smartfonów przed ukończeniem 14. roku życia,
- ograniczenia dostępu do mediów społecznościowych przed ukończeniem 16. roku życia,
- budowania silniejszych społeczności rodziców o podobnych wartościach,
- odzyskania dzieciństwa od algorytmów i czasu spędzanego przed ekranem.

Strona jest centralnym miejscem ruchu: przedstawia inicjatywę, pozwala rodzicom podpisać Pakt Rodziców i łączy rodziny poprzez kanały społecznościowe.

**Stronę zbudował i utrzymuje [Maciej Piskorski](https://github.com/strixaestas)**, wolontariacko, w czasie wolnym. Jest częścią stosu technologicznego fundacji, razem z agentem AI [harcerz-zwiadowca](https://github.com/dziecinstwobezsmartfona/harcerz-zwiadowca) i jego API. Architekturę strony i najważniejsze decyzje projektowe opisano w [części angielskiej](#architecture). Commity pochodzą z dwóch kont, obu moich: `dziecinstwobezsmartfona` (konto fundacji) i `strixaestas` (konto prywatne).

---

## Użyte technologie

| Kategoria | Technologia |
|-----------|-------------|
| **Framework full-stack** | [Next.js 16](https://nextjs.org) (App Router) |
| **Język** | [TypeScript](https://www.typescriptlang.org) (tryb strict) |
| **CMS** | [Payload CMS 3.x](https://payloadcms.com) |
| **Baza danych** | [MongoDB](https://www.mongodb.com) z [Mongoose](https://mongoosejs.com) |
| **Stylowanie** | [TailwindCSS 4](https://tailwindcss.com) + zmienne CSS |
| **Formularze** | [React Hook Form](https://react-hook-form.com) + [Zod](https://zod.dev) |
| **Przechowywanie mediów** | Magazyn obiektów zgodny z S3 (przez wtyczkę Payload) |
| **Wysyłka e-maili** | API [Brevo](https://brevo.com) |
| **Komponenty UI** | Własne komponenty React + [Embla Carousel](https://www.embla-carousel.com) |

## Panel Harcerz

W panelu administracyjnym Payload jest sekcja **Harcerz** (`/admin/harcerz`, a także widżet na pulpicie i grupa w menu) z postami i kontami zzebranymi przez agenta [harcerz-zwiadowca](https://github.com/dziecinstwobezsmartfona/harcerz-zwiadowca). Jej dane są w osobnej usłudze **harcerz-api**, a nie w MongoDB.

- **Ekrany:** przegląd z digestami, digest z historiami i postami, kolejka wybranych postów („Do przetworzenia”), lista kont i pojedyncze konto oraz propozycje kont.
- **Kto co może:** przeglądający (viewer) tylko czytają. Redaktorzy i administratorzy wybierają lub odrzucają posty, akceptują lub odrzucają propozycje oraz dodają, wstrzymują, usuwają i przywracają konta. Każda zmiana jest ponownie sprawdzana na serwerze (`lib/harcerz/actions.ts`).
- **Kod:** `lib/harcerz/` (klient API, schematy zod kontraktu `/v1`, akcje serwerowe) i `components/admin/harcerz/` (widoki, widżet, menu).
- **Konfiguracja:** `HARCERZ_API_URL` i `HARCERZ_API_TOKEN` (token do zapisu wydany dla dbs-strona). Na produkcji adres wskazuje harcerz-api w prywatnej sieci Railway, lokalnie używa się jego publicznego adresu. Bez nich sekcja pokazuje komunikat „nie skonfigurowano”, a reszta panelu działa normalnie.
- **Kontrakt API:** harcerz-api opisuje go pod `/docs`. `lib/harcerz/__fixtures__/openapi.json` to jego kopia, a `lib/harcerz/contract.test.ts` nie przechodzi, gdy schematy zod się od niej rozjadą. W pliku testu opisano, jak odświeżyć kopię.

---

## Uruchomienie lokalne

1. **Node 22** (wersja używana na produkcji; zob. `engines` w `package.json`), potem `npm ci`.
2. Skopiuj `.env.example` do `.env.local` i uzupełnij. Aplikacja sprawdza zmienne przy starcie (`lib/env.ts`) i zatrzymuje się z listą brakujących lub błędnych. Dwie uwagi:
   - `DATABASE_URL` (treści Payload) i `MONGODB_URI` (pakty i subskrybenci) są celowo rozdzielone. Mogą wskazywać na tę samą bazę, ale zostaw obie.
   - `FRONTEND_URL` musi być adresem, który otwierasz, np. `http://localhost:3000`: panel admina zapisuje zmiany tylko z tego adresu.
3. `npm run dev` i otwórz `http://localhost:3000` (panel admina: `/admin`).

Przydatne polecenia:

| Polecenie | Co robi |
|---|---|
| `npm test` | Testy jednostkowe i integracyjne (integracyjne uruchamiają MongoDB w pamięci, bez konfiguracji). `npm run test:unit` / `npm run test:int` uruchamiają jedną część. |
| `npm run lint`, `npx tsc --noEmit` | Lint i sprawdzanie typów. CI uruchamia oba, testy i `npm audit` przy każdym PR. |
| `npm run build` | Build produkcyjny. Wymaga prawdziwej bazy, bo strony są z niej prerenderowane. |
| `npm run generate:types` | Odświeża `payload-types.ts` po zmianie kolekcji lub globala. |

Po przełączeniu aplikacji na inną bazę wyczyść pamięć podręczną danych Next (`rm -rf .next/cache/fetch-cache`), inaczej pierwsze zapytania o statystyki pokażą liczby z poprzedniej bazy (pamięć podręczna przetrwa restart).

## Licencja

Ten projekt jest **dostępny w formie kodu źródłowego (source-available), ale nie jest open source**. Kod jest publiczny, aby wolontariusze mogli go czytać, oceniać i ulepszać, ale wszelkie prawa zastrzega podmiot uprawniony z praw autorskich, Fundacja Dzieciństwo Bez Smartfona.

- Możesz przeglądać kod, utworzyć jego fork na GitHubie i uruchomić go lokalnie w celu oceny.
- **Nie możesz** wdrażać go, wykorzystywać ponownie, rozpowszechniać ani budować na jego podstawie, a także używać nazwy DBS i treści ruchu, bez uprzedniej pisemnej zgody.

Pełne warunki znajdziesz w pliku [LICENSE](LICENSE). Aby uzyskać zgodę, skontaktuj się z opiekunami projektu.

## Współtworzenie

Wolontariusze są mile widziani. Najpierw przeczytaj [CONTRIBUTING.md](CONTRIBUTING.md#polski). Opisano tam, jak zgłaszać zmiany oraz na jakich zasadach przyjmujemy wkłady.
