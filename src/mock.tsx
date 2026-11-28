import { useEffect, useRef, useState } from 'react'
import { Clock3, Mic, Square } from 'lucide-react'
import { questions, type Question } from './questions'
import { assess, dimensions, personalize, shuffle, type Study } from './study'
import { Audio, Category, Heading, Progress } from './ui'
import { Rating, type Rate, type Update } from './practice'

type Recognition = {
  lang: string; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null; onend: (() => void) | null; start: () => void; abort: () => void
}
const browser = window as Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
const modes = {
  Beginner: [90, 'Foundational questions and 90 seconds per answer.'],
  Intermediate: [60, 'Foundational and intermediate questions with 60 seconds per answer.'],
  Advanced: [45, 'Advanced questions with 45 seconds per answer.'],
  Strict: [35, 'Mixed questions with 35 seconds per answer. Comparisons appear after the interview.'],
} as const
type Mode = keyof typeof modes
type Entry = { prompt: Question; answer: string; self: Record<string, number> }
type Run = { deck: Question[]; start: number; end: number; questionEnd: number }

const seconds = (end: number, now: number) => Math.max(0, Math.ceil((end - now) / 1000))
const time = (value: number) => `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
export function Mock({ study, update, onRate }: { study: Study; update: Update; onRate: Rate }) {
  const [category, setCategory] = useState('')
  const [mode, setMode] = useState<Mode>('Beginner')
  const [duration, setDuration] = useState(5)
  const [run, setRun] = useState<Run>()
  const [entries, setEntries] = useState<Entry[]>([])
  const [answer, setAnswer] = useState('')
  const [now, setNow] = useState(Date.now)
  const [finished, setFinished] = useState(false)
  const [confidence, setConfidence] = useState(3)
  const [saved, setSaved] = useState(false)
  const [voice, setVoice] = useState('')
  const [listening, setListening] = useState(false)
  const recording = useRef<Recognition | null>(null)
  const eligible = questions.filter(q => (!category || category === q.category) && (mode === 'Strict' || mode === 'Beginner' && q.difficulty === 'Beginner' || mode === 'Intermediate' && q.difficulty !== 'Advanced' || mode === 'Advanced' && q.difficulty === 'Advanced'))
  const current = run?.deck[entries.length]
  const last = entries.at(-1)
  const [comparison, setComparison] = useState(false)
  const stopped = run ? now >= run.end : false
  const summary = finished || !!run && (stopped || !current && !comparison)
  useEffect(() => {
    if (!run || summary) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [run, summary])
  useEffect(() => () => recording.current?.abort(), [])
  const stopSpeech = () => {
    const active = recording.current
    if (active) {
      active.onresult = null; active.onerror = null; active.onend = null
      recording.current = null
      active.abort()
    }
    setListening(false)
  }
  const capture = () => {
    if (!Speech) return
    if (listening) { stopSpeech(); return }
    try {
      const recognition = new Speech()
      recording.current = recognition
      recognition.lang = 'en-US'
      recognition.onresult = event => {
        const transcript = Array.from(event.results).map(result => result[0]?.transcript ?? '').join(' ').trim()
        if (transcript) setAnswer(previous => [previous.trim(), transcript].filter(Boolean).join(' '))
      }
      recognition.onerror = () => { setVoice('Transcription was unavailable. Check microphone access or type your answer.'); setListening(false) }
      recognition.onend = () => setListening(false)
      setVoice('')
      recognition.start()
      setListening(true)
    } catch { setVoice('Microphone access was unavailable. You can still type your answer.') }
  }
  const start = () => {
    const timestamp = Date.now()
    setRun({ deck: shuffle(eligible).map(q => personalize(q, study)), start: timestamp, end: timestamp + duration * 60_000, questionEnd: timestamp + modes[mode][0] * 1000 })
    setNow(timestamp); setEntries([]); setAnswer(''); setFinished(false); setConfidence(3); setSaved(false); setComparison(false); setVoice('')
  }
  const nextTimer = () => {
    const timestamp = Date.now()
    setNow(timestamp)
    setRun(previous => previous && ({ ...previous, questionEnd: Math.min(previous.end, timestamp + modes[mode][0] * 1000) }))
  }
  const submit = () => {
    if (!current || !run) return
    if (Date.now() >= run.end) { finish(); return }
    stopSpeech()
    setEntries(previous => [...previous, { prompt: current, answer: answer.trim(), self: {} }])
    setAnswer('')
    setVoice('')
    if (mode !== 'Strict') setComparison(true)
    else nextTimer()
  }
  const finish = () => { stopSpeech(); setNow(Date.now()); setFinished(true) }
  const selfEvaluate = (index: number, dimension: string, value: number) => setEntries(previous => previous.map((entry, i) => i === index ? { ...entry, self: { ...entry.self, [dimension]: value } } : entry))
  const save = () => {
    if (!run || saved) return
    stopSpeech()
    const scores = entries.flatMap(item => Object.values(item.self))
    const selfScore = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : undefined
    const session = { selfScore, date: new Date().toISOString(), mode, confidence, count: entries.filter(item => item.answer).length, duration: Math.round((Math.min(now, run.end) - run.start) / 1000) }
    update(prev => ({ ...prev, sessions: [session, ...prev.sessions].slice(0, 100) }))
    setSaved(true)
  }
  const expired = run ? now >= run.questionEnd : false
  useEffect(() => {
    if ((!expired && !summary) || !recording.current) return
    const active = recording.current
    active.onresult = null; active.onerror = null
    active.abort()
    recording.current = null
  }, [expired, summary])
  return <>
    <Heading title="Mock Interview" description="Rehearse realistic questions for a Taiwanese manufacturing role. This independent practice set is unofficial." />
    {!run ? <section className="card panel setup"><h2>Set up your interview</h2><div className="form-grid">
      <Category value={category} change={setCategory} />
      <label className="field">Interview mode<select value={mode} onChange={e => setMode(e.target.value as Mode)}>{Object.keys(modes).map(item => <option key={item}>{item}</option>)}</select></label>
      <label className="field">Duration (minutes)<input type="number" min="1" max="60" value={duration} onChange={e => setDuration(Number(e.target.value))} /></label>
    </div><p>{modes[mode][1]}</p><p className="muted">{eligible.length} eligible questions. The session closes when the timer expires or the deck ends.</p><button disabled={!eligible.length || !Number.isInteger(duration) || duration < 1 || duration > 60} className="button primary" onClick={start}><Mic size={18} /> Begin interview</button>
      {study.sessions.length > 0 && <details className="summary-entry"><summary>Performance history ({study.sessions.length})</summary><ul className="clean-list sessions">{study.sessions.map((item, index) => <li key={item.date + index}><div><strong>{item.mode}</strong><small>{new Date(item.date).toLocaleString()}</small></div><span>{item.count} answered · {time(item.duration)} · {item.confidence}/5 confidence{item.selfScore === undefined ? '' : ` · ${item.selfScore.toFixed(1)}/5 self-evaluation`}</span></li>)}</ul></details>}
    </section>
      : summary ? <section className="card panel stack"><h2>Session summary</h2><p>{entries.filter(item => item.answer).length} answered · {entries.filter(item => !item.answer).length} skipped · {mode}</p>
        {stopped && !finished && <p role="status">Time is up. Review your submitted responses below.</p>}
        {entries.map((entry, index) => <details className="summary-entry" key={entry.prompt.id}><summary>{entry.prompt.prompt}</summary><Assessment entry={entry} setSelf={(dimension, value) => selfEvaluate(index, dimension, value)} currentRating={study.practice[entry.prompt.id]?.rating} onRate={rating => onRate(entry.prompt.id, rating)} reference={study.answers[entry.prompt.id]} /></details>)}
        <label className="field confidence">Overall confidence ({confidence}/5)<input type="range" min="1" max="5" value={confidence} disabled={saved} onChange={e => setConfidence(Number(e.target.value))} /></label>
        <div className="actions"><button className="button primary" disabled={saved} onClick={save}>{saved ? 'Session saved' : 'Save session'}</button><button className="button secondary" onClick={() => { stopSpeech(); setRun(undefined) }}>New interview</button></div>
      </section> : <section className="card panel stack">
        <div className="mock-top"><span className="tags"><span>{mode}</span></span><span className="timer"><Clock3 size={18} /> Session {time(seconds(run.end, now))}</span></div>
        <Progress value={(now - run.start) / (run.end - run.start) * 100} label="Elapsed interview time" />
        {comparison && last ? <>
          <h2>{last.prompt.prompt}</h2><Assessment entry={last} setSelf={(dimension, value) => selfEvaluate(entries.length - 1, dimension, value)} currentRating={study.practice[last.prompt.id]?.rating} onRate={rating => onRate(last.prompt.id, rating)} reference={study.answers[last.prompt.id]} />
          <div className="actions"><button className="button primary" onClick={() => { setComparison(false); nextTimer() }}>{current ? 'Next question' : 'Review session'}</button><button className="button secondary" onClick={finish}>End interview</button></div>
        </> : current && <>
          <div className="mock-top"><span>Question {entries.length + 1}</span><span className={`timer ${expired ? 'expired' : ''}`}>{expired ? 'Answer time is up' : `Answer ${time(seconds(run.questionEnd, now))}`}</span></div>
          <div className="mock-top"><h2>{current.prompt}</h2><Audio value={current.prompt} /></div>
          <label className="field">Your answer<textarea rows={6} disabled={expired} value={answer} placeholder="Type your response or use your microphone." onChange={e => setAnswer(e.target.value)} /></label>
          {voice && <p role="status">{voice}</p>}
          {!Speech && <small>Dictation is unavailable in this browser. Written answers are supported.</small>}
          {Speech && <small>Dictation may use your browser provider’s speech service.</small>}
          <div className="actions"><button className="button primary" disabled={!answer.trim()} onClick={submit}>{expired ? 'Submit draft' : 'Submit answer'}</button><button className="button secondary" onClick={submit} disabled={!!answer.trim()}>Skip question</button>{Speech && <button className="button secondary" disabled={expired && !listening} onClick={capture}>{listening ? <Square size={16} /> : <Mic size={16} />}{listening ? 'Stop dictation' : 'Dictate'}</button>}<button className="text-button" onClick={finish}>End interview</button></div>
        </>}
      </section>}
  </>
}
function Assessment({ entry, setSelf, onRate, currentRating, reference }: { entry: Entry; setSelf: (dimension: string, value: number) => void; onRate: (rating: 1 | 2 | 3) => void; currentRating?: number; reference?: string }) {
  const info = assess(entry.answer, entry.prompt)
  const values = Object.values(entry.self)
  return <div className="assessment">
    <div className="answer-grid"><div><h3>Your response</h3><p>{entry.answer || 'Skipped'}</p></div><div><h3>Recommended answer</h3><p>{entry.prompt.answer}</p>{reference?.trim() && <><h3>Your saved answer</h3><p>{reference}</p></>}</div></div>
    <h3>Rule-based feedback</h3>
    <p>{entry.answer ? `${info.words} words. ${info.length} Keyword matches: ${info.matches.join(', ') || 'none'}.` : 'Submit a written or dictated response to see word count and keyword feedback.'}</p>
    <p className="muted">Use the comparison and rubric to judge meaning, factual accuracy, and delivery.</p>
    <details><summary>Self-evaluation rubric {values.length ? `· ${(values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)}/5 (${values.length}/8 rated)` : ''}</summary>
      <div className="answer-grid rubric">{dimensions.map(([name, cue]) => <label className="field" key={name}>{name}<small>{cue}</small><select value={entry.self[name] ?? ''} onChange={e => setSelf(name, Number(e.target.value))}><option value="" disabled>Choose a rating</option>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}{n === 1 ? ' · needs work' : n === 5 ? ' · strong' : ''}</option>)}</select></label>)}</div>
    </details>
    <h3>How difficult was this question?</h3><Rating current={currentRating} onRate={onRate} />
  </div>
}
