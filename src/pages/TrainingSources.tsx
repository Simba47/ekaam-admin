import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { listSources, deleteSource, retrainSource } from '../core/api'
import SourceCard from '../components/SourceCard'

export default function TrainingSources() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [deleteError, setDeleteError] = useState('')

  const { data: sources, isLoading } = useQuery({
    queryKey: ['sources'],
    queryFn: listSources,
    refetchInterval: 5000,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteSource,
    onSuccess: () => {
      setDeleteError('')
      queryClient.invalidateQueries({ queryKey: ['sources'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
    onError: (err: Error) => {
      setDeleteError(err.message ?? 'Failed to delete source')
    },
  })

  const retrainMutation = useMutation({
    mutationFn: retrainSource,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sources'] })
    },
  })

  const handleDelete = (id: string) => {
    if (confirm('Delete this source? All training data will be lost.')) {
      setDeleteError('')
      deleteMutation.mutate(id)
    }
  }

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
          <h1 className="text-2xl font-bold text-gray-900">Training Sources</h1>
          <p className="text-gray-500 text-sm mt-1">
            {sources?.length ?? 0} source{(sources?.length ?? 0) !== 1 ? 's' : ''} total
          </p>
        </div>
        <button
          onClick={() => navigate('/sources/add')}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          + Add Source
        </button>
      </div>

      {deleteError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-2 rounded-lg">{deleteError}</p>
      )}

      {!sources?.length ? (
        <div className="text-center py-16 bg-white border border-gray-200 rounded-xl">
          <p className="text-4xl mb-4">📚</p>
          <p className="text-gray-600 font-medium">No training sources yet</p>
          <p className="text-gray-400 text-sm mt-1">
            Add a YouTube channel to get started
          </p>
          <button
            onClick={() => navigate('/sources/add')}
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium"
          >
            Add Your First Source
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sources.map((source) => (
            <SourceCard
              key={source.id}
              source={source}
              onRetrain={(id) => retrainMutation.mutate(id)}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}
