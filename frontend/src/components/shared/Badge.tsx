interface BadgeProps {
  children: React.ReactNode;
  color?: 'emerald' | 'blue' | 'violet' | 'amber' | 'rose' | 'slate';
  className?: string;
}

const colorClasses: Record<string, string> = {
  emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  violet: 'bg-violet-500/20 text-violet-400 border-violet-500/30',
  amber: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  rose: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  slate: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
};

export function Badge({ children, color = 'slate', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colorClasses[color]} ${className}`}
    >
      {children}
    </span>
  );
}
