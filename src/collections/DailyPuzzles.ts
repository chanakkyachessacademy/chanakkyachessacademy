import type { Access, CollectionConfig } from 'payload';

const staff: Access = ({ req: { user } }) =>
    Boolean(user?.roles?.some(role => role === 'coach' || role === 'admin'));

function getWhoToMoveFromFEN(fen: string): 'white' | 'black' | null {
    if (!fen) return null;
    const parts = fen.trim().split(/\s+/);
    if (parts.length < 2) return null;
    return parts[1] === 'w' ? 'white' : parts[1] === 'b' ? 'black' : null;
}

export const DailyPuzzles: CollectionConfig = {
    slug: 'daily-puzzles',
    admin: {
        group: 'Chess & Learning',
        useAsTitle: 'puzzleDate',
    },
    access: {
        read: () => true,
        create: staff,
        update: staff,
        delete: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
    },
    hooks: {
        beforeValidate: [
            ({ data }) => {
                if (data?.fen && !data?.whoToMove) {
                    const who = getWhoToMoveFromFEN(data.fen);
                    if (who) {
                        data.whoToMove = who;
                    }
                }
                return data;
            },
        ],
    },
    fields: [
        {
            name: 'puzzleDate',
            type: 'date',
            required: true,
            index: true,
        },
        {
            name: 'fen',
            type: 'text',
            required: true,
            label: 'FEN String (Board Position)',
        },
        {
            name: 'whoToMove',
            type: 'select',
            required: true,
            options: [
                { label: 'White', value: 'white' },
                { label: 'Black', value: 'black' },
            ],
            admin: {
                hidden: true,
                readOnly: true,
            },
        },
        {
            name: 'title',
            type: 'text',
            required: true,
        },
        {
            name: 'difficulty',
            type: 'select',
            options: [
                { label: 'Beginner', value: 'beginner' },
                { label: 'Intermediate', value: 'intermediate' },
                { label: 'Advanced', value: 'advanced' },
                { label: 'Grandmaster', value: 'grandmaster' },
            ],
        },
        {
            name: 'theme',
            type: 'select',
            options: [
                { label: 'Fork', value: 'fork' },
                { label: 'Pin', value: 'pin' },
                { label: 'Skewer', value: 'skewer' },
                { label: 'Discovered Attack', value: 'discovered-attack' },
                { label: 'Double Check', value: 'double-check' },
                { label: 'Mating Net', value: 'mating-net' },
                { label: 'Endgame', value: 'endgame' },
                { label: 'Deflection', value: 'deflection' },
                { label: 'Decoy', value: 'decoy' },
                { label: 'Zwischenzug', value: 'zwischenzug' },
                { label: 'Back Rank Mate', value: 'back-rank-mate' },
                { label: 'Other', value: 'other' },
            ],
        },
        {
            name: 'rating',
            type: 'number',
            defaultValue: 1500,
            label: 'Puzzle Rating (Elo-style)',
            admin: {
                description: 'Puzzle difficulty rating. 1500=average, higher=harder',
            },
        },
        {
            name: 'solutionPgn',
            access: {
                read: ({ req: { user } }) => Boolean(user?.roles?.some(role => role === 'coach' || role === 'admin')),
            },
            type: 'textarea',
            required: true,
        },
        {
            name: 'solutionExplanation',
            type: 'textarea',
        },
    ],
};
