import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { getDashboardStats } from '../core/api'
import StatsCard from '../components/StatsCard'

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'text-gray-600 bg-gray-100' },
  processing: { label: 'Processing', color: 'text-yellow-700 bg-yellow-100' },
  ready: { label: 'Ready', color: 'text-green-700 bg-green-100' },
  failed: { label: 'Failed', color: 'text-red-700 bg-red-100' },
} as const

export default function Dashboard() {
  const navigate = useNavigate()

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: getDashboardStats,
    refetchInterval: 10000,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!stats) return null

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Overview of your ScriptAI platform</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Sources"
          value={stats.totalSources}
          icon="📚"
          color="blue"
        />
        <StatsCard
          title="Ready Sources"
          value={stats.statusBreakdown['ready'] ?? 0}
          subtitle="Trained and ready"
          icon="✅"
          color="green"
        />
        <StatsCard
          title="Videos Processed"
          value={stats.totalVideosProcessed}
          icon="🎥"
          color="purple"
        />
        <StatsCard
          title="Scripts Generated"
          value={stats.totalScriptsGenerated}
          icon="✍️"
          color="yellow"
        />
      </div>

      {/* Status Breakdown */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-gray-800 mb-4">
          Source Status Breakdown
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(STATUS_CONFIG).map(([status, config]) => (
            <div
              key={status}
              className="flex items-center justify-between bg-gray-50 rounded-lg p-3"
            >
              <span className="text-sm text-gray-600 capitalize">{status}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${config.color}`}
              >
                {stats.statusBreakdown[status] ?? 0}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-800">Recent Activity</h2>
          <button
            onClick={() => navigate('/sources')}
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            View all
          </button>
        </div>

        {stats.recentActivity.length === 0 ? (
          <p className="text-sm text-gray-500">No sources added yet.</p>
        ) : (
          <div className="space-y-3">
            {stats.recentActivity.map((source) => {
              const statusConfig =
                STATUS_CONFIG[source.status as keyof typeof STATUS_CONFIG] ??
                STATUS_CONFIG.pending
              return (
                <div
                  key={source.id}
                  className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0 cursor-pointer hover:bg-gray-50 px-2 rounded"
                  onClick={() => navigate(`/sources/${source.id}`)}
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {source.name ?? source.url}
                    </p>
                    <p className="text-xs text-gray-500">
                      {source.type.replace('_', ' ')} • {source.niche}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.color}`}
                  >
                    {statusConfig.label}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => navigate('/sources/add')}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl p-5 text-left transition-colors"
        >
          <div className="text-2xl mb-2">➕</div>
          <p className="font-semibold">Add Training Source</p>
          <p className="text-sm text-blue-200 mt-1">
            Add a YouTube channel or video to train on
          </p>
        </button>

        <button
          onClick={() => navigate('/generate')}
          className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl p-5 text-left transition-colors"
        >
          <div className="text-2xl mb-2">✍️</div>
          <p className="font-semibold">Generate Script</p>
          <p className="text-sm text-purple-200 mt-1">
            Generate a script in any creator's style
          </p>
        </button>
      </div>
    </div>
  )
}
