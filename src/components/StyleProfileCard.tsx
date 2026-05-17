import { StyleKnowledge } from '../core/api'

interface StyleProfileCardProps {
  profile: StyleKnowledge
}

export default function StyleProfileCard({ profile }: StyleProfileCardProps) {
  const hooks = (profile.bestHooks ?? []) as Array<{
    pattern: string
    example: string
    strength: number
    when_to_use: string
  }>

  const ctaPatterns = (profile.bestCtaPatterns ?? []) as string[]
  const vocabBank = (profile.vocabularyBank ?? []) as string[]
  const transitions = (profile.bestTransitions ?? []) as string[]

  return (
    <div className="space-y-6">
      {/* Overview */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">Tone</p>
          <p className="text-sm text-gray-800 mt-1 capitalize">{profile.tone ?? 'N/A'}</p>
        </div>
        <div className="bg-purple-50 rounded-lg p-4">
          <p className="text-xs font-medium text-purple-600 uppercase tracking-wide">Energy Level</p>
          <p className="text-sm text-gray-800 mt-1 capitalize">{profile.energyLevel ?? 'N/A'}</p>
        </div>
      </div>

      {/* Top Hooks */}
      {hooks.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Top Hook Patterns</h3>
          <div className="space-y-2">
            {hooks.slice(0, 3).map((hook, i) => (
              <div key={i} className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-gray-700">{hook.pattern}</p>
                  <span className="text-xs text-green-600 font-semibold">
                    {hook.strength}/10
                  </span>
                </div>
                {hook.example && (
                  <p className="text-xs text-gray-500 italic">"{hook.example}"</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Vocabulary Bank */}
      {vocabBank.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Vocabulary Bank</h3>
          <div className="flex flex-wrap gap-2">
            {vocabBank.map((word, i) => (
              <span
                key={i}
                className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-md"
              >
                {word}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* CTA Patterns */}
      {ctaPatterns.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">CTA Patterns</h3>
          <ul className="space-y-1">
            {ctaPatterns.map((cta, i) => (
              <li key={i} className="text-xs text-gray-600 flex items-start gap-2">
                <span className="text-green-500 mt-0.5">→</span>
                {cta}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Transitions */}
      {transitions.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Transition Phrases</h3>
          <div className="flex flex-wrap gap-2">
            {transitions.map((t, i) => (
              <span
                key={i}
                className="px-2 py-1 bg-yellow-50 text-yellow-700 text-xs rounded-md"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
