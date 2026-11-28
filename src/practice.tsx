import { useEffect, useMemo, useState } from 'react'
import { Bookmark, ChevronLeft, ChevronRight, Eye, Layers, Search, Shuffle } from 'lucide-react'
import { questions, type Question } from './questions'
import { personalize, shuffle, type Practice, type Study } from './study'
import { Audio, Category, Heading } from './ui'

export type Update = (fn: (study: Study) => Study) => void
export type Rate = (id: string, rating: Practice['rating']) => void
const ratings = [['Difficult', 1], ['Moderate', 2], ['Easy', 3]] as const
export function Rating({ onRate, current }: { onRate: (rating: Practice['rating']) => void; current?: number }) {
  return <div className="actions ratings" aria-label="Practice rating">{ratings.map(([label, rating]) => <button key={rating} className={`button secondary rating-${rating}`} aria-pressed={current === rating} onClick={() => onRate(rating)}>{label}</button>)}</div>
}
export function QuestionBank({ study, update, onRate, initial }: { study: Study; update: Update; onRate: Rate; initial: string }) {
  const [category, setCategory] = useState(initial === 'saved' ? '' : initial)
  const [saved, setSaved] = useState(initial === 'saved')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(15)
  const filtered = questions.filter(q => {
    const item = personalize(q, study)
    return (!category || q.category === category) && (!saved || study.bookmarks.includes(q.id)) &&
      `${q.prompt} ${q.category} ${q.keywords.join(' ')} ${item.answer} ${study.notes[q.id] ?? ''} ${study.answers[q.id] ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())
  })
  const filter = (fn: () => void) => { fn(); setLimit(15) }
  return <>
    <Heading title="Question Bank" description="Browse practice questions and build answers you can deliver naturally." />
    <div className="card filters">
      <label className="field search-field"><span>Search questions</span><span className="search-input"><Search size={18} /><input type="search" placeholder="Search by question, topic, or keyword" value={query} onChange={e => filter(() => setQuery(e.target.value))} /></span></label>
      <Category value={category} change={value => filter(() => setCategory(value))} />
      <button className="button secondary" aria-pressed={saved} onClick={() => filter(() => setSaved(!saved))}><Bookmark size={17} /> Bookmarked</button>
    </div>
    <p className="results" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'question' : 'questions'}</p>
    <div className="stack">{filtered.slice(0, limit).map(q => <QuestionCard key={q.id} q={personalize(q, study)} study={study} update={update} onRate={onRate} />)}</div>
    {!filtered.length && <div className="card panel">No questions match these filters.</div>}
    {filtered.length > limit && <button className="button secondary more" onClick={() => setLimit(limit + 15)}>Show more questions</button>}
  </>
}
function QuestionCard({ q, study, update, onRate }: { q: Question; study: Study; update: Update; onRate: Rate }) {
  const marked = study.bookmarks.includes(q.id)
  const edit = (field: 'notes' | 'answers', value: string) => update(prev => ({ ...prev, [field]: { ...prev[field], [q.id]: value } }))
  return <article className="card question">
    <div className="question-actions"><Audio value={q.prompt} /><button className="icon-button" aria-label={marked ? 'Remove bookmark' : 'Bookmark question'} aria-pressed={marked} onClick={() => update(prev => ({ ...prev, bookmarks: marked ? prev.bookmarks.filter(id => id !== q.id) : [...prev.bookmarks, q.id] }))}><Bookmark size={19} fill={marked ? 'currentColor' : 'none'} /></button></div>
    <details>
      <summary><span className="tags"><span>{q.category}</span><span>{q.difficulty}</span><span>{q.priority} priority</span></span><strong>{q.prompt}</strong></summary>
      <div className="answer-content">
        <h3>Recommended answer</h3><p>{q.answer}</p><h3>Alternative wording</h3><p>{q.alternate}</p>
        <div className="answer-grid"><div><h3>Why it works</h3><p>{q.why}</p><h3>What the interviewer wants to determine</h3><p>{q.intent}</p></div><div><h3>Possible follow-ups</h3><ul>{q.followUps.map(item => <li key={item}>{item}</li>)}</ul><h3>Common mistake</h3><p>{q.mistake}.</p></div></div>
        <p className="tags">{q.keywords.map(term => <span key={term}>{term}</span>)}</p>
        <div className="answer-grid"><label className="field">My answer<textarea value={study.answers[q.id] ?? ''} onChange={e => edit('answers', e.target.value)} /></label><label className="field">My notes<textarea value={study.notes[q.id] ?? ''} onChange={e => edit('notes', e.target.value)} /></label></div>
        <Rating current={study.practice[q.id]?.rating} onRate={rating => onRate(q.id, rating)} />
      </div>
    </details>
  </article>
}
export function Flashcards({ study, onRate }: { study: Study; onRate: Rate }) {
  const [category, setCategory] = useState('')
  const [clock, setClock] = useState(Date.now)
  const [review, setReview] = useState(() => Object.values(study.practice).some(card => card.due <= Date.now()))
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 15_000)
    return () => clearInterval(timer)
  }, [])
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [order, setOrder] = useState<string[]>([])
  const base = useMemo(() => questions.filter(q => !category || category === q.category), [category])
  const cards = (order.length ? order.map(id => base.find(q => q.id === id)).filter(q => q !== undefined) : base)
  const due = cards.filter(q => study.practice[q.id] && study.practice[q.id].due <= clock).sort((a, b) => study.practice[a.id].rating - study.practice[b.id].rating || study.practice[a.id].due - study.practice[b.id].due)
  const deck = review ? due : cards
  const position = deck.length ? index % deck.length : 0
  const q = deck[position] ? personalize(deck[position], study) : undefined
  const move = (offset: number) => { setRevealed(false); setIndex((position + offset + deck.length) % deck.length) }
  return <>
    <Heading title="Flashcards" description="Recall answers from memory and revisit difficult questions when they are due." />
    <div className="card filters"><Category value={category} change={value => { setCategory(value); setOrder([]); setIndex(0); setRevealed(false) }} />
      <button className="button secondary" aria-pressed={review} onClick={() => { setReview(!review); setRevealed(false); setIndex(0) }}><Layers size={17} /> Due for review ({due.length})</button>
      <button className="button secondary" disabled={cards.length < 2 || review} onClick={() => { setOrder(shuffle(cards.map(item => item.id))); setIndex(0); setRevealed(false) }}><Shuffle size={17} /> Shuffle</button>
    </div>
    {q ? <section className="card flash-panel"><div className="flash-toolbar"><span>{position + 1} of {deck.length}</span><Audio value={q.prompt} /></div>
      <button className="flash-face" onClick={() => setRevealed(!revealed)} aria-expanded={revealed}><span className="tags"><span>{q.category}</span></span><strong>{q.prompt}</strong>{revealed && <span className="flash-answer">{study.answers[q.id]?.trim() || q.answer}</span>}<span className="flash-hint"><Eye size={17} /> {revealed ? 'Hide answer' : 'Reveal answer'}</span></button>
      <div className="flash-toolbar flash-bottom"><button className="button secondary" onClick={() => move(-1)} disabled={deck.length < 2}><ChevronLeft size={16} /> Previous</button>{revealed && <Rating onRate={rating => { onRate(q.id, rating); if (!review) move(1); else setRevealed(false) }} />}<button className="button secondary" onClick={() => move(1)} disabled={deck.length < 2}>Next <ChevronRight size={16} /></button></div>
    </section> : <div className="card panel">You’re caught up. Difficult cards return after 10 minutes, moderate cards after one day, and easy cards after at least three days.</div>}
  </>
}
