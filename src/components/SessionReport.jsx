import { useFocusStore } from '../store/useFocusStore'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

export default function SessionReport() {
  const showReport  = useFocusStore(s => s.showReport)
  const reportData  = useFocusStore(s => s.reportData)
  const closeReport = useFocusStore(s => s.closeReport)

  if (!showReport || !reportData) return null

  const { duration, scoreHistory, events, breaks, avgScore, focusedSeconds, distractionCount } = reportData

  function formatDuration(secs) {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
  }

  function formatTime(ts) {
    const d = new Date(ts)
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`
  }

  function formatTimeShort(ts) {
    const d = new Date(ts)
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
  }

  // Prepare chart data — sample every 10 points so chart isn't too dense
  const chartData = scoreHistory
    .filter((_, i) => i % 10 === 0)
    .map(p => ({
      time: formatTimeShort(p.time),
      score: p.score,
    }))

  // Score color
  function scoreColor(s) {
    if (s >= 75) return '#4fffb0'
    if (s >= 60) return '#ffb84f'
    if (s >= 50) return '#ff8c4f'
    return '#ff5f6d'
  }

  const focusPercent = duration > 0
    ? Math.round((focusedSeconds / duration) * 100)
    : 0

  return (
    <>
      {/* Backdrop */}
      <div style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.85)',
        zIndex: 300,
        overflowY: 'auto',
        animation: 'fadeIn 0.3s ease',
      }}>
        <div style={{
          maxWidth: 720, margin: '0 auto',
          padding: '40px 20px 60px',
          animation: 'slideUp 0.4s cubic-bezier(0.34,1.2,0.64,1)',
        }}>

          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', marginBottom: 32,
          }}>
            <div>
              <div style={{
                fontFamily: 'var(--font-display)',
                fontSize: 28, fontWeight: 800,
              }}>
                Session Report 📊
              </div>
              <div style={{ fontSize: 13, color: '#8b8fa8', marginTop: 4 }}>
                Duration: {formatDuration(duration)}
              </div>
            </div>
            <button
              onClick={closeReport}
              style={{
                padding: '10px 20px',
                background: 'var(--accent)', color: '#0a0b0e',
                border: 'none', borderRadius: 10,
                fontFamily: 'var(--font-display)',
                fontWeight: 700, fontSize: 13, cursor: 'pointer',
              }}
            >
              Start New Session
            </button>
          </div>

          {/* Stats row */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 12, marginBottom: 24,
          }}>
            {[
              { label: 'Avg focus score', value: avgScore, color: scoreColor(avgScore) },
              { label: 'Time focused',    value: focusPercent + '%', color: 'var(--accent)' },
              { label: 'Distractions',    value: distractionCount,   color: 'var(--warn)'   },
              { label: 'Breaks taken',    value: breaks.length,      color: 'var(--info, #4fa8ff)' },
            ].map(({ label, value, color }) => (
              <div key={label} style={{
                background: 'var(--bg2)',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 12, padding: '16px 14px',
                textAlign: 'center',
              }}>
                <div style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 32, fontWeight: 800,
                  color, marginBottom: 6,
                }}>
                  {value}
                </div>
                <div style={{ fontSize: 10, color: '#555870', textTransform: 'uppercase', letterSpacing: 1 }}>
                  {label}
                </div>
              </div>
            ))}
          </div>

          {/* Focus timeline chart */}
          <div style={{
            background: 'var(--bg2)',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 12, padding: '20px',
            marginBottom: 20,
          }}>
            <div style={{
              fontSize: 10, letterSpacing: 1.5,
              textTransform: 'uppercase', color: '#555870', marginBottom: 16,
            }}>
              Focus score timeline
            </div>

            {chartData.length > 1 ? (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={chartData}>
                  <XAxis
                    dataKey="time"
                    tick={{ fill: '#555870', fontSize: 10 }}
                    axisLine={false} tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#555870', fontSize: 10 }}
                    axisLine={false} tickLine={false}
                    width={28}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#111318',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 8, fontSize: 12,
                    }}
                    labelStyle={{ color: '#8b8fa8' }}
                    itemStyle={{ color: '#4fffb0' }}
                  />
                  <ReferenceLine y={75} stroke="rgba(79,255,176,0.2)"  strokeDasharray="4 4"/>
                  <ReferenceLine y={60} stroke="rgba(255,184,79,0.2)"  strokeDasharray="4 4"/>
                  <ReferenceLine y={50} stroke="rgba(255,95,109,0.2)"  strokeDasharray="4 4"/>
                  <Line
                    type="monotone" dataKey="score"
                    stroke="#4fffb0" strokeWidth={2}
                    dot={false} activeDot={{ r: 4, fill: '#4fffb0' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ textAlign: 'center', color: '#555870', fontSize: 13, padding: '40px 0' }}>
                Not enough data to show chart
              </div>
            )}

            {/* Legend */}
            <div style={{ display: 'flex', gap: 20, marginTop: 12 }}>
              {[
                { color: 'rgba(79,255,176,0.5)',  label: '75 — focused'    },
                { color: 'rgba(255,184,79,0.5)',  label: '60 — coffee zone' },
                { color: 'rgba(255,95,109,0.5)',  label: '50 — break zone'  },
              ].map(({ color, label }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#555870' }}>
                  <div style={{ width: 20, height: 1.5, background: color }}/>
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Break outcomes */}
          {breaks.length > 0 && (
            <div style={{
              background: 'var(--bg2)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: 12, padding: '20px',
              marginBottom: 20,
            }}>
              <div style={{
                fontSize: 10, letterSpacing: 1.5,
                textTransform: 'uppercase', color: '#555870', marginBottom: 16,
              }}>
                Break outcomes
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {breaks.map((b, i) => {
                  const boost = b.boost || 0
                  const boostColor = boost > 0 ? 'var(--accent)' : 'var(--danger)'
                  return (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px', borderRadius: 10,
                      background: 'var(--bg3, #181b22)',
                      border: '1px solid rgba(255,255,255,0.05)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: 24 }}>{b.emoji}</span>
                        <div>
                          <div style={{
                            fontFamily: 'var(--font-display)',
                            fontWeight: 700, fontSize: 13,
                          }}>
                            {b.type === 'coffee' ? 'Coffee break' :
                             b.type === 'stroll' ? 'Stroll break'  : 'Proper break'}
                          </div>
                          <div style={{ fontSize: 11, color: '#555870', marginTop: 2 }}>
                            Taken at {formatTime(b.takenAt)} — score before: {b.scoreBeforeBreak}
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: 22, fontWeight: 800,
                          color: boostColor,
                        }}>
                          {boost > 0 ? '+' : ''}{boost}
                        </div>
                        <div style={{ fontSize: 10, color: '#555870' }}>
                          focus pts
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Summary insight */}
              {breaks.length > 0 && (() => {
                const best = breaks.reduce((a, b) => (b.boost || 0) > (a.boost || 0) ? b : a)
                if (!best || !best.boost || best.boost <= 0) return null
                return (
                  <div style={{
                    marginTop: 14, padding: '12px 14px',
                    background: 'rgba(79,255,176,0.06)',
                    border: '1px solid rgba(79,255,176,0.2)',
                    borderRadius: 10, fontSize: 13, color: 'var(--accent)',
                    fontFamily: 'var(--font-display)', fontWeight: 600,
                  }}>
                    💡 Your {best.type} break gave you the biggest boost — +{best.boost} focus points!
                  </div>
                )
              })()}
            </div>
          )}

          {/* Distraction log */}
          <div style={{
            background: 'var(--bg2)',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 12, padding: '20px',
          }}>
            <div style={{
              fontSize: 10, letterSpacing: 1.5,
              textTransform: 'uppercase', color: '#555870', marginBottom: 16,
            }}>
              Distraction log
            </div>

            {events.length === 0 ? (
              <div style={{
                textAlign: 'center', color: '#555870',
                fontSize: 13, padding: '20px 0',
              }}>
                🎉 No distractions recorded!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {events.slice().reverse().map((ev, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 10px', borderRadius: 8,
                    background: 'var(--bg3, #181b22)',
                    border: '1px solid rgba(255,255,255,0.05)',
                    fontSize: 12,
                  }}>
                    <div style={{
                      fontSize: 10, color: '#555870',
                      flexShrink: 0, fontFamily: 'var(--font-mono)',
                    }}>
                      {formatTime(ev.time)}
                    </div>
                    <div style={{ color: '#8b8fa8', flex: 1 }}>{ev.msg}</div>
                    <div style={{
                      fontSize: 9, padding: '2px 8px', borderRadius: 10,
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
      </div>

      <style>{`
        @keyframes fadeIn  { from { opacity:0 } to { opacity:1 } }
        @keyframes slideUp {
          from { opacity:0; transform:translateY(30px) }
          to   { opacity:1; transform:translateY(0)    }
        }
      `}</style>
    </>
  )
}