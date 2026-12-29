
import FenPage from '@/components/fen/fen-page'
import { Metadata } from 'next'
import { academyConfig } from '@/config/academy.config'

export const metadata: Metadata = {
  title: `Board Editor & Position Analysis | ${academyConfig.name}`,
  description: 'Interactive chess board editor and position analysis studio. Setup custom positions, analyze with Stockfish 17, and copy/paste FEN & PGN notations.',
}

export default function Page() {
  return <FenPage />
}
