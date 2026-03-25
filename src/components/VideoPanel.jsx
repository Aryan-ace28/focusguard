import { useRef, useState, useEffect } from 'react'
import { useFocusStore } from '../store/useFocusStore'
import { useFocusScore } from '../hooks/useFocusScore'

const THRESH = {
  EAR_CLOSED:      0.22,
  EAR_DROWSY:      0.26,
  YAW_AWAY:        28,
  PITCH_DOWN:      22,
  FACE_ABSENT_SEC: 3,
  SIGNAL_PERSIST:  2000,
}

const EYE_L = { upper:[159,160,161], lower:[145,144,163], corner:[33,133] }
const EYE_R = { upper:[386,387,388], lower:[374,373,380], corner:[362,263] }

function dist(a, b) {
  return Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2 + (a.z-b.z)**2)
}

function computeEAR(lm) {
  function eyeEAR(upper, lower, corner) {
    const [p1,p2,p3] = upper.map(i => lm[i])
    const [p4,p5,p6] = lower.map(i => lm[i])
    const [c1,c2]    = corner.map(i => lm[i])
    if (!p1||!p2||!p3||!p4||!p5||!p6||!c1||!c2) return 0.3
    return (dist(p1,p4) + dist(p2,p5) + dist(p3,p6)) / (3 * dist(c1,c2))
  }
  return (eyeEAR(EYE_L.upper, EYE_L.lower, EYE_L.corner) +
          eyeEAR(EYE_R.upper, EYE_R.lower, EYE_R.corner)) / 2
}

function computeHeadPose(lm) {
  const nose     = lm[1]
  const lEye     = lm[33]
  const rEye     = lm[263]
  const chin     = lm[152]
  const forehead = lm[10]
  if (!nose||!lEye||!rEye||!chin||!forehead) return { yaw:0, pitch:0 }
  const eyeMidX  = (lEye.x + rEye.x) / 2
  const yaw      = ((nose.x - eyeMidX) / Math.abs(lEye.x - rEye.x)) * 90 * 1.6
  const faceMidY = (forehead.y + chin.y) / 2
  const pitch    = ((nose.y - faceMidY) / Math.abs(forehead.y - chin.y)) * 90 * 2.2
  return { yaw, pitch }
}

function drawOverlay(ctx, lm, w, h) {
  // strict guard — bail if anything is missing
  if (!lm || !Array.isArray(lm) || lm.length < 468) return

  try {
    const OUTLINE = [10,338,297,332,284,251,389,356,454,323,361,288,
                     397,365,379,378,400,377,152,148,176,149,150,136,
                     172,58,132,93,234,127,162,21,54,103,67,109]
    ctx.beginPath()
    let started = false
    OUTLINE.forEach(i => {
      if (!lm[i]) return
      const x = (1 - lm[i].x) * w
      const y = lm[i].y * h
      if (!started) { ctx.moveTo(x,y); started = true }
      else ctx.lineTo(x,y)
    })
    ctx.closePath()
    ctx.strokeStyle = 'rgba(79,255,176,0.3)'
    ctx.lineWidth = 1
    ctx.stroke()
  } catch(e) {}

  try {
    [[33,7,163,144,145,153,154,155,133],
     [362,382,381,380,374,373,390,249,263]].forEach(eye => {
      ctx.beginPath()
      let started = false
      eye.forEach(i => {
        if (!lm[i]) return
        const x = (1 - lm[i].x) * w
        const y = lm[i].y * h
        if (!started) { ctx.moveTo(x,y); started = true }
        else ctx.lineTo(x,y)
      })
      ctx.closePath()
      ctx.strokeStyle = 'rgba(79,255,176,0.8)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    })
  } catch(e) {}

  try {
    if (lm[1]) {
      ctx.beginPath()
      ctx.arc((1-lm[1].x)*w, lm[1].y*h, 3, 0, Math.PI*2)
      ctx.fillStyle = 'rgba(79,255,176,1)'
      ctx.fill()
    }
  } catch(e) {}
}

export default function VideoPanel() {
  const videoRef    = useRef(null)
  const canvasRef   = useRef(null)
  const cleanupRef  = useRef(null)
  const eyeTimer    = useRef(0)
  const headTimer   = useRef(0)
  const lastFaceRef = useRef(Date.now())
  const cocoRef     = useRef(null)
  const frameRef    = useRef(0)
  const phoneTimer  = useRef(0)

  const [started, setStarted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadMsg, setLoadMsg] = useState('')
  const [error,   setError]   = useState('')

  const running          = useFocusStore(s => s.running)
  const distractionCount = useFocusStore(s => s.distractionCount)
  const focusedSeconds   = useFocusStore(s => s.focusedSeconds)
  const sessionStart     = useFocusStore(s => s.sessionStart)
  const eyeStatus        = useFocusStore(s => s.eyeStatus)
  const headStatus       = useFocusStore(s => s.headStatus)
  const faceStatus       = useFocusStore(s => s.faceStatus)
  const phoneStatus      = useFocusStore(s => s.phoneStatus)
  const setEye           = useFocusStore(s => s.setEye)
  const setHead          = useFocusStore(s => s.setHead)
  const setFace          = useFocusStore(s => s.setFace)
  const setPhone         = useFocusStore(s => s.setPhone)

  useFocusScore()

  useEffect(() => {
    return () => cleanupRef.current?.stop?.()
  }, [])

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
  }

  function getElapsed() {
    if (!sessionStart) return '00:00'
    return formatTime(Math.floor((Date.now() - sessionStart) / 1000))
  }

  function getColor(status) {
    if (status === 'ok')   return 'var(--accent)'
    if (status === 'warn') return 'var(--warn)'
    if (status === 'bad')  return 'var(--danger)'
    return '#555870'
  }

  function getBorder(status) {
    if (status === 'ok')   return 'rgba(79,255,176,0.35)'
    if (status === 'warn') return 'rgba(255,184,79,0.35)'
    if (status === 'bad')  return 'rgba(255,95,109,0.45)'
    return 'rgba(255,255,255,0.1)'
  }

  async function handleStart() {
    setLoading(true)
    setError('')

    try {
      // 1 — camera permission
      setLoadMsg('Requesting camera access…')
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      const video  = videoRef.current
      video.srcObject = stream
      await new Promise(resolve => { video.onloadedmetadata = resolve })
      await video.play()

      // 2 — wait for MediaPipe globals from CDN
      setLoadMsg('Loading face detection library…')
      await new Promise((resolve, reject) => {
        const start = Date.now()
        const id = setInterval(() => {
          if (window.FaceMesh && window.Camera) {
            clearInterval(id)
            resolve()
          } else if (Date.now() - start > 20000) {
            clearInterval(id)
            reject(new Error('MediaPipe timed out — check internet'))
          }
        }, 200)
      })

      // 3 — create FaceMesh
      setLoadMsg('Setting up face mesh…')
      const mesh = new window.FaceMesh({
        locateFile: f =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}`
      })

      mesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      })

      // 4 — results callback
      mesh.onResults(results => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext('2d')
        ctx.clearRect(0, 0, canvas.width, canvas.height)

        // no face
        if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
          const absent = (Date.now() - lastFaceRef.current) / 1000
          console.log('No face, absent:', absent.toFixed(1) + 's')
          if (absent > THRESH.FACE_ABSENT_SEC) {
            setFace('bad', `Absent ${absent.toFixed(0)}s`)
            setEye('idle', '—')
            setHead('idle', '—')
          } else if (absent > 1) {
            setFace('warn', `No face: ${absent.toFixed(1)}s`)
          }
          return
        }

        // face found
        lastFaceRef.current = Date.now()
        setFace('ok', 'Detected ✓')

        const lm = results.multiFaceLandmarks[0]

        // only process full landmark set
        if (!lm || lm.length < 468) {
          console.log('Incomplete landmarks:', lm?.length)
          return
        }

        drawOverlay(ctx, lm, canvas.width, canvas.height)

        // eye
        try {
          const ear = computeEAR(lm)
          console.log('EAR:', ear.toFixed(3))
          if (ear < THRESH.EAR_CLOSED) {
            eyeTimer.current = Math.min(eyeTimer.current + 100, 5000)
            setEye(
              eyeTimer.current >= THRESH.SIGNAL_PERSIST ? 'bad' : 'warn',
              `EAR: ${ear.toFixed(3)} — ${eyeTimer.current >= THRESH.SIGNAL_PERSIST ? 'closed' : 'closing'}`
            )
          } else if (ear < THRESH.EAR_DROWSY) {
            eyeTimer.current = Math.max(0, eyeTimer.current - 50)
            setEye('warn', `EAR: ${ear.toFixed(3)} — drowsy`)
          } else {
            eyeTimer.current = Math.max(0, eyeTimer.current - 150)
            setEye(
              eyeTimer.current === 0 ? 'ok' : 'warn',
              `EAR: ${ear.toFixed(3)}`
            )
          }
        } catch(e) { console.warn('EAR error:', e) }

        // head
        try {
          const { yaw, pitch } = computeHeadPose(lm)
          console.log('Yaw:', yaw.toFixed(1), '| Pitch:', pitch.toFixed(1))
          const turned = Math.abs(yaw) > THRESH.YAW_AWAY || pitch > THRESH.PITCH_DOWN
          if (turned) {
            headTimer.current = Math.min(headTimer.current + 100, 5000)
            setHead(
              headTimer.current >= THRESH.SIGNAL_PERSIST ? 'bad' : 'warn',
              `Yaw: ${yaw.toFixed(0)}° Pitch: ${pitch.toFixed(0)}°`
            )
          } else {
            headTimer.current = Math.max(0, headTimer.current - 150)
            setHead(
              headTimer.current === 0 ? 'ok' : 'warn',
              `Yaw: ${yaw.toFixed(0)}° Pitch: ${pitch.toFixed(0)}°`
            )
          }
        } catch(e) { console.warn('Head pose error:', e) }
      })

      // 5 — initialize model
      setLoadMsg('Initialising model…')
      await mesh.initialize()
      console.log('Mesh initialized!')

      // 6 — MediaPipe Camera util feeds frames correctly
      setLoadMsg('Starting camera…')
      const mpCam = new window.Camera(video, {
        onFrame: async () => {
          const c = canvasRef.current
          if (c) {
            c.width  = video.videoWidth  || 640
            c.height = video.videoHeight || 480
          }
          try {
            await mesh.send({ image: video })
          } catch(e) {
            console.warn('mesh.send error:', e)
          }

          // phone every 8 frames
          frameRef.current++
          if (frameRef.current % 8 === 0 && cocoRef.current) {
            try {
              const preds = await cocoRef.current.detect(video)
              const phone = preds.find(p => p.class === 'cell phone' && p.score > 0.55)
              if (phone) {
                phoneTimer.current = Math.min(phoneTimer.current + 200, 5000)
                setPhone(
                  phoneTimer.current > 2000 ? 'bad' : 'warn',
                  `Conf: ${(phone.score * 100).toFixed(0)}%`
                )
              } else {
                phoneTimer.current = Math.max(0, phoneTimer.current - 300)
                setPhone(phoneTimer.current === 0 ? 'ok' : 'warn', 'No phone')
              }
            } catch(e) {}
          }
        },
        width: 640,
        height: 480,
      })

      await mpCam.start()
      console.log('Camera started!')

      // 7 — load COCO in background
      import('@tensorflow-models/coco-ssd').then(async cocoSsd => {
        await import('@tensorflow/tfjs')
        cocoRef.current = await cocoSsd.load({ base: 'lite_mobilenet_v2' })
        console.log('COCO loaded!')
      }).catch(e => console.warn('COCO failed:', e))

      cleanupRef.current = {
        stop: () => {
          try { mpCam.stop()  } catch(e) {}
          stream.getTracks().forEach(t => t.stop())
          try { mesh.close() } catch(e) {}
          cleanupRef.current = null
        }
      }

      setStarted(true)
      setLoading(false)
      setLoadMsg('')

    } catch(err) {
      console.error('Start error:', err)
      setError(err.message || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const badges = [
    { label: 'Eyes',  status: eyeStatus  },
    { label: 'Head',  status: headStatus },
    { label: 'Face',  status: faceStatus },
    { label: 'Phone', status: phoneStatus },
  ]

  const stats = [
    { label: 'Distractions', value: distractionCount },
    { label: 'Focused time', value: formatTime(focusedSeconds) },
    { label: 'Session time', value: running ? getElapsed() : '—' },
  ]

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      background: 'var(--bg2)',
      borderRight: '1px solid rgba(255,255,255,0.07)',
      height: '100%',
    }}>

      <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>

        <video
          ref={videoRef}
          autoPlay muted playsInline
          style={{
            width: '100%', height: '100%',
            objectFit: 'cover',
            transform: 'scaleX(-1)',
            display: 'block',
          }}
        />

        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute', inset: 0,
            width: '100%', height: '100%',
            transform: 'scaleX(-1)',
            pointerEvents: 'none',
          }}
        />

        {[
          { top:16,    left:16,  borderTop:'2px solid var(--accent)',    borderLeft:'2px solid var(--accent)'  },
          { top:16,    right:16, borderTop:'2px solid var(--accent)',    borderRight:'2px solid var(--accent)' },
          { bottom:60, left:16,  borderBottom:'2px solid var(--accent)', borderLeft:'2px solid var(--accent)'  },
          { bottom:60, right:16, borderBottom:'2px solid var(--accent)', borderRight:'2px solid var(--accent)' },
        ].map((s, i) => (
          <div key={i} style={{
            position: 'absolute', width: 36, height: 36,
            opacity: started ? 1 : 0.2,
            transition: 'opacity 0.3s',
            pointerEvents: 'none', ...s,
          }}/>
        ))}

        {!started && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(10,11,14,0.93)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: 16,
          }}>
            <div style={{ fontSize: 52 }}>👁️</div>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontSize: 24, fontWeight: 800,
            }}>
              Ready to focus?
            </div>
            <div style={{
              fontSize: 13, color: '#8b8fa8',
              textAlign: 'center', maxWidth: 280, lineHeight: 1.7,
            }}>
              FocusGuard uses your webcam to detect drowsiness, head turns,
              face absence and phone usage — all in your browser.
            </div>

            {error && (
              <div style={{
                color: 'var(--danger)', fontSize: 12,
                textAlign: 'center', maxWidth: 280, lineHeight: 1.6,
              }}>
                ⚠️ {error}
              </div>
            )}

            {loading ? (
              <div style={{
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', gap: 12,
              }}>
                <div style={{ fontSize: 12, color: '#8b8fa8' }}>{loadMsg}</div>
                <div style={{
                  width: 220, height: 3,
                  background: '#181b22', borderRadius: 2, overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%', width: '40%',
                    background: 'var(--accent)', borderRadius: 2,
                    animation: 'loadslide 1.2s ease-in-out infinite',
                  }}/>
                </div>
              </div>
            ) : (
              <button
                onClick={handleStart}
                style={{
                  marginTop: 8, padding: '14px 40px',
                  background: 'var(--accent)', color: '#0a0b0e',
                  border: 'none', borderRadius: 10, cursor: 'pointer',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700, fontSize: 15,
                }}
              >
                Start Session
              </button>
            )}
          </div>
        )}

        {started && (
          <div style={{
            position: 'absolute', bottom: 16, left: 16, right: 16,
            display: 'flex', gap: 8, flexWrap: 'wrap',
            pointerEvents: 'none',
          }}>
            {badges.map(({ label, status }) => (
              <div key={label} style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '4px 10px', borderRadius: 20,
                background: 'rgba(10,11,14,0.85)',
                border: `1px solid ${getBorder(status)}`,
                fontSize: 11, color: getColor(status),
                transition: 'all 0.3s',
              }}>
                <div style={{
                  width: 5, height: 5, borderRadius: '50%',
                  background: getColor(status),
                }}/>
                {label}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{
        display: 'flex', flexShrink: 0,
        borderTop: '1px solid rgba(255,255,255,0.07)',
        background: 'var(--bg)',
      }}>
        {stats.map(({ label, value }, i) => (
          <div key={label} style={{
            flex: 1, padding: '10px 14px',
            borderRight: i < stats.length - 1
              ? '1px solid rgba(255,255,255,0.07)' : 'none',
          }}>
            <div style={{
              fontSize: 9, letterSpacing: 1,
              color: '#555870', textTransform: 'uppercase', marginBottom: 3,
            }}>
              {label}
            </div>
            <div style={{
              fontSize: 16,
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
            }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes loadslide {
          0%   { transform: translateX(-100%) }
          100% { transform: translateX(350%)  }
        }
      `}</style>
    </div>
  )
}