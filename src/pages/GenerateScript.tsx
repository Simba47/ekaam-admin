import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { listSources } from '../core/api'
import ScriptDisplay from '../components/ScriptDisplay'
import { useAuthStore } from '../core/authStore'

const FORMATS = [
  { value: 'reel_15', label: 'Instagram Reel · 15-30s', icon: '📱' },
  { value: 'reel_60', label: 'Instagram Reel · 30-60s', icon: '📱' },
  { value: 'tiktok', label: 'TikTok · 15-60s', icon: '🎵' },
  { value: 'shorts', label: 'YouTube Shorts · 60s', icon: '▶️' },
  { value: 'youtube_long', label: 'YouTube Long · 5-10min', icon: '🎬' },
  { value: 'linkedin', label: 'LinkedIn Video · 90-120s', icon: '💼' },
  { value: 'podcast', label: 'Podcast Episode', icon: '🎙️' },
  { value: 'ad', label: 'Ad Script', icon: '📢' },
]

const TONES = [
  { value: 'energetic', label: 'Energetic' },
  { value: 'professional', label: 'Professional' },
  { value: 'funny', label: 'Funny' },
  { value: 'inspirational', label: 'Inspirational' },
  { value: 'educational', label: 'Educational' },
  { value: 'storytelling', label: 'Storytelling' },
  { value: 'controversial', label: 'Controversial' },
  { value: 'emotional', label: 'Emotional' },
  { value: 'motivational', label: 'Motivational' },
  { value: 'casual', label: 'Casual' },
  { value: 'direct', label: 'Direct' },
]

const LANGUAGES = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Telugu', label: 'Telugu' },
  { value: 'Tinglish', label: 'Tinglish (Telugu + English)' },
  { value: 'Hinglish', label: 'Hinglish (Hindi + English)' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Kannada', label: 'Kannada' },
  { value: 'Malayalam', label: 'Malayalam' },
]

interface QCScores {
  style_match: number
  originality: number
  platform_fit: number
  hook_strength: number
}

export default function GenerateScript() {
  const [searchParams] = useSearchParams()
  const { token } = useAuthStore()

  const [sourceId, setSourceId] = useState(searchParams.get('sourceId') ?? '')
  const [format, setFormat] = useState('reel_60')
  const [language, setLanguage] = useState('English')
  const [topic, setTopic] = useState('')
  const [targetAudience, setTargetAudience] = useState('')
  const [keyMessage, setKeyMessage] = useState('')
  const [keyPoints, setKeyPoints] = useState('')
  const [additionalInstructions, setAdditionalInstructions] = useState('')
  const [selectedTones, setSelectedTones] = useState<string[]>(['motivational'])

  const [script, setScript] = useState('')
  const [scores, setScores] = useState<QCScores | null>(null)
  const [scriptId, setScriptId] = useState<string>()
  const [isGenerating, setIsGenerating] = useState(false)
  const [isDone, setIsDone] = useState(false)
  const [error, setError] = useState('')

  const { data: sources } = useQuery({
    queryKey: ['sources'],
    queryFn: listSources,
  })

  const readySources = sources?.filter((s) => s.status === 'ready') ?? []

  const toggleTone = (value: string) => {
    setSelectedTones((prev) =>
      prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]
    )
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sourceId) { setError('Please select a training source'); return }
    if (!topic.trim()) { setError('Please enter a video topic'); return }
    if (selectedTones.length === 0) { setError('Please select at least one tone'); return }

    setError('')
    setScript('')
    setScores(null)
    setScriptId(undefined)
    setIsDone(false)
    setIsGenerating(true)

    try {
      const response = await fetch('/api/v1/generate/script', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sourceId,
          format,
          language,
          topic,
          targetAudience: targetAudience.trim() || undefined,
          keyMessage: keyMessage.trim() || undefined,
          keyPoints: keyPoints.trim() || undefined,
          additionalInstructions: additionalInstructions.trim() || undefined,
          tones: selectedTones,
        }),
      })

      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const reader = response.body!.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const lines = decoder.decode(value, { stream: true }).split('\n')
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const data = JSON.parse(line.slice(6)) as {
              type: string
              text?: string
              scores?: QCScores
              scriptId?: string
              message?: string
            }
            if (data.type === 'chunk' && data.text) {
              // Reset output when server sends the retry separator
              if (data.text.includes('--- Improving script... ---')) {
                setScript('')
                setScores(null)
              } else {
                setScript((prev) => prev + data.text)
              }
            }
            else if (data.type === 'qc' && data.scores) setScores(data.scores)
            else if (data.type === 'done') { setScriptId(data.scriptId); setIsGenerating(false); setIsDone(true) }
            else if (data.type === 'error') { setError(data.message ?? 'Generation failed'); setIsGenerating(false) }
          } catch { /* skip partial lines */ }
        }
      }
      // Safety: ensure spinner stops if stream ends without a 'done' event
      setIsGenerating(false)
    } catch {
      setError('Failed to connect to generation service')
      setIsGenerating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Generate Script</h1>
        <p className="text-gray-500 text-sm mt-1">Generate an original script in any creator's style</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Form */}
        <form onSubmit={handleGenerate} className="bg-white border border-gray-200 rounded-xl p-6 space-y-5">

          {/* Creator Source */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Creator / Training Source</label>
            {readySources.length === 0 ? (
              <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                No ready sources. Add and train a source first.
              </p>
            ) : (
              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                required
              >
                <option value="">Select a creator...</option>
                {readySources.map((s) => (
                  <option key={s.id} value={s.id}>{s.name ?? s.url}</option>
                ))}
              </select>
            )}
          </div>

          <hr className="border-gray-100" />

          {/* Script Brief Section */}
          <div className="space-y-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Script Brief</p>

            {/* Video Topic */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Video Topic <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. How to stay consistent when motivation is low"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {/* Target Audience */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Target Audience</label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g. College students, working professionals aged 22-35"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Key Message */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Key Message</label>
              <input
                type="text"
                value={keyMessage}
                onChange={(e) => setKeyMessage(e.target.value)}
                placeholder="e.g. Discipline beats motivation every time"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Key Points */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Key Points to Include</label>
              <textarea
                value={keyPoints}
                onChange={(e) => setKeyPoints(e.target.value)}
                placeholder="e.g. - The 2-minute rule&#10;- Why motivation is unreliable&#10;- Building systems instead of relying on feelings"
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* Format & Style Section */}
          <div className="space-y-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Format & Style</p>

            {/* Format */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Script Format</label>
              <div className="grid grid-cols-2 gap-2">
                {FORMATS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFormat(f.value)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-left text-xs font-medium transition-colors ${
                      format === f.value
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <span>{f.icon}</span>
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Tone (multi-select chips) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tone
                <span className="ml-1.5 text-xs text-gray-400 font-normal">(select multiple)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {TONES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => toggleTone(t.value)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      selectedTones.includes(t.value)
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-blue-300 hover:text-blue-600'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Language */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Output Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* Additional Instructions */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Additional Instructions
              <span className="ml-1.5 text-xs text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder="e.g. Start with a personal story. Mention the book Atomic Habits. Avoid jargon."
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {error && (
            <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>
          )}

          {isDone && !isGenerating && (
            <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
              <span className="text-green-600 text-sm font-medium">✓ Script generated successfully</span>
              {scriptId && scriptId !== 'preview' && (
                <span className="text-xs text-green-500 ml-auto">ID: {scriptId.slice(0, 8)}…</span>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isGenerating || readySources.length === 0}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                Generating...
              </>
            ) : (
              '✦ Generate Script'
            )}
          </button>
        </form>

        {/* Output */}
        <div>
          <ScriptDisplay
            script={script}
            scores={scores}
            isGenerating={isGenerating}
            scriptId={scriptId}
          />
        </div>
      </div>
    </div>
  )
}
