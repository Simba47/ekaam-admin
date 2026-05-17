import { createBrowserRouter, Navigate } from 'react-router-dom'
import Layout from '../components/Layout'
import Login from '../pages/Login'
import Dashboard from '../pages/Dashboard'
import AddSource from '../pages/AddSource'
import TrainingSources from '../pages/TrainingSources'
import SourceDetail from '../pages/SourceDetail'
import GenerateScript from '../pages/GenerateScript'
import ScriptHistory from '../pages/ScriptHistory'
import { useAuthStore } from './authStore'

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'sources/add', element: <AddSource /> },
      { path: 'sources', element: <TrainingSources /> },
      { path: 'sources/:id', element: <SourceDetail /> },
      { path: 'generate', element: <GenerateScript /> },
      { path: 'scripts', element: <ScriptHistory /> },
    ],
  },
])
