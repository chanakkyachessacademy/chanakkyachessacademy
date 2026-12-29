import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MarkdownMessage } from '@/components/ai/markdown-message'

describe('MarkdownMessage', () => {
  it('renders headings, horizontal rules, lists, and inline formatting cleanly', () => {
    const sample = [
      '### 1. Checklist',
      '',
      '#### A. Contact and Tension',
      'Look for **forks** or *pins* with `Nxf7`.',
      '',
      '---',
      '',
      '* *Ask:* Is the Bishop undefended?',
      '  * Sub-check targets',
      '',
      '1. **Prophylaxis:** Stop threats first.',
      '2. Improve your worst piece.',
    ].join('\n')

    const { container } = render(React.createElement(MarkdownMessage, { content: sample }))

    expect(screen.getByText('1. Checklist')).toBeTruthy()
    expect(screen.getByText('A. Contact and Tension')).toBeTruthy()
    expect(screen.getByText('forks').tagName).toBe('STRONG')
    expect(screen.getByText('pins').tagName).toBe('EM')
    expect(screen.getByText('Nxf7').tagName).toBe('CODE')
    expect(container.querySelector('hr')).toBeTruthy()
    expect(container.querySelectorAll('ul li')).toHaveLength(2)
    expect(container.querySelectorAll('ol li')).toHaveLength(2)
  })

  it('preserves plain-text line breaks without stripping text', () => {
    const plain = 'First line\nPractice: Second line'
    const { container } = render(React.createElement(MarkdownMessage, { content: plain }))
    expect(container.querySelector('br')).toBeTruthy()
    expect(container.textContent).toContain('First line')
    expect(container.textContent).toContain('Practice: Second line')
  })
})
