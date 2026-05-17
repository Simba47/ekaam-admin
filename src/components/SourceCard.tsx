import { useNavigate } from 'react-router-dom'
import { TrainingSource } from '../core/api'
import ProgressBar from './ProgressBar'

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-gray-100 text-gray-600' },
  processing: { label: 'Processing', color: 'bg-yellow-100 text-yellow-700' },
  ready: { label: 'Ready', color: 'bg-green-100 text-green-700' },
  failed: { label: 'Failed', color: 'bg-red-100 text-red-700' },
} as const

interface SourceCardProps {
  source: TrainingSource
  onRetrain?: (id: string) => void
  onDelete?: (id: string) => void
}

export default function SourceCard({ source, onRetrain, onDelete }: SourceCardProps) {
  const navigate = useNavigate()
  const statusConfig =
    STATUS_CONFIG[source.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending

  return (
    <div
      className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => navigate(`/sources/${source.id}`)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate">
            {source.name ?? source.url}
          </h3>
          <p className="text-xs text-gray-500 truncate mt-0.5">{source.url}</p>
        </div>
        <span
          className={`ml-3 px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.color}`}
        >
          {statusConfig.label}
        </span>
      </div>

      <div className="flex gap-3 text-xs text-gray-500 mb-3">
        <span className="capitalize">{source.type.replace('_', ' ')}</span>
        {source.niche && <span>• {source.niche}</span>}
        {source.language && source.language !== 'auto' && <span>• {source.language.toUpperCase()}</span>}
      </div>

      {source.status === 'processing' && (() => {
        const processed = source.processedVideos ?? 0
        const total = source.totalVideos ?? 2
        const videoCount = Math.floor(total / 2)
        const allAnalyzed = total > 0 && processed >= total
        const isScraping = !allAnalyzed && processed <= videoCount

        if (allAnalyzed) {
          return (
            <div className="mb-3 flex items-center gap-2">
              <div className="animate-spin w-3 h-3 border-2 border-orange-500 border-t-transparent rounded-full flex-shrink-0" />
              <p className="text-xs text-orange-600">Building style profile...</p>
            </div>
          )
        }

        const phaseLabel = isScraping
          ? `Scraping... ${Math.min(processed, videoCount)} / ${videoCount}`
          : `Analyzing... ${processed - videoCount} / ${videoCount}`
        return (
          <div className="mb-3">
            <ProgressBar
              value={processed}
              max={total}
              label={phaseLabel}
              color={isScraping ? 'bg-blue-500' : 'bg-purple-500'}
            />
          </div>
        )
      })()}

      {source.status === 'ready' && (
        <p className="text-xs text-green-600">
          {Math.floor((source.totalVideos ?? 0) / 2)} videos analyzed
        </p>
      )}

      {source.status === 'failed' && source.errorMessage && (
        <p className="text-xs text-red-600 truncate">{source.errorMessage}</p>
      )}

      <div className="flex gap-2 mt-3" onClick={(e) => e.stopPropagation()}>
        {source.status === 'failed' && onRetrain && (
          <button
            onClick={() => onRetrain(source.id)}
            className="text-xs px-3 py-1 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors"
          >
            Retry
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(source.id)}
            className="text-xs px-3 py-1 bg-red-50 text-red-600 rounded-md hover:bg-red-100 transition-colors"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
