import { createBrowserRouter } from 'react-router-dom'
import { RequireAuth } from './components/auth/RequireAuth'
import { RootLayout } from './components/layout/RootLayout'
import { ActivityDetail } from './pages/ActivityDetail'
import { AuthCallback } from './pages/AuthCallback'
import { CompleteActivity } from './pages/CompleteActivity'
import { Explore } from './pages/Explore'
import { Home } from './pages/Home'
import { Privacy, Terms } from './pages/Legal'
import { Login } from './pages/Login'
import { MyActivities } from './pages/MyActivities'
import { NotFound } from './pages/NotFound'
import { Profile } from './pages/Profile'
import { Settings } from './pages/Settings'
import { SharedCompletion } from './pages/SharedCompletion'
import { Signup } from './pages/Signup'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'explore', element: <Explore /> },
      { path: 'activities/:slug', element: <ActivityDetail /> },
      { path: 'login', element: <Login /> },
      { path: 'signup', element: <Signup /> },
      { path: 'auth/callback', element: <AuthCallback /> },
      { path: 'u/:username', element: <Profile /> },
      { path: 'c/:token', element: <SharedCompletion /> },
      { path: 'privacy', element: <Privacy /> },
      { path: 'terms', element: <Terms /> },
      {
        element: <RequireAuth />,
        children: [
          { path: 'activities/:slug/complete', element: <CompleteActivity /> },
          { path: 'me', element: <Profile /> },
          { path: 'me/activities', element: <MyActivities /> },
          { path: 'settings', element: <Settings /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
