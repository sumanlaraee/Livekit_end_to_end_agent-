import { Check, X } from "lucide-react"
import { cn } from "@/lib/utils"

const rows = [
  { feature: "White-label ready", arcian: true, synthflow: true, bland: false, retell: false },
  { feature: "No-code setup", arcian: true, synthflow: true, bland: false, retell: false },
  { feature: "Price per minute", arcian: "~$0.08", synthflow: "~$0.12", bland: "~$0.09", retell: "~$0.12", isPrice: true },
  { feature: "70+ Languages", arcian: true, synthflow: false, bland: false, retell: true },
  { feature: "HIPAA Compliant", arcian: true, synthflow: false, bland: false, retell: false },
  { feature: "Human escalation", arcian: true, synthflow: true, bland: false, retell: true },
  { feature: "CRM integrations", arcian: true, synthflow: true, bland: false, retell: true },
]

const columns = [
  { key: "arcian", label: "Arcian", highlight: true },
  { key: "synthflow", label: "Synthflow", highlight: false },
  { key: "bland", label: "Bland AI", highlight: false },
  { key: "retell", label: "Retell AI", highlight: false },
]

export function Comparison() {
  return (
    <section className="relative py-24 px-4 sm:px-6 bg-surface-2">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-violet text-sm font-semibold uppercase tracking-widest mb-3">Competitive Analysis</p>
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground text-balance">Why teams switch to Arcian</h2>
        </div>

        <div className="rounded-2xl overflow-hidden border border-border">
          {/* Header */}
          <div className="grid grid-cols-5 bg-card border-b border-border">
            <div className="p-4 text-muted-foreground text-sm font-medium">Feature</div>
            {columns.map((col) => (
              <div
                key={col.key}
                className={cn(
                  "p-4 text-center text-sm font-semibold",
                  col.highlight ? "text-violet bg-violet/8" : "text-foreground"
                )}
              >
                {col.highlight && <span className="block text-xs text-violet mb-0.5 uppercase tracking-wider">Best</span>}
                {col.label}
              </div>
            ))}
          </div>

          {/* Rows */}
          {rows.map((row, idx) => (
            <div
              key={row.feature}
              className={cn("grid grid-cols-5 border-b border-border last:border-0", idx % 2 === 0 ? "bg-background" : "bg-surface-2")}
            >
              <div className="p-4 text-sm text-foreground font-medium flex items-center">{row.feature}</div>
              {columns.map((col) => {
                const val = row[col.key as keyof typeof row]
                return (
                  <div key={col.key} className={cn("p-4 flex items-center justify-center text-sm", col.highlight && "bg-violet/[0.04]")}>
                    {row.isPrice ? (
                      <span className={cn("font-mono font-semibold text-sm", col.highlight ? "text-violet" : "text-muted-foreground")}>{val as string}</span>
                    ) : val === true ? (
                      <Check className={cn("w-5 h-5", col.highlight ? "text-violet" : "text-emerald-500")} aria-label="Yes" />
                    ) : (
                      <X className="w-4 h-4 text-muted-foreground/40" aria-label="No" />
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
