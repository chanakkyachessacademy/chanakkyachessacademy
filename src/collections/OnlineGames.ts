import { isAdmin } from '@/access/user-access'
import type { CollectionConfig } from 'payload'

export const OnlineGames: CollectionConfig = {
  slug: 'online-games',
  admin: {
    group: 'Chess & Learning',
    useAsTitle: 'roomId',
    defaultColumns: ['roomId', 'timeControl', 'status', 'whiteName', 'blackName', 'createdAt'],
    description: 'Online peer-to-peer multiplayer chess games played via shareable link.',
  },
  access: {
    create: isAdmin,
    read: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'roomId',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: 'Room Code',
    },
    {
      name: 'timeControl',
      type: 'text',
      required: true,
      defaultValue: '10+0',
      label: 'Time Control (e.g. 10+0, 5+3, casual)',
    },
    {
      name: 'initialTimeSeconds',
      type: 'number',
      defaultValue: 600,
      label: 'Initial Time (seconds)',
    },
    {
      name: 'incrementSeconds',
      type: 'number',
      defaultValue: 0,
      label: 'Increment (seconds)',
    },
    {
      name: 'hostColor',
      type: 'select',
      defaultValue: 'white',
      options: [
        { label: 'White', value: 'white' },
        { label: 'Black', value: 'black' },
        { label: 'Random', value: 'random' },
      ],
    },
    {
      name: 'whitePlayer',
      type: 'relationship',
      relationTo: 'users',
      label: 'White Player (if registered student)',
    },
    {
      name: 'whiteName',
      type: 'text',
      defaultValue: 'White Player',
    },
    {
      name: 'blackPlayer',
      type: 'relationship',
      relationTo: 'users',
      label: 'Black Player (if registered student)',
    },
    {
      name: 'blackName',
      type: 'text',
      defaultValue: 'Black Player',
    },
    {
      name: 'fen',
      type: 'text',
      defaultValue: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      label: 'Current FEN',
    },
    {
      name: 'pgn',
      type: 'textarea',
      label: 'Game PGN',
    },
    {
      name: 'whiteTimeRemaining',
      type: 'number',
      label: 'White Remaining Time (sec)',
    },
    {
      name: 'blackTimeRemaining',
      type: 'number',
      label: 'Black Remaining Time (sec)',
    },
    {
      name: 'turn',
      type: 'select',
      defaultValue: 'white',
      options: [
        { label: 'White', value: 'white' },
        { label: 'Black', value: 'black' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'waiting',
      options: [
        { label: 'Waiting for Opponent', value: 'waiting' },
        { label: 'Game Active', value: 'active' },
        { label: 'Checkmate', value: 'checkmate' },
        { label: 'Draw Agreed', value: 'draw' },
        { label: 'Resigned', value: 'resigned' },
        { label: 'Time Out', value: 'timeout' },
        { label: 'Aborted', value: 'aborted' },
      ],
    },
    {
      name: 'winner',
      type: 'select',
      options: [
        { label: 'White', value: 'white' },
        { label: 'Black', value: 'black' },
        { label: 'Draw', value: 'draw' },
      ],
    },
    {
      name: 'signaling',
      type: 'json',
      label: 'WebRTC Signaling Data',
      admin: {
        description: 'Temporary SDP offer, answer and ICE candidates exchanged during peer handshake.',
      },
    },
  ],
  timestamps: true,
}
