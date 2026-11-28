import { BookOpen, Bookmark, CircleCheck, Clock3, Factory, Layers, Mic, Target, TrendingUp } from 'lucide-react'
import { categories, questions } from './questions'
import { day, readiness, type Study } from './study'
import { Heading, Progress } from './ui'

export type Go = (page: string, filter?: string) => void
const week = () => Array.from({ length: 7 }, (_, index) => {
  const date = new Date()
  date.setDate(date.getDate() - 6 + index)
  return date
})
export function Dashboard({ study, go }: { study: Study; go: Go }) {
  const score = readiness(study)
  const mastered = questions.filter(q => study.practice[q.id]?.rating === 3).length
  const improving = questions.filter(q => [1, 2].includes(study.practice[q.id]?.rating)).length
  const today = study.activity[day()] ?? 0
  const dates = week()
  const peak = Math.max(4, ...dates.map(date => study.activity[day(date)] ?? 0))
  const shortCategories = ['Personal introduction', 'Company knowledge', 'Semiconductor fundamentals', 'Workplace safety']
  return <>
    <Heading title="Interview Overview" description="Build your confidence, one practice session at a time.">
      <button className="button secondary date-button" onClick={() => go('tools')}><Target size={16} /> Daily goal settings</button>
    </Heading>
    <section className="hero">
      <div className="hero-art" aria-hidden="true"><div className="grid-art" /><div className="chip-orbit orbit-one" /><div className="chip-orbit orbit-two" /><div className="chip-orbit orbit-three" /><div className="chip-base"><div className="chip-board"><div className="chip-core"><Factory /></div></div></div><i className="spark one" /><i className="spark two" /><i className="spark three" /></div>
      <div className="hero-text"><h2>Ready for your<br />next shift?</h2><p>Practice for a manufacturing interview in Taiwan. Build sharper answers and get comfortable explaining what you know.</p>
        <div className="actions"><button className="button hero-primary" onClick={() => go('mock')}><Mic size={18} /> Start mock interview</button><button className="button hero-secondary" onClick={() => go('questions')}><BookOpen size={18} /> Browse questions</button></div>
      </div>
    </section>
    <div className="stats">
      {[
        [Target, 'Interview readiness', `${score}%`, 'Based on your practice ratings', 'blue'],
        [BookOpen, 'Total questions', questions.length, `${categories.length} interview categories`, 'violet'],
        [CircleCheck, 'Mastered', mastered, 'Rated easy in practice', 'green'],
        [TrendingUp, 'Needs improvement', improving, 'Rated moderate or difficult', 'orange'],
      ].map(([Icon, label, value, hint, color]) => {
        const Glyph = Icon as typeof Target
        return <article className="card stat" key={String(label)}><div className={`stat-icon ${color}`}><Glyph size={20} /></div><p>{String(label)}</p><strong>{String(value)}</strong><small>{String(hint)}</small></article>
      })}
    </div>
    <div className="dashboard-grid">
      <section className="card panel">
        <div className="panel-title"><div className="stat-icon blue"><TrendingUp size={20} /></div><div><h2>Practice activity</h2><p>Questions rated over the last 7 days</p></div></div>
        <div className="chart" aria-label="Daily question ratings">{dates.map(date => {
          const count = study.activity[day(date)] ?? 0
          return <div className="chart-day" key={day(date)}><div className="bar-slot"><span title={`${count} ratings`} aria-label={`${date.toLocaleDateString(undefined, { weekday: 'long' })}: ${count} ratings`} style={{ height: count ? `${count / peak * 93}%` : '4px' }} className={day(date) === day() ? 'bar current' : 'bar'} /></div><small>{date.toLocaleDateString(undefined, { weekday: 'short' })}</small></div>
        })}</div>
      </section>
      <section className="card panel">
        <div className="panel-title"><div className="stat-icon violet"><Target size={20} /></div><div><h2>Daily study goal</h2><p>Make time for a little practice today</p></div></div>
        <div className="goal-number"><strong>{today}</strong><span> / {study.goal} questions</span></div>
        <Progress value={Math.min(100, today / study.goal * 100)} label="Daily study goal" />
        <p className="goal-message">{today >= study.goal ? 'Goal reached for today.' : `${study.goal - today} more ratings to hit your daily goal.`}</p><button className="button secondary" onClick={() => go('flashcards')}><Layers size={17} /> Review flashcards</button>
      </section>
      <section className="card panel">
        <div className="panel-title"><div className="stat-icon green"><BookOpen size={20} /></div><div><h2>Category progress</h2><p>Mastery by interview topic</p></div></div>
        <details className="category-progress"><summary>Show all categories</summary>{categories.filter(item => !shortCategories.includes(item)).map(category => <CategoryLine key={category} category={category} study={study} go={go} />)}</details>
        {shortCategories.map(category => <CategoryLine key={category} category={category} study={study} go={go} />)}
      </section>
      <section className="card panel">
        <div className="panel-title"><div className="stat-icon orange"><Clock3 size={20} /></div><div><h2>Recent sessions</h2><p>Your mock interview history</p></div></div>
        {study.sessions.length ? <ul className="clean-list sessions">{study.sessions.slice(0, 4).map((item, i) => <li key={`${item.date}-${i}`}><div><strong>{item.mode}</strong><small>{new Date(item.date).toLocaleString()}</small></div><span>{item.count} answered · {item.confidence}/5</span></li>)}</ul> : <p className="empty-mini">Your completed mock interviews will appear here.</p>}
        <button className="button secondary" onClick={() => go('questions', 'saved')}><Bookmark size={17} /> Saved questions</button>
      </section>
    </div>
  </>
}
function CategoryLine({ category, study, go }: { category: string; study: Study; go: Go }) {
  const group = questions.filter(q => q.category === category)
  const total = group.filter(q => study.practice[q.id]?.rating === 3).length
  return <div className="category-line"><div><button className="text-button" onClick={() => go('questions', category)}>{category}</button><small>{total}/{group.length}</small></div><Progress value={total / group.length * 100} label={category} /></div>
}
