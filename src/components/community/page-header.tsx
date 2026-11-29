export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <header className="flex shrink-0 items-end justify-between gap-3 px-5 pb-3 pt-4">
      <div className="min-w-0">
        <h1 className="text-[30px] font-bold leading-none tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[14px] text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
