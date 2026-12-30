import type { CollectionConfig } from 'payload'
import { authenticated } from '../access/authenticated'
import { isCoachOrAdmin, isAdmin } from '@/access/attendance'
import { isAdminField } from '@/access/user-access'
import { pairingFormats } from '@/lib/chess/tournament-pairings'
import { slugField } from 'payload'

export const Tournaments: CollectionConfig = {
  slug: 'tournaments',
  admin: {
    group: 'Chess & Learning',
    useAsTitle: 'name',
    defaultColumns: ['name', 'category', 'format', 'startDate', 'isFeatured'],
  },
  access: {
    create: isCoachOrAdmin,
    read: authenticated,
    update: isCoachOrAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      label: 'Tournament Name',
      admin: {
        placeholder: 'e.g., Tata Steel Masters 2026 or Academy Winter Cup',
      },
    },
    slugField({
      fieldToUse: 'name',
    }),
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'popular_tournament',
      label: 'Tournament Category',
      options: [
        { label: 'Popular / World Tournament', value: 'popular_tournament' },
        { label: 'Student / Academy Tournament', value: 'student_tournament' },
      ],
    },
    {
      name: 'type',
      type: 'select',
      defaultValue: 'super_tournament',
      options: [
        { label: 'World Championship', value: 'world_championship' },
        { label: 'Super Tournament', value: 'super_tournament' },
        { label: 'FIDE Open / Circuit', value: 'fide_open' },
        { label: 'Academy Championship', value: 'academy_championship' },
        { label: 'Batch Sparring / League', value: 'batch_sparring' },
      ],
    },
    {
      name: 'format',
      type: 'select',
      defaultValue: 'classical',
      options: [
        { label: 'Classical', value: 'classical' },
        { label: 'Rapid', value: 'rapid' },
        { label: 'Blitz', value: 'blitz' },
        { label: 'Bullet', value: 'bullet' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startDate',
          type: 'date',
          index: true,
          label: 'Start Date',
          admin: {
            width: '50%',
          },
        },
        {
          name: 'endDate',
          type: 'date',
          label: 'End Date',
          admin: {
            width: '50%',
          },
        },
      ],
    },
    {
      name: 'location',
      type: 'text',
      label: 'Location / Platform',
      admin: {
        placeholder: 'e.g., Wijk aan Zee, Netherlands or Lichess / Academy Center',
      },
    },
    {
      name: 'bannerImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Banner Image (Optional)',
    },
    {
      name: 'description',
      type: 'richText',
      label: 'Tournament Description & Standings Summary',
    },
    {
      name: 'externalLink',
      type: 'text',
      label: 'Official Link / Chess-Results URL',
    },
    {
      name: 'isFeatured',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Feature on Homepage & Tournaments Hub',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'players',
      type: 'array',
      label: 'Player Standings',
      access: { update: ({ doc }) => !doc?.competitionRounds?.length },
      fields: [
        { name: 'playerName', type: 'text', required: true },
        {
          name: 'userRef',
          type: 'relationship',
          relationTo: 'users',
          label: 'Academy Student (Optional)',
          access: {
            read: ({ req }) =>
              Boolean(req.user && (isAdminField({ req }) || req.user.roles.includes('coach'))),
          },
        },
        { name: 'rating', type: 'number', label: 'FIDE/Club Rating' },
        { name: 'score', type: 'number', label: 'Score (points)', defaultValue: 0 },
        { name: 'rank', type: 'number', label: 'Final Rank' },
        { name: 'country', type: 'text', label: 'Country Code (e.g., IND)' },
      ],
    },
    {
      name: 'rounds',
      type: 'array',
      label: 'Round Results',
      fields: [
        { name: 'roundNumber', type: 'number', required: true },
        { name: 'games', type: 'relationship', relationTo: 'games', hasMany: true },
      ],
    },
    {
      name: 'registrationOpen',
      type: 'checkbox',
      defaultValue: false,
      label: 'Registration Open',
      admin: { position: 'sidebar' },
    },
    {
      name: 'pairingFormat',
      type: 'select',
      options: [
        { label: 'Swiss (academy rules)', value: pairingFormats[0] },
        { label: 'Round-robin', value: pairingFormats[1] },
        { label: 'Arena', value: 'arena' },
        { label: 'Knockout', value: pairingFormats[2] },
        { label: 'FIDE Dutch Swiss (BBP Pairings 6)', value: 'fide-dutch' },
      ],
      admin: { description: 'Choose a format to manage pairings from Coach → Tournaments.' },
      access: {
        update: ({ req, doc }) => isAdminField({ req }) && !doc?.competitionRounds?.length,
      },
    },
    {
      name: 'competitionRules',
      type: 'json',
      access: { update: ({ doc }) => !doc?.competitionRounds?.length },
    },
    {
      name: 'fideRounds',
      type: 'number',
      min: 1,
      max: 15,
      defaultValue: 5,
      access: {
        update: ({ req, doc }) => isAdminField({ req }) && !doc?.competitionRounds?.length,
      },
    },
    {
      name: 'fideTopColor',
      type: 'select',
      options: ['white', 'black'],
      defaultValue: 'white',
      access: {
        update: ({ req, doc }) => isAdminField({ req }) && !doc?.competitionRounds?.length,
      },
    },
    {
      name: 'resultsPublishedAt',
      type: 'date',
      admin: { readOnly: true, position: 'sidebar' },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'competitionRounds',
      type: 'json',
      admin: { hidden: true },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'checkoutHolds',
      type: 'json',
      admin: { hidden: true },
      access: { read: isAdminField, create: () => false, update: () => false },
    },
    { name: 'maxParticipants', type: 'number', label: 'Max Participants' },
    { name: 'entryFee', type: 'number', label: 'Entry Fee (₹)', defaultValue: 0 },
    { name: 'prizePool', type: 'text', label: 'Prize Pool Description' },
  ],
  timestamps: true,
}
