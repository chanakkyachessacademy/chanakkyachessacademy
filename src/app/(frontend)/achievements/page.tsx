import type { Metadata } from 'next'
import React from 'react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import Link from 'next/link'
import { Trophy, ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import { PayloadImage } from '@/components/payload-image'
import { academyConfig } from '@/config/academy.config'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `Student Achievements | ${academyConfig.name}`,
  description: `Celebrating the trophies, rating leaps, and tournament victories of students trained at ${academyConfig.name}.`,
}

interface Achievement {
    id: string
    title: string
    studentName: string
    category?: string | { title: string } | null
    milestone?: string | null
    description: string
    date?: string
    image?: {
        filename?: string
        url?: string
    }
}

type AchievementsPageArgs = {
    searchParams: Promise<{
        page?: string
    }>
}

const LIMIT = 12

function formatDate(date?: string) {
    if (!date) return ''
    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

export default async function AchievementsPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}): Promise<React.ReactElement> {
    const payload = await getPayload({ config: configPromise })

    const { page } = await searchParams
    const pageNum = Math.max(1, Number(page) || 1)

    const achievements = await payload.find({
        collection: 'achievements',
        depth: 1,
        limit: LIMIT,
        page: pageNum,
        sort: '-date',
        where: {
            isPublished: { equals: true },
        },
        select: {
            title: true,
            studentName: true,
            category: true,
            image: true,
            description: true,
            milestone: true,
            date: true,
        },
    })

    const docs = achievements.docs as Achievement[]
    const totalPages = Math.max(1, achievements.totalPages || 1)

    return (
        <section className="pt-24 pb-24 min-h-screen">
            {/* Header */}
            <div className="container mb-12 text-center">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary border border-primary/20 mb-4">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Hall of Champions</span>
                </div>
                <h1 className="mb-3 text-4xl md:text-5xl font-heading font-bold text-foreground">
                    Student <span className="text-gradient-brand">Achievements</span>
                </h1>
                <p className="mx-auto max-w-2xl text-lg text-muted-foreground leading-relaxed">
                    Celebrating tournament victories, milestones, and proud moments of
                    our chess champions.
                </p>
            </div>

            {/* Content */}
            <div className="container">
                {
                    docs.length === 0 ? (
                        <div className="text-center py-20 bg-card/40 rounded-3xl border border-border/60 max-w-md mx-auto p-8">
                            <Trophy className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                            <h3 className="text-lg font-bold text-foreground mb-1">No Achievements Yet</h3>
                            <p className="text-sm text-muted-foreground">
                                Check back soon as our tournament results and student milestones are updated regularly!
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                            {docs.map((item) => (
                                <article
                                    key={item.id}
                                    className="group overflow-hidden rounded-2xl border border-border/70 bg-card/80 backdrop-blur-xs transition-all duration-300 hover:shadow-xl hover:border-primary/40 flex flex-col"
                                >
                                    <div className="relative h-56 w-full overflow-hidden bg-muted/40">
                                        <PayloadImage
                                            img={item.image}
                                            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                                            alt={item.title}
                                            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                                        />
                                        {item.date && (
                                            <div className="absolute top-3 right-3 bg-background/85 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-medium text-foreground border border-border/60 flex items-center gap-1.5 shadow-xs">
                                                <Calendar className="w-3 h-3 text-primary" />
                                                <span>{formatDate(item.date)}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="p-5 flex flex-col flex-1 justify-between">
                                        <div>
                                            <div className="mb-1 text-xs font-semibold text-primary">
                                                {item.studentName}
                                            </div>
                                            {item.milestone && (
                                                <Badge aria-label="Milestone" className="mb-2 bg-emerald-800 text-white dark:bg-emerald-200 dark:text-emerald-950">{item.milestone}</Badge>
                                            )}
                                            {item.category && typeof item.category === 'object' && (
                                                <Badge variant="outline" className="mb-2">{item.category.title}</Badge>
                                            )}
                                            <h3 className="mb-2 text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                                                {item.title}
                                            </h3>
                                            <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )
                }

                <section aria-label="Head coach" className="mt-12 space-y-2 rounded-xl border p-6">
                    <h2 className="text-2xl font-bold">Head coach · {academyConfig.coach.name}</h2>
                    <p>{academyConfig.coach.title} · {academyConfig.coach.fideTitle}</p>
                    <p>{academyConfig.coach.bio}</p>
                    <p>{academyConfig.coach.experience} · {academyConfig.coach.studentsCount}</p>
                </section>
                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="mt-12 flex items-center justify-center gap-3">
                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className={`rounded-xl ${pageNum === 1 ? 'pointer-events-none opacity-40' : ''}`}
                        >
                            <Link href={`/achievements?page=${pageNum - 1}`}>
                                <ChevronLeft className="w-4 h-4 mr-1" />
                                Previous
                            </Link>
                        </Button>

                        <span className="text-xs font-medium text-muted-foreground px-3 py-1.5 rounded-lg bg-muted/50 border border-border/50">
                            Page {pageNum} of {totalPages}
                        </span>

                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className={`rounded-xl ${pageNum === totalPages ? 'pointer-events-none opacity-40' : ''}`}
                        >
                            <Link href={`/achievements?page=${pageNum + 1}`}>
                                Next
                                <ChevronRight className="w-4 h-4 ml-1" />
                            </Link>
                        </Button>
                    </div>
                )}
            </div>
        </section>
    )
}
