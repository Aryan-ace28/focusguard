import { create } from 'zustand'

export const useFocusStore = create((set, get) => ({
  // Session
  running: false,
  sessionStart: null,
  focusedSeconds: 0,
  distractionCount: 0,
  scoreHistory: [],
  focusScore: 100,
  events: [],

  // Signals
  eyeStatus: 'idle',  eyeLabel: '—',
  headStatus: 'idle', headLabel: '—',
  faceStatus: 'idle', faceLabel: '—',
  phoneStatus: 'idle',phoneLabel: '—',

  // Break tracking
  breaks: [],
  // each break: { type, emoji, scoreBeforeBreak, scoreAfterBreak, takenAt, resolvedAt }

  pendingBreak: null,
  // when user confirms break: { type, emoji, scoreBeforeBreak, takenAt }

  lastAlertScore: null,
  lastAlertTime:  0,

  // Session report
  showReport: false,
  reportData: null,

  // ── Actions ──────────────────────────────────────────────────────────────

  startSession: () => set({
    running: true,
    sessionStart: Date.now(),
    scoreHistory: [],
    events: [],
    distractionCount: 0,
    focusedSeconds: 0,
    breaks: [],
    pendingBreak: null,
    lastAlertScore: null,
    lastAlertTime: 0,
    showReport: false,
    reportData: null,
  }),

  stopSession: () => {
    const s = get()
    // Build report data before stopping
    const reportData = {
      duration:        Math.floor((Date.now() - s.sessionStart) / 1000),
      scoreHistory:    s.scoreHistory,
      events:          s.events,
      breaks:          s.breaks,
      distractionCount: s.distractionCount,
      focusedSeconds:  s.focusedSeconds,
      avgScore: s.scoreHistory.length > 0
        ? Math.round(s.scoreHistory.reduce((a, b) => a + b.score, 0) / s.scoreHistory.length)
        : 0,
    }
    set({ running: false, showReport: true, reportData })
  },

  closeReport: () => set({ showReport: false }),

  setEye:   (status, label) => set({ eyeStatus:   status, eyeLabel:   label }),
  setHead:  (status, label) => set({ headStatus:  status, headLabel:  label }),
  setFace:  (status, label) => set({ faceStatus:  status, faceLabel:  label }),
  setPhone: (status, label) => set({ phoneStatus: status, phoneLabel: label }),

  setFocusScore: (score) => set(s => {
    // Check if any pending break has resolved (5 min after break taken)
    let breaks = s.breaks
    if (s.pendingBreak) {
      const elapsed = Date.now() - s.pendingBreak.takenAt
      if (elapsed >= 5 * 60 * 1000) {
        // 5 minutes passed — record boost
        const boost = score - s.pendingBreak.scoreBeforeBreak
        breaks = [...s.breaks, {
          ...s.pendingBreak,
          scoreAfterBreak: score,
          boost: boost,
          resolvedAt: Date.now(),
        }]
        return {
          focusScore: score,
          focusedSeconds: score >= 70 ? s.focusedSeconds + 1 : s.focusedSeconds,
          scoreHistory: [...s.scoreHistory.slice(-200), { time: Date.now(), score }],
          breaks,
          pendingBreak: null,
        }
      }
    }
    return {
      focusScore: score,
      focusedSeconds: score >= 70 ? s.focusedSeconds + 1 : s.focusedSeconds,
      scoreHistory: [...s.scoreHistory.slice(-200), { time: Date.now(), score }],
    }
  }),

  // Called when user confirms they took the break
  confirmBreak: (type, emoji) => set(s => ({
    pendingBreak: {
      type,
      emoji,
      scoreBeforeBreak: Math.round(s.focusScore),
      takenAt: Date.now(),
    },
    lastAlertTime: Date.now(),
  })),

  // Called to dismiss alert without taking break
  dismissAlert: () => set({ lastAlertTime: Date.now() }),

  addEvent: (msg, type) => set(s => ({
    events: [{ msg, type, time: Date.now() }, ...s.events].slice(0, 100),
    distractionCount: type === 'bad' ? s.distractionCount + 1 : s.distractionCount,
  })),
}))