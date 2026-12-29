import type { GlobalConfig } from 'payload'
import { academyConfig } from '@/config/academy.config'

export const AISettings: GlobalConfig = {
  slug: 'ai-settings',
  label: 'AI & Coach Settings',
  admin: {
    group: 'Academy Admin',
    description: 'Configure the model, coaching persona, and student AI features. Provider credentials are managed in server environment variables.',
  },
  access: {
    read: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
    update: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
  },
  fields: [
    {
      name: 'enabled',
      type: 'checkbox',
      label: 'Enable AI Coaching Ecosystem',
      defaultValue: true,
      admin: {
        description: 'Toggle on/off all student AI features platform-wide.',
      },
    },
    {
      name: 'provider',
      type: 'select',
      label: 'AI Provider',
      defaultValue: 'gemini',
      required: true,
      options: [
        { label: 'Google Gemini (Recommended - Free / High Quota)', value: 'gemini' },
        { label: 'OpenAI (GPT-4o / GPT-4o-mini)', value: 'openai' },
        { label: 'Groq (Ultra-Fast Llama 3 / DeepSeek)', value: 'groq' },
        { label: 'OpenRouter (Multi-Model Gateway)', value: 'openrouter' },
        { label: 'Anthropic Claude', value: 'anthropic' },
      ],
      admin: {
        description: 'Choose which AI backend powers the student chess mentor.',
      },
    },
    {
      name: 'apiKey',
      type: 'text',
      hidden: true,
      access: { read: () => false, update: () => false },
    },
    {
      name: 'model',
      type: 'text',
      label: 'Model Identifier',
      defaultValue: 'gemini-3.5-flash-lite',
      admin: {
        description:
          'Examples: gemini-3.5-flash-lite, gemini-3.6-flash, gemini-3.8-flash, gpt-4o-mini, gpt-4o, llama-3.3-70b-versatile, claude-3-5-haiku-20241022',
      },
    },
    {
      name: 'coachPersona',
      type: 'select',
      label: 'Coach Tone & Persona',
      defaultValue: 'grandmaster_maheswaran',
      options: [
        {
          label: `${academyConfig.coach.name} (${academyConfig.coach.title}, disciplined & tactical)`,
          value: 'grandmaster_maheswaran',
        },
        {
          label: 'Tactical Mentor (Calculation-focused, sharp blunder-hunter)',
          value: 'tactical_mentor',
        },
        {
          label: 'Friendly Youth Trainer (Gentle, supportive, beginner-friendly)',
          value: 'friendly_trainer',
        },
        {
          label: 'Tournament Master (Deep opening prep & clock discipline)',
          value: 'tournament_master',
        },
      ],
    },
    {
      name: 'customSystemPrompt',
      type: 'textarea',
      label: 'Academy Custom Coaching Guidelines',
      defaultValue:
        `You are ${academyConfig.coach.title} ${academyConfig.coach.name}, chess coach at ${academyConfig.name}. Answer only the asked question directly and concisely without greetings, filler, or unsolicited quizzes.`,
      admin: {
        description:
          'Customize the system prompt to reflect your academy’s specific coaching curriculum and instructions.',
      },
    },
    {
      name: 'features',
      type: 'group',
      label: 'Student Feature Toggles',
      fields: [
        {
          name: 'puzzleHints',
          type: 'checkbox',
          defaultValue: true,
          label: 'Enable AI Hints for Daily Tactical Puzzles',
        },
        {
          name: 'positionAnalysis',
          type: 'checkbox',
          defaultValue: true,
          label: 'Enable AI Position Breakdown in FEN Analysis Studio',
        },
        {
          name: 'studentChatBot',
          type: 'checkbox',
          defaultValue: true,
          label: 'Enable Floating AI Chess Coach Assistant Widget',
        },
      ],
    },
    {
      name: 'dailyStudentRequestLimit',
      type: 'number',
      label: 'Daily Query Limit Per Student',
      defaultValue: 50,
      admin: {
        description:
          'Protects your API quota and budget by limiting AI queries per student per 24-hour cycle.',
      },
    },
  ],
}
