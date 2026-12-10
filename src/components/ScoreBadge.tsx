import { cn } from "@/lib/utils";

export function ScoreBadge({ score, className }: { score: number | null; className?: string }) {
  if (score == null)
    return <span className={cn("badge bg-slate-100 text-slate-500", className)} title="Ainda não diagnosticado">?/10</span>;
  const cor =
    score >= 8 ? "bg-rose-100 text-rose-700" : score >= 5 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600";
  return (
    <span className={cn("badge", cor, className)} title="Score de oportunidade (10 = precisa muito de site novo)">
      {score}/10
    </span>
  );
}
