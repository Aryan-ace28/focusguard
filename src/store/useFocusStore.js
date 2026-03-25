import { create } from 'zustand'

export const useFocusStore = create((set) => ({
  running: false,
  sessionStart: null,
  focusedSeconds: 0,
  distractionCount: 0,
  scoreHistory: [],
  focusScore: 100,
  events: [],

  eyeStatus: 'idle',  eyeLabel: '—',
  headStatus: 'idle', headLabel: '—',
  faceStatus: 'idle', faceLabel: '—',
  phoneStatus: 'idle',phoneLabel: '—',

  startSession: () => set({
    running: true,
    sessionStart: Date.now(),
    scoreHistory: [],
    events: [],
    distractionCount: 0,
    focusedSeconds: 0,
  }),
  stopSession: () => set({ running: false }),

  setEye:   (status, label) => set({ eyeStatus:   status, eyeLabel:   label }),
  setHead:  (status, label) => set({ headStatus:  status, headLabel:  label }),
  setFace:  (status, label) => set({ faceStatus:  status, faceLabel:  label }),
  setPhone: (status, label) => set({ phoneStatus: status, phoneLabel: label }),

  setFocusScore: (score) => set(s => ({
    focusScore: score,
    focusedSeconds: score >= 70 ? s.focusedSeconds + 1 : s.focusedSeconds,
    scoreHistory: [...s.scoreHistory.slice(-120), { time: Date.now(), score }],
  })),

  addEvent: (msg, type) => set(s => ({
    events: [{ msg, type, time: Date.now() }, ...s.events].slice(0, 50),
    distractionCount: type === 'bad' ? s.distractionCount + 1 : s.distractionCount,
  })),
}))