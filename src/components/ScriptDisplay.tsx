import { useState, useMemo } from 'react'
import ProgressBar from './ProgressBar'

interface QCScores {
  style_match: number
  originality: number
  platform_fit: number
  hook_strength: number
}

interface ScriptDisplayProps {
  script: string
  scores: QCScores | null
  isGenerating: boolean
  scriptId?: string
}

const SECTION_TAGS = ['[HOOK]','[INTRO]','[BODY]','[MAIN CONTENT]','[OPENING]','[PROBLEM]','[SOLUTION]','[CTA]','[OUTRO]','[CLOSE]','[ONE POINT]','[QUICK VALUE]','[STORY/DATA]','[LESSON]','[PROOF]','[MAIN DISCUSSION]','[KEY TAKEAWAYS]']

function parseSections(script: string) {
  const sections: { label: string; content: string }[] = []
  const parts = script.split(/(\[[A-Z\s/]+\])/).filter(s => s.trim())
  let cur: { label: string; content: string } | null = null
  for (const p of parts) {
    if (SECTION_TAGS.includes(p.trim())) {
      if (cur) sections.push(cur)
      cur = { label: p.trim(), content: '' }
    } else {
      if (cur) cur.content += p
      else sections.push({ label: 'Script', content: p })
    }
  }
  if (cur) sections.push(cur)
  return sections.length > 1 ? sections : []
}

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function readTime(words: number) {
  const secs = Math.round((words / 150) * 60)
  return secs < 60 ? `~${secs}s` : `~${Math.floor(secs/60)}m ${secs%60}s`
}

function downloadTxt(content: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
  a.download = 'script.txt'
  a.click()
}

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }) }}
      className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
    >
      {copied ? '✓ Copied' : label}
    </button>
  )
}

export default function ScriptDisplay({ script, scores, isGenerating, scriptId }: ScriptDisplayProps) {
  const [showSections, setShowSections] = useState(false)

  const sections = useMemo(() => parseSections(script), [script])
  const words = useMemo(() => wordCount(script), [script])
  const duration = useMemo(() => readTime(words), [words])
  const hasSections = sections.length > 1

  if (!script && !isGenerating) return null

  return (
    <div className="space-y-4">
      {/* Script Output */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200 gap-2 flex-wrap">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-gray-700">Generated Script</h3>
            {script && (
              <span className="text-xs text-gray-400">{words} words · {duration}</span>
            )}
          </div>
          {script && (
            <div className="flex gap-2 flex-wrap">
              {hasSections && (
                <button
                  onClick={() => setShowSections(s => !s)}
                  className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors"
                >
                  {showSections ? 'Full View' : 'By Section'}
                </button>
              )}
              <CopyBtn text={script} label="Copy All" />
              <button
                onClick={() => downloadTxt(script)}
                className="text-xs px-2 py-1 bg-green-50 text-green-600 rounded hover:bg-green-100 transition-colors"
              >
                ↓ TXT
              </button>
            </div>
          )}
        </div>

        <div className="p-5">
          {isGenerating && !script && (
            <div className="flex items-center gap-2 text-gray-500">
              <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full" />
              <span className="text-sm">Generating script...</span>
            </div>
          )}

          {script && !showSections && (
            <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800 leading-relaxed">
              {script}
              {isGenerating && <span className="inline-block w-0.5 h-4 bg-blue-500 ml-0.5 animate-pulse" />}
            </pre>
          )}

          {script && showSections && hasSections && (
            <div className="space-y-3">
              {sections.map((sec, i) => (
                <div key={i} className="border border-gray-100 rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-gray-50">
                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">
                      {sec.label.replace(/[\[\]]/g, '')}
                    </span>
                    <CopyBtn text={sec.content.trim()} />
                  </div>
                  <pre className="px-3 py-3 whitespace-pre-wrap font-sans text-sm text-gray-800 leading-relaxed">
                    {sec.content.trim()}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* QC Scores */}
      {scores && (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Quality Scores</h3>
          <div className="space-y-3">
            <ProgressBar value={scores.style_match} max={10} label="Style Match" color={scores.style_match >= 7 ? 'bg-green-500' : 'bg-red-500'} />
            <ProgressBar value={scores.originality} max={10} label="Originality" color={scores.originality >= 7 ? 'bg-green-500' : 'bg-red-500'} />
            <ProgressBar value={scores.platform_fit} max={10} label="Platform Fit" color={scores.platform_fit >= 7 ? 'bg-green-500' : 'bg-red-500'} />
            <ProgressBar value={scores.hook_strength} max={10} label="Hook Strength" color={scores.hook_strength >= 7 ? 'bg-green-500' : 'bg-red-500'} />
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${[scores.style_match, scores.originality, scores.platform_fit, scores.hook_strength].every(s => s >= 7) ? 'bg-green-500' : 'bg-amber-400'}`} />
            <span className="text-xs text-gray-600">
              {[scores.style_match, scores.originality, scores.platform_fit, scores.hook_strength].every(s => s >= 7)
                ? 'All scores passed QC (7+)' : 'Some scores below QC threshold'}
            </span>
          </div>
        </div>
      )}

      {scriptId && scriptId !== 'preview' && (
        <p className="text-xs text-gray-400 text-center">Script ID: {scriptId}</p>
      )}
    </div>
  )
}
