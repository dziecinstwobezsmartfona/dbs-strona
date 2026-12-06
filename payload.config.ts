import { buildConfig } from "payload";
import { mongooseAdapter } from "@payloadcms/db-mongodb";
import { BlocksFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import { brevoAdapter } from "./lib/BrevoAdapter";
import { s3Storage } from '@payloadcms/storage-s3';

import { S3ClientConfig } from '@aws-sdk/client-s3';

import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

import { Users } from "./collections/users/config";
import { Media } from "./collections/Media";
import { Articles } from "./collections/Articles";
import { Schools } from "./collections/Schools";
import { Activities } from "./collections/Activities";
import { SearchIndex } from "./collections/SearchIndex";
import { SiteSettings } from "./globals/SiteSettings";
import { YouTubeBlock } from "./blocks/YouTube";
import { syncStaticPages } from "./lib/search/syncStaticPages";
import { getEnv } from "./lib/env";


const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const env = getEnv();

const s3Config: S3ClientConfig = {
  endpoint: env.AWS_ENDPOINT_URL,
  region: env.AWS_DEFAULT_REGION,
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  },
};

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      graphics: {
        Logo: '/components/Logo#Logo',
        Icon: '/components/Logo#Icon',
      },
      // Harcerz panel: custom views backed by harcerz-api (lib/harcerz). Each view checks the login itself,
      // because Payload doesn't run its admin access check for custom views. `exact` so unknown paths are 404.
      views: {
        harcerz: {
          path: '/harcerz',
          exact: true,
          Component: '/components/admin/harcerz/views/OverviewView#OverviewView',
          meta: { title: 'Harcerz' },
        },
        harcerzDigest: {
          path: '/harcerz/digests/:date',
          exact: true,
          Component: '/components/admin/harcerz/views/DigestView#DigestView',
          meta: { title: 'Harcerz – digest' },
        },
        harcerzItems: {
          path: '/harcerz/items',
          exact: true,
          Component: '/components/admin/harcerz/views/ItemsView#ItemsView',
          meta: { title: 'Harcerz – do przetworzenia' },
        },
        harcerzAccounts: {
          path: '/harcerz/accounts',
          exact: true,
          Component: '/components/admin/harcerz/views/AccountsView#AccountsView',
          meta: { title: 'Harcerz – źródła' },
        },
        harcerzAccount: {
          path: '/harcerz/accounts/:id',
          exact: true,
          Component: '/components/admin/harcerz/views/AccountView#AccountView',
          meta: { title: 'Harcerz – źródło' },
        },
        harcerzProposals: {
          path: '/harcerz/proposals',
          exact: true,
          Component: '/components/admin/harcerz/views/ProposalsView#ProposalsView',
          meta: { title: 'Harcerz – propozycje źródeł' },
        },
      },
      afterNavLinks: ['/components/admin/harcerz/HarcerzNav#HarcerzNav'],
    },
    // Payload always adds the Collections widget, but sets the default layout only when none is given, so
    // Collections is listed here too. Users who saved their own layout add Harcerz with "add widget".
    dashboard: {
      widgets: [
        {
          slug: 'harcerz',
          label: 'Harcerz',
          Component: '/components/admin/harcerz/HarcerzWidget#HarcerzWidget',
          minWidth: 'medium',
        },
      ],
      defaultLayout: [
        { widgetSlug: 'collections', width: 'full' },
        { widgetSlug: 'harcerz', width: 'full' },
      ],
    },
  },
  collections: [Users, Media, Articles, Schools, Activities, SearchIndex],
  globals: [SiteSettings],
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      BlocksFeature({ blocks: [YouTubeBlock] }),
    ],
  }),
  onInit: async (payload) => {
    try {
      await syncStaticPages(payload);
    } catch (error) {
      console.error('Static page search sync failed:', error);
    }
  },
  secret: env.PAYLOAD_SECRET,
  // The login cookie is only honoured on requests from the site's own origin (Origin header, or
  // Sec-Fetch-Site same-origin/same-site when there is none). The admin is used on this origin only.
  // serverURL is left unset on purpose: it would make media URLs absolute.
  csrf: [new URL(env.FRONTEND_URL).origin],
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: mongooseAdapter({
    url: env.DATABASE_URL,
  }),
  sharp,
  plugins: [
    s3Storage({
      collections: {
        media: true,
      },
      bucket: env.AWS_S3_BUCKET_NAME,
      config: s3Config,
    }),
  ],
  email: brevoAdapter({
    apiKey: env.BREVO_API_KEY,
    defaultFromAddress: 'noreply@dziecinstwobezsmartfona.pl',
    defaultFromName: 'Dzieciństwo Bez Smartfona',
  }),
});
