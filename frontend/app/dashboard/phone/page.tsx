"use client"

import { useState, useMemo } from "react"
import { Phone, Search, Plus, ArrowLeftRight, Pencil, Trash2, ChevronLeft, ChevronRight, X, Bot, CheckCircle2, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

type PhoneNumber = {
  id: string
  number: string
  label: string
  country: string
  type: "local" | "toll-free" | "international"
  capabilities: ("voice" | "sms" | "mms" | "whatsapp")[]
  assignedAgent: string | null
  direction: "inbound" | "outbound" | "both"
  status: "active" | "pending"
  location?: string
  costPerMonth: number
}

type Agent = {
  id: string
  name: string
}

const MOCK_AGENTS: Agent[] = [
  { id: "agent-1", name: "Sales Agent" },
  { id: "agent-2", name: "Support Agent" },
  { id: "agent-3", name: "Billing Agent" },
]

const MOCK_NUMBERS: PhoneNumber[] = [
  {
    id: "1",
    number: "+1 (205) 557-5201",
    label: "Sales Main",
    country: "US",
    type: "local",
    capabilities: ["voice", "sms"],
    assignedAgent: "agent-1",
    direction: "both",
    status: "active",
    location: "Alabaster, AL, US",
    costPerMonth: 1.99,
  },
  {
    id: "2",
    number: "+1 (310) 555-0124",
    label: "Support Backup",
    country: "US",
    type: "local",
    capabilities: ["voice"],
    assignedAgent: "agent-2",
    direction: "inbound",
    status: "active",
    location: "Los Angeles, CA, US",
    costPerMonth: 1.99,
  },
  {
    id: "3",
    number: "+1 (888) 555-0125",
    label: "",
    country: "US",
    type: "toll-free",
    capabilities: ["voice", "sms", "mms"],
    assignedAgent: null,
    direction: "inbound",
    status: "pending",
    location: "Toll-Free, US",
    costPerMonth: 4.99,
  },
]

export default function PhoneNumbersPage() {
  const [activeTab, setActiveTab] = useState<"active" | "pending">("active")
  const [numbers, setNumbers] = useState<PhoneNumber[]>(MOCK_NUMBERS)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [editingNumber, setEditingNumber] = useState<PhoneNumber | null>(null)
  const [showEditPanel, setShowEditPanel] = useState(false)
  const [showBuyPanel, setShowBuyPanel] = useState(false)
  const [showAssignPopover, setShowAssignPopover] = useState(false)

  // Filter numbers by tab
  const filteredByTab = numbers.filter((n) => n.status === activeTab)

  // Filter by search
  const filteredNumbers = filteredByTab.filter((n) =>
    n.number.includes(searchQuery) || n.label.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Pagination
  const totalPages = Math.ceil(filteredNumbers.length / itemsPerPage)
  const paginatedNumbers = filteredNumbers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredNumbers.map((n) => n.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleSelectNumber = (id: string, checked: boolean) => {
    const newSet = new Set(selectedIds)
    if (checked) {
      newSet.add(id)
    } else {
      newSet.delete(id)
    }
    setSelectedIds(newSet)
  }

  const handleEditNumber = (number: PhoneNumber) => {
    setEditingNumber(number)
    setShowEditPanel(true)
  }

  const handleDeleteNumber = (id: string) => {
    setNumbers(numbers.filter((n) => n.id !== id))
  }

  const handleBulkDelete = () => {
    setNumbers(numbers.filter((n) => !selectedIds.has(n.id)))
    setSelectedIds(new Set())
  }

  const handleBulkAssign = (agentId: string) => {
    const updated = numbers.map((n) =>
      selectedIds.has(n.id) ? { ...n, assignedAgent: agentId } : n
    )
    setNumbers(updated)
    setSelectedIds(new Set())
    setShowAssignPopover(false)
  }

  const getCountryFlag = (country: string) => {
    const flags: Record<string, string> = {
      US: "🇺🇸",
      UK: "🇬🇧",
      CA: "🇨🇦",
      AU: "🇦🇺",
      AE: "🇦🇪",
      PK: "🇵🇰",
      IN: "🇮🇳",
    }
    return flags[country] || "🌍"
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "local":
        return "bg-gray-100 text-gray-700 border-gray-300"
      case "toll-free":
        return "bg-blue-50 text-blue-700 border-blue-300"
      case "international":
        return "bg-violet-50 text-violet-700 border-violet-300"
      default:
        return "bg-gray-100 text-gray-700 border-gray-300"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700"
      case "pending":
        return "bg-amber-100 text-amber-700"
      default:
        return "bg-gray-100 text-gray-700"
    }
  }

  const getAssignedAgent = (agentId: string | null) => {
    if (!agentId) return null
    return MOCK_AGENTS.find((a) => a.id === agentId)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-4 px-8 py-6 border-b border-border shrink-0">
        <h1 className="text-xl font-bold text-foreground">Phone Numbers</h1>
      </div>

      {/* Tabs + Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-8 pt-6">
          {/* Tabs */}
          <div className="flex gap-8 border-b border-border mb-6">
            <button
              onClick={() => {
                setActiveTab("active")
                setCurrentPage(1)
              }}
              className={cn(
                "pb-3 px-1 text-sm font-medium border-b-2 transition-colors",
                activeTab === "active"
                  ? "border-violet text-violet"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              Active
            </button>
            <button
              onClick={() => {
                setActiveTab("pending")
                setCurrentPage(1)
              }}
              className={cn(
                "pb-3 px-1 text-sm font-medium border-b-2 transition-colors",
                activeTab === "pending"
                  ? "border-violet text-violet"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              Pending
            </button>
          </div>

        {/* Toolbar */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex items-center gap-2 bg-muted border border-border rounded-lg px-3 py-2 w-72">
            <Search size={16} className="text-muted-foreground" />
            <input
              type="text"
              placeholder="Search numbers or labels..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div className="ml-auto flex gap-2">
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors">
              <ArrowLeftRight size={16} />
              Port Number
            </button>
            <button
              onClick={() => setShowBuyPanel(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Plus size={16} />
              Buy Number
            </button>
          </div>
        </div>

        {/* Table */}
        {filteredNumbers.length === 0 ? (
          <div className="border border-border rounded-lg p-16 flex flex-col items-center justify-center min-h-96 bg-muted/30">
            <Phone size={48} className="text-violet-200 mb-4" />
            <h3 className="text-lg font-bold text-foreground mb-2">No phone numbers yet</h3>
            <p className="text-muted-foreground mb-6">Buy your first number to start making and receiving calls</p>
            <button
              onClick={() => setShowBuyPanel(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Plus size={16} />
              Buy Number
            </button>
          </div>
        ) : (
          <div className="border border-border rounded-lg overflow-hidden bg-card">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="w-12 px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filteredNumbers.length && filteredNumbers.length > 0}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="w-4 h-4 rounded border-border accent-violet cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Number</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Capabilities</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Assigned Agent</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Direction</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedNumbers.map((number) => (
                  <tr
                    key={number.id}
                    onClick={() => handleEditNumber(number)}
                    className={cn(
                      "border-b border-border hover:bg-muted/30 transition-colors cursor-pointer",
                      selectedIds.has(number.id) && "bg-violet/5"
                    )}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(number.id)}
                        onChange={(e) => handleSelectNumber(number.id, e.target.checked)}
                        className="w-4 h-4 rounded border-border accent-violet cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getCountryFlag(number.country)}</span>
                        <div>
                          <div className="font-bold text-foreground">{number.number}</div>
                          <div className="text-xs text-muted-foreground">
                            {number.label ? number.label : <span className="italic">No label</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("px-2 py-1 rounded text-xs font-medium border", getTypeColor(number.type))}>
                        {number.type === "local" && "Local"}
                        {number.type === "toll-free" && "Toll-Free"}
                        {number.type === "international" && "International"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {number.capabilities.map((cap) => (
                          <span key={cap} className="px-2 py-1 rounded text-xs font-medium border border-border text-foreground bg-gray-50">
                            {cap === "voice" && "Call"}
                            {cap === "sms" && "SMS"}
                            {cap === "mms" && "MMS"}
                            {cap === "whatsapp" && "WhatsApp"}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getAssignedAgent(number.assignedAgent) ? (
                          <>
                            <Bot size={14} className="text-muted-foreground" />
                            <span className="text-sm text-foreground">{getAssignedAgent(number.assignedAgent)?.name}</span>
                          </>
                        ) : (
                          <span className="text-sm text-muted-foreground italic">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-muted-foreground">
                        {number.direction === "inbound" && "Inbound"}
                        {number.direction === "outbound" && "Outbound"}
                        {number.direction === "both" && "Both"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("px-2 py-1 rounded-full text-xs font-medium", getStatusColor(number.status))}>
                        {number.status === "active" && "Active"}
                        {number.status === "pending" && "Pending"}
                      </span>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredNumbers.length > 0 && (
          <div className="mt-6 border-t border-border pt-4 flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Show</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value))
                  setCurrentPage(1)
                }}
                className="px-2 py-1 rounded border border-border text-foreground text-sm focus:outline-none focus:border-violet-600"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>

            <span className="text-muted-foreground">
              {(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, filteredNumbers.length)} of {filteredNumbers.length} items
            </span>

            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} className="text-muted-foreground" />
              </button>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={16} className="text-muted-foreground" />
              </button>
            </div>
          </div>
        )}


        </div>{/* end px-8 pt-6 */}
      </div>{/* end overflow-y-auto */}

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-0 left-60 right-0 bg-card border-t border-border px-8 py-4 flex items-center gap-4 shadow-lg animate-in slide-in-from-bottom-2 duration-150">
          <span className="font-bold text-foreground">{selectedIds.size} numbers selected</span>
          <div className="ml-auto flex gap-2">
            <div className="relative">
              <button
                onClick={() => setShowAssignPopover(!showAssignPopover)}
                className="px-4 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors"
              >
                Assign Agent
              </button>
              {showAssignPopover && (
                <AssignAgentPopover
                  agents={MOCK_AGENTS}
                  onAssign={handleBulkAssign}
                  onClose={() => setShowAssignPopover(false)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Panel */}
      {showEditPanel && editingNumber && (
        <EditNumberPanel
          number={editingNumber}
          agents={MOCK_AGENTS}
          onClose={() => setShowEditPanel(false)}
          onSave={(updated) => {
            setNumbers(numbers.map((n) => (n.id === updated.id ? updated : n)))
            setShowEditPanel(false)
          }}
          onRelease={(numberId) => {
            setNumbers(numbers.filter((n) => n.id !== numberId))
            setShowEditPanel(false)
          }}
        />
      )}

      {/* Buy Panel */}
      {showBuyPanel && <BuyNumberPanel onClose={() => setShowBuyPanel(false)} onPurchase={(number) => {
        setNumbers([...numbers, number])
        setShowBuyPanel(false)
      }} />}
    </div>
  )
}

// Edit Number Slide-over Panel
function EditNumberPanel({
  number,
  agents,
  onClose,
  onSave,
  onRelease,
}: {
  number: PhoneNumber
  agents: Agent[]
  onClose: () => void
  onSave: (number: PhoneNumber) => void
  onRelease: (numberId: string) => void
}) {
  const [formData, setFormData] = useState<PhoneNumber>(number)
  const [searchAgent, setSearchAgent] = useState("")
  const [showReleaseConfirm, setShowReleaseConfirm] = useState(false)

  const filteredAgents = agents.filter((a) =>
    a.name.toLowerCase().includes(searchAgent.toLowerCase())
  )

  const getCountryFlag = (country: string) => {
    const flags: Record<string, string> = { US: "🇺🇸", UK: "🇬🇧", CA: "🇨🇦" }
    return flags[country] || "🌍"
  }

  const assignedAgentName = agents.find((a) => a.id === formData.assignedAgent)?.name

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-50 w-[420px] bg-card border-l border-border flex flex-col shadow-2xl animate-in slide-in-from-right-96 duration-200">

        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0">
          <h2 className="text-base font-semibold text-foreground">Edit Number</h2>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-muted transition-colors">
            <X size={18} className="text-muted-foreground" />
          </button>
        </div>

        {/* Number Summary Card */}
        <div className="mx-6 mt-5 p-4 rounded-lg bg-muted/40 border border-border shrink-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">{getCountryFlag(number.country)}</span>
            <span className="text-lg font-bold text-foreground font-mono">{number.number}</span>
          </div>
          <div className="text-xs text-muted-foreground mb-3">{number.location}</div>
          <div className="flex gap-1.5">
            {number.capabilities.map((cap) => (
              <span key={cap} className="px-2 py-0.5 rounded text-xs font-medium border border-border text-foreground bg-card">
                {cap === "voice" ? "Voice" : cap === "sms" ? "SMS" : cap === "mms" ? "MMS" : cap}
              </span>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* Label */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Label</label>
            <input
              type="text"
              placeholder="e.g. Sales Main, Support Line, After Hours"
              value={formData.label}
              onChange={(e) => setFormData({ ...formData, label: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet/60 transition-colors"
            />
            <p className="text-xs text-muted-foreground mt-1.5">Used to identify this number across the platform.</p>
          </div>

          {/* Assigned Agent */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Assigned Agent</label>
            {/* Current assignment display */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted border border-border mb-2">
              <Bot size={14} className="text-muted-foreground shrink-0" />
              <span className="text-sm text-foreground flex-1">
                {assignedAgentName ?? <span className="text-muted-foreground italic">Unassigned</span>}
              </span>
              {formData.assignedAgent && (
                <button
                  onClick={() => setFormData({ ...formData, assignedAgent: null })}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
            {/* Search agents */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search to change agent..."
                value={searchAgent}
                onChange={(e) => setSearchAgent(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet/60 transition-colors"
              />
              {searchAgent && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-10 overflow-hidden">
                  {filteredAgents.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">No agents found</div>
                  ) : filteredAgents.map((agent) => (
                    <button
                      key={agent.id}
                      onClick={() => {
                        setFormData({ ...formData, assignedAgent: agent.id })
                        setSearchAgent("")
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-muted transition-colors text-sm text-foreground flex items-center gap-2"
                    >
                      <Bot size={14} className="text-muted-foreground" />
                      {agent.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Call Direction */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Call Direction</label>
            <div className="flex gap-1.5 mb-2">
              {(["inbound", "outbound", "both"] as const).map((dir) => (
                <button
                  key={dir}
                  onClick={() => setFormData({ ...formData, direction: dir })}
                  className={cn(
                    "flex-1 px-2 py-2 rounded-lg text-xs font-medium border transition-colors",
                    formData.direction === dir
                      ? "bg-violet text-white border-violet"
                      : "bg-muted border-border text-foreground hover:border-violet/40"
                  )}
                >
                  {dir === "inbound" ? "Inbound" : dir === "outbound" ? "Outbound" : "Both"}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {formData.direction === "inbound" && "Agent answers incoming calls to this number."}
              {formData.direction === "outbound" && "Agent initiates calls using this number."}
              {formData.direction === "both" && "Agent handles both incoming and outgoing calls."}
            </p>
          </div>

          {/* Capabilities (read-only) */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Supported capabilities</label>
            <div className="flex gap-1.5 mb-1.5">
              {number.capabilities.map((cap) => (
                <span key={cap} className="px-2 py-0.5 rounded text-xs font-medium border border-border text-foreground bg-muted">
                  {cap === "voice" ? "Voice" : cap === "sms" ? "SMS" : cap === "mms" ? "MMS" : cap}
                </span>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Capabilities are determined by your number type and cannot be changed.</p>
          </div>

          {/* Danger Zone — Release Number */}
          <div className="pt-4 border-t border-border">
            {!showReleaseConfirm ? (
              <div className="p-4 rounded-lg border border-destructive/20 bg-destructive/5">
                <p className="text-sm font-semibold text-destructive mb-1">Release Number</p>
                <p className="text-xs text-muted-foreground mb-3">
                  Permanently removes <span className="font-mono font-medium text-foreground">{number.number}</span> from your account. This action cannot be undone.
                </p>
                <button
                  onClick={() => setShowReleaseConfirm(true)}
                  className="w-full px-4 py-2 rounded-lg border border-destructive/40 text-destructive text-sm font-medium hover:bg-destructive/10 transition-colors"
                >
                  Release Number
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-lg border border-destructive bg-destructive/10">
                <p className="text-sm font-semibold text-destructive mb-1">Are you sure?</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Releasing <span className="font-mono font-medium text-foreground">{number.number}</span> will immediately remove it from your account and cannot be reversed.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowReleaseConfirm(false)}
                    className="flex-1 px-3 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => onRelease(number.id)}
                    className="flex-1 px-3 py-2 rounded-lg bg-destructive text-white text-sm font-medium hover:opacity-90 transition-opacity"
                  >
                    Yes, release it
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-4 flex gap-2 shrink-0">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(formData)}
            className="flex-1 px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Save Changes
          </button>
        </div>
      </div>
    </>
  )
}

// Buy Number Slide-over Panel
function BuyNumberPanel({
  onClose,
  onPurchase,
}: {
  onClose: () => void
  onPurchase: (number: PhoneNumber) => void
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [selectedCountry, setSelectedCountry] = useState("US")
  const [selectedType, setSelectedType] = useState<"local" | "toll-free" | "international">("local")
  const [selectedState, setSelectedState] = useState("")
  const [capabilities, setCapabilities] = useState({ voice: true, sms: false, mms: false, whatsapp: false })
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null)
  const [label, setLabel] = useState("")
  const [assignedAgent, setAssignedAgent] = useState<string | null>(null)
  const [direction, setDirection] = useState<"inbound" | "outbound" | "both">("inbound")
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [searchAgent, setSearchAgent] = useState("")

  const AGENTS = [
    { id: "agent-1", name: "Sales Agent" },
    { id: "agent-2", name: "Support Agent" },
    { id: "agent-3", name: "Billing Agent" },
  ]

  const filteredAgents = AGENTS.filter((a) => a.name.toLowerCase().includes(searchAgent.toLowerCase()))

  const AVAILABLE_NUMBERS = [
    { number: "+1 (202) 555-0123", location: "Washington, DC, US", capabilities: ["voice", "sms", "mms"] },
    { number: "+1 (310) 555-0124", location: "Los Angeles, CA, US", capabilities: ["voice", "sms"] },
    { number: "+1 (212) 555-0125", location: "New York, NY, US", capabilities: ["voice"] },
  ]

  const COUNTRIES = [
    { code: "US", name: "United States", flag: "🇺🇸" },
    { code: "UK", name: "United Kingdom", flag: "🇬🇧" },
    { code: "CA", name: "Canada", flag: "🇨🇦" },
    { code: "AU", name: "Australia", flag: "🇦🇺" },
    { code: "AE", name: "UAE", flag: "🇦🇪" },
    { code: "PK", name: "Pakistan", flag: "🇵🇰" },
    { code: "IN", name: "India", flag: "🇮🇳" },
  ]

  const US_STATES = [
    "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia",
    "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland",
  ]

  const getCountryFlag = (code: string) => {
    return COUNTRIES.find((c) => c.code === code)?.flag || "🌍"
  }

  const handlePurchase = () => {
    const newNumber: PhoneNumber = {
      id: Date.now().toString(),
      number: selectedNumber || "+1 (555) 555-5555",
      label,
      country: selectedCountry,
      type: selectedType,
      capabilities: Object.entries(capabilities)
        .filter(([_, v]) => v)
        .map(([k]) => k as any),
      assignedAgent,
      direction,
      status: "pending",
      location: "New Location",
      costPerMonth: selectedType === "toll-free" ? 4.99 : 1.99,
    }
    onPurchase(newNumber)
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-50 w-[520px] bg-white border-l border-border flex flex-col shadow-2xl animate-in slide-in-from-right-full duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">Buy a Number</h2>
            <button onClick={onClose} className="p-1 rounded hover:bg-gray-100 transition-colors">
              <X size={20} className="text-muted-foreground" />
            </button>
          </div>

          {/* Step Indicator */}
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center">
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors",
                    step === s
                      ? "bg-violet-600 border-violet-600 text-white"
                      : step > s
                        ? "bg-green-500 border-green-500 text-white"
                        : "bg-white border-border text-muted-foreground"
                  )}
                >
                  {step > s ? <CheckCircle2 size={16} /> : s}
                </div>
                {s < 3 && (
                  <div className={cn("w-4 h-0.5 mx-1", step > s ? "bg-green-500" : "bg-border")} />
                )}
              </div>
            ))}
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            {step === 1 && "Step 1 — Search"}
            {step === 2 && "Step 2 — Configure"}
            {step === 3 && "Step 3 — Confirm"}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 1 && (
            <div className="space-y-4">
              {/* Country */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Country</label>
                <select
                  value={selectedCountry}
                  onChange={(e) => setSelectedCountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-gray-50 border border-border text-sm text-foreground focus:outline-none focus:border-violet-600 transition-colors"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Number Type */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Number type</label>
                <div className="flex gap-2">
                  {(["local", "toll-free", "international"] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedType(type)}
                      className={cn(
                        "flex-1 px-3 py-2 rounded-lg border text-sm font-medium transition-colors",
                        selectedType === type
                          ? "bg-violet-100 border-violet-600 text-violet-700"
                          : "bg-white border-border text-foreground hover:border-violet-600"
                      )}
                    >
                      {type === "local" && "Local"}
                      {type === "toll-free" && "Toll-Free"}
                      {type === "international" && "International"}
                    </button>
                  ))}
                </div>
              </div>

              {/* State (US Local only) */}
              {selectedCountry === "US" && selectedType === "local" && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">State / Region</label>
                  <select
                    value={selectedState}
                    onChange={(e) => setSelectedState(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-gray-50 border border-border text-sm text-foreground focus:outline-none focus:border-violet-600 transition-colors"
                  >
                    <option value="">Select state...</option>
                    {US_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Capabilities */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Capabilities needed</label>
                <div className="space-y-2">
                  {(["voice", "sms", "mms", "whatsapp"] as const).map((cap) => (
                    <label key={cap} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={capabilities[cap]}
                        onChange={(e) => setCapabilities({ ...capabilities, [cap]: e.target.checked })}
                        className="w-4 h-4 rounded border-border accent-violet cursor-pointer"
                      />
                      <span className="text-sm text-foreground capitalize">
                        {cap === "voice" && "Voice"}
                        {cap === "sms" && "SMS"}
                        {cap === "mms" && "MMS"}
                        {cap === "whatsapp" && "WhatsApp"}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setStep(2)}
                className="w-full mt-6 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 transition-colors"
              >
                Search Numbers
              </button>

              {/* Results */}
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <label className="text-sm font-medium text-foreground">Available Numbers</label>
                  <span className="text-xs text-muted-foreground">({AVAILABLE_NUMBERS.length})</span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {AVAILABLE_NUMBERS.map((num) => (
                    <div
                      key={num.number}
                      className={cn(
                        "p-3 rounded-lg border cursor-pointer transition-colors flex items-center",
                        selectedNumber === num.number
                          ? "bg-violet-50 border-violet-600"
                          : "bg-white border-border hover:border-violet-600"
                      )}
                      onClick={() => setSelectedNumber(num.number)}
                    >
                      <input
                        type="radio"
                        name="number"
                        checked={selectedNumber === num.number}
                        onChange={() => setSelectedNumber(num.number)}
                        className="w-4 h-4 accent-violet cursor-pointer"
                      />
                      <div className="ml-3 flex-1 min-w-0">
                        <div className="font-mono text-sm font-bold text-foreground">{num.number}</div>
                        <div className="text-xs text-muted-foreground">{num.location}</div>
                      </div>
                      <div className="text-right ml-4">
                        <div className="flex gap-1 mb-1 justify-end">
                          {num.capabilities.map((c) => (
                            <span key={c} className="px-1.5 py-0.5 rounded text-xs bg-gray-100 text-foreground">
                              {c === "voice" && "Call"}
                              {c === "sms" && "SMS"}
                              {c === "mms" && "MMS"}
                            </span>
                          ))}
                        </div>
                        <div className="text-sm font-bold text-violet-600">$6/mo</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-center mt-4">
                  <button className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                    ↻ Refresh for different options
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              {/* Selected Number Summary */}
              <div className="p-4 rounded-lg bg-gray-50 border border-border">
                <div className="text-center mb-2">
                  <span className="text-2xl mr-2">{getCountryFlag(selectedCountry)}</span>
                  <span className="text-2xl font-bold text-foreground">{selectedNumber || "+1 (555) 555-5555"}</span>
                </div>
                <div className="text-center text-xs text-muted-foreground">New Location</div>
                <div className="flex gap-1 justify-center mt-3">
                  {Object.entries(capabilities)
                    .filter(([_, v]) => v)
                    .map(([k]) => (
                      <span key={k} className="px-2 py-1 rounded text-xs border border-border text-foreground bg-white">
                        {k === "voice" && "Call"}
                        {k === "sms" && "SMS"}
                        {k === "mms" && "MMS"}
                        {k === "whatsapp" && "WhatsApp"}
                      </span>
                    ))}
                </div>
              </div>

              {/* Label */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Label</label>
                <input
                  type="text"
                  placeholder="e.g. Sales Main, Support Backup, After Hours"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-gray-50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet-600 transition-colors"
                />
                <p className="text-xs text-muted-foreground mt-2">Give this number a name so it's easy to identify.</p>
              </div>

              {/* Assign Agent */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Assign to Agent</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search agents..."
                    value={searchAgent}
                    onChange={(e) => setSearchAgent(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-gray-50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet-600 transition-colors"
                  />
                  {searchAgent && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-lg shadow-lg z-10">
                      <button
                        onClick={() => {
                          setAssignedAgent(null)
                          setSearchAgent("")
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors text-sm text-muted-foreground italic flex items-center gap-2"
                      >
                        − Leave unassigned
                      </button>
                      {filteredAgents.map((agent) => (
                        <button
                          key={agent.id}
                          onClick={() => {
                            setAssignedAgent(agent.id)
                            setSearchAgent("")
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors text-sm text-foreground flex items-center gap-2"
                        >
                          <Bot size={14} className="text-muted-foreground" />
                          {agent.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Call Direction */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Call Direction</label>
                <div className="flex gap-2 mb-3">
                  {(["inbound", "outbound", "both"] as const).map((dir) => (
                    <button
                      key={dir}
                      onClick={() => setDirection(dir)}
                      className={cn(
                        "flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-colors",
                        direction === dir
                          ? "bg-violet-600 text-white border-violet-600"
                          : "bg-white border-border text-foreground hover:border-violet-600"
                      )}
                    >
                      {dir === "inbound" && "Inbound"}
                      {dir === "outbound" && "Outbound"}
                      {dir === "both" && "Both"}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {direction === "inbound" && "Agent answers incoming calls to this number."}
                  {direction === "outbound" && "Agent initiates calls using this number."}
                  {direction === "both" && "Agent handles both incoming and outgoing calls."}
                </p>
              </div>

              {/* Pricing */}
              <div className="p-4 rounded-lg bg-gray-50 border border-border space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Number type</span>
                  <span className="text-foreground font-medium capitalize">{selectedType}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Monthly cost</span>
                  <span className="text-violet-600 font-bold">$6.00/mo</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Included capabilities</span>
                  <div className="flex gap-1">
                    {Object.entries(capabilities)
                      .filter(([_, v]) => v)
                      .map(([k]) => (
                        <span key={k} className="text-xs border border-border rounded px-1.5 py-0.5">
                          {k === "voice" && "Call"}
                          {k === "sms" && "SMS"}
                          {k === "mms" && "MMS"}
                        </span>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              {/* Summary */}
              <div className="p-6 rounded-lg border border-border">
                <div className="text-center mb-6 pb-6 border-b border-border">
                  <span className="text-4xl mr-2">{getCountryFlag(selectedCountry)}</span>
                  <div className="text-3xl font-bold text-foreground">{selectedNumber || "+1 (555) 555-5555"}</div>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Label</span>
                    <span className="text-foreground font-medium">{label || <span className="text-muted-foreground italic">No label</span>}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Assigned agent</span>
                    <div className="flex items-center gap-1">
                      {assignedAgent ? (
                        <>
                          <Bot size={14} className="text-muted-foreground" />
                          <span className="text-foreground font-medium">{AGENTS.find((a) => a.id === assignedAgent)?.name}</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground italic">Unassigned</span>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Direction</span>
                    <span className="text-foreground font-medium capitalize">{direction}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Capabilities</span>
                    <div className="flex gap-1">
                      {Object.entries(capabilities)
                        .filter(([_, v]) => v)
                        .map(([k]) => (
                          <span key={k} className="text-xs border border-border rounded px-1.5 py-0.5">
                            {k === "voice" && "Call"}
                            {k === "sms" && "SMS"}
                            {k === "mms" && "MMS"}
                          </span>
                        ))}
                    </div>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-border">
                    <span className="text-muted-foreground">Monthly cost</span>
                    <span className="text-violet-600 font-bold">$6.00/mo</span>
                  </div>
                </div>
              </div>

              {/* Confirmation Checkbox */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="w-4 h-4 rounded border-border accent-violet cursor-pointer mt-1"
                />
                <span className="text-sm text-foreground">
                  I understand this number will be billed at <span className="font-bold">$6.00/month</span> and added to my next invoice.
                </span>
              </label>

              <button
                onClick={handlePurchase}
                disabled={!agreedToTerms}
                className={cn(
                  "w-full px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors",
                  agreedToTerms
                    ? "bg-violet-600 hover:bg-violet-700 cursor-pointer"
                    : "bg-gray-300 cursor-not-allowed"
                )}
              >
                Buy Number
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-4 flex gap-2">
          {step > 1 && (
            <button
              onClick={() => setStep((step - 1) as any)}
              className="flex-1 px-4 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              ← Back
            </button>
          )}
          {step < 3 && (
            <button
              onClick={() => setStep((step + 1) as any)}
              disabled={step === 1 && !selectedNumber}
              className={cn(
                "flex-1 px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors",
                step === 1 && !selectedNumber
                  ? "bg-gray-300 cursor-not-allowed"
                  : "bg-violet-600 hover:bg-violet-700"
              )}
            >
              {step === 1 && "Search & Continue →"}
              {step === 2 && "Save & Next →"}
            </button>
          )}
        </div>
      </div>
    </>
  )
}

// Assign Agent Popover
function AssignAgentPopover({
  agents,
  onAssign,
  onClose,
}: {
  agents: Agent[]
  onAssign: (agentId: string) => void
  onClose: () => void
}) {
  const [searchAgent, setSearchAgent] = useState("")

  const filteredAgents = agents.filter((a) => a.name.toLowerCase().includes(searchAgent.toLowerCase()))

  return (
    <div className="absolute bottom-full right-0 mb-2 bg-white border border-border rounded-lg shadow-lg p-4 z-50 w-48">
      <div className="text-sm font-bold text-foreground mb-3">Assign Agent</div>
      <div className="relative mb-3">
        <input
          type="text"
          placeholder="Search..."
          value={searchAgent}
          onChange={(e) => setSearchAgent(e.target.value)}
          className="w-full px-2 py-1 rounded border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet-600"
        />
      </div>
      <div className="space-y-1 max-h-32 overflow-y-auto">
        {filteredAgents.map((agent) => (
          <button
            key={agent.id}
            onClick={() => {
              onAssign(agent.id)
              onClose()
            }}
            className="w-full text-left px-2 py-1.5 rounded hover:bg-gray-100 transition-colors text-sm text-foreground flex items-center gap-2"
          >
            <Bot size={14} className="text-muted-foreground" />
            {agent.name}
          </button>
        ))}
      </div>
      <div className="border-t border-border mt-3 pt-3 text-center">
        <button onClick={onClose} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
          Cancel
        </button>
      </div>
    </div>
  )
}
