import { useEffect, useState } from 'react'
import { useFocusStore } from '../store/useFocusStore'
import { useFocusScore } from '../hooks/useFocusScore'
import AlertPopup from './AlertPopup'

export default function ScorePanel() {
  const focusScore   = useFocusStore(s => s.focusScore)
  const running      = useFocusStore(s => s.running)
  const sessionStart = useFocusStore(s => s.sessionStart)
  const events       = useFocusStore(s => s.events)
  const startSession = useFocusStore(s => s.startSession)
  const stopSession  = useFocusStore(s => s.stopSession)
  const confirmBreak = useFocusStore(s => s.confirmBreak)
  const dismissAlert = useFocusStore(s => s.dismissAlert)
  const eyeStatus    = useFocusStore(s => s.eyeStatus)
  const eyeLabel     = useFocusStore(s => s.eyeLabel)
  const headStatus   = useFocusStore(s => s.headStatus)
  const headLabel    = useFocusStore(s => s.headLabel)
  const faceStatus   = useFocusStore(s => s.faceStatus)
  const faceLabel    = useFocusStore(s => s.faceLabel)
  const phoneStatus  = useFocusStore(s => s.phoneStatus)
  const phoneLabel   = useFocusStore(s => s.phoneLabel)

  const { getRecommendation, getAlert } = useFocusScore()

  const [elapsed,      setElapsed]      = useState('00:00')
  const [currentAlert, setCurrentAlert] = useState(null)

  // Session timer
  useEffect(() => {
    if (!running) { setElapsed('00:00'); return }
    const id = setInterval(() => {
      const secs = Math.floor((Date.now() - sessionStart) / 1000)
      const m = Math.floor(secs / 60)
      const s = secs % 60
      setElapsed(`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`)
    }, 1000)
    return () => clearInterval(id)
  }, [running, sessionStart])

  // Check for alerts every 10 seconds
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const alert = getAlert(Math.round(focusScore))
      if (alert && !currentAlert) {
        setCurrentAlert(alert)
      }
    }, 10000)
    return () => clearInterval(id)
  }, [running, focusScore, currentAlert])

  function handleConfirmBreak() {
    if (!currentAlert) return
    confirmBreak(currentAlert.type, currentAlert.emoji)
    setCurrentAlert(null)
  }

  function handleDismiss() {
    dismissAlert()
    setCurrentAlert(null)
  }

  const score = Math.round(focusScore)
  const scoreColor =
    score >= 75 ? 'var(--accent)' :
    score >= 60 ? 'var(--warn)'   :
    score >= 50 ? '#ff8c4f'       : 'var(--danger)'

  const scoreLabel =
    score >= 75 ? 'Focused'     :
    score >= 60 ? 'Slipping'    :
    score >= 50 ? 'Struggling'  : 'Distracted'

  const rec = getRecommendation(score)

  function getColor(status) {
    if (status === 'ok')   return 'var(--accent)'
    if (status === 'warn') return 'var(--warn)'
    if (status === 'bad')  return 'var(--danger)'
    return '#555870'
  }

  function formatTime(ts) {
    const d = new Date(ts)
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
  }

  const signals = [
    { icon: '👁️', name: 'Eye Openness',  status: eyeStatus,   label: eyeLabel   },
    { icon: '↔️', name: 'Head Pose',      status: headStatus,  label: headLabel  },
    { icon: '🧑', name: 'Face Presence',  status: faceStatus,  label: faceLabel  },
    { icon: '📱', name: 'Phone Detected', status: phoneStatus, label: phoneLabel },
  ]

  return (
    <>
      {/* Alert popup */}
      <AlertPopup
        alert={currentAlert}
        onConfirm={handleConfirmBreak}
        onDismiss={handleDismiss}
      />

      <div style={{
        display: 'flex', flexDirection: 'column',
        background: 'var(--bg)', height: '100%', overflowY: 'auto',
      }}>

        {/* Focus Score */}
        <div style={{
          padding: '24px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          <div style={{
            fontSize: 10, letterSpacing: 1.5,
            textTransform: 'uppercase', color: '#555870', marginBottom: 14,
          }}>
            Focus Score
          </div>
          <div style={{
            display: 'flex', alignItems: 'flex-end',
            gap: 8, marginBottom: 16,
          }}>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontSize: 64, fontWeight: 800, lineHeight: 1,
              color: running ? scoreColor : '#555870',
              transition: 'color 0.5s',
            }}>
              {running ? score : '—'}
            </div>
            <div style={{ fontSize: 12, color: '#8b8fa8', marginBottom: 10 }}>
              {running ? scoreLabel : 'Start a session'}
            </div>
          </div>

          {/* Score bar */}
          <div style={{
            height: 6, background: '#181b22',
            borderRadius: 3, overflow: 'hidden', marginBottom: 8,
          }}>
            <div style={{
              height: '100%', borderRadius: 3,
              width: running ? `${score}%` : '0%',
              background: scoreColor,
              transition: 'width 0.6s cubic-bezier(0.4,0,0.2,1), background 0.5s',
            }}/>
          </div>

          {/* Threshold markers */}
          {running && (
            <div style={{
              position: 'relative', height: 16, marginBottom: 8,
            }}>
              {[
                { pct: 75, label: '75', color: 'var(--accent)' },
                { pct: 60, label: '60', color: 'var(--warn)'   },
                { pct: 50, label: '50', color: 'var(--danger)' },
              ].map(({ pct, label, color }) => (
                <div key={pct} style={{
                  position: 'absolute', left: `${pct}%`,
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  transform: 'translateX(-50%)',
                }}>
                  <div style={{ width: 1, height: 6, background: color, opacity: 0.5 }}/>
                  <div style={{ fontSize: 9, color, opacity: 0.7 }}>{label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Timer + buttons */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div style={{
              fontSize: 22, fontFamily: 'var(--font-display)', fontWeight: 700,
            }}>
              {elapsed}
            </div>
            <button
              onClick={() => running ? stopSession() : startSession()}
              style={{
                padding: '7px 16px', borderRadius: 8,
                background: 'transparent', cursor: 'pointer',
                border: `1px solid ${running
                  ? 'rgba(255,95,109,0.4)' : 'rgba(255,255,255,0.12)'}`,
                color: running ? 'var(--danger)' : '#8b8fa8',
                fontFamily: 'var(--font-mono)', fontSize: 11,
              }}
            >
              {running ? 'Stop' : 'Start'}
            </button>
          </div>
        </div>

        {/* Signals */}
        <div style={{
          padding: '20px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          <div style={{
            fontSize: 10, letterSpacing: 1.5,
            textTransform: 'uppercase', color: '#555870', marginBottom: 14,
          }}>
            Detection Signals
          </div>
          {signals.map(({ icon, name, status, label }) => {
            const color = getColor(status)
            return (
              <div key={name} style={{
                display: 'flex', alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px', borderRadius: 8, marginBottom: 8,
                border: `1px solid ${status === 'idle'
                  ? 'rgba(255,255,255,0.07)' : color + '44'}`,
                background: status === 'idle' ? 'var(--bg2)' : color + '11',
                transition: 'all 0.3s',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 6,
                    background: '#181b22',
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 13,
                  }}>
                    {icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 12 }}>{name}</div>
                    <div style={{
                      fontSize: 10, color: '#555870', marginTop: 1,
                    }}>
                      {label}
                    </div>
                  </div>
                </div>
                <div style={{
                  fontSize: 10, padding: '3px 8px', borderRadius: 20,
                  border: `1px solid ${color}`, color,
                }}>
                  {status}
                </div>
              </div>
            )
          })}
        </div>

        {/* Recommendation */}
        <div style={{
          padding: '20px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          <div style={{
            fontSize: 10, letterSpacing: 1.5,
            textTransform: 'uppercase', color: '#555870', marginBottom: 14,
          }}>
            Recommendation
          </div>
          <div style={{
            padding: 16, borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.07)',
            background: 'var(--bg2)',
            transition: 'all 0.4s',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center',
              gap: 10, marginBottom: 8,
            }}>
              <span style={{ fontSize: 22 }}>{rec.emoji}</span>
              <span style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700, fontSize: 14,
              }}>
                {rec.title}
              </span>
            </div>
            <div style={{
              fontSize: 12, color: '#8b8fa8', lineHeight: 1.6,
            }}>
              {rec.body}
            </div>
          </div>
        </div>

        {/* Event Log */}
        <div style={{ padding: '20px', flex: 1 }}>
          <div style={{
            fontSize: 10, letterSpacing: 1.5,
            textTransform: 'uppercase', color: '#555870', marginBottom: 14,
          }}>
            Event Log
          </div>
          {events.length === 0 ? (
            <div style={{
              fontSize: 12, color: '#555870',
              textAlign: 'center', padding: '20px 0',
            }}>
              Session events will appear here
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {events.map((ev, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 10px', borderRadius: 8,
                  background: 'var(--bg2)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  fontSize: 11,
                }}>
                  <div style={{
                    color: '#555870', flexShrink: 0, fontSize: 10,
                  }}>
                    {formatTime(ev.time)}
                  </div>
                  <div style={{ color: '#8b8fa8', flex: 1 }}>{ev.msg}</div>
                  <div style={{
                    fontSize: 9, padding: '2px 6px', borderRadius: 10,
                    background: ev.type === 'bad'
                      ? 'rgba(255,95,109,0.12)' : 'rgba(255,184,79,0.12)',
                    color: ev.type === 'bad' ? 'var(--danger)' : 'var(--warn)',
                  }}>
                    {ev.type}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}