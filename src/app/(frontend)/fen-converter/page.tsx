
import FenPage from '@/components/fen/fen-page'
import { Metadata } from 'next'


export const metadata: Metadata = {
  alternates: { canonical: '/fen-converter' },
  title: 'Board Editor & Position Analysis',
  description: 'Interactive chess board editor and position analysis studio. Setup custom positions, analyze with Stockfish 17, and copy/paste FEN & PGN notations.',
}

export default function Page() {
  return <FenPage />
}
