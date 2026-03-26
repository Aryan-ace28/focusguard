import { useFocusStore } from '../store/useFocusStore'

export default function AlertPopup({ alert, onConfirm, onDismiss }) {
  if (!alert) return null

  const bgColor =
    alert.type === 'break'  ? 'rgba(255,95,109,0.08)'  :
    alert.type === 'stroll' ? 'rgba(255,184,79,0.08)'  :
    'rgba(79,255,176,0.06)'

  const borderColor =
    alert.type === 'break'  ? 'rgba(255,95,109,0.4)'   :
    alert.type === 'stroll' ? 'rgba(255,184,79,0.4)'   :
    'rgba(79,255,176,0.3)'

  const accentColor =
    alert.type === 'break'  ? 'var(--danger)' :
    alert.type === 'stroll' ? 'var(--warn)'   :
    'var(--accent)'

  return (
    <>
      {/* Backdrop */}
      <div style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.6)',
        zIndex: 200,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: 'fadeIn 0.2s ease',
      }}>
        {/* Card */}
        <div style={{
          background: 'var(--bg2)',
          border: `1px solid ${borderColor}`,
          borderRadius: 16,
          padding: '32px 28px',
          maxWidth: 380,
          width: '90%',
          background: bgColor,
          boxShadow: `0 0 40px ${borderColor}`,
          animation: 'slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1)',
        }}>

          {/* Emoji */}
          <div style={{
            fontSize: 52, textAlign: 'center', marginBottom: 16,
            animation: 'bounce 1s ease infinite',
          }}>
            {alert.emoji}
          </div>

          {/* Title */}
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22, fontWeight: 800,
            textAlign: 'center', marginBottom: 10,
            color: accentColor,
          }}>
            {alert.title}
          </div>

          {/* Body */}
          <div style={{
            fontSize: 13, color: '#8b8fa8',
            textAlign: 'center', lineHeight: 1.7,
            marginBottom: 24,
          }}>
            {alert.body}
          </div>

          {/* Confirm button */}
          <button
            onClick={onConfirm}
            style={{
              width: '100%', padding: '13px',
              background: accentColor,
              color: alert.type === 'break' ? '#fff' : '#0a0b0e',
              border: 'none', borderRadius: 10,
              fontFamily: 'var(--font-display)',
              fontWeight: 700, fontSize: 14,
              cursor: 'pointer', marginBottom: 10,
              transition: 'opacity 0.2s',
            }}
            onMouseOver={e => e.target.style.opacity = '0.85'}
            onMouseOut={e => e.target.style.opacity = '1'}
          >
            {alert.btnLabel}
          </button>

          {/* Dismiss button */}
          <button
            onClick={onDismiss}
            style={{
              width: '100%', padding: '10px',
              background: 'transparent',
              color: '#555870',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: 10,
              fontFamily: 'var(--font-mono)',
              fontSize: 12, cursor: 'pointer',
              transition: 'color 0.2s',
            }}
            onMouseOver={e => e.target.style.color = '#8b8fa8'}
            onMouseOut={e => e.target.style.color = '#555870'}
          >
            Not now — keep going
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0 }
          to   { opacity: 1 }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.95) }
          to   { opacity: 1; transform: translateY(0)    scale(1)    }
        }
        @keyframes bounce {
          0%,100% { transform: translateY(0)   }
          50%     { transform: translateY(-8px) }
        }
      `}</style>
    </>
  )
}