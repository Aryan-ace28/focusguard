import { useEffect, useRef } from 'react'
import { useFocusStore } from '../store/useFocusStore'

const WEIGHTS = { eye: 30, head: 25, face: 30, phone: 15 }
const TOAST_COOLDOWN = 15000

const RECOMMENDATIONS = {
  phone: { emoji: '📵', title: 'Put the phone down',      body: 'Your phone is pulling your attention away. Try placing it face-down or in another room.' },
  eye:   { emoji: '☕', title: 'Time for a coffee break', body: 'Your eyes are getting heavy. A short break will sharpen you back up.' },
  face:  { emoji: '👋', title: 'Welcome back!',           body: 'You stepped away. Take a moment to settle back into focus mode.' },
  head:  { emoji: '🧭', title: 'Eyes back on screen',     body: 'Your head has been turned away. Keep your focus on what you are studying.' },
  low:   { emoji: '😮‍💨', title: 'Take a 5-minute break',  body: 'Your focus score is very low. A short walk will reset your concentration.' },
  mid:   { emoji: '💡', title: 'Stay with it',             body: 'You are a little distracted. Take a breath and re-engage.' },
  good:  { emoji: '🎯', title: 'You are in the zone',     body: 'Great focus! Keep this momentum going.' },
}

export function useFocusScore() {
  const eyeStatus     = useFocusStore(s => s.eyeStatus)
  const headStatus    = useFocusStore(s => s.headStatus)
  const faceStatus    = useFocusStore(s => s.faceStatus)
  const phoneStatus   = useFocusStore(s => s.phoneStatus)
  const running       = useFocusStore(s => s.running)
  const setFocusScore = useFocusStore(s => s.setFocusScore)
  const addEvent      = useFocusStore(s => s.addEvent)

  const scoreRef     = useRef(100)
  const lastToastRef = useRef(0)

  useEffect(() => {
    // Run scoring every second regardless of session state
    const id = setInterval(() => {
      let deduction = 0

      if (eyeStatus === 'bad')         deduction += WEIGHTS.eye
      else if (eyeStatus === 'warn')   deduction += WEIGHTS.eye * 0.5

      if (headStatus === 'bad')        deduction += WEIGHTS.head
      else if (headStatus === 'warn')  deduction += WEIGHTS.head * 0.4

      if (faceStatus === 'bad')        deduction += WEIGHTS.face
      else if (faceStatus === 'warn')  deduction += WEIGHTS.face * 0.3

      if (phoneStatus === 'bad')       deduction += WEIGHTS.phone
      else if (phoneStatus === 'warn') deduction += WEIGHTS.phone * 0.5

      const target = Math.max(0, 100 - deduction)
      scoreRef.current = scoreRef.current * 0.85 + target * 0.15
      const score = Math.round(scoreRef.current)

      setFocusScore(score)

      // Only log events during active session
      if (!running) return
      const now = Date.now()
      if (now - lastToastRef.current < TOAST_COOLDOWN) return

      let msg = null, type = 'warn'
      if (phoneStatus === 'bad')      { msg = '📱 Phone detected';   type = 'bad'  }
      else if (eyeStatus === 'bad')   { msg = '😴 Eyes closing';     type = 'warn' }
      else if (faceStatus === 'bad')  { msg = '👤 Face not visible'; type = 'warn' }
      else if (headStatus === 'bad')  { msg = '↔️ Head turned';      type = 'warn' }
      else if (score < 35)            { msg = '⚠️ Focus dropping';   type = 'bad'  }

      if (msg) { addEvent(msg, type); lastToastRef.current = now }
    }, 1000)

    return () => clearInterval(id)
  }, [eyeStatus, headStatus, faceStatus, phoneStatus, running])

  function getRecommendation(score) {
    if (phoneStatus === 'bad') return RECOMMENDATIONS.phone
    if (eyeStatus === 'bad')   return RECOMMENDATIONS.eye
    if (faceStatus === 'bad')  return RECOMMENDATIONS.face
    if (headStatus === 'bad')  return RECOMMENDATIONS.head
    if (score < 40) return RECOMMENDATIONS.low
    if (score < 70) return RECOMMENDATIONS.mid
    return RECOMMENDATIONS.good
  }

  return { getRecommendation }
}