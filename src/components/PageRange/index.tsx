import React from 'react'
import { cn } from '@/utilities/ui'

const defaultLabels = {
  plural: 'Docs',
  singular: 'Doc',
}

const defaultCollectionLabels = {
  posts: {
    plural: 'Articles',
    singular: 'Article',
  },
}

export const PageRange: React.FC<{
  className?: string
  collection?: keyof typeof defaultCollectionLabels
  collectionLabels?: {
    plural?: string
    singular?: string
  }
  currentPage?: number
  limit?: number
  totalDocs?: number
}> = (props) => {
  const {
    className,
    collection,
    collectionLabels: collectionLabelsFromProps,
    currentPage,
    limit,
    totalDocs,
  } = props

  let indexStart = (currentPage ? currentPage - 1 : 1) * (limit || 1) + 1
  if (totalDocs && indexStart > totalDocs) indexStart = 0

  let indexEnd = (currentPage || 1) * (limit || 1)
  if (totalDocs && indexEnd > totalDocs) indexEnd = totalDocs

  const { plural, singular } =
    collectionLabelsFromProps ||
    (collection ? defaultCollectionLabels[collection] : undefined) ||
    defaultLabels ||
    {}

  return (
    <div className={cn('text-sm text-muted-foreground font-medium', className)}>
      {(typeof totalDocs === 'undefined' || totalDocs === 0) && 'No articles found.'}
      {typeof totalDocs !== 'undefined' && totalDocs > 0 && (
        <>
          Showing{' '}
          <span className="font-semibold text-foreground">
            {indexStart}
            {indexStart > 0 ? ` – ${indexEnd}` : ''}
          </span>{' '}
          of <span className="font-semibold text-foreground">{totalDocs}</span>{' '}
          {totalDocs > 1 ? plural : singular}
        </>
      )}
    </div>
  )
}
