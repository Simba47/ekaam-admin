import { http } from './http'

export interface TrainingSource {
  id: string
  type: string
  url: string
  channelId?: string
  name?: string
  niche?: string
  language?: string
  status: string
  totalVideos: number
  processedVideos: number
  errorMessage?: string
  addedBy: string
  createdAt: string
  updatedAt: string
}

export interface TrainingContent {
  id: string
  sourceId: string
  contentId: string
  contentUrl: string
  title?: string
  description?: string
  tags: string[]
  durationSeconds?: number
  language?: string
  fullTranscript?: string
  hookText?: string
  bodyText?: string
  outroText?: string
  platform: string
  publishedAt?: string
  scrapedAt: string
}

export interface StyleKnowledge {
  id: string
  sourceId: string
  niche?: string
  platform?: string
  language?: string
  bestHooks: object[]
  bestStructures: object[]
  bestCtaPatterns: string[]
  bestTransitions: string[]
  vocabularyBank: string[]
  tone?: string
  energyLevel?: string
  fullAnalysis?: string
  lastUpdated: string
}

export interface GeneratedScript {
  id: string
  sourceId?: string
  userId?: string
  platform: string
  format?: string
  niche?: string
  language: string
  topic: string
  tone?: string
  targetAudience?: string
  keyMessage?: string
  durationSeconds?: number
  scriptContent: string
  styleMatchScore?: number
  originalityScore?: number
  platformFitScore?: number
  hookStrengthScore?: number
  sourcesUsed: string[]
  createdAt: string
}

export interface DashboardStats {
  totalSources: number
  statusBreakdown: Record<string, number>
  totalVideosProcessed: number
  totalScriptsGenerated: number
  recentActivity: TrainingSource[]
}

// Admin Auth
export const adminLogin = async (email: string, password: string) => {
  const res = await http.post('/auth/login', { email, password })
  return res.data.data
}

// Sources
export const addSource = async (data: {
  url: string
  type: string
  niche: string
  language?: string
}) => {
  const res = await http.post('/admin/sources', data)
  return res.data.data as TrainingSource
}

export const listSources = async (): Promise<TrainingSource[]> => {
  const res = await http.get('/admin/sources')
  return res.data.data
}

export const getSource = async (id: string): Promise<TrainingSource> => {
  const res = await http.get(`/admin/sources/${id}`)
  return res.data.data
}

export const deleteSource = async (id: string): Promise<void> => {
  await http.delete(`/admin/sources/${id}`)
}

export const retrainSource = async (id: string): Promise<void> => {
  await http.post(`/admin/sources/${id}/retrain`)
}

export const buildProfile = async (id: string): Promise<{ message: string }> => {
  const res = await http.post(`/admin/sources/${id}/build-profile`)
  return res.data.data
}

export const getStyleProfile = async (id: string): Promise<StyleKnowledge> => {
  const res = await http.get(`/admin/sources/${id}/profile`)
  return res.data.data
}

export const getSourceContent = async (id: string): Promise<TrainingContent[]> => {
  const res = await http.get(`/admin/sources/${id}/content`)
  return res.data.data
}

export const getContentDetail = async (
  sourceId: string,
  contentId: string
): Promise<{ content: TrainingContent; analysis: object | null }> => {
  const res = await http.get(`/admin/sources/${sourceId}/content/${contentId}`)
  return res.data.data
}

export const getDashboardStats = async (): Promise<DashboardStats> => {
  const res = await http.get('/admin/stats')
  return res.data.data
}

// Scraper progress
export const getScraperProgress = async (sourceId: string) => {
  const res = await http.get(`/scraper/progress/${sourceId}`)
  return res.data.data
}

// Scripts
export const listScripts = async (): Promise<GeneratedScript[]> => {
  const res = await http.get('/scripts')
  return res.data.data
}

export const getScript = async (id: string): Promise<GeneratedScript> => {
  const res = await http.get(`/scripts/${id}`)
  return res.data.data
}

export const deleteScript = async (id: string): Promise<void> => {
  await http.delete(`/scripts/${id}`)
}

export const getScriptStats = async () => {
  const res = await http.get('/scripts/stats')
  return res.data.data
}