import type { CollectionConfig } from 'payload'
import { revalidatePath } from 'next/cache';
import { activityToSearchDoc } from '@/lib/search/toSearchDoc';
import { removeSearchDoc, upsertSearchDoc } from '@/lib/search/sync';
import editor from '@/collections/users/access/editor';
import { authenticated } from '@/collections/users/access/authenticated';

export const Activities: CollectionConfig = {
    slug: 'activities',
    labels: {
        singular: 'Działanie',
        plural: 'Działania'
    },
    access: {
        // The site reads activities through the Local API (/dzialam, search), which skips access rules,
        // and shows only visible ones. The REST API is for logged-in users, so hidden activities stay private.
        read: authenticated,
        create: editor,
        update: editor,
        delete: editor,
    },
    fields: [
        {
            name: 'order',
            label: 'Kolejność',
            type: 'number',
            required: true,
        },
        {
            name: 'name',
            label: 'Nazwa działania',
            type: 'text',
            required: true,
        },
        {
            name: 'description',
            label: 'Opis działania',
            type: 'text',
            required: true,
        },
        {
            name: 'image',
            label: 'Ilustracja',
            type: 'upload',
            relationTo: 'media',
            required: false,
        },
        {
            name: 'link',
            label: 'Link',
            type: 'text',
            required: false,
        },
        {
            name: 'role',
            label: 'Rola',
            type: 'select',
            hasMany: true,
            required: false,
            options: [
                'rodzic',
                'nauczyciel',
            ]
        },
        {
            name: 'visible',
            label: 'Widoczne na stronie',
            type: 'checkbox',
            defaultValue: true,
        },
    ],
    hooks: {
        afterChange: [
            async ({ doc, req }) => {
                if (doc.visible) {
                    await upsertSearchDoc(req.payload, activityToSearchDoc(doc), req);
                } else {
                    await removeSearchDoc(req.payload, 'activity', String(doc.id), req);
                }
                revalidatePath('/', 'layout');
            },
        ],
        afterDelete: [
            async ({ id, req }) => {
                await removeSearchDoc(req.payload, 'activity', String(id), req);
                revalidatePath('/', 'layout');
            },
        ],
    }
}
