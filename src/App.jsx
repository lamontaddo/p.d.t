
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
import Home from './pages/Home'
import ChurchPage from './pages/ChurchPage'
import Leaders from './pages/Leaders'

import { churchNavigation } from './data/churchNavigation'

import './App.css'

function AnimatedRoutes() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)

    const page = churchNavigation.find(
      (item) => item.path === location.pathname
    )

    document.title = page
      ? `${page.title} | P.D.T.`
      : 'P.D.T. | Welcome Home'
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

          <Route path="/leaders" element={<Leaders />} />

{churchNavigation
  .filter((page) => page.id !== 'leaders')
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

function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <div className="app-shell">
          <AmbientBackground />
          <Navbar />
          <AnimatedRoutes />
        </div>
      </MotionConfig>
    </BrowserRouter>
  )
}

export default App
