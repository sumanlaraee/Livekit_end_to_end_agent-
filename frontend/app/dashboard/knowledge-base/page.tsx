"use client"

import { useState, useRef, useEffect } from "react"
import {
  BookOpen, Plus, FileText, MoreVertical, Trash2, Layers, CheckCircle2,
  Loader2, Globe, Link2, Sparkles, X, ChevronDown, AlertTriangle,
  RefreshCw, Search, RotateCcw, Upload,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// ─── Types ────────────────────────────────────────────────────────────────────

type SourceType = "pdf" | "url" | "text" | "docx"
type KBStatus = "indexed" | "processing" | "error"
type SourceStatus = "indexed" | "processing" | "failed"

interface KBSource {
  id: string
  name: string
  type: SourceType
  size: string
  status: SourceStatus
  synced: string
}

interface KnowledgeBase {
  id: string
  name: string
  status: KBStatus
  sources: KBSource[]
  chunks: number
  size: string
  updatedAt: string
  linkedAgents: string[]
  health: number
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const INITIAL_KBS: KnowledgeBase[] = [
  {
    id: "kb-1",
    name: "Company FAQ",
    status: "indexed",
    sources: [
      { id: "s1", name: "arcian.ai/faq", type: "url", size: "—", status: "indexed", synced: "2 hours ago" },
      { id: "s2", name: "Pricing Info", type: "text", size: "4 KB", status: "indexed", synced: "—" },
    ],
    chunks: 312,
    size: "1.1 MB",
    updatedAt: "2 hours ago",
    linkedAgents: ["Inbound Receptionist", "FAQ Bot"],
    health: 94,
  },
  {
    id: "kb-2",
    name: "Healthcare Protocols",
    status: "indexed",
    sources: [
      { id: "s3", name: "Patient_Intake_Form.pdf", type: "pdf", size: "2.3 MB", status: "indexed", synced: "—" },
      { id: "s4", name: "clinic.com/procedures", type: "url", size: "—", status: "processing", synced: "Syncing..." },
    ],
    chunks: 847,
    size: "2.3 MB",
    updatedAt: "Yesterday",
    linkedAgents: ["Healthcare Check-In"],
    health: 67,
  },
  {
    id: "kb-3",
    name: "Product Catalog",
    status: "processing",
    sources: [
      { id: "s5", name: "Product_List_2024.docx", type: "docx", size: "890 KB", status: "processing", synced: "—" },
    ],
    chunks: 0,
    size: "890 KB",
    updatedAt: "Just now",
    linkedAgents: [],
    health: 0,
  },
]

const FAILED_URLS = [
  { url: "clinic.com/old-page", error: "404 Not Found" },
  { url: "clinic.com/archive", error: "Timeout" },
]

const FAKE_CHUNKS = Array.from({ length: 14 }, (_, i) => ({
  id: i + 1,
  text: [
    "Our standard support hours are Monday to Friday, 9am–6pm PST. For urgent issues outside these hours, please use our emergency line or submit a priority ticket.",
    "To reset your password, navigate to Settings > Security > Change Password. You will receive an email with a one-time link valid for 15 minutes.",
    "Arcian's AI voice agents handle inbound and outbound calls simultaneously with sub-500ms latency. Each agent is configurable with custom knowledge bases, voices, and automations.",
    "Pricing starts at $49/month for the Starter plan (500 minutes) and scales up to Enterprise with unlimited minutes and dedicated SLAs.",
  ][i % 4],
  tokens: 180 + Math.floor(Math.abs(Math.sin(i)) * 200),
  score: (0.78 + Math.abs(Math.cos(i)) * 0.2).toFixed(2),
}))

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_ICON: Record<SourceType, React.ReactNode> = {
  pdf: <FileText size={13} className="text-red-400" />,
  url: <Globe size={13} className="text-blue-400" />,
  text: <span className="text-xs font-bold text-amber-400">T</span>,
  docx: <FileText size={13} className="text-emerald-400" />,
}

const TYPE_BADGE: Record<SourceType, string> = {
  pdf: "text-red-400 bg-red-500/10 border-red-500/20",
  url: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  text: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  docx: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
}

const TYPE_LABEL: Record<SourceType, string> = {
  pdf: "PDF", url: "URL", text: "Text", docx: "DOCX",
}

function healthColor(n: number) {
  if (n >= 80) return "text-emerald-400"
  if (n >= 50) return "text-amber-400"
  return "text-red-400"
}
function healthBar(n: number) {
  if (n >= 80) return "bg-emerald-400"
  if (n >= 50) return "bg-amber-400"
  return "bg-red-400"
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000)
    return () => clearTimeout(t)
  }, [onDone])
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex items-center gap-2 px-4 py-3 rounded-lg bg-card border border-border shadow-xl text-sm text-foreground">
      <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
      {message}
    </div>
  )
}

// ─── View Chunks Drawer ───────────────────────────────────────────────────────

function ViewChunksDrawer({ source, onClose }: { source: KBSource; onClose: () => void }) {
  const [query, setQuery] = useState("")
  const [expanded, setExpanded] = useState<number | null>(null)
  const filtered = FAKE_CHUNKS.filter((c) =>
    !query || c.text.toLowerCase().includes(query.toLowerCase())
  )
  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-[55] w-full max-w-[480px] bg-card border-l border-border flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-border shrink-0 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-foreground truncate">{source.name}</h2>
            <span className="text-xs text-muted-foreground">Viewing {FAKE_CHUNKS.length} chunks</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors shrink-0"><X size={16} /></button>
        </div>
        <div className="px-4 pt-3 pb-2 shrink-0">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search chunks..." className="w-full pl-8 pr-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet/50 transition-colors" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
          {filtered.map((chunk) => (
            <div key={chunk.id} className={cn("rounded-lg bg-background border border-border p-3 transition-all cursor-pointer", expanded === chunk.id && "border-l-2 border-l-violet")} onClick={() => setExpanded(expanded === chunk.id ? null : chunk.id)}>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] text-muted-foreground font-mono">#{chunk.id}</span>
                <span className="text-[10px] text-violet">{expanded === chunk.id ? "Collapse" : "Expand"}</span>
              </div>
              <p className={cn("text-sm text-foreground/80 leading-relaxed", expanded !== chunk.id && "line-clamp-2")}>{chunk.text}</p>
              <div className="flex gap-3 mt-2">
                <span className="text-[10px] text-muted-foreground">tokens: {chunk.tokens}</span>
                <span className="text-[10px] text-muted-foreground">relevance: {chunk.score}</span>
              </div>
            </div>
          ))}
          {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No chunks match your search.</p>}
        </div>
      </div>
    </>
  )
}

// ─── Add Source Modal ─────────────────────────────────────────────────────────

type AddTab = "url" | "file" | "text"

function AddSourceModal({ onClose, onAdd }: { onClose: () => void; onAdd: (s: KBSource) => void }) {
  const [tab, setTab] = useState<AddTab>("url")
  const [url, setUrl] = useState("")
  const [textTitle, setTextTitle] = useState("")
  const [textContent, setTextContent] = useState("")
  const [autoSync, setAutoSync] = useState(true)
  const [autoCrawl, setAutoCrawl] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; progress: number }[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  const simulateUpload = (files: FileList | null) => {
    if (!files) return
    const names = Array.from(files).map((f) => ({ name: f.name, progress: 0 }))
    setUploadedFiles(names)
    names.forEach((_, i) => {
      const steps = [20, 50, 80, 100]
      steps.forEach((p, j) => {
        setTimeout(() => {
          setUploadedFiles((prev) => prev.map((f, fi) => fi === i ? { ...f, progress: p } : f))
        }, (j + 1) * 400)
      })
    })
  }

  const canAdd = tab === "url" ? !!url : tab === "text" ? !!textContent : uploadedFiles.length > 0

  const handleAdd = () => {
    let s: KBSource
    if (tab === "url") {
      s = { id: `s_${Date.now()}`, name: url, type: "url", size: "—", status: "processing", synced: "Syncing..." }
    } else if (tab === "text") {
      s = { id: `s_${Date.now()}`, name: textTitle || "Text Snippet", type: "text", size: `${textContent.length} B`, status: "processing", synced: "—" }
    } else {
      s = { id: `s_${Date.now()}`, name: uploadedFiles[0]?.name ?? "File", type: "pdf", size: "—", status: "processing", synced: "—" }
    }
    onAdd(s)
    onClose()
  }

  const TABS: { id: AddTab; label: string }[] = [
    { id: "url", label: "URL" },
    { id: "file", label: "File" },
    { id: "text", label: "Text" },
  ]

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-[520px] bg-card border border-border rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">Add Source</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"><X size={16} /></button>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 px-4 pt-3 border-b border-border">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cn("px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-all", tab === t.id ? "text-foreground border-violet" : "text-muted-foreground border-transparent hover:text-foreground")}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
          {tab === "url" && (
            <>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Page URL</label>
                <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://yourwebsite.com/faq" className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors" />
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground">Auto-sync every 24h</p>
                    <p className="text-xs text-muted-foreground">Keep this source up to date automatically</p>
                  </div>
                  <Switch checked={autoSync} onCheckedChange={setAutoSync} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground">Auto-crawl new sub-pages</p>
                    <p className="text-xs text-muted-foreground">Detect and index new pages automatically</p>
                  </div>
                  <Switch checked={autoCrawl} onCheckedChange={setAutoCrawl} />
                </div>
                {autoCrawl && (
                  <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-violet/[0.06] border border-violet/20">
                    <span className="text-violet text-sm shrink-0">ⓘ</span>
                    <p className="text-xs text-violet/80 leading-relaxed">New pages added under this path will be automatically detected and indexed.</p>
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Trigger condition <span className="font-normal">(optional)</span></label>
                <textarea rows={2} placeholder="When should this source be used? Leave blank to always include" className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 resize-none transition-colors" />
              </div>
            </>
          )}

          {tab === "file" && (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); simulateUpload(e.dataTransfer.files) }}
                onClick={() => fileRef.current?.click()}
                className={cn("border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all", dragging ? "border-violet bg-violet/5" : "border-border hover:border-violet/40 hover:bg-muted/30")}
              >
                <Upload size={28} className="mx-auto mb-3 text-muted-foreground/40" />
                <p className="text-sm font-medium text-foreground mb-1">Drag & drop files here</p>
                <p className="text-xs text-muted-foreground">or <span className="text-violet cursor-pointer">browse</span></p>
                <div className="flex items-center justify-center gap-1.5 mt-3 flex-wrap">
                  {["PDF", "DOCX", "TXT", "CSV", "XLSX", "MD"].map((f) => (
                    <span key={f} className="text-[10px] text-muted-foreground bg-muted border border-border px-2 py-0.5 rounded-full">{f}</span>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground mt-2">Max 50 MB · Up to 25 files</p>
                <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => simulateUpload(e.target.files)} />
              </div>
              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  {uploadedFiles.map((f, i) => (
                    <div key={i} className="rounded-lg bg-background border border-border p-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs text-foreground truncate">{f.name}</span>
                        {f.progress === 100
                          ? <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                          : <span className="text-[10px] text-muted-foreground">{f.progress}%</span>}
                      </div>
                      <div className="w-full h-1 rounded-full bg-muted overflow-hidden">
                        <div className={cn("h-full rounded-full transition-all duration-300", f.progress === 100 ? "bg-emerald-400" : "bg-violet")} style={{ width: `${f.progress}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "text" && (
            <>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Title</label>
                <input value={textTitle} onChange={(e) => setTextTitle(e.target.value)} placeholder="e.g. Pricing FAQ" className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Content</label>
                <textarea value={textContent} onChange={(e) => setTextContent(e.target.value)} rows={6} placeholder="Paste your content here — FAQs, scripts, policies, product info..." className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 resize-none transition-colors" />
                <div className="flex justify-end mt-1">
                  <span className="text-[11px] text-muted-foreground">{textContent.length} / 10,000</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:bg-muted transition-colors">Cancel</button>
          <button onClick={handleAdd} disabled={!canAdd} className="px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40">
            Add Source
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── New KB Modal ─────────────────────────────────────────────────────────────

function NewKBModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, desc: string) => void }) {
  const [name, setName] = useState("")
  const [desc, setDesc] = useState("")
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-[400px] bg-card border border-border rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">New Knowledge Base</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"><X size={16} /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Company FAQ" className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Description <span className="font-normal text-muted-foreground/60">(optional)</span></label>
            <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What is this knowledge base for?" className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors" />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:bg-muted transition-colors">Cancel</button>
          <button onClick={() => { if (name) { onCreate(name, desc); onClose() } }} disabled={!name} className="px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40">
            Create
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Quick Train Banner ───────────────────────────────────────────────────────

function QuickTrainBanner({ onComplete }: { onComplete: (domain: string) => void }) {
  const [url, setUrl] = useState("")
  const [scraping, setScraping] = useState(false)
  const [steps, setSteps] = useState<{ label: string; status: "pending" | "loading" | "done" }[]>([])
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem("arcian_quick_train_dismissed") === "1" } catch { return false }
  })

  if (dismissed) return null

  const handleTrain = () => {
    if (!url || scraping) return
    setScraping(true)
    const initial = [
      "Crawling pages...",
      "Extracting content...",
      "Pulling reviews & FAQs...",
      "Building knowledge base...",
      "Done — ready to attach!",
    ].map((label, i) => ({ label, status: (i === 0 ? "loading" : "pending") as "pending" | "loading" | "done" }))
    setSteps(initial)
    initial.forEach((_, i) => {
      setTimeout(() => {
        setSteps((prev) => prev.map((s, j) => ({ ...s, status: j < i ? "done" : j === i ? (i === initial.length - 1 ? "done" : "loading") : "pending" })))
        if (i === initial.length - 1) {
          const domain = url.replace(/https?:\/\//, "").split("/")[0]
          onComplete(domain)
        }
      }, (i + 1) * 900)
    })
  }

  return (
    <div className="mb-6 rounded-xl bg-violet/[0.06] border border-violet/25 p-5 relative">
      <button onClick={() => { setDismissed(true); try { localStorage.setItem("arcian_quick_train_dismissed", "1") } catch {} }} className="absolute right-3 top-3 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
        <X size={14} />
      </button>
      <div className="flex flex-col md:flex-row md:items-start gap-4">
        <div className="flex-1 min-w-0 pr-6">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={16} className="text-violet shrink-0" />
            <span className="font-semibold text-foreground text-sm">Train from your website in 60 seconds</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">Paste your URL and Arcian scrapes your pages, extracts FAQs, and builds a knowledge base automatically.</p>
        </div>
        <div className="flex flex-col gap-1.5 w-full md:w-64 shrink-0">
          <div className="flex gap-2">
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://yourwebsite.com" disabled={scraping} className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors disabled:opacity-50" />
            <button onClick={handleTrain} disabled={scraping || !url} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet text-white text-xs font-medium hover:opacity-90 disabled:opacity-50 shrink-0 transition-opacity">
              {scraping ? <Loader2 size={12} className="animate-spin" /> : null}
              {scraping ? "Scraping..." : "Auto-Train →"}
            </button>
          </div>
        </div>
      </div>
      {steps.length > 0 && (
        <div className="mt-4 pt-4 border-t border-violet/20 grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4">
          {steps.map((step, i) => (
            <div key={i} className="flex items-center gap-2">
              {step.status === "done" ? <CheckCircle2 size={13} className="text-emerald-400 shrink-0" /> : step.status === "loading" ? <Loader2 size={13} className="text-violet animate-spin shrink-0" /> : <span className="w-3.5 h-3.5 rounded-full border-2 border-border inline-block shrink-0" />}
              <span className={cn("text-xs", step.status === "done" ? "text-emerald-400" : step.status === "loading" ? "text-foreground" : "text-muted-foreground")}>{step.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── KB Detail View ───────────────────────────────────────────────────────────

function KBDetail({ kb, onBack, onUpdate, showToast }: { kb: KnowledgeBase; onBack: () => void; onUpdate: (kb: KnowledgeBase) => void; showToast: (msg: string) => void }) {
  const [showAddSource, setShowAddSource] = useState(false)
  const [viewChunksSrc, setViewChunksSrc] = useState<KBSource | null>(null)
  const [showIssues, setShowIssues] = useState(false)
  const [retrying, setRetrying] = useState<Record<string, "idle" | "retrying" | "resolved">>({})
  const [syncingId, setSyncingId] = useState<string | null>(null)

  const totalChunks = kb.sources.reduce((a, s) => a + 0, kb.chunks)
  const failedSrcs = kb.sources.filter((s) => s.status === "failed")
  const hasSync = kb.sources.some((s) => s.type === "url")

  const handleRetry = (url: string) => {
    setRetrying((r) => ({ ...r, [url]: "retrying" }))
    setTimeout(() => {
      setRetrying((r) => ({ ...r, [url]: "resolved" }))
    }, 2000)
  }

  const handleSync = (id: string) => {
    setSyncingId(id)
    setTimeout(() => {
      onUpdate({ ...kb, sources: kb.sources.map((s) => s.id === id ? { ...s, synced: "Just now" } : s) })
      setSyncingId(null)
    }, 1500)
  }

  const handleDeleteSrc = (id: string) => {
    onUpdate({ ...kb, sources: kb.sources.filter((s) => s.id !== id) })
    showToast("Source removed")
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-6 md:px-8 py-5 border-b border-border">
        <button onClick={onBack} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-foreground">{kb.name}</h1>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-muted-foreground">Used by:</span>
            {kb.linkedAgents.length > 0 ? kb.linkedAgents.map((a) => (
              <span key={a} className="text-xs bg-violet/10 border border-violet/20 text-violet px-2 py-0.5 rounded-full">{a}</span>
            )) : <span className="text-xs text-muted-foreground">Not linked</span>}
            <button className="text-xs text-violet border border-violet/30 px-2 py-0.5 rounded-full hover:bg-violet/10 transition-colors">+ Link Agent</button>
          </div>
        </div>
        <button onClick={() => setShowAddSource(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity shrink-0">
          <Plus size={14} /> Add Source
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 md:px-8 py-6 space-y-5">
        {/* Health Card */}
        <div className="rounded-xl bg-card border border-border p-4 space-y-3">
          <div className="flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">KB Health</span>
                <span className={cn("text-sm font-bold", healthColor(kb.health))}>{kb.health}/100</span>
              </div>
              <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                <div className={cn("h-full rounded-full transition-all", healthBar(kb.health))} style={{ width: `${kb.health}%` }} />
              </div>
            </div>
            <button onClick={() => setShowIssues((v) => !v)} className="text-xs text-violet hover:underline shrink-0">
              {showIssues ? "Hide issues" : "View issues →"}
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              <CheckCircle2 size={10} /> {totalChunks} chunks indexed
            </span>
            {failedSrcs.length > 0 && (
              <span className="flex items-center gap-1 text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                <AlertTriangle size={10} /> {failedSrcs.length} pages pending
              </span>
            )}
            {hasSync && (
              <span className="flex items-center gap-1 text-xs text-violet bg-violet/10 border border-violet/20 px-2 py-0.5 rounded-full">
                <RefreshCw size={10} /> Auto-sync on
              </span>
            )}
          </div>
          {showIssues && (
            <div className="pt-3 border-t border-border space-y-2">
              {FAILED_URLS.map(({ url, error }) => {
                const state = retrying[url] ?? "idle"
                return (
                  <div key={url} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground truncate">{url}</p>
                      <p className="text-[11px] text-red-400">{error}</p>
                    </div>
                    {state === "idle" && (
                      <button onClick={() => handleRetry(url)} className="text-xs text-violet border border-violet/30 px-2 py-0.5 rounded-md hover:bg-violet/10 transition-colors shrink-0 flex items-center gap-1">
                        <RotateCcw size={10} /> Retry
                      </button>
                    )}
                    {state === "retrying" && <span className="text-xs text-amber-400 flex items-center gap-1 shrink-0"><Loader2 size={11} className="animate-spin" /> Retrying...</span>}
                    {state === "resolved" && <span className="text-xs text-emerald-400 flex items-center gap-1 shrink-0"><CheckCircle2 size={11} /> Resolved</span>}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Sources Table */}
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="hidden md:grid grid-cols-[1fr_80px_80px_110px_40px] gap-3 px-5 py-3 bg-muted/40 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wide">
            <span>Source</span><span>Type</span><span>Size</span><span>Status</span><span />
          </div>
          {kb.sources.map((src, i) => (
            <div key={src.id} className={cn("flex md:grid md:grid-cols-[1fr_80px_80px_110px_40px] gap-3 px-5 py-3.5 items-center text-sm transition-colors hover:bg-muted/20", i < kb.sources.length - 1 && "border-b border-border")}>
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-7 h-7 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
                  {TYPE_ICON[src.type]}
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-foreground font-medium truncate">{src.name}</p>
                  <p className="text-xs text-muted-foreground md:hidden">{src.size} · {src.status}</p>
                </div>
              </div>
              <span className={cn("hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border w-fit", TYPE_BADGE[src.type])}>
                {TYPE_LABEL[src.type]}
              </span>
              <span className="hidden md:block text-muted-foreground text-xs">{src.size || "—"}</span>
              <div className="hidden md:flex items-center gap-1.5">
                {src.status === "indexed" ? (
                  <><CheckCircle2 size={12} className="text-emerald-400 shrink-0" /><span className="text-emerald-400 text-xs">Indexed</span></>
                ) : src.status === "processing" ? (
                  <><Loader2 size={12} className="text-amber-400 animate-spin shrink-0" />{syncingId === src.id ? <span className="text-amber-400 text-xs">Syncing...</span> : <span className="text-amber-400 text-xs">Processing</span>}</>
                ) : (
                  <><AlertTriangle size={12} className="text-red-400 shrink-0" /><span className="text-red-400 text-xs">Failed</span></>
                )}
              </div>
              <div className="flex items-center justify-end gap-1 shrink-0">
                {src.type === "url" && (
                  <button onClick={() => handleSync(src.id)} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" title="Sync"><RefreshCw size={12} /></button>
                )}
                <button onClick={() => setViewChunksSrc(src)} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" title="View chunks"><Layers size={12} /></button>
                <button onClick={() => handleDeleteSrc(src.id)} className="p-1.5 rounded-md text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
        </div>
        <button onClick={() => setShowAddSource(true)} className="w-full py-2.5 rounded-xl border border-violet/30 text-violet text-sm font-medium hover:bg-violet/10 transition-colors flex items-center justify-center gap-2">
          <Plus size={14} /> Add Source
        </button>
      </div>

      {showAddSource && <AddSourceModal onClose={() => setShowAddSource(false)} onAdd={(s) => { onUpdate({ ...kb, sources: [...kb.sources, s] }); showToast("Source added") }} />}
      {viewChunksSrc && <ViewChunksDrawer source={viewChunksSrc} onClose={() => setViewChunksSrc(null)} />}
    </div>
  )
}

// ─── KB Card ──────────────────────────────────────────────────────────────────

function KBCard({ kb, onClick, onDelete }: { kb: KnowledgeBase; onClick: () => void; onDelete: () => void }) {
  const typeCounts: Partial<Record<SourceType, number>> = {}
  kb.sources.forEach((s) => { typeCounts[s.type] = (typeCounts[s.type] ?? 0) + 1 })

  return (
    <div className="relative group rounded-xl bg-card border border-border p-5 flex flex-col gap-3 hover:border-violet/30 hover:shadow-md transition-all duration-150 cursor-pointer" onClick={onClick}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-violet/10 border border-violet/20 flex items-center justify-center shrink-0">
            <BookOpen size={16} className="text-violet" />
          </div>
          <div>
            <p className="font-semibold text-foreground text-sm">{kb.name}</p>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              {(Object.entries(typeCounts) as [SourceType, number][]).map(([type, count]) => (
                <span key={type} className={cn("inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full border font-medium", TYPE_BADGE[type])}>
                  {count} {TYPE_LABEL[type]}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {kb.status === "indexed" ? (
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium">Indexed</span>
          ) : kb.status === "processing" ? (
            <span className="flex items-center gap-1 text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full font-medium">
              <Loader2 size={9} className="animate-spin" /> Processing
            </span>
          ) : (
            <span className="text-[10px] text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full font-medium">Error</span>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <button className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors opacity-0 group-hover:opacity-100"><MoreVertical size={14} /></button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-32 bg-popover border-border">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onClick() }}>Open</DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => e.stopPropagation()}>Rename</DropdownMenuItem>
              <DropdownMenuItem onClick={(e) => e.stopPropagation()}>Duplicate</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete() }} className="text-red-400 focus:text-red-400 focus:bg-red-500/10">Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span>{kb.chunks} chunks</span>
        <span>·</span>
        <span>{kb.size}</span>
        <span>·</span>
        <span>Updated {kb.updatedAt}</span>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-muted-foreground">KB Health</span>
          <span className={cn("text-[10px] font-bold", healthColor(kb.health))}>{kb.health}</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
          <div className={cn("h-full rounded-full transition-all", healthBar(kb.health))} style={{ width: `${kb.health}%` }} />
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {kb.linkedAgents.length > 0 ? (
          <>
            <span className="text-[10px] text-muted-foreground">Used by:</span>
            {kb.linkedAgents.map((a) => (
              <span key={a} className="text-[10px] border border-violet/25 text-violet px-1.5 py-0.5 rounded-full">{a}</span>
            ))}
          </>
        ) : (
          <span className="text-[10px] text-muted-foreground">Not linked to any agent</span>
        )}
      </div>

      <button className={cn("w-full py-2 rounded-lg border text-xs font-medium transition-colors", kb.status === "processing" ? "border-border text-muted-foreground opacity-50 cursor-not-allowed" : "border-violet/30 text-violet hover:bg-violet/10")} disabled={kb.status === "processing"}>
        {kb.status === "processing" ? <span className="flex items-center justify-center gap-1.5"><Loader2 size={11} className="animate-spin" /> Indexing...</span> : "Open →"}
      </button>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function KnowledgeBasePage() {
  const [kbs, setKbs] = useState<KnowledgeBase[]>(INITIAL_KBS)
  const [selectedKb, setSelectedKb] = useState<KnowledgeBase | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => { setToast(msg) }

  const handleQuickTrain = (domain: string) => {
    const newKb: KnowledgeBase = {
      id: `kb_${Date.now()}`,
      name: domain,
      status: "indexed",
      sources: [
        { id: `s_h_${Date.now()}`, name: `${domain}/`, type: "url", size: "—", status: "indexed", synced: "Just now" },
        { id: `s_f_${Date.now()}`, name: `${domain}/faq`, type: "url", size: "—", status: "indexed", synced: "Just now" },
      ],
      chunks: 252,
      size: "—",
      updatedAt: "Just now",
      linkedAgents: [],
      health: 95,
    }
    setKbs((prev) => [newKb, ...prev])
    showToast(`Knowledge base created from ${domain}`)
  }

  const handleCreate = (name: string, desc: string) => {
    const newKb: KnowledgeBase = {
      id: `kb_${Date.now()}`,
      name,
      status: "processing",
      sources: [],
      chunks: 0,
      size: "—",
      updatedAt: "Just now",
      linkedAgents: [],
      health: 0,
    }
    setKbs((prev) => [newKb, ...prev])
    showToast("Knowledge base created")
    setTimeout(() => {
      setKbs((prev) => prev.map((k) => k.id === newKb.id ? { ...k, status: "indexed" } : k))
    }, 2000)
  }

  const handleUpdate = (updated: KnowledgeBase) => {
    setKbs((prev) => prev.map((k) => k.id === updated.id ? updated : k))
    setSelectedKb(updated)
  }

  if (selectedKb) {
    return (
      <>
        <KBDetail kb={kbs.find((k) => k.id === selectedKb.id) ?? selectedKb} onBack={() => setSelectedKb(null)} onUpdate={handleUpdate} showToast={showToast} />
        {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      </>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-4 px-6 md:px-8 py-5 border-b border-border">
        <div>
          <h1 className="text-xl font-bold text-foreground">Knowledge Base</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage document collections your agents reference during calls</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity shrink-0">
          <Plus size={15} /> New Knowledge Base
        </button>
      </div>

      <div className="flex-1 px-6 md:px-8 py-6 overflow-y-auto">
        <QuickTrainBanner onComplete={handleQuickTrain} />

        {kbs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-16 h-16 rounded-2xl bg-muted border border-border flex items-center justify-center">
              <BookOpen size={28} className="text-muted-foreground/50" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-foreground">No knowledge bases yet</p>
              <p className="text-sm text-muted-foreground mt-1 max-w-xs">Use Quick Train above or create one manually to get started.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {kbs.map((kb) => (
              <KBCard key={kb.id} kb={kb} onClick={() => setSelectedKb(kb)} onDelete={() => { setKbs((prev) => prev.filter((k) => k.id !== kb.id)); showToast("Knowledge base deleted") }} />
            ))}
          </div>
        )}
      </div>

      {showCreate && <NewKBModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </div>
  )
}
