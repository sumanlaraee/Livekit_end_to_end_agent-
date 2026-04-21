import type { LucideIcon } from "lucide-react"

interface PlaceholderPageProps {
  icon: LucideIcon
  title: string
}

export function PlaceholderPage({ icon: Icon, title }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-4 px-8 py-6 border-b border-white/5">
        <h1 className="text-xl font-bold text-foreground">{title}</h1>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center gap-4 py-24">
        <Icon size={48} className="text-violet/20" strokeWidth={1.5} />
        <div className="text-center space-y-1.5">
          <p className="font-semibold text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground">Coming soon — this section is under construction.</p>
        </div>
      </div>
    </div>
  )
}
