"use client"

// System prompt editor with tabbed interface for agent configuration - v2
import { useState, useEffect } from "react"
import { ChevronDown, ChevronRight, Plus, X, Sparkles, Eye, Info, Code, ExternalLink, Bot, Send, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

// ---- Types ------------------------------------------------------------------

interface TemplateTabData {
  role?: string
  company?: string
  industry?: string
  primaryGoal?: string
  personalityText?: string
  communicationStyle?: string
  conversationText?: string
  callFlowText?: string
}

interface SystemPromptEditorProps {
  prompt: string
  onPromptChange: (p: string) => void
  templateTabData?: TemplateTabData
  templateSlug?: string
  welcomeDirection: "agent" | "human"
  onWelcomeDirectionChange: (d: "agent" | "human") => void
  welcomeMessageType: "ai" | "set"
  onWelcomeMessageTypeChange: (t: "ai" | "set") => void
  welcomeAgentText: string
  onWelcomeAgentTextChange: (t: string) => void
  welcomeWaitDuration: number
  onWelcomeWaitDurationChange: (d: number) => void
  welcomeHumanAIText: string
  onWelcomeHumanAITextChange: (t: string) => void
  welcomeHumanSetText: string
  onWelcomeHumanSetTextChange: (t: string) => void
  onUiStateChange?: (state: TemplateTabData) => void
}

// ---- Constants --------------------------------------------------------------

type TabId = "builder" | "role" | "personality" | "conversation" | "callflow"

const TABS: { id: TabId; label: string; icon?: React.ComponentType<{ size?: number }> }[] = [
  { id: "builder", label: "AI Builder", icon: Bot },
  { id: "role", label: "Role" },
  { id: "personality", label: "Personality" },
  { id: "conversation", label: "Conversation" },
  { id: "callflow", label: "Call Flow" },
]

// AI Builder chat messages type
interface BuilderMessage {
  role: "assistant" | "user"
  content: string
}

// AI Builder steps for guided flow
const BUILDER_STEPS = [
  {
    id: 1,
    question: "Let's build your AI agent! First, tell me about the role. What will this agent do, and what company or business is it for?",
    field: "role",
  },
  {
    id: 2,
    question: "Great! Now let's set the personality. How should the agent sound? (e.g., friendly and warm, professional and formal, empathetic and patient)",
    field: "personality",
  },
  {
    id: 3,
    question: "What conversation rules should the agent follow? (e.g., keep responses concise, ask one question at a time, always confirm details)",
    field: "conversation",
  },
  {
    id: 4,
    question: "Finally, describe the call flow — the steps the agent should follow during a conversation. (e.g., greet caller, ask for name, understand their request, provide help, wrap up)",
    field: "callflow",
  },
]

const COMMUNICATION_STYLES = [
  { id: "conversational", label: "Conversational", desc: "Natural, flowing dialogue" },
  { id: "formal", label: "Formal", desc: "Structured, professional tone" },
  { id: "technical", label: "Technical", desc: "Precise, detail-oriented" },
  { id: "empathetic", label: "Empathetic", desc: "Caring, emotionally aware" },
]

const CONVERSATION_STYLE_RULES = [
  { id: "one-topic", label: "One topic per reply", text: "Be concise: focus on one topic per reply." },
  { id: "varied-lang", label: "Varied language", text: "Use varied, natural language to avoid repetition." },
  { id: "proactive", label: "Proactively guide", text: "Proactively guide the conversation with a question or next step." },
  { id: "clarify-vague", label: "Clarify vague inputs", text: "Clarify vague inputs with follow-up questions." },
  { id: "date-format", label: "Conversational dates", text: "Format dates conversationally (e.g., Friday Jan 14th)." },
  { id: "name-once", label: "Name once per call", text: "Mention the caller's full name only once per conversation." },
  { id: "resume-interruptions", label: "Resume after interruptions", text: "Resume seamlessly after interruptions." },
  { id: "role-appropriate", label: "Role-appropriate tone", text: "Ensure smooth, role-appropriate dialogue." },
  { id: "engaging", label: "Engaging responses", text: "Keep responses engaging, informative, and aligned with instructions." },
]

const CALL_FLOW_STEP_PRESETS = [
  { id: "greet", label: "Greet and introduce", text: "Greet the user warmly and introduce yourself as their voice assistant." },
  { id: "ask-name", label: "Ask caller name", text: "Ask for the caller's name to personalize the interaction." },
  { id: "ask-reason", label: "Ask reason for call", text: "Ask how you can assist them today." },
  { id: "wait", label: "Wait for response", text: "< wait for caller response >" },
  { id: "qualify", label: "Qualify the request", text: "Depending on the caller's request, categorize and redirect accordingly." },
  { id: "answer", label: "Provide answer", text: "Provide answers or suggestions based on the category of the query." },
  { id: "further-help", label: "Offer further help", text: "Ask if there is anything else you can help with." },
  { id: "wrap-up", label: "Wrap up politely", text: "Thank the caller and wrap up the interaction politely." },
  { id: "transfer", label: "Transfer to agent", text: "If the request is beyond your scope, transfer the caller to a live agent." },
  { id: "take-message", label: "Take a message", text: "If no agent is available, take a message and confirm it will be passed on." },
]

const INDUSTRIES = [
  "Healthcare", "Real Estate", "eCommerce", "Finance",
  "Legal", "Hospitality", "Education", "Retail", "SaaS", "Other",
]

// ---- Main Component ---------------------------------------------------------

export function SystemPromptEditor({
  prompt,
  onPromptChange,
  templateTabData,
  templateSlug = "blank",
  welcomeDirection,
  onWelcomeDirectionChange,
  welcomeMessageType,
  onWelcomeMessageTypeChange,
  welcomeAgentText,
  onWelcomeAgentTextChange,
  welcomeWaitDuration,
  onWelcomeWaitDurationChange,
  welcomeHumanAIText,
  onWelcomeHumanAITextChange,
  welcomeHumanSetText,
  onWelcomeHumanSetTextChange,
  onUiStateChange,
}: SystemPromptEditorProps) {
  // Blank agent → AI Builder tab, Template → Role tab
  const [activeTab, setActiveTab] = useState<TabId>(templateSlug === "blank" ? "builder" : "role")
  const [previewOpen, setPreviewOpen] = useState(false)
  const [editRawMode, setEditRawMode] = useState(false)

  // AI Builder state
  const [builderStep, setBuilderStep] = useState(1)
  const [builderMessages, setBuilderMessages] = useState<BuilderMessage[]>([
    { role: "assistant", content: BUILDER_STEPS[0].question },
  ])
  const [builderInput, setBuilderInput] = useState("")
  const [builderComplete, setBuilderComplete] = useState(false)

  // Tab 1: Role
  const [roleDescription, setRoleDescription] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [industry, setIndustry] = useState("")
  const [primaryGoal, setPrimaryGoal] = useState("")

  // Tab 2: Personality
  const [personalityText, setPersonalityText] = useState("")
  const [communicationStyle, setCommunicationStyle] = useState("conversational")

  // Tab 3: Conversation Style
  const [conversationText, setConversationText] = useState("")
  const [activeConversationRules, setActiveConversationRules] = useState<Set<string>>(new Set())

  // Tab 4: Call Flow
  const [callFlowText, setCallFlowText] = useState("")

  // Load template data when it changes
  useEffect(() => {
    if (!templateTabData) return
    if (templateTabData.role !== undefined) setRoleDescription(templateTabData.role)
    if (templateTabData.company !== undefined) setCompanyName(templateTabData.company)
    if (templateTabData.industry !== undefined) setIndustry(templateTabData.industry)
    if (templateTabData.primaryGoal !== undefined) setPrimaryGoal(templateTabData.primaryGoal)
    if (templateTabData.personalityText !== undefined) setPersonalityText(templateTabData.personalityText)
    if (templateTabData.communicationStyle !== undefined) setCommunicationStyle(templateTabData.communicationStyle)
    if (templateTabData.conversationText !== undefined) setConversationText(templateTabData.conversationText)
    if (templateTabData.callFlowText !== undefined) setCallFlowText(templateTabData.callFlowText)
  }, [templateTabData])

  // Compile all tabs into the prompt string
  const compilePrompt = () => {
    let out = ""
    if (roleDescription || companyName || industry || primaryGoal) {
      out += "## Agent Role\n"
      if (roleDescription) out += roleDescription + "\n"
      if (companyName) out += "Company: " + companyName + "\n"
      if (industry) out += "Industry: " + industry + "\n"
      if (primaryGoal) out += "Primary goal: " + primaryGoal + "\n"
      out += "\n"
    }
    if (personalityText || communicationStyle) {
      out += "## Personality & Tone\n"
      const style = COMMUNICATION_STYLES.find((s) => s.id === communicationStyle)
      if (style) out += "Style: " + style.label + "\n"
      if (personalityText) out += personalityText + "\n"
      out += "\n"
    }
    if (conversationText.trim()) {
      out += "## Conversation Style\n" + conversationText.trim() + "\n\n"
    }
    if (callFlowText.trim() || welcomeAgentText || welcomeHumanSetText) {
      out += "## Call Flow\n\n"
      
      // Build welcome section
      if (welcomeAgentText || welcomeHumanSetText) {
        out += "### Welcome\n"
        out += (welcomeDirection === "agent" ? "Agent speaks first." : "Human speaks first.") + "\n"
        if (welcomeAgentText) out += "Direction: " + welcomeAgentText + "\n"
        if (welcomeHumanSetText) out += welcomeHumanSetText + "\n"
        out += "\n"
      }
      
      // Add call flow steps
      if (callFlowText.trim()) {
        out += "### Steps\n" + callFlowText.trim() + "\n"
      }
    }
    return out.trim()
  }

  // Sync compiled prompt to parent - use primitive deps only to avoid array size issues
  useEffect(() => {
    if (!editRawMode) {
      const compiled = compilePrompt()
      if (compiled !== prompt) onPromptChange(compiled)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    editRawMode,
    roleDescription,
    companyName,
    industry,
    primaryGoal,
    personalityText,
    communicationStyle,
    conversationText,
    callFlowText,
    welcomeDirection,
    welcomeAgentText,
    welcomeHumanSetText,
  ])

  // Sync UI State (Tabs data) back to parent for saving in the database configuration JSON
  useEffect(() => {
    if (onUiStateChange) {
      onUiStateChange({
        role: roleDescription,
        company: companyName,
        industry,
        primaryGoal,
        personalityText,
        communicationStyle,
        conversationText,
        callFlowText,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    roleDescription,
    companyName,
    industry,
    primaryGoal,
    personalityText,
    communicationStyle,
    conversationText,
    callFlowText,
  ])

  // Helpers
  const toggleConversationRule = (ruleId: string, ruleText: string) => {
    const isActive = activeConversationRules.has(ruleId)
    const newSet = new Set(activeConversationRules)
    if (isActive) {
      newSet.delete(ruleId)
      setConversationText((prev) =>
        prev.split("\n").filter((line) => line.trim() !== "- " + ruleText).join("\n").trim()
      )
    } else {
      newSet.add(ruleId)
      setConversationText((prev) => (prev ? prev + "\n- " + ruleText : "- " + ruleText))
    }
    setActiveConversationRules(newSet)
  }

  const addCallFlowStep = (stepText: string) => {
    const lines = callFlowText.trim().split("\n")
    const max = Math.max(
      ...lines.map((l) => { const m = l.match(/^(\d+)\./) ; return m ? parseInt(m[1]) : 0 }),
      0
    )
    setCallFlowText((prev) => (prev ? prev + "\n" + (max + 1) + ". " + stepText : "1. " + stepText))
  }

  // AI Builder submit handler
  const handleBuilderSubmit = () => {
    if (!builderInput.trim()) return

    const userMessage = builderInput.trim()
    setBuilderInput("")

    // Add user message
    setBuilderMessages((prev) => [...prev, { role: "user", content: userMessage }])

    // Apply the input to the appropriate field based on current step
    const currentStep = BUILDER_STEPS[builderStep - 1]
    if (currentStep.field === "role") {
      setRoleDescription(userMessage)
    } else if (currentStep.field === "personality") {
      setPersonalityText(userMessage)
      // Try to detect communication style from input
      const lower = userMessage.toLowerCase()
      if (lower.includes("formal") || lower.includes("professional")) {
        setCommunicationStyle("formal")
      } else if (lower.includes("technical") || lower.includes("precise")) {
        setCommunicationStyle("technical")
      } else if (lower.includes("empathetic") || lower.includes("caring") || lower.includes("patient")) {
        setCommunicationStyle("empathetic")
      } else {
        setCommunicationStyle("conversational")
      }
    } else if (currentStep.field === "conversation") {
      setConversationText(userMessage.split(/[,;.]/).map((s) => s.trim()).filter(Boolean).map((s) => "- " + s).join("\n"))
    } else if (currentStep.field === "callflow") {
      // Parse numbered steps or create them
      const lines = userMessage.split(/[,;.]/).map((s) => s.trim()).filter(Boolean)
      setCallFlowText(lines.map((s, i) => `${i + 1}. ${s}`).join("\n"))
    }

    // Move to next step or complete
    if (builderStep < BUILDER_STEPS.length) {
      const nextStep = BUILDER_STEPS[builderStep]
      setTimeout(() => {
        setBuilderMessages((prev) => [...prev, { role: "assistant", content: nextStep.question }])
        setBuilderStep(builderStep + 1)
      }, 500)
    } else {
      setTimeout(() => {
        setBuilderMessages((prev) => [
          ...prev,
          { role: "assistant", content: "Your agent is ready! I've filled in all the fields based on your answers. Click \"View Agent\" to see and fine-tune the details." },
        ])
        setBuilderComplete(true)
      }, 500)
    }
  }

  const charCount = prompt.length
  const tokenEstimate = Math.ceil(charCount / 4)

  return (
    <div className="flex flex-col gap-0">
      {/* Tab bar - no scroll, tabs only */}
      <div className="flex items-center gap-0 border-b border-border">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors border-b-2 -mb-px",
              activeTab === tab.id
                ? "border-violet text-violet"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.icon && <tab.icon size={12} />}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Token count + Preview — outside the tab bar */}
      <div className="flex items-center justify-between px-1 pt-2 pb-0">
        <span className="text-[11px] text-muted-foreground tabular-nums">
          ~{tokenEstimate} tokens
        </span>
        <button
          onClick={() => setPreviewOpen(true)}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <Eye size={12} />
          Preview
        </button>
      </div>

      {/* Tab content */}
      <div className="min-h-[340px] py-3">

        {/* AI Builder Tab */}
        {activeTab === "builder" && (
          <div className="flex flex-col h-[340px] animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex items-center gap-2 pb-3 border-b border-border mb-3">
              <div className="w-7 h-7 rounded-full bg-violet/10 flex items-center justify-center">
                <Bot size={14} className="text-violet" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">AI Agent Builder</h2>
                <p className="text-[10px] text-muted-foreground">Answer a few questions to configure your agent</p>
              </div>
              <div className="ml-auto flex items-center gap-1">
                {BUILDER_STEPS.map((step) => (
                  <div
                    key={step.id}
                    className={cn(
                      "w-2 h-2 rounded-full transition-colors",
                      step.id < builderStep
                        ? "bg-violet"
                        : step.id === builderStep
                          ? "bg-violet/50"
                          : "bg-muted-foreground/20"
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {builderMessages.map((msg, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] px-3 py-2 rounded-lg text-sm",
                      msg.role === "user"
                        ? "bg-violet text-white"
                        : "bg-muted text-foreground"
                    )}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {builderComplete && (
                <div className="flex justify-center pt-2">
                  <button
                    onClick={() => setActiveTab("role")}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet text-white text-xs font-medium hover:bg-violet/90 transition-colors"
                  >
                    View Agent
                    <ArrowRight size={12} />
                  </button>
                </div>
              )}
            </div>

            {/* Input */}
            {!builderComplete && (
              <div className="flex items-center gap-2 pt-3 border-t border-border mt-3">
                <input
                  type="text"
                  value={builderInput}
                  onChange={(e) => setBuilderInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleBuilderSubmit()}
                  placeholder="Type your answer..."
                  className="flex-1 px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                />
                <button
                  onClick={handleBuilderSubmit}
                  disabled={!builderInput.trim()}
                  className={cn(
                    "p-2 rounded-lg transition-colors",
                    builderInput.trim()
                      ? "bg-violet text-white hover:bg-violet/90"
                      : "bg-muted text-muted-foreground cursor-not-allowed"
                  )}
                >
                  <Send size={14} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 1: Role */}
        {activeTab === "role" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-sm font-semibold text-foreground mb-0.5">Agent Role</h2>
                <p className="text-xs text-muted-foreground">Define who this agent is and what it does.</p>
              </div>
              <div
                role="button"
                tabIndex={0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet/30 bg-violet/5 text-violet text-xs font-medium hover:bg-violet/10 transition-colors cursor-pointer"
              >
                <Sparkles size={12} />
                Generate with AI
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Role description</label>
                <textarea
                  value={roleDescription}
                  onChange={(e) => setRoleDescription(e.target.value)}
                  rows={3}
                  placeholder="e.g. You are a professional receptionist AI named Ari working for..."
                  className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Company name</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme Corp"
                    className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Industry</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                  >
                    <option value="">Select industry...</option>
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>{ind}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Primary goal</label>
                <input
                  value={primaryGoal}
                  onChange={(e) => setPrimaryGoal(e.target.value)}
                  placeholder="e.g. Capture leads and route callers to the right department"
                  className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Personality */}
        {activeTab === "personality" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-sm font-semibold text-foreground mb-0.5">Personality & Tone</h2>
                <p className="text-xs text-muted-foreground">Shape how the agent speaks and presents itself.</p>
              </div>
              <div
                role="button"
                tabIndex={0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet/30 bg-violet/5 text-violet text-xs font-medium hover:bg-violet/10 transition-colors cursor-pointer"
              >
                <Sparkles size={12} />
                Generate with AI
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Communication style</p>
              <div className="grid grid-cols-2 gap-2">
                {COMMUNICATION_STYLES.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setCommunicationStyle(style.id)}
                    className={cn(
                      "px-3 py-2.5 rounded-lg border text-left transition-all",
                      communicationStyle === style.id
                        ? "border-violet bg-violet/5"
                        : "border-border bg-muted/30 hover:border-violet/30"
                    )}
                  >
                    <p className={cn("text-xs font-medium", communicationStyle === style.id ? "text-violet" : "text-foreground")}>
                      {style.label}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{style.desc}</p>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Additional personality notes</label>
              <textarea
                value={personalityText}
                onChange={(e) => setPersonalityText(e.target.value)}
                rows={3}
                placeholder="e.g. Never use jargon. Always mirror the caller's energy level."
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
              />
            </div>
          </div>
        )}

        {/* Tab 3: Conversation Style */}
        {activeTab === "conversation" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-sm font-semibold text-foreground mb-0.5">Conversation Style Guidelines</h2>
                <p className="text-xs text-muted-foreground">Define micro-behaviors for how the agent communicates.</p>
              </div>
              <div
                role="button"
                tabIndex={0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet/30 bg-violet/5 text-violet text-xs font-medium hover:bg-violet/10 transition-colors cursor-pointer"
              >
                <Sparkles size={12} />
                Generate with AI
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Quick add rules</p>
              <div className="flex flex-wrap gap-1.5">
                {CONVERSATION_STYLE_RULES.map((rule) => (
                  <button
                    key={rule.id}
                    onClick={() => toggleConversationRule(rule.id, rule.text)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium border transition-all",
                      activeConversationRules.has(rule.id)
                        ? "bg-violet/10 border-violet text-violet"
                        : "bg-muted border-border text-foreground hover:border-violet/40"
                    )}
                  >
                    {rule.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Guidelines</label>
              <textarea
                value={conversationText}
                onChange={(e) => setConversationText(e.target.value)}
                style={{ minHeight: "160px" }}
                placeholder="Add conversation guidelines as bullet points or free text..."
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
              />
            </div>
          </div>
        )}

        {/* Tab 4: Call Flow */}
        {activeTab === "callflow" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Welcome Message section at top */}
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-0.5">Welcome Message</h2>
              <p className="text-xs text-muted-foreground">Configure how your agent greets callers at the start of a conversation.</p>
            </div>
            <WelcomeMessagePanel
              direction={welcomeDirection}
              onDirectionChange={onWelcomeDirectionChange}
              messageType={welcomeMessageType}
              onMessageTypeChange={onWelcomeMessageTypeChange}
              agentText={welcomeAgentText}
              onAgentTextChange={onWelcomeAgentTextChange}
              waitDuration={welcomeWaitDuration}
              onWaitDurationChange={onWelcomeWaitDurationChange}
              humanAIText={welcomeHumanAIText}
              onHumanAITextChange={onWelcomeHumanAITextChange}
              humanSetText={welcomeHumanSetText}
              onHumanSetTextChange={onWelcomeHumanSetTextChange}
            />

            {/* Divider */}
            <div className="border-t border-border pt-4" />

            {/* Call Flow Instructions */}
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-sm font-semibold text-foreground mb-0.5">Call Flow Instructions</h2>
                <p className="text-xs text-muted-foreground">Define how your agent handles conversations step by step.</p>
              </div>
              <div
                role="button"
                tabIndex={0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet/30 bg-violet/5 text-violet text-xs font-medium hover:bg-violet/10 transition-colors cursor-pointer"
              >
                <Sparkles size={12} />
                Generate with AI
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Quick add steps</p>
              <div className="flex flex-wrap gap-1.5">
                {CALL_FLOW_STEP_PRESETS.map((step) => (
                  <button
                    key={step.id}
                    onClick={() => addCallFlowStep(step.text)}
                    className="px-2.5 py-1 rounded-full text-xs font-medium border border-border bg-muted text-foreground hover:border-violet/40 transition-colors"
                    title={step.text}
                  >
                    {step.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Call flow steps</label>
              <textarea
                value={callFlowText}
                onChange={(e) => setCallFlowText(e.target.value)}
                style={{ minHeight: "180px" }}
                placeholder="1. Greet the caller&#10;2. Ask their name&#10;3. ..."
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none font-mono"
              />
            </div>
          </div>
        )}


      </div>

      {/* Preview full prompt button */}
      <button
        onClick={() => setPreviewOpen(true)}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-violet/20 bg-violet/5 text-violet text-xs font-medium hover:bg-violet/10 transition-colors mt-2"
      >
        <Eye size={13} />
        Preview Full Prompt
      </button>

      {/* Preview panel */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setPreviewOpen(false)} />
          <div className="relative w-full max-w-2xl mx-4 bg-card border border-border rounded-2xl flex flex-col max-h-[85vh] overflow-hidden animate-in slide-in-from-bottom-4 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Full Prompt Preview</h3>
                <p className="text-[10px] text-muted-foreground mt-0.5">~{tokenEstimate} tokens</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditRawMode(!editRawMode)}
                  className={cn(
                    "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors",
                    editRawMode
                      ? "bg-violet/10 border-violet text-violet"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Code size={11} />
                  {editRawMode ? "Editing" : "Edit Raw"}
                </button>
                <button
                  onClick={() => setPreviewOpen(false)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {(welcomeAgentText || welcomeHumanSetText) && (
                <div className="rounded-xl border border-border bg-muted/20 p-4">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5">Welcome Message</p>
                  <p className="text-sm text-foreground leading-relaxed">
                    {welcomeAgentText || welcomeHumanSetText}
                  </p>
                </div>
              )}
              <div>
                {(welcomeAgentText || welcomeHumanSetText) && (
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5">System Prompt</p>
                )}
                {editRawMode ? (
                  <textarea
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    className="w-full min-h-[300px] px-4 py-3 rounded-xl bg-muted border border-border text-foreground font-mono text-xs leading-relaxed focus:outline-none focus:border-violet/50 transition-all resize-none"
                  />
                ) : (
                  <pre className="whitespace-pre-wrap text-xs text-foreground font-mono leading-relaxed bg-muted/30 rounded-xl p-4 border border-border">
                    {prompt || "No prompt content yet. Fill in the tabs above to build your prompt."}
                  </pre>
                )}
              </div>
            </div>
            {/* Footer */}
            <div className="px-5 py-3 border-t border-border flex items-center justify-between">
              <a
                href="https://docs.vapi.ai/prompting-guide"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ExternalLink size={11} />
                Prompting Guidelines
              </a>
              <button
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-violet text-white text-xs font-medium hover:bg-violet/90 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ---- WelcomeMessagePanel ----------------------------------------------------
// Mirrors the exact design from page.tsx — single source of truth rendered in Tab 5

function WelcomeMessagePanel({
  direction,
  onDirectionChange,
  messageType,
  onMessageTypeChange,
  agentText,
  onAgentTextChange,
  waitDuration,
  onWaitDurationChange,
  humanAIText,
  onHumanAITextChange,
  humanSetText,
  onHumanSetTextChange,
}: {
  direction: "agent" | "human"
  onDirectionChange: (v: "agent" | "human") => void
  messageType: "ai" | "set"
  onMessageTypeChange: (v: "ai" | "set") => void
  agentText: string
  onAgentTextChange: (v: string) => void
  waitDuration: number
  onWaitDurationChange: (v: number) => void
  humanAIText: string
  onHumanAITextChange: (v: string) => void
  humanSetText: string
  onHumanSetTextChange: (v: string) => void
}) {
  return (
    <div className="rounded-xl bg-card border border-border/60 p-3 space-y-3">
      {/* Direction toggle */}
      <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-full border border-border w-fit">
        {(["agent", "human"] as const).map((d) => (
          <button
            key={d}
            onClick={() => onDirectionChange(d)}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-medium transition-all duration-150",
              direction === d
                ? "bg-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {d === "agent" ? "Agent Speaks First" : "Human Speaks First"}
          </button>
        ))}
      </div>

      {/* Agent Speaks First */}
      {direction === "agent" && (
        <div className="space-y-2">
          <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-lg border border-border w-fit">
            {(["ai", "set"] as const).map((t) => (
              <button
                key={t}
                onClick={() => onMessageTypeChange(t)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150",
                  messageType === t
                    ? "bg-[#7c3aed] text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t === "ai" ? "AI Generated" : "Set Message"}
              </button>
            ))}
          </div>
          <textarea
            value={agentText}
            onChange={(e) => onAgentTextChange(e.target.value)}
            rows={2}
            placeholder={
              messageType === "ai"
                ? "Give the agent a direction — e.g. 'Greet the caller warmly and ask how you can help.'"
                : "Type the exact words the agent will say — e.g. 'Hi, thanks for calling. How can I help you today?'"
            }
            className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-violet/50 focus:ring-1 focus:ring-violet/20 transition-all resize-none"
          />
        </div>
      )}

      {/* Human Speaks First */}
      {direction === "human" && (
        <div className="space-y-2.5">
          <p className="text-xs text-muted-foreground">The agent will wait for the caller to speak before responding.</p>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-foreground">How long to wait before timing out</span>
              <span className="text-xs font-semibold text-[#7c3aed] tabular-nums">{waitDuration}s</span>
            </div>
            <input
              type="range"
              min={1}
              max={30}
              value={waitDuration}
              onChange={(e) => onWaitDurationChange(Number(e.target.value))}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#7c3aed] bg-muted"
            />
          </div>
          <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-lg border border-border w-fit">
            {(["ai", "set"] as const).map((t) => (
              <button
                key={t}
                onClick={() => onMessageTypeChange(t)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150",
                  messageType === t
                    ? "bg-[#7c3aed] text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t === "ai" ? "LLM Generated" : "Set Message"}
              </button>
            ))}
          </div>
          <textarea
            value={messageType === "ai" ? humanAIText : humanSetText}
            onChange={(e) =>
              messageType === "ai"
                ? onHumanAITextChange(e.target.value)
                : onHumanSetTextChange(e.target.value)
            }
            rows={2}
            placeholder={
              messageType === "ai"
                ? "Describe how the agent should respond to the caller's opening."
                : "Type the exact reply — e.g. 'Hi there, how can I help you today?'"
            }
            className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-violet/50 focus:ring-1 focus:ring-violet/20 transition-all resize-none"
          />
        </div>
      )}
    </div>
  )
}
