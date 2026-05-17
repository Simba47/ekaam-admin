import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addSource } from '../core/api'

const NICHES = [
  'fitness', 'finance', 'tech', 'lifestyle',
  'motivation', 'cooking', 'travel', 'other',
]

const LANGUAGES = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'te', label: 'Telugu' },
  { value: 'tinglish', label: 'Tinglish (Telugu + English)' },
  { value: 'ta', label: 'Tamil' },
  { value: 'kn', label: 'Kannada' },
  { value: 'ml', label: 'Malayalam' },
]

type SourceType = 'youtube_channel' | 'youtube_video' | 'instagram_reel'

const detectUrlType = (url: string): SourceType | null => {
  // Instagram Reel
  if (url.includes('instagram.com/reel/') || url.includes('instagram.com/p/')) return 'instagram_reel'
  // YouTube
  if (!url.includes('youtube.com') && !url.includes('youtu.be')) return null
  if (url.includes('youtu.be/')) return 'youtube_video'
  if (url.includes('/watch?v=')) return 'youtube_video'
  if (url.includes('/shorts/')) return 'youtube_video'
  return 'youtube_channel'
}

const TYPE_LABELS: Record<SourceType, string> = {
  youtube_channel: 'YouTube Channel',
  youtube_video: 'YouTube Video',
  instagram_reel: 'Instagram Reel',
}

export default function AddSource() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [url, setUrl] = useState('')
  const [niche, setNiche] = useState('motivation')
  const [language, setLanguage] = useState('auto')
  const [urlError, setUrlError] = useState('')

  const detectedType = detectUrlType(url)

  const mutation = useMutation({
    mutationFn: () =>
      addSource({
        url,
        type: detectedType!,
        niche,
        language,
      }),
    onSuccess: (source) => {
      queryClient.invalidateQueries({ queryKey: ['sources'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
      navigate(`/sources/${source.id}`)
    },
  })

  const handleUrlChange = (val: string) => {
    setUrl(val)
    setUrlError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!detectedType) {
      setUrlError('Please enter a valid YouTube channel or video URL')
      return
    }

    mutation.mutate()
  }

  return (
    <div className="max-w-xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Add Training Source</h1>
        <p className="text-gray-500 text-sm mt-1">
          Add a YouTube channel, video, or Instagram Reel to analyze and train on
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-6 space-y-5">
        {/* URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            URL
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="YouTube channel, video, or Instagram Reel URL"
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
          {urlError && (
            <p className="text-red-500 text-xs mt-1">{urlError}</p>
          )}
          {url && detectedType && (
            <p className="text-green-600 text-xs mt-1">
              Detected: {TYPE_LABELS[detectedType]}
            </p>
          )}
          {url && !detectedType && (
            <p className="text-orange-500 text-xs mt-1">
              Paste a YouTube channel/video or Instagram Reel URL
            </p>
          )}
        </div>

        {/* Niche */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Niche
          </label>
          <select
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            {NICHES.map((n) => (
              <option key={n} value={n}>
                {n.charAt(0).toUpperCase() + n.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* Language */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Primary Language
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        {mutation.isError && (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg">
            {(mutation.error as { response?: { data?: { error?: string } } })?.response?.data
              ?.error ?? 'Failed to add source. Please try again.'}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/sources')}
            className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg text-sm hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending || !detectedType}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            {mutation.isPending ? 'Adding...' : 'Add & Start Training'}
          </button>
        </div>
      </form>

      <div className="mt-6 bg-blue-50 border border-blue-100 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-blue-800 mb-2">Supported sources</h3>
        <ul className="space-y-1 text-xs text-blue-700">
          <li>🎥 <strong>YouTube channel</strong> — analyzes all videos (transcripts)</li>
          <li>🎬 <strong>YouTube video</strong> — analyzes a single video</li>
          <li>📱 <strong>Instagram Reel</strong> — analyzes caption &amp; writing style</li>
        </ul>
      </div>
    </div>
  )
}
