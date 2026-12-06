/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { MongoMemoryServer } from 'mongodb-memory-server'
import { buildConfig, getPayload, type Payload } from 'payload'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { Users } from '@/collections/users/config'
import { Media } from '@/collections/Media'
import { Articles } from '@/collections/Articles'
import { SearchIndex } from '@/collections/SearchIndex'

let mongod: MongoMemoryServer
let payload: Payload

const content = (blockFields: Record<string, unknown>) => ({
  root: {
    type: 'root', version: 1, direction: null, format: '', indent: 0,
    children: [
      { type: 'paragraph', version: 1, direction: null, format: '', indent: 0, textFormat: 0, textStyle: '', children: [{ type: 'text', version: 1, text: 'Wstęp', detail: 0, format: 0, mode: 'normal', style: '' }] },
      { type: 'block', version: 2, format: '', fields: { id: 'b1', blockName: '', blockType: 'youtube', ...blockFields } },
    ],
  },
})

beforeAll(async () => {
  mongod = await MongoMemoryServer.create()
  payload = await getPayload({
    config: await buildConfig({
      admin: { user: Users.slug },
      collections: [Users, Media, Articles, SearchIndex],
      // the same global editor as payload.config.ts since LOW-8: defaults only, no blocks
      editor: lexicalEditor(),
      secret: 'test-secret',
      db: mongooseAdapter({ url: mongod.getUri('article-editor-test') }),
      typescript: { autoGenerate: false },
    }),
  })
})

afterAll(async () => {
  await payload?.db?.destroy?.()
  await mongod?.stop()
})

describe('Articles.content keeps the YouTube block (LOW-8)', () => {
  it('saves and reads back an article with a YouTube block', async () => {
    const url = 'https://www.youtube.com/watch?v=RG8QPShWrH4'
    const doc = await payload.create({ collection: 'articles', data: { title: 'Z filmem', order: 1, content: content({ url }) } as any, overrideAccess: true })
    const read = await payload.findByID({ collection: 'articles', id: doc.id })
    const block = (read.content as any).root.children.find((n: any) => n.type === 'block')
    expect(block.fields).toMatchObject({ blockType: 'youtube', url })
  })

  it('validates the block fields (a YouTube block without a URL is rejected)', async () => {
    await expect(
      payload.create({ collection: 'articles', data: { title: 'Bez URL', order: 2, content: content({}) } as any, overrideAccess: true }),
    ).rejects.toMatchObject({ status: 400 })
  })
})
