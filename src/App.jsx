import { useEffect } from 'react'

import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'

import {
  motion,
  AnimatePresence,
  MotionConfig,
} from 'motion/react'

import Navbar from './components/layout/Navbar'
import AmbientBackground from './components/layout/AmbientBackground'
import Footer from './components/layout/Footer'

import Home from './pages/Home'
import ChurchPage from './pages/ChurchPage'
import Leaders from './pages/Leaders'
import WhatWeBelieve from './pages/WhatWeBelieve'
import PlanVisit from './pages/PlanVisit'
import Watch from './pages/Watch'
import Prayer from './pages/Prayer'
import Ministries from './pages/Ministries'
import Events from './pages/Events'
import Contact from './pages/Contact'
import Give from './pages/Give'

import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'
import PrayerRequests from './pages/admin/PrayerRequests'
import MinistryConnections from './pages/admin/MinistryConnections'
import ManageEvents from './pages/admin/ManageEvents'
import ManageVideos from './pages/admin/ManageVideos'
import ContactMessages from './pages/admin/ContactMessages'

import ProtectedRoute from './components/admin/ProtectedRoute'

import { AuthProvider } from './context/AuthContext'
import { churchNavigation } from './data/churchNavigation'

import './App.css'

// =========================================
// DEDICATED PUBLIC PAGES
// =========================================

const dedicatedPaths = [
  '/leaders',
  '/what-we-believe',
  '/visit',
  '/watch',
  '/prayer',
  '/ministries',
  '/events',
  '/contact',
  '/give',
]

// =========================================
// ANIMATED PUBLIC ROUTES
// =========================================

function AnimatedRoutes() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)

    const page = churchNavigation.find(
      (item) => item.path === location.pathname
    )

    document.title = page
      ? `${page.title} | Greater P.D.T.`
      : 'Greater P.D.T. | Welcome Home'
  }, [location.pathname])

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        className="page-container"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{
          duration: 0.3,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <Routes location={location}>

          <Route path="/" element={<Home />} />

          <Route
            path="/leaders"
            element={<Leaders />}
          />

          <Route
            path="/what-we-believe"
            element={<WhatWeBelieve />}
          />

          <Route
            path="/visit"
            element={<PlanVisit />}
          />

          <Route
            path="/watch"
            element={<Watch />}
          />

          <Route
            path="/prayer"
            element={<Prayer />}
          />

          <Route
            path="/ministries"
            element={<Ministries />}
          />

          <Route
            path="/events"
            element={<Events />}
          />

          <Route
            path="/contact"
            element={<Contact />}
          />

          <Route
            path="/give"
            element={<Give />}
          />

          {churchNavigation
            .filter(
              (page) => !dedicatedPaths.includes(page.path)
            )
            .map((page) => (
              <Route
                key={page.id}
                path={page.path}
                element={<ChurchPage pageId={page.id} />}
              />
            ))}

          <Route path="*" element={<Home />} />

        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

// =========================================
// PUBLIC WEBSITE LAYOUT
// =========================================

function PublicLayout() {
  return (
    <div className="app-shell">
      <AmbientBackground />
      <Navbar />
      <AnimatedRoutes />
      <Footer />
    </div>
  )
}

// =========================================
// ADMINISTRATIVE ROUTES
// =========================================

function AdminRoutes() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)

    const adminTitles = {
      '/admin/login': 'Admin Login',
      '/admin': 'Administration',
      '/admin/prayer-requests': 'Prayer Requests',
      '/admin/ministry-connections': 'Ministry Connections',
      '/admin/events': 'Manage Events',
      '/admin/videos': 'Manage Videos',
      '/admin/contact-messages': 'Contact Messages',
    }

    document.title = `${
      adminTitles[location.pathname] || 'Administration'
    } | Greater P.D.T.`
  }, [location.pathname])

  return (
    <AuthProvider>
      <Routes>

        {/* ADMIN LOGIN */}

        <Route
          path="/login"
          element={<AdminLogin />}
        />

        {/* PRAYER REQUESTS */}

        <Route
          path="/prayer-requests"
          element={
            <ProtectedRoute>
              <PrayerRequests />
            </ProtectedRoute>
          }
        />

        {/* MINISTRY CONNECTIONS */}

        <Route
          path="/ministry-connections"
          element={
            <ProtectedRoute>
              <MinistryConnections />
            </ProtectedRoute>
          }
        />

        {/* EVENT MANAGEMENT */}

        <Route
          path="/events"
          element={
            <ProtectedRoute>
              <ManageEvents />
            </ProtectedRoute>
          }
        />

        {/* CONTACT MESSAGES */}

        <Route
          path="/contact-messages"
          element={
            <ProtectedRoute>
              <ContactMessages />
            </ProtectedRoute>
          }
        />

        {/* VIDEO MANAGEMENT */}

        <Route
          path="/videos"
          element={
            <ProtectedRoute>
              <ManageVideos />
            </ProtectedRoute>
          }
        />

        {/* MAIN ADMIN DASHBOARD */}

        <Route
          path="*"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

      </Routes>
    </AuthProvider>
  )
}

// =========================================
// ROOT APPLICATION
// =========================================

function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">

        <Routes>

          <Route
            path="/admin/*"
            element={<AdminRoutes />}
          />

          <Route
            path="/*"
            element={<PublicLayout />}
          />

        </Routes>

      </MotionConfig>
    </BrowserRouter>
  )
}

export default App