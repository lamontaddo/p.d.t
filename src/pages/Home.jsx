
import ChurchAssistant from '../components/assistant/ChurchAssistant'

export default function Home() {
  return (
    <main className="home-page">
      <ChurchAssistant />

      <footer className="home-footer">
        <span>FAITH.</span>
        <span className="footer-dot" />
        <span>COMMUNITY.</span>
        <span className="footer-dot" />
        <span>PURPOSE.</span>
      </footer>
    </main>
  )
}
