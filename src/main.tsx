import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, ChevronLeft, ChevronRight, Cpu, GraduationCap, LayoutDashboard, Layers, Languages, Menu, Mic, Moon, Settings, Speech, Sun, X } from 'lucide-react'
import { Dashboard } from './dashboard'
import { QuestionBank, Flashcards } from './practice'
import { Mock } from './mock'
import { Communication, Library, Mandarin } from './library'
import { StudyTools } from './tools'
import { day, key, loadStudy, rate, type Practice } from './study'
import './style.css'

const links = [
  ['dashboard', 'Overview', LayoutDashboard], ['questions', 'Question Bank', BookOpen], ['mock', 'Mock Interview', Mic], ['flashcards', 'Flashcards', Layers],
  ['technical', 'Technical Learning', GraduationCap], ['communication', 'Communication', Speech], ['mandarin', 'Basic Mandarin', Languages], ['tools', 'Study Tools', Settings],
] as const
const route = () => {
  const [page = '', filter = ''] = location.hash.slice(1).split('?')
  return { page: links.some(item => item[0] === page) ? page : 'dashboard', filter: new URLSearchParams(filter).get('filter') ?? '' }
}
function App() {
  const [current, setCurrent] = useState(route)
  const [study, setStudy] = useState(loadStudy)
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [notice, setNotice] = useState('')
  const [storageError, setStorageError] = useState(false)
  const go = (page: string, filter = '') => {
    location.hash = page + (filter ? `?${new URLSearchParams({ filter })}` : '')
    setMobile(false)
  }
  useEffect(() => {
    const change = () => { setCurrent(route()); window.scrollTo(0, 0); document.getElementById('content')?.focus({ preventScroll: true }) }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = study.theme
    queueMicrotask(() => {
      try { localStorage.setItem(key, JSON.stringify(study)); setStorageError(false) }
      catch { setStorageError(true) }
    })
  }, [study])
  useEffect(() => {
    if (!study.reminder) return
    const check = () => {
      const now = new Date()
      const today = day(now)
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      if (study.notified === today || currentTime < study.reminder || (study.activity[today] ?? 0) >= study.goal) return
      const text = 'It’s time to work toward your daily interview practice goal.'
      setNotice(text)
      if ('Notification' in window && Notification.permission === 'granted') {
        void navigator.serviceWorker?.getRegistration().then(registration => registration?.showNotification('Kinsus Interview Coach', { body: text })).catch(() => undefined)
      }
      setStudy(previous => ({ ...previous, notified: today }))
    }
    const id = window.setInterval(check, 15_000)
    return () => clearInterval(id)
  }, [study.reminder, study.notified, study.activity, study.goal])
  useEffect(() => {
    if (!mobile) return
    document.querySelector<HTMLElement>('.mobile-close')?.focus()
    const viewport = window.matchMedia?.('(max-width: 850px)')
    const resize = () => { if (!viewport?.matches) setMobile(false) }
    viewport?.addEventListener('change', resize)
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setMobile(false); document.getElementById('mobile-menu')?.focus() } }
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('keydown', close)
      viewport?.removeEventListener('change', resize)
    }
  }, [mobile])
  const onRate = (id: string, rating: Practice['rating']) => setStudy(prev => rate(prev, id, rating))
  const active = links.find(item => item[0] === current.page) ?? links[0]
  return <div className={`shell ${collapsed ? 'collapsed' : ''} ${mobile ? 'menu-open' : ''}`}>
    <a className="skip" href="#content" onClick={e => { e.preventDefault(); document.getElementById('content')?.focus() }}>Skip to content</a>
    {mobile && <button className="scrim" aria-label="Close navigation" onClick={() => { setMobile(false); document.getElementById('mobile-menu')?.focus() }} />}
    <aside className="sidebar" id="sidebar">
      <div className="brand"><a href="#dashboard" onClick={() => setMobile(false)}><span className="brand-icon"><Cpu size={24} /></span><span className="brand-text"><strong>Kinsus</strong><small>INTERVIEW COACH</small></span></a><button className="icon-button mobile-close" aria-label="Close menu" onClick={() => { setMobile(false); document.getElementById('mobile-menu')?.focus() }}><X size={20} /></button></div>
      <nav aria-label="Main navigation">{links.map(([page, label, Icon], index) => <div key={page}>{(index === 0 || index === 4 || index === 7) && <p className="nav-group">{index === 0 ? 'PRACTICE' : index === 4 ? 'LEARN' : 'PERSONAL'}</p>}<a className={current.page === page ? 'nav-link active' : 'nav-link'} href={`#${page}`} title={label} aria-label={label} aria-current={current.page === page ? 'page' : undefined} onClick={() => setMobile(false)}><Icon size={19} /><span>{label}</span></a></div>)}</nav>
      <div className="side-bottom"><div className="side-caption"><span className="side-dot" /> Progress stays on this device</div><button className="collapse-control" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}<span>Collapse sidebar</span></button></div>
    </aside>
    <div className="work-area" inert={mobile}>
      <header className="topbar"><div className="top-location"><button id="mobile-menu" className="icon-button menu-toggle" aria-label="Open navigation" aria-expanded={mobile} aria-controls="sidebar" onClick={() => setMobile(true)}><Menu size={23} /></button><span>Study workspace</span><ChevronRight size={15} /><strong>{active[1]}</strong></div><button className="icon-button theme-toggle" aria-label={study.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} title={study.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} onClick={() => setStudy(prev => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }))}>{study.theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</button></header>
      <main id="content" tabIndex={-1}>
        {storageError && <p className="card panel status" role="alert">Browser storage is unavailable. Export your progress before leaving.</p>}
        {notice && <div className="card panel status" role="status">{notice}<button className="icon-button" aria-label="Dismiss reminder" onClick={() => setNotice('')}><X size={18} /></button></div>}
        {current.page === 'dashboard' && <Dashboard study={study} go={go} />}
        {current.page === 'questions' && <QuestionBank key={current.filter} initial={current.filter} study={study} update={setStudy} onRate={onRate} />}
        {current.page === 'mock' && <Mock study={study} update={setStudy} onRate={onRate} />}
        {current.page === 'flashcards' && <Flashcards study={study} onRate={onRate} />}
        {current.page === 'technical' && <Library study={study} update={setStudy} />}
        {current.page === 'communication' && <Communication />}
        {current.page === 'mandarin' && <Mandarin />}
        {current.page === 'tools' && <StudyTools study={study} update={setStudy} go={go} />}
        <footer>Independent interview practice for manufacturing roles in Taiwan. Unaffiliated with Kinsus.</footer>
      </main>
    </div>
  </div>
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).catch(() => undefined)
}
