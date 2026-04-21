'use client'

import { useState, useMemo } from 'react'
import { Search, X, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

// STT Model data structure
interface STTModel {
  id: string
  name: string
  provider: string
  supportedLanguages: string[]
  realTime?: boolean
  latency?: string
  accuracy?: 'high' | 'medium' | 'low'
  recommended?: boolean
}

// Sample STT models with language support data
const STT_MODELS: STTModel[] = [
  {
    id: 'deepgram-nova-3',
    name: 'Deepgram Nova-3',
    provider: 'Deepgram',
    supportedLanguages: ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Russian', 'Chinese', 'Japanese', 'Korean'],
    realTime: true,
    latency: '~100ms',
    accuracy: 'high',
    recommended: true,
  },
  {
    id: 'deepgram-nova-2',
    name: 'Deepgram Nova-2',
    provider: 'Deepgram',
    supportedLanguages: ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese'],
    realTime: true,
    latency: '~80ms',
    accuracy: 'high',
    recommended: false,
  },
  {
    id: 'openai-whisper',
    name: 'OpenAI Whisper',
    provider: 'OpenAI',
    supportedLanguages: ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Dutch', 'Russian', 'Chinese', 'Japanese', 'Korean', 'Arabic', 'Hindi', 'Polish', 'Turkish', 'Vietnamese', 'Thai', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Greek', 'Czech', 'Hungarian', 'Slovak', 'Romanian', 'Bulgarian'],
    realTime: false,
    latency: '~500ms',
    accuracy: 'high',
    recommended: false,
  },
  {
    id: 'assemblyai',
    name: 'AssemblyAI',
    provider: 'AssemblyAI',
    supportedLanguages: ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Dutch', 'Russian', 'Chinese', 'Japanese', 'Korean'],
    realTime: true,
    latency: '~150ms',
    accuracy: 'high',
    recommended: false,
  },
  {
    id: 'google-stt',
    name: 'Google STT',
    provider: 'Google',
    supportedLanguages: ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Dutch', 'Russian', 'Chinese', 'Japanese', 'Korean', 'Arabic', 'Hindi', 'Thai', 'Vietnamese', 'Indonesian'],
    realTime: false,
    latency: '~300ms',
    accuracy: 'medium',
    recommended: false,
  },
  {
    id: 'azure-stt',
    name: 'Azure STT',
    provider: 'Microsoft',
    supportedLanguages: ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Dutch', 'Russian', 'Chinese', 'Japanese', 'Korean', 'Arabic'],
    realTime: true,
    latency: '~200ms',
    accuracy: 'high',
    recommended: false,
  },
]

// Popular languages for quick filter
const POPULAR_LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Arabic', 'Hindi']

interface STTSelectorPanelProps {
  selectedModel?: string
  onSelect?: (modelId: string) => void
}

export function STTSelectorPanel({ selectedModel, onSelect }: STTSelectorPanelProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null)

  // Get all available languages from models
  const allLanguages = useMemo(() => {
    const langs = new Set<string>()
    STT_MODELS.forEach(model => {
      model.supportedLanguages.forEach(lang => langs.add(lang))
    })
    return Array.from(langs).sort()
  }, [])

  // Filter models based on language search
  const filteredModels = useMemo(() => {
    let filtered = [...STT_MODELS]

    // Filter by language if selected
    if (selectedLanguage) {
      filtered = filtered.filter(model =>
        model.supportedLanguages.some(lang =>
          lang.toLowerCase().includes(selectedLanguage.toLowerCase())
        )
      )
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(model =>
        model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        model.provider.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Sort by recommended first, then by language support count
    return filtered.sort((a, b) => {
      if (a.recommended && !b.recommended) return -1
      if (!a.recommended && b.recommended) return 1
      return b.supportedLanguages.length - a.supportedLanguages.length
    })
  }, [searchQuery, selectedLanguage])

  const clearLanguageFilter = () => {
    setSelectedLanguage(null)
  }

  return (
    <div className="flex flex-col gap-4 p-4 bg-card border border-border rounded-xl">
      {/* Search + Language Filter Header */}
      <div className="space-y-3">
        {/* Language Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search languages (e.g. English, Spanish, Arabic...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-muted border border-border text-sm focus:outline-none focus:border-violet/50 focus:ring-1 focus:ring-violet/20 transition-all"
          />
        </div>

        {/* Selected Language Chip */}
        {selectedLanguage && (
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet/10 border border-violet/20">
              <span className="text-xs font-medium text-foreground">{selectedLanguage}</span>
              <button
                onClick={clearLanguageFilter}
                className="hover:text-foreground transition-colors text-muted-foreground"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Popular Language Chips */}
        <div className="flex flex-wrap gap-2">
          {POPULAR_LANGUAGES.map(lang => (
            <button
              key={lang}
              onClick={() => setSelectedLanguage(lang === selectedLanguage ? null : lang)}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-medium transition-all',
                selectedLanguage === lang
                  ? 'bg-violet text-white'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted border border-border'
              )}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      {/* STT Model Cards */}
      {filteredModels.length > 0 ? (
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {filteredModels.map(model => (
            <button
              key={model.id}
              onClick={() => onSelect?.(model.id)}
              className={cn(
                'w-full text-left p-3 rounded-lg border transition-all',
                selectedModel === model.id
                  ? 'bg-violet/10 border-violet/40'
                  : 'bg-muted/20 border-border hover:border-border/80 hover:bg-muted/40'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{model.name}</span>
                    {model.recommended && (
                      <span className="px-2 py-0.5 bg-violet/20 text-violet text-[10px] font-semibold rounded">
                        Recommended
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground mt-0.5">
                    {model.provider}
                  </p>

                  {/* Language support badge and tags */}
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="inline-block px-2 py-1 bg-muted/60 text-muted-foreground text-[10px] font-medium rounded">
                      Supports {model.supportedLanguages.length} languages
                    </span>
                    {model.realTime && (
                      <span className="inline-block px-2 py-1 bg-green/10 text-green-700 dark:text-green-400 text-[10px] font-medium rounded">
                        Real-time
                      </span>
                    )}
                    {model.accuracy === 'high' && (
                      <span className="inline-block px-2 py-1 bg-blue/10 text-blue-700 dark:text-blue-400 text-[10px] font-medium rounded">
                        High accuracy
                      </span>
                    )}
                  </div>

                  {/* Top languages preview */}
                  <p className="text-xs text-muted-foreground mt-2">
                    {model.supportedLanguages.slice(0, 3).join(' · ')}
                    {model.supportedLanguages.length > 3 && (
                      <span> +{model.supportedLanguages.length - 3} more</span>
                    )}
                  </p>
                </div>

                {/* Selection indicator */}
                <div className="mt-1">
                  {selectedModel === model.id ? (
                    <div className="w-5 h-5 rounded-full bg-violet flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-border" />
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground font-medium">No models support this language</p>
          <p className="text-xs text-muted-foreground/60 mt-1">Try another language or clear the filter.</p>
        </div>
      )}
    </div>
  )
}
