import { isAdmin, isAdminField } from '@/access/user-access'
import type { CollectionConfig } from 'payload'

export const Contact: CollectionConfig = {
    slug: 'contact',
    admin: {
        group: 'Communications & Logs',
        useAsTitle: 'subject',
    },
    access: {
        read: isAdmin,
        create: () => true, // Allow anyone to create (submit form)
        update: isAdmin,
        delete: isAdmin,
    },
    hooks: {
        afterChange: [async ({ doc, previousDoc, operation, req }) => {
            if (operation !== 'update' || !doc.read || previousDoc.read || !isAdmin({ req })) return doc

            await req.payload.create({
                collection: 'audit-logs',
                req,
                data: {
                    action: 'contact_reviewed',
                    severity: 'info',
                    performedBy: req.user?.id,
                    inquiry: doc.id,
                },
            })
            return doc
        }],
    },
    fields: [
        {
            name: 'name',
            type: 'text',
            required: true,
        },
        {
            name: 'email',
            type: 'email',
            required: true,
        },
        {
            name: 'subject',
            type: 'text',
            required: true,
        },
        {
            name: 'message',
            type: 'textarea',
            required: true,
        },
        {
            name: 'read',
            type: 'checkbox',
            defaultValue: false,
            access: { create: isAdminField },
            admin: {
                position: 'sidebar'
            }
        }
    ],
}
