"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { getAllAgents, deleteAgent } from "@/lib/api/agents"
import { toast } from "sonner"
import {
  Bot,
  Plus,
  Search,
  Phone,
  MoreVertical,
  Pencil,
  Copy,
  Trash2,
  CheckCircle2,
  Circle,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TemplatePickerModal } from "@/components/dashboard/template-picker-modal"

type AgentType = "Inbound" | "Outbound"

interface Agent {
  id: string
  name: string
  type: AgentType
  active: boolean
  lastCalled: string
  totalCalls: number
  initial: string
  color: string
}

const DEMO_AGENTS: Agent[] = [
  { id: "ag_001", name: "Ari — Receptionist", type: "Inbound", active: true, lastCalled: "2 hours ago", totalCalls: 124, initial: "A", color: "#7c3aed" },
  { id: "ag_002", name: "Max — Lead Qualifier", type: "Outbound", active: true, lastCalled: "5 hours ago", totalCalls: 87, initial: "M", color: "#0ea5e9" },
  { id: "ag_003", name: "Zoe — Appointment Setter", type: "Outbound", active: false, lastCalled: "2 days ago", totalCalls: 43, initial: "Z", color: "#10b981" },
]

function AgentCard({ agent, onEdit, onDuplicate, onDelete, onOpen }: {
  agent: Agent
  onEdit: (id: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onOpen: (id: string) => void
}) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative group rounded-xl bg-card border border-border p-5 flex flex-col gap-4 hover:border-primary/20 transition-all duration-150"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
            style={{ background: `${agent.color}33`, border: `1px solid ${agent.color}40` }}
          >
            <span style={{ color: agent.color }}>{agent.initial}</span>
          </div>
          <div>
            <p className="font-semibold text-foreground text-sm leading-tight">{agent.name}</p>
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 mt-1 rounded-full text-[10px] font-medium",
                agent.type === "Inbound"
                  ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              )}
            >
              {agent.type}
            </span>
          </div>
        </div>

        {/* Three-dot menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors opacity-0 group-hover:opacity-100">
              <MoreVertical size={15} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36 bg-popover border-border">
            <DropdownMenuItem onClick={() => onEdit(agent.id)} className="gap-2 text-sm cursor-pointer">
              <Pencil size={13} /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDuplicate(agent.id)} className="gap-2 text-sm cursor-pointer">
              <Copy size={13} /> Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onDelete(agent.id)} className="gap-2 text-sm cursor-pointer text-red-400 focus:text-red-400 focus:bg-red-500/10">
              <Trash2 size={13} /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          {agent.active
            ? <CheckCircle2 size={12} className="text-emerald-400" />
            : <Circle size={12} className="text-muted-foreground/50" />}
          <span>{agent.active ? "Active" : "Inactive"}</span>
        </div>
        <div className="flex items-center gap-1">
          <Phone size={11} />
          <span>{agent.totalCalls} calls</span>
        </div>
        <span className="ml-auto">Last: {agent.lastCalled}</span>
      </div>

      {/* Open button on hover */}
      {hovered && (
        <button onClick={() => onOpen(agent.id)} className="absolute bottom-4 right-4 px-3 py-1.5 rounded-lg border border-violet/40 text-violet text-xs font-medium hover:bg-violet/10 transition-colors">
          Open
        </button>
      )}
    </div>
  )
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 py-24 gap-4">
      <div className="w-16 h-16 rounded-2xl bg-muted border border-border flex items-center justify-center">
        <Bot size={28} className="text-muted-foreground/50" />
      </div>
      <div className="text-center space-y-1.5">
        <p className="font-semibold text-foreground">There are no Agents created</p>
        <p className="text-sm text-muted-foreground max-w-xs">
          Arcian AI agents talk to your customers and get things done on your schedule.
        </p>
      </div>
      <button
        onClick={onNew}
        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:bg-violet-light transition-colors mt-2"
      >
        <Plus size={15} />
        New Agent
      </button>
    </div>
  )
}

export default function AgentsPage() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [agents, setAgents] = useState<Agent[]>([])
  const [showTemplatePicker, setShowTemplatePicker] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const fetchAgents = async () => {
    setIsLoading(true)
    try {
      const data = await getAllAgents()
      const mapped: Agent[] = data.map((a: any) => ({
        id: a.id,
        name: a.name || "Untitled Agent",
        type: "Inbound",
        active: true,
        lastCalled: "Never",
        totalCalls: 0,
        initial: (a.name || "U").charAt(0).toUpperCase(),
        color: "#7c3aed"
      }))
      setAgents(mapped)
    } catch (err) {
      toast.error("Failed to load agents")
      setAgents(DEMO_AGENTS) // fallback to demo
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchAgents()
  }, [])

  const filtered = agents.filter((a) =>
    a.name.toLowerCase().includes(search.toLowerCase()) || a.id.includes(search)
  )

  const handleDelete = async (id: string) => {
    try {
      await deleteAgent(id)
      setAgents((prev) => prev.filter((a) => a.id !== id))
      toast.success("Agent deleted successfully")
    } catch (err) {
      toast.error("Failed to delete agent")
    }
  }
  const handleDuplicate = (id: string) => {
    const agent = agents.find((a) => a.id === id)
    if (!agent) return
    setAgents((prev) => [...prev, { ...agent, id: `ag_${Date.now()}`, name: `${agent.name} (copy)` }])
  }
  const handleEdit = (_id: string) => { /* future: open edit drawer */ }
  const handleOpen = (id: string) => router.push(`/dashboard/agents/${id}/edit`)
  const handleNew = () => setShowTemplatePicker(true)

  return (
    <>
      <TemplatePickerModal open={showTemplatePicker} onClose={() => setShowTemplatePicker(false)} />
      <div className="flex flex-col h-full">
        {/* Page header */}
        <div className="flex items-center justify-between gap-4 px-8 py-6 border-b border-border">
          <h1 className="text-xl font-bold text-foreground">My Agents</h1>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by agent ID"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-4 py-2 w-52 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <button
              onClick={handleNew}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:bg-violet-light transition-colors"
            >
              <Plus size={15} />
              New Agent
            </button>
          </div>
        </div>

        {/* Filter row */}
        <div className="px-8 py-3 border-b border-border">
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors">
            <Phone size={12} />
            Type
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 px-8 py-6 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-24">
              <div className="w-8 h-8 border-2 border-violet/30 border-t-violet rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 && search === "" ? (
            <EmptyState onNew={handleNew} />
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <Bot size={32} className="text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">No agents match your search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((agent) => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  onEdit={handleEdit}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                  onOpen={handleOpen}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
