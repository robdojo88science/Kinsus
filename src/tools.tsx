import { useState, type ChangeEvent } from 'react'
import { Bell, Bookmark, Download, Upload } from 'lucide-react'
import { fresh, parseStudy, validProfile, type Study } from './study'
import { type Update } from './practice'
import { type Go } from './dashboard'
import { Heading } from './ui'

const tasks = [
  'Practice a 30-second introduction aloud.',
  'Prepare two genuine examples from past work.',
  'Review IC substrates, safety, and quality checks.',
  'Complete a timed mock interview.',
  'Practice asking for clarification in Mandarin.',
  'Confirm the interview time, documents, and location.',
]
export function StudyTools({ study, update, go }: { study: Study; update: Update; go: Go }) {
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState<Study>()
  const [reset, setReset] = useState(false)
  const exported = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(study, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url; link.download = 'kinsus-study-progress.json'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('Study progress exported. Keep the file private if it contains notes or personal answers.')
  }
  const imported = async (event: ChangeEvent<HTMLInputElement>, profile: boolean) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      if (file.size > 4_000_000) throw new Error('Choose a coach export smaller than 4 MB.')
      const raw = await file.text()
      if (profile) {
        const data: unknown = JSON.parse(raw)
        if (!validProfile(data)) throw new Error('Choose a valid personal answer pack.')
        update(prev => ({ ...prev, profile: { ...prev.profile, ...data } }))
        setStatus(`Imported ${Object.keys(data).length} private answer drafts.`)
      } else {
        setPending(parseStudy(raw)); setStatus('')
      }
    } catch (error) { setStatus(error instanceof Error ? error.message : 'The file could not be imported.') }
  }
  const notifications = async () => {
    try {
      if (!('Notification' in window)) { setStatus('System notifications are unavailable. In-app reminders are active at your chosen time.'); return }
      const result = await Notification.requestPermission()
      setStatus(result === 'granted' ? 'System notifications enabled while the coach is open.' : 'System notifications were declined. In-app reminders still work.')
    } catch { setStatus('System notifications are unavailable. In-app reminders still work.') }
  }
  return <>
    <Heading title="Study Tools" description="Manage your daily goals, private study material, and backups." />
    <div className="content-grid">
      <section className="card panel stack"><h2>Daily goal and reminder</h2><div className="answer-grid"><label className="field">Question ratings per day<input type="number" min="1" max="50" value={study.goal} onChange={e => { const value = Number(e.target.value); if (Number.isInteger(value) && value >= 1 && value <= 50) update(prev => ({ ...prev, goal: value })) }} /></label><label className="field">Reminder time<input type="time" value={study.reminder} onChange={e => update(prev => ({ ...prev, reminder: e.target.value, notified: '' }))} /></label></div>
        <p>Reminders run while the coach is open. Your device settings control system notifications.</p><div className="actions"><button className="button secondary" onClick={notifications}><Bell size={17} /> Enable system notifications</button>{study.reminder && <button className="text-button" onClick={() => update(prev => ({ ...prev, reminder: '' }))}>Clear reminder</button>}</div>
      </section>
      <section className="card panel stack"><h2>Study checklist</h2>{tasks.map(task => <label className="checklist" key={task}><input type="checkbox" checked={study.checklist.includes(task)} onChange={e => update(prev => ({ ...prev, checklist: e.target.checked ? [...prev.checklist, task] : prev.checklist.filter(item => item !== task) }))} />{task}</label>)}</section>
      <section className="card panel stack"><h2>Private answers and notes</h2><p>Save bookmarks, write notes, and edit your answers in the question bank. Import a personalized answer pack to use your own background in recommended drafts.</p><div className="actions"><button className="button secondary" onClick={() => go('questions', 'saved')}><Bookmark size={17} /> Open bookmarks ({study.bookmarks.length})</button><label className="button secondary file-button"><Upload size={17} /> Import answer pack<input type="file" accept=".json,application/json" onChange={e => void imported(e, true)} /></label></div>{Object.keys(study.profile).length > 0 && <button className="text-button" onClick={() => { if (window.confirm('Remove the imported private answer pack?')) { update(prev => ({ ...prev, profile: {} })); setStatus('Private answer pack removed.') } }}>Remove answer pack</button>}</section>
      <section className="card panel stack"><h2>Progress and backups</h2><p>Study data is stored in this browser. Export a backup to move your progress to another device.</p>
        <div className="actions"><button className="button secondary" onClick={exported}><Download size={17} /> Export progress</button><label className="button secondary file-button"><Upload size={17} /> Import progress<input type="file" accept=".json,application/json" onChange={e => void imported(e, false)} /></label></div>
        {pending && <div className="callout" role="alert"><p>Replace the study progress on this device with the backup?</p><div className="actions"><button className="button primary" onClick={() => { update(() => pending); setPending(undefined); setStatus('Study progress imported.') }}>Replace progress</button><button className="button secondary" onClick={() => setPending(undefined)}>Cancel import</button></div></div>}
        {reset ? <div className="callout" role="alert"><p>Delete all study progress and private material saved on this device?</p><div className="actions"><button className="button danger" onClick={() => { update(fresh); setPending(undefined); setReset(false); setStatus('Study progress reset.') }}>Confirm reset</button><button className="button secondary" onClick={() => setReset(false)}>Cancel reset</button></div></div> : <button className="text-button danger-text" onClick={() => setReset(true)}>Reset study progress</button>}
      </section>
    </div>
    {status && <p className="card panel status" role="status">{status}</p>}
  </>
}
