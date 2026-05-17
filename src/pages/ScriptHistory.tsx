import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listScripts, deleteScript, GeneratedScript } from '../core/api'

const PAGE_SIZE = 10

const FORMAT_LABELS: Record<string, string> = {
  reel_15: 'Reel 15s',
  reel_60: 'Reel 60s',
  tiktok: 'TikTok',
  shorts: 'YT Shorts',
  youtube_long: 'YouTube',
  linkedin: 'LinkedIn',
  podcast: 'Podcast',
  ad: 'Ad',
  youtube: 'YouTube',
  instagram_reel: 'IG Reel',
}

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function getHookPreview(script: string) {
  const hookMatch = script.match(/\[HOOK\]([\s\S]*?)(\[|$)/)
  if (hookMatch) return hookMatch[1].trim().slice(0, 120)
  return script.trim().slice(0, 120)
}

const ScoreBar = ({ score, max = 10 }: { score: number; max?: number }) => (
  <div className="flex items-center gap-1.5">
    <div className="flex-1 bg-gray-100 rounded-full h-1">
      <div
        className={`h-1 rounded-full ${score >= 7 ? 'bg-green-500' : 'bg-red-400'}`}
        style={{ width: `${Math.round((score / max) * 100)}%` }}
      />
    </div>
    <span className="text-xs text-gray-400 w-4 text-right">{score}</span>
  </div>
)

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })}
      className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
    >
      {copied ? '✓ Copied' : 'Copy'}
    </button>
  )
}

function downloadTxt(content: string, topic: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
  a.download = `${topic.slice(0, 40).replace(/[^a-z0-9]/gi, '_')}.txt`
  a.click()
}

export default function ScriptHistory() {
  const queryClient = useQueryClient()
  const [selectedScript, setSelectedScript] = useState<GeneratedScript | null>(null)
  const [search, setSearch] = useState('')
  const [filterFormat, setFilterFormat] = useState('')
  const [filterLanguage, setFilterLanguage] = useState('')
  const [page, setPage] = useState(1)

  const { data: scripts, isLoading } = useQuery({
    queryKey: ['scripts'],
    queryFn: listScripts,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteScript,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scripts'] })
      setSelectedScript(null)
    },
  })

  const formats = useMemo(() => [...new Set(scripts?.map((s) => s.format ?? s.platform) ?? [])], [scripts])
  const languages = useMemo(() => [...new Set(scripts?.map((s) => s.language) ?? [])], [scripts])

  const filtered = useMemo(() => {
    return (scripts ?? []).filter((s) => {
      const fmt = s.format ?? s.platform
      if (filterFormat && fmt !== filterFormat) return false
      if (filterLanguage && s.language !== filterLanguage) return false
      if (search) {
        const q = search.toLowerCase()
        if (!s.topic.toLowerCase().includes(q) && !s.scriptContent.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [scripts, filterFormat, filterLanguage, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleFilter = (fn: () => void) => { fn(); setPage(1) }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Script History</h1>
          <p className="text-gray-500 text-sm mt-1">
            {filtered.length} of {scripts?.length ?? 0} scripts
          </p>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => handleFilter(() => setSearch(e.target.value))}
          placeholder="Search by topic or content..."
          className="flex-1 min-w-[200px] border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={filterFormat}
          onChange={(e) => handleFilter(() => setFilterFormat(e.target.value))}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Formats</option>
          {formats.map((f) => (
            <option key={f} value={f}>{FORMAT_LABELS[f] ?? f}</option>
          ))}
        </select>
        <select
          value={filterLanguage}
          onChange={(e) => handleFilter(() => setFilterLanguage(e.target.value))}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Languages</option>
          {languages.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        {(search || filterFormat || filterLanguage) && (
          <button
            onClick={() => { setSearch(''); setFilterFormat(''); setFilterLanguage(''); setPage(1) }}
            className="text-sm text-gray-500 hover:text-gray-700 px-2"
          >
            Clear
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* List */}
        <div className="space-y-2">
          {paginated.length === 0 ? (
            <div className="text-center py-16 bg-white border border-gray-200 rounded-xl">
              <p className="text-4xl mb-4">📝</p>
              <p className="text-gray-600 font-medium">No scripts found</p>
              <p className="text-gray-400 text-sm mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            paginated.map((script) => {
              const fmt = script.format ?? script.platform
              const words = wordCount(script.scriptContent)
              const hook = getHookPreview(script.scriptContent)
              const allScores = [script.styleMatchScore, script.originalityScore, script.platformFitScore, script.hookStrengthScore].filter(Boolean) as number[]
              const avgScore = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length * 10) / 10 : null
              const passed = allScores.length > 0 && allScores.every((s) => s >= 7)

              return (
                <div
                  key={script.id}
                  onClick={() => setSelectedScript(script)}
                  className={`bg-white border rounded-xl p-4 cursor-pointer transition-all ${
                    selectedScript?.id === script.id
                      ? 'border-blue-500 shadow-sm'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-sm font-semibold text-gray-800 flex-1 line-clamp-1">{script.topic}</p>
                    <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
                      {new Date(script.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Hook preview */}
                  <p className="text-xs text-gray-500 line-clamp-2 mb-3">{hook}{hook.length >= 120 ? '…' : ''}</p>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-medium">
                      {FORMAT_LABELS[fmt] ?? fmt}
                    </span>
                    <span className="text-xs text-gray-400">{script.language}</span>
                    <span className="text-xs text-gray-400">·</span>
                    <span className="text-xs text-gray-400">{words} words</span>
                    {script.tone && (
                      <>
                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs text-gray-400 capitalize">{script.tone.split(',')[0]}</span>
                      </>
                    )}
                    {avgScore !== null && (
                      <span className={`ml-auto text-xs font-semibold ${passed ? 'text-green-600' : 'text-amber-500'}`}>
                        {passed ? '✓ QC Pass' : `Avg ${avgScore}`}
                      </span>
                    )}
                  </div>
                </div>
              )
            })
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="text-sm px-3 py-1.5 border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50"
              >
                ← Prev
              </button>
              <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="text-sm px-3 py-1.5 border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50"
              >
                Next →
              </button>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        {selectedScript ? (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden sticky top-6">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
              <div className="flex items-start justify-between gap-2 mb-1">
                <h3 className="text-sm font-semibold text-gray-800 flex-1 line-clamp-2">{selectedScript.topic}</h3>
                <div className="flex gap-1.5 shrink-0">
                  <CopyBtn text={selectedScript.scriptContent} />
                  <button
                    onClick={() => downloadTxt(selectedScript.scriptContent, selectedScript.topic)}
                    className="text-xs px-2 py-1 bg-green-50 text-green-600 rounded hover:bg-green-100"
                  >
                    ↓ TXT
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(selectedScript.id)}
                    disabled={deleteMutation.isPending}
                    className="text-xs px-2 py-1 bg-red-50 text-red-600 rounded hover:bg-red-100 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                <span>{FORMAT_LABELS[selectedScript.format ?? selectedScript.platform] ?? selectedScript.platform}</span>
                <span>·</span>
                <span>{selectedScript.language}</span>
                <span>·</span>
                <span>{wordCount(selectedScript.scriptContent)} words</span>
                <span>·</span>
                <span>{new Date(selectedScript.createdAt).toLocaleDateString()}</span>
              </div>
              {selectedScript.targetAudience && (
                <p className="text-xs text-gray-400 mt-1">Audience: {selectedScript.targetAudience}</p>
              )}
              {selectedScript.keyMessage && (
                <p className="text-xs text-gray-400">Key message: {selectedScript.keyMessage}</p>
              )}
            </div>

            {/* QC Scores */}
            {selectedScript.styleMatchScore != null && (
              <div className="px-4 py-3 border-b border-gray-100 grid grid-cols-2 gap-x-4 gap-y-1.5">
                {[
                  { label: 'Style', score: selectedScript.styleMatchScore },
                  { label: 'Original', score: selectedScript.originalityScore ?? 0 },
                  { label: 'Platform', score: selectedScript.platformFitScore ?? 0 },
                  { label: 'Hook', score: selectedScript.hookStrengthScore ?? 0 },
                ].map(({ label, score }) => (
                  <div key={label}>
                    <div className="flex justify-between mb-0.5">
                      <span className="text-xs text-gray-500">{label}</span>
                    </div>
                    <ScoreBar score={score} />
                  </div>
                ))}
              </div>
            )}

            <div className="p-4 max-h-[500px] overflow-y-auto">
              <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800 leading-relaxed">
                {selectedScript.scriptContent}
              </pre>
            </div>
          </div>
        ) : (
          <div className="hidden lg:flex items-center justify-center h-64 bg-gray-50 border border-dashed border-gray-200 rounded-xl text-gray-400 text-sm">
            Select a script to preview
          </div>
        )}
      </div>
    </div>
  )
}
