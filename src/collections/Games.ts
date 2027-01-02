import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig } from 'payload'
import { authenticated } from '../access/authenticated'
import { isCoachOrAdmin, isAdmin } from '@/access/attendance'
import { parseSinglePgn } from '@/utilities/pgnParser'
import { sanitizePGN } from '@/utilities/sanitizeChessInput'

export const Games: CollectionConfig = {
  slug: 'games',
  admin: {
    group: 'Chess & Learning',
    useAsTitle: 'title',
    defaultColumns: ['title', 'gameType', 'tournament', 'result', 'eco', 'totalMoves', 'datePlayed'],
    components: { beforeList: ['@/components/admin/pgn-import#PgnImport'] },
  },
  access: {
    create: isCoachOrAdmin,
    read: authenticated,
    update: isCoachOrAdmin,
    delete: isAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data || !data.pgn) return data

        data.pgn = sanitizePGN(data.pgn)

        try {
          const parsed = parseSinglePgn(data.pgn)
          const headers = parsed.headers

          // Auto-generate title if missing
          if (!data.title) {
            const whiteName = data.white?.name || headers.white || 'White'
            const blackName = data.black?.name || headers.black || 'Black'
            const res = data.result || headers.result || '*'
            data.title = `${whiteName} vs ${blackName} (${res})`
          }

          // Populate White Player
          data.white = data.white || {}
          if (!data.white.name && headers.white) {
            data.white.name = headers.white
          }
          if (!data.white.rating && headers.whiteElo) {
            data.white.rating = headers.whiteElo
          }
          const validTitles = ['None', 'GM', 'IM', 'FM', 'WGM', 'WIM', 'WFM', 'CM']
          const sanitizeTitle = (t?: string) => {
            if (!t) return 'None'
            const up = t.trim().toUpperCase()
            return validTitles.includes(up) ? up : 'None'
          }

          if ((!data.white.fideTitle || data.white.fideTitle === 'None') && headers.whiteTitle) {
            data.white.fideTitle = sanitizeTitle(headers.whiteTitle)
          }

          // Populate Black Player
          data.black = data.black || {}
          if (!data.black.name && headers.black) {
            data.black.name = headers.black
          }
          if (!data.black.rating && headers.blackElo) {
            data.black.rating = headers.blackElo
          }
          if ((!data.black.fideTitle || data.black.fideTitle === 'None') && headers.blackTitle) {
            data.black.fideTitle = sanitizeTitle(headers.blackTitle)
          }

          // Result mapping
          if ((!data.result || data.result === '*') && headers.result) {
            if (headers.result === '1-0') data.result = '1-0'
            else if (headers.result === '0-1') data.result = '0-1'
            else if (headers.result === '1/2-1/2') data.result = '1/2-1/2'
          }

          // ECO & Opening
          if (!data.eco && headers.eco) {
            data.eco = headers.eco
          }
          if (!data.openingName) {
            if (headers.opening && headers.variation) {
              data.openingName = `${headers.opening}: ${headers.variation}`
            } else if (headers.opening) {
              data.openingName = headers.opening
            }
          }

          // Round
          if (!data.round && headers.round) {
            data.round = headers.round
          }

          // Initial FEN if present in PGN
          if (!data.initialFen && headers.fen) {
            data.initialFen = headers.fen
          }

          // Total moves
          data.totalMoves = parsed.totalMoves
        } catch (e) {
          console.error('Error auto-parsing PGN:', e)
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'importFingerprint', type: 'text', unique: true, admin: { hidden: true },
      access: { read: () => false, create: ({ req }) => req.context.bulkGameImport === true, update: () => false },
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'Game Title',
      admin: {
        description: 'Auto-generated from PGN headers if left blank',
      },
    },
    {
      name: 'gameType',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'popular_tournament',
      label: 'Game Category',
      options: [
        { label: 'Popular / World Tournament Game', value: 'popular_tournament' },
        { label: 'Academy Student Game', value: 'student_game' },
        { label: 'Coaching Study / Masterclass', value: 'coaching_exercise' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'tournament',
      type: 'relationship',
      relationTo: 'tournaments',
      label: 'Tournament / Event',
      admin: {
        position: 'sidebar',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'round',
          type: 'text',
          label: 'Round',
          admin: {
            width: '33%',
            placeholder: 'e.g. 5 or Finals',
          },
        },
        {
          name: 'datePlayed',
          type: 'date',
          index: true,
          label: 'Date Played',
          admin: {
            width: '33%',
          },
        },
        {
          name: 'result',
          type: 'select',
          required: true,
          index: true,
          defaultValue: '*',
          label: 'Result',
          options: [
            { label: '1 - 0 (White won)', value: '1-0' },
            { label: '0 - 1 (Black won)', value: '0-1' },
            { label: '1/2 - 1/2 (Draw)', value: '1/2-1/2' },
            { label: '* (Ongoing / Unknown)', value: '*' },
          ],
          admin: {
            width: '34%',
          },
        },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Players',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'white',
                  type: 'group',
                  label: 'White Player',
                  admin: {
                    width: '50%',
                  },
                  fields: [
                    {
                      name: 'name',
                      type: 'text',
                      required: true,
                      label: 'Player Name',
                    },
                    {
                      name: 'fideTitle',
                      type: 'select',
                      defaultValue: 'None',
                      options: [
                        { label: 'None', value: 'None' },
                        { label: 'GM', value: 'GM' },
                        { label: 'IM', value: 'IM' },
                        { label: 'FM', value: 'FM' },
                        { label: 'WGM', value: 'WGM' },
                        { label: 'WIM', value: 'WIM' },
                        { label: 'WFM', value: 'WFM' },
                        { label: 'CM', value: 'CM' },
                      ],
                    },
                    {
                      name: 'rating',
                      type: 'number',
                      label: 'Rating / Elo',
                    },
                    {
                      name: 'student',
                      type: 'relationship',
                      relationTo: 'users',
                      filterOptions: studentOptions,
                      label: 'Academy Student (Optional link)',
                    },
                  ],
                },
                {
                  name: 'black',
                  type: 'group',
                  label: 'Black Player',
                  admin: {
                    width: '50%',
                  },
                  fields: [
                    {
                      name: 'name',
                      type: 'text',
                      required: true,
                      label: 'Player Name',
                    },
                    {
                      name: 'fideTitle',
                      type: 'select',
                      defaultValue: 'None',
                      options: [
                        { label: 'None', value: 'None' },
                        { label: 'GM', value: 'GM' },
                        { label: 'IM', value: 'IM' },
                        { label: 'FM', value: 'FM' },
                        { label: 'WGM', value: 'WGM' },
                        { label: 'WIM', value: 'WIM' },
                        { label: 'WFM', value: 'WFM' },
                        { label: 'CM', value: 'CM' },
                      ],
                    },
                    {
                      name: 'rating',
                      type: 'number',
                      label: 'Rating / Elo',
                    },
                    {
                      name: 'student',
                      type: 'relationship',
                      relationTo: 'users',
                      filterOptions: studentOptions,
                      label: 'Academy Student (Optional link)',
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Notation & Opening',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'eco',
                  type: 'text',
                  index: true,
                  label: 'ECO Code',
                  admin: {
                    width: '30%',
                    placeholder: 'e.g. B90',
                  },
                },
                {
                  name: 'openingName',
                  type: 'text',
                  label: 'Opening / Variation Name',
                  admin: {
                    width: '50%',
                    placeholder: 'e.g. Sicilian Defense: Najdorf',
                  },
                },
                {
                  name: 'totalMoves',
                  type: 'number',
                  label: 'Total Moves',
                  admin: {
                    width: '20%',
                    readOnly: true,
                  },
                },
              ],
            },
            {
              name: 'pgn',
              type: 'textarea',
              required: true,
              label: 'PGN Notation',
              admin: {
                placeholder: 'Paste full PGN including headers and moves...',
                rows: 10,
              },
            },
            {
              name: 'initialFen',
              type: 'text',
              label: 'Custom Starting FEN (Leave blank for standard game)',
            },
          ],
        },
        {
          label: 'Coach Analysis & Lesson',
          fields: [
            {
              name: 'keyThemes',
              type: 'select',
              hasMany: true,
              label: 'Educational Themes / Focus Points',
              options: [
                { label: 'Opening Novelty & Prep', value: 'opening_novelty' },
                { label: 'Tactical Brilliancy', value: 'tactical_brilliancy' },
                { label: 'Endgame Technique', value: 'endgame_technique' },
                { label: 'Pawn Structure & Weaknesses', value: 'pawn_structure' },
                { label: 'Attacking the King', value: 'attacking_king' },
                { label: 'Blunder Prevention & Defense', value: 'blunder_prevention' },
                { label: 'Piece Activity & Coordination', value: 'piece_activity' },
                { label: 'Time Management', value: 'time_management' },
              ],
            },
            {
              name: 'coachSummary',
              type: 'richText',
              label: 'Coach Breakdown & Learning Notes',
            },
            {
              name: 'relatedVideo',
              type: 'relationship',
              relationTo: 'video-classes',
              label: 'Linked Video Class Lesson',
            },
          ],
        },
      ],
    },
    {
      name: 'isFeatured',
      type: 'checkbox',
      index: true,
      defaultValue: false,
      label: 'Feature on Homepage & Spotlight',
      admin: {
        position: 'sidebar',
      },
    },
  ],
  timestamps: true,
}
