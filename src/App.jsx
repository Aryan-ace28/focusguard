import VideoPanel from './components/VideoPanel'
import ScorePanel from './components/ScorePanel'
import SessionReport from './components/SessionReport'

export default function App() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100vh', background: 'var(--bg)',
      fontFamily: 'var(--font-mono)',
    }}>

      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 24px', flexShrink: 0,
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        background: 'var(--bg)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'var(--accent)',
            display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 16,
          }}>
            👁️
          </div>
          <span style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800, fontSize: 18, letterSpacing: '-0.5px',
          }}>
            Focus<span style={{ color: 'var(--accent)' }}>Guard</span>
          </span>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '5px 14px', borderRadius: 20,
          border: '1px solid rgba(255,255,255,0.12)',
          fontSize: 11, color: '#8b8fa8',
          letterSpacing: 0.5, textTransform: 'uppercase',
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--accent)',
            boxShadow: '0 0 6px var(--accent)',
          }}/>
          detecting
        </div>
      </header>

      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 340px',
        flex: 1, overflow: 'hidden',
      }}>
        <VideoPanel />
        <ScorePanel />
      </div>

      {/* Session report renders on top of everything when session stops */}
      <SessionReport />

    </div>
  )
}