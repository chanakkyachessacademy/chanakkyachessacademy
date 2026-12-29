import { ExternalLink } from 'lucide-react';

export default function LichessLinks({ fen }: { fen: string }) {
  const f = fen.replace(/ /g, '_');

  return (
    <div className="grid grid-cols-2 gap-2 text-xs">
      <a
        href={`https://lichess.org/analysis/${f}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1.5 border border-border/80 p-2.5 rounded-lg bg-card hover:bg-muted font-semibold transition-colors text-center text-foreground"
      >
        <span>Lichess Analysis</span>
        <ExternalLink className="w-3 h-3 text-muted-foreground shrink-0" />
      </a>
      <a
        href={`https://lichess.org/editor/${f}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1.5 border border-border/80 p-2.5 rounded-lg bg-card hover:bg-muted font-semibold transition-colors text-center text-foreground"
      >
        <span>Lichess Editor</span>
        <ExternalLink className="w-3 h-3 text-muted-foreground shrink-0" />
      </a>
    </div>
  );
}
