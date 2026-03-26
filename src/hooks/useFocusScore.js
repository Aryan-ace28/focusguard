import { useEffect, useRef } from 'react'
import { useFocusStore } from '../store/useFocusStore'

const WEIGHTS = { eye: 30, head: 25, face: 30, phone: 15 }

// How long before we can show another alert (15 mins)
const ALERT_COOLDOWN = 30 * 1000  // 30 seconds

const RECOMMENDATIONS = {
  phone: { emoji: '📵', title: 'Put the phone down',      body: 'Your phone is pulling your attention away. Try placing it face-down or in another room.' },
  eye:   { emoji: '☕', title: 'Time for a coffee break', body: 'Your eyes are getting heavy. A short break will sharpen you back up.' },
  face:  { emoji: '👋', title: 'Welcome back!',           body: 'You stepped away. Take a moment to settle back into focus mode.' },
  head:  { emoji: '🧭', title: 'Eyes back on screen',     body: 'Your head has been turned away. Keep your focus on what you are studying.' },
  coffee: { emoji: '☕', title: 'Time for a coffee!',     body: 'Your focus is slipping. A quick coffee break will help you recharge.' },
  stroll: { emoji: '🚶', title: 'Go for a stroll!',       body: 'A short walk will boost your energy and clear your mind.' },
  break:  { emoji: '😴', title: 'Take a proper break!',   body: 'You really need to rest. Step away for 10-15 minutes and come back fresh.' },
  good:   { emoji: '🎯', title: 'You are in the zone',    body: 'Great focus! Keep this momentum going.' },
}

export function useFocusScore() {
  const eyeStatus     = useFocusStore(s => s.eyeStatus)
  const headStatus    = useFocusStore(s => s.headStatus)
  const faceStatus    = useFocusStore(s => s.faceStatus)
  const phoneStatus   = useFocusStore(s => s.phoneStatus)
  const running       = useFocusStore(s => s.running)
  const lastAlertTime = useFocusStore(s => s.lastAlertTime)
  const setFocusScore = useFocusStore(s => s.setFocusScore)
  const addEvent      = useFocusStore(s => s.addEvent)

  const scoreRef       = useRef(100)
  const lastEventRef   = useRef(0)
  const EVENT_COOLDOWN = 15000

  useEffect(() => {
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

      if (!running) return

      // Log distraction events
      const now = Date.now()
      if (now - lastEventRef.current > EVENT_COOLDOWN) {
        let msg = null, type = 'warn'
        if (phoneStatus === 'bad')      { msg = '📱 Phone detected';   type = 'bad'  }
        else if (eyeStatus === 'bad')   { msg = '😴 Eyes closing';     type = 'warn' }
        else if (faceStatus === 'bad')  { msg = '👤 Face not visible'; type = 'warn' }
        else if (headStatus === 'bad')  { msg = '↔️ Head turned';      type = 'warn' }

        if (msg) {
          addEvent(msg, type)
          lastEventRef.current = now
        }
      }
    }, 1000)

    return () => clearInterval(id)
  }, [eyeStatus, headStatus, faceStatus, phoneStatus, running])

  function getRecommendation(score) {
    if (phoneStatus === 'bad') return RECOMMENDATIONS.phone
    if (eyeStatus === 'bad')   return RECOMMENDATIONS.eye
    if (faceStatus === 'bad')  return RECOMMENDATIONS.face
    if (headStatus === 'bad')  return RECOMMENDATIONS.head
    if (score < 50)  return RECOMMENDATIONS.break
    if (score < 60)  return RECOMMENDATIONS.stroll
    if (score < 75)  return RECOMMENDATIONS.coffee
    return RECOMMENDATIONS.good
  }

  // Returns alert to show based on score + cooldown
  function getAlert(score) {
    const now = Date.now()
    if (!running) return null
    if (now - lastAlertTime < ALERT_COOLDOWN) return null

    if (score < 50)  return { type: 'break',  emoji: '😴', title: 'Take a proper break!',
      body: 'Your focus is critically low. Step away for 10-15 minutes.',
      btnLabel: 'I took a break 😴' }

    if (score < 60)  return { type: 'stroll', emoji: '🚶', title: 'Go for a stroll!',
      body: 'A short walk outside will reset your energy and focus.',
      btnLabel: 'I went for a walk 🚶' }

    if (score < 75)  return { type: 'coffee', emoji: '☕', title: 'Time for a coffee!',
      body: 'Your focus is slipping. A quick coffee break will help.',
      btnLabel: 'I had a coffee ☕' }

    return null
  }

  return { getRecommendation, getAlert }
}