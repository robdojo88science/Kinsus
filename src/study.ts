import { questions, type Question } from './questions'

export type Practice = { count: number; rating: 1 | 2 | 3; due: number }
export type Session = { date: string; mode: string; count: number; confidence: number; duration: number; selfScore?: number }
export type PersonalAnswer = { answer: string; alternate: string }
export type Study = {
  version: 1; theme: 'light' | 'dark'; goal: number; reminder: string; notified: string;
  bookmarks: string[]; notes: Record<string, string>; answers: Record<string, string>;
  practice: Record<string, Practice>; activity: Record<string, number>;
  sessions: Session[]; checklist: string[]; lessons: string[]; profile: Record<string, PersonalAnswer>;
}
export const key = 'kinsus-coach-v1'
export const fresh = (): Study => ({
  version: 1, theme: 'light', goal: 5, reminder: '', notified: '', bookmarks: [], notes: {}, answers: {},
  practice: {}, activity: {}, sessions: [], checklist: [], lessons: [], profile: {},
})
export function day(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string')
const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
export const validProfile = (value: unknown): value is Study['profile'] => record(value) && Object.values(value).every(item => record(item) && typeof item.answer === 'string' && typeof item.alternate === 'string')
export function parseStudy(raw: string): Study {
  const value: unknown = JSON.parse(raw)
  if (!record(value) || value.version !== 1) throw new Error('Choose a valid version 1 coach export.')
  const merged = { ...fresh(), ...value }
  if (
    !['light', 'dark'].includes(String(merged.theme)) || !number(merged.goal) || merged.goal < 1 || merged.goal > 50 || !Number.isInteger(merged.goal)
    || typeof merged.reminder !== 'string' || (merged.reminder && !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(merged.reminder))
    || typeof merged.notified !== 'string' || !strings(merged.bookmarks) || !strings(merged.checklist) || !strings(merged.lessons)
    || !record(merged.notes) || !Object.values(merged.notes).every(item => typeof item === 'string')
    || !record(merged.answers) || !Object.values(merged.answers).every(item => typeof item === 'string')
    || !record(merged.practice) || !Object.values(merged.practice).every(item => record(item) && number(item.count) && [1, 2, 3].includes(Number(item.rating)) && typeof item.rating === 'number' && number(item.due))
    || !record(merged.activity) || !Object.values(merged.activity).every(number)
    || !Array.isArray(merged.sessions) || !merged.sessions.every(item => record(item) && typeof item.date === 'string' && Number.isFinite(Date.parse(item.date)) && typeof item.mode === 'string' && number(item.count) && number(item.confidence) && item.confidence <= 5 && number(item.duration) && (item.selfScore === undefined || number(item.selfScore) && item.selfScore <= 5))
    || !validProfile(merged.profile)
  ) throw new Error('This file has invalid study data.')
  return merged
}
export function loadStudy() {
  try {
    const raw = localStorage.getItem(key)
    return raw ? parseStudy(raw) : fresh()
  } catch {
    return fresh()
  }
}
export function rate(study: Study, id: string, rating: Practice['rating']): Study {
  const previous = study.practice[id]
  const count = (previous?.count ?? 0) + 1
  const interval = rating === 1 ? 10 / 1440 : rating === 2 ? 1 : Math.min(30, 3 * 2 ** Math.min(4, previous?.rating === 3 ? count - 1 : 0))
  const today = day()
  return {
    ...study, practice: { ...study.practice, [id]: { count, rating, due: Date.now() + interval * 86_400_000 } },
    activity: { ...study.activity, [today]: (study.activity[today] ?? 0) + 1 },
  }
}
export const readiness = (study: Study) => Math.round(questions.reduce((sum, q) => sum + (study.practice[q.id]?.rating ?? 0), 0) / (questions.length * 3) * 100)
export const personalize = (q: Question, study: Study): Question => {
  const item = Object.hasOwn(study.profile, q.id) ? study.profile[q.id] : undefined
  return item ? { ...q, answer: item.answer, alternate: item.alternate } : q
}
export function shuffle<T>(items: T[]) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export const dimensions = [
  ['Relevance', 'Did I answer the actual question in my first sentence?'],
  ['Clarity', 'Could a listener follow my sequence without extra context?'],
  ['Conciseness', 'Did I use one main point and one useful supporting detail?'],
  ['Technical accuracy', 'Did I verify terms and avoid unsupported process claims?'],
  ['Professionalism', 'Did I use respectful language and acknowledge procedures?'],
  ['Credibility', 'Did I present facts or examples I can genuinely support?'],
  ['Confidence', 'Could I deliver this steadily and acknowledge uncertainty?'],
  ['Employer alignment', 'Did I address safety, quality, teamwork, or reliability where relevant?'],
]
const tokens = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
export function assess(answer: string, q: Question) {
  const words = tokens(answer)
  const normalized = ` ${words.join(' ')} `
  const matches = q.keywords.filter(term => normalized.includes(` ${tokens(term).join(' ')} `) || (/[\u3400-\u9fff]/.test(term) && answer.includes(term)))
  return { words: words.length, matches, length: words.length < 12 ? 'Consider adding a specific example or next step.' : words.length > 100 ? 'Consider trimming repeated or secondary details.' : 'The response fits the practice range of 12–100 words.' }
}
export function speak(value: string, lang = 'en-US') {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return false
  const voices = speechSynthesis.getVoices()
  const voice = voices.find(item => item.lang.toLowerCase() === lang.toLowerCase()) ?? voices.find(item => item.lang.toLowerCase().startsWith(lang.split('-')[0]))
  if (lang === 'zh-TW' && voices.length && !voice) return false
  const utterance = new SpeechSynthesisUtterance(value)
  utterance.lang = lang
  if (voice) utterance.voice = voice
  speechSynthesis.cancel()
  speechSynthesis.speak(utterance)
  return true
}
