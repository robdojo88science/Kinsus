import { useState } from 'react'
import { BookOpen, CircleHelp, Languages, Lightbulb } from 'lucide-react'
import { communication, lessons, mandarin } from './learning'
import { type Study } from './study'
import { Audio, Done, Heading, Progress } from './ui'
import { type Update } from './practice'

export function Library({ study, update }: { study: Study; update: Update }) {
  const [active, setActive] = useState(0)
  const [choices, setChoices] = useState<Record<string, string>>({})
  const lesson = lessons[active]
  const completed = study.lessons.includes(lesson.title)
  const choice = choices[lesson.title]
  return <>
    <Heading title="Technical Learning" description="Learn manufacturing fundamentals and connect them to practical operator decisions." />
    <div className="learning-grid">
      <aside className="card panel lesson-list"><h2>Lessons</h2><p>{study.lessons.length} of {lessons.length} completed</p><Progress value={study.lessons.length / lessons.length * 100} label="Lessons completed" />
        <nav aria-label="Technical lessons">{lessons.map((item, i) => <button key={item.title} aria-current={active === i ? 'step' : undefined} onClick={() => setActive(i)}>{item.title}{study.lessons.includes(item.title) && <Done>Done</Done>}</button>)}</nav>
      </aside>
      <article className="card panel stack lesson">
        <div className="panel-title"><div className="stat-icon blue"><BookOpen size={20} /></div><h2>{lesson.title}</h2></div>
        <p>{lesson.concept}</p>
        <ol className="flow" aria-label="Concept diagram">{lesson.flow.map(item => <li key={item}>{item}</li>)}</ol>
        <section className="callout"><h3><Lightbulb size={18} /> On the production floor</h3><p>{lesson.practice}</p></section>
        <section className="quiz"><h3><CircleHelp size={18} /> Quick check</h3><p>{lesson.question}</p><div className="actions">{lesson.choices.map(item => <button key={item} className="button secondary" aria-pressed={choice === item} onClick={() => {
          setChoices(prev => ({ ...prev, [lesson.title]: item }))
          if (item === lesson.correct) update(prev => prev.lessons.includes(lesson.title) ? prev : ({ ...prev, lessons: [...prev.lessons, lesson.title] }))
        }}>{item}</button>)}</div>{choice && <p role="status">{choice === lesson.correct ? 'Correct. Lesson completed.' : 'Try again after reviewing the concept above.'}</p>}</section>
        <div className="actions"><button className="button secondary" onClick={() => setActive(active - 1)} disabled={active === 0}>Previous lesson</button><button className="button primary" onClick={() => setActive(active + 1)} disabled={active === lessons.length - 1}>Next lesson</button>{completed && <Done>Completed</Done>}</div>
      </article>
    </div>
  </>
}
export function Communication() {
  return <>
    <Heading title="Communication Skills" description="Give clear, credible answers and build trust with an interviewer." />
    <div className="content-grid">{communication.map(([title, body, example]) => <article key={title} className="card panel stack"><h2>{title}</h2><p>{body}</p><div className="callout">{example}</div></article>)}</div>
  </>
}
export function Mandarin() {
  const [group, setGroup] = useState('')
  return <>
    <Heading title="Basic Mandarin" description="Practice Traditional Chinese phrases for an interview and the production floor." />
    <div className="card filters"><div className="stat-icon violet"><Languages size={20} /></div><label className="field">Vocabulary topic<select value={group} onChange={e => setGroup(e.target.value)}><option value="">All topics</option>{[...new Set(mandarin.map(item => item[0]))].map(item => <option key={item}>{item}</option>)}</select></label><p>Audio uses an available Mandarin voice on your device.</p></div>
    <div className="phrase-grid">{mandarin.filter(item => !group || item[0] === group).map(([topic, text, pinyin, english]) => <article key={text} className="card panel phrase"><div><div className="tags"><span>{topic}</span></div><h2 lang="zh-TW">{text}</h2><p>{pinyin}</p><p>{english}</p></div><Audio value={text} lang="zh-TW" label={`Pronounce ${english}`} /></article>)}</div>
  </>
}
