const logos = ["Salesforce", "HubSpot", "Zendesk", "Twilio", "Zoho CRM", "Freshdesk", "ServiceNow", "Intercom"]

export function SocialProof() {
  return (
    <section className="relative py-16 border-y border-border overflow-hidden bg-surface-2">
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
        <p className="text-center text-sm font-medium text-muted-foreground uppercase tracking-widest mb-10">
          Trusted by teams across BPO, Healthcare, Real Estate, eCommerce and more
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
          {logos.map((name) => (
            <div
              key={name}
              className="flex items-center justify-center px-4 py-2 opacity-40 hover:opacity-70 transition-opacity duration-300"
              aria-label={name}
            >
              <span className="text-foreground font-semibold text-sm tracking-wide">{name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
