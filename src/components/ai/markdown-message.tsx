'use client'

import React from 'react'

interface MarkdownMessageProps {
  content: string
  className?: string
}

/** Renders inline Markdown (**bold**, *italic*, `code`) as safe React elements. */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }

    const token = match[0]
    const key = `${keyPrefix}-${match.index}`

    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-foreground">
          {renderInline(token.slice(2, -2), `${key}-b`)}
        </strong>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="px-1 py-0.5 rounded bg-muted text-foreground font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>,
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(token.slice(1, -1), `${key}-i`)}
        </em>,
      )
    }

    lastIndex = pattern.lastIndex
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes
}

function renderLinesWithBreaks(lines: string[], keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  lines.forEach((line, idx) => {
    if (idx > 0) out.push(<br key={`${keyPrefix}-br-${idx}`} />)
    out.push(...renderInline(line, `${keyPrefix}-l-${idx}`))
  })
  return out
}

/**
 * Lightweight, XSS-safe Markdown renderer for AI Coach messages and analysis.
 * Supports headings (#-####), hr (---), ordered/unordered lists, bold, italic, and inline code.
 */
export function MarkdownMessage({ content, className = '' }: MarkdownMessageProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: React.ReactNode[] = []

  let i = 0
  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-2 border-border/70" />)
      i++
      continue
    }

    // Headings (# through ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      const level = headingMatch[1].length
      const headingText = headingMatch[2]
      const headingClass =
        level <= 2
          ? 'font-heading font-bold text-sm text-foreground mt-1.5 mb-0.5'
          : level === 3
            ? 'font-heading font-bold text-[13px] text-foreground mt-1.5 mb-0.5'
            : 'font-semibold text-xs text-foreground mt-1 mb-0.5'
      blocks.push(
        <div key={`h-${i}`} className={headingClass}>
          {renderInline(headingText, `h-${i}`)}
        </div>,
      )
      i++
      continue
    }

    // Unordered list (* or -)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: { indent: number; text: string; lineIdx: number }[] = []
      while (i < lines.length) {
        const line = lines[i]
        const itemMatch = line.match(/^(\s*)[-*]\s+(.+)$/)
        if (!itemMatch) break
        items.push({ indent: itemMatch[1].length, text: itemMatch[2], lineIdx: i })
        i++
      }
      blocks.push(
        <ul key={`ul-${items[0].lineIdx}`} className="list-disc pl-4 space-y-1 my-1">
          {items.map((item) => (
            <li
              key={`li-${item.lineIdx}`}
              className={item.indent >= 2 ? 'ml-3 list-[circle]' : undefined}
            >
              {renderInline(item.text, `ul-${item.lineIdx}`)}
            </li>
          ))}
        </ul>,
      )
      continue
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: { text: string; lineIdx: number }[] = []
      while (i < lines.length) {
        const line = lines[i]
        const itemMatch = line.trim().match(/^\d+\.\s+(.+)$/)
        if (!itemMatch) break
        items.push({ text: itemMatch[1], lineIdx: i })
        i++
      }
      blocks.push(
        <ol key={`ol-${items[0].lineIdx}`} className="list-decimal pl-4 space-y-1 my-1">
          {items.map((item) => (
            <li key={`oli-${item.lineIdx}`}>{renderInline(item.text, `ol-${item.lineIdx}`)}</li>
          ))}
        </ol>,
      )
      continue
    }

    // Paragraph (collect consecutive plain lines until blank line or block syntax)
    const paraLines: string[] = []
    const startIdx = i
    while (i < lines.length) {
      const line = lines[i]
      const t = line.trim()
      if (
        !t ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(t) ||
        /^#{1,4}\s+/.test(t) ||
        /^[-*]\s+/.test(t) ||
        /^\d+\.\s+/.test(t)
      ) {
        break
      }
      paraLines.push(line)
      i++
    }
    blocks.push(
      <p key={`p-${startIdx}`} className="leading-relaxed">
        {renderLinesWithBreaks(paraLines, `p-${startIdx}`)}
      </p>,
    )
  }

  return <div data-testid="ai-markdown" className={`space-y-1.5 break-words ${className}`}>{blocks}</div>
}
