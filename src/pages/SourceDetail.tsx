import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getSource, getStyleProfile, getSourceContent, buildProfile } from '../core/api'
import ProgressBar from '../components/ProgressBar'
import StyleProfileCard from '../components/StyleProfileCard'
import { useState } from 'react'

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-gray-100 text-gray-600' },
  processing: { label: 'Processing', color: 'bg-yellow-100 text-yellow-700' },
  ready: { label: 'Ready', color: 'bg-green-100 text-green-700' },
  failed: { label: 'Failed', color: 'bg-red-100 text-red-700' },
} as const

export default function SourceDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [buildError, setBuildError] = useState<string | null>(null)

  const buildMutation = useMutation({
    mutationFn: () => buildProfile(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['source', id] })
      queryClient.invalidateQueries({ queryKey: ['style-profile', id] })
    },
    onError: (err: Error) => setBuildError(err.message),
  })

  const { data: source, isLoading: sourceLoading } = useQuery({
    queryKey: ['source', id],
    queryFn: () => getSource(id!),
    refetchInterval: (query) => {
      const data = query.state.data
      return data?.status === 'processing' ? 3000 : false
    },
    enabled: !!id,
  })

  const { data: profile } = useQuery({
    queryKey: ['style-profile', id],
    queryFn: () => getStyleProfile(id!),
    enabled: source?.status === 'ready',
  })

  const { data: content } = useQuery({
    queryKey: ['source-content', id],
    queryFn: () => getSourceContent(id!),
    enabled: !!id,
  })

  if (sourceLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!source) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Source not found</p>
      </div>
    )
  }

  const statusConfig =
    STATUS_CONFIG[source.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => navigate('/sources')}
            className="text-sm text-gray-500 hover:text-gray-700 mb-2 flex items-center gap-1"
          >
            ← Back to Sources
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {source.name ?? source.url}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.color}`}
            >
              {statusConfig.label}
            </span>
            <span className="text-sm text-gray-500 capitalize">
              {source.type.replace('_', ' ')}
            </span>
            {source.niche && (
              <span className="text-sm text-gray-500 capitalize">{source.niche}</span>
            )}
          </div>
        </div>

        {source.status === 'ready' && (
          <button
            onClick={() => navigate(`/generate?sourceId=${source.id}`)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            Generate Script
          </button>
        )}
      </div>

      {/* Progress */}
      {source.status === 'processing' && (() => {
        const processed = source.processedVideos ?? 0
        const total = source.totalVideos ?? 2
        const videoCount = Math.floor(total / 2)
        const allAnalyzed = total > 0 && processed >= total
        const isScraping = !allAnalyzed && processed <= videoCount

        if (allAnalyzed) {
          return (
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-700">Processing Progress</h2>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-orange-100 text-orange-700">
                  Phase 3: Building Profile
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="animate-spin w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full flex-shrink-0" />
                  <p className="text-sm text-gray-600">
                    Building master style profile... This may take up to 30 seconds.
                  </p>
                </div>
                <button
                  onClick={() => buildMutation.mutate()}
                  disabled={buildMutation.isPending}
                  className="shrink-0 text-xs px-3 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-lg font-medium"
                >
                  {buildMutation.isPending ? 'Building...' : 'Force Build Profile'}
                </button>
              </div>
              {buildError && (
                <p className="mt-2 text-xs text-red-600">{buildError}</p>
              )}
            </div>
          )
        }

        const phaseLabel = isScraping
          ? `Scraping videos — ${Math.min(processed, videoCount)} of ${videoCount} fetched`
          : `Analyzing style — ${processed - videoCount} of ${videoCount} analyzed`
        return (
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-700">Processing Progress</h2>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isScraping ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                {isScraping ? 'Phase 1: Scraping' : 'Phase 2: Analyzing'}
              </span>
            </div>
            <ProgressBar
              value={processed}
              max={total}
              label={phaseLabel}
              color={isScraping ? 'bg-blue-500' : 'bg-purple-500'}
            />
          </div>
        )
      })()}

      {source.status === 'failed' && source.errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-sm text-red-700">{source.errorMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Style Profile */}
        {profile && (
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Style Profile</h2>
            <StyleProfileCard profile={profile} />
          </div>
        )}

        {/* Source Info */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Source Info</h2>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">URL</span>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline truncate max-w-48"
              >
                {source.url}
              </a>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total Videos</span>
              <span className="text-gray-800 font-medium">{Math.floor((source.totalVideos ?? 0) / 2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Processed</span>
              <span className="text-gray-800 font-medium">{Math.floor((source.processedVideos ?? 0) / 2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Language</span>
              <span className="text-gray-800 font-medium uppercase">
                {source.language ?? 'auto'}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Added</span>
              <span className="text-gray-800">
                {new Date(source.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Videos List */}
      {content && content.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">
            Videos ({content.length})
          </h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {content.map((video) => (
              <div
                key={video.id}
                className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 truncate">{video.title}</p>
                  <p className="text-xs text-gray-400">
                    {video.durationSeconds
                      ? `${Math.floor(video.durationSeconds / 60)}m ${video.durationSeconds % 60}s`
                      : 'Unknown duration'}
                    {video.language && ` • ${video.language.toUpperCase()}`}
                  </p>
                </div>
                <div className="ml-3 flex items-center gap-2">
                  {video.fullTranscript ? (
                    <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                      Has transcript
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">
                      No transcript
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
