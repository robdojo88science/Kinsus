import { useState, type ReactNode } from 'react'
import { Volume2, Check, ChevronDown } from 'lucide-react'
import { categories } from './questions'
import { speak } from './study'

export function Heading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <header className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{children}</header>
}
export function Progress({ value, label }: { value: number; label: string }) {
  return <div className="progress" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.min(100, value)}%` }} /></div>
}
export function Category({ value, change }: { value: string; change: (value: string) => void }) {
  return <label className="field"><span>Category</span><span className="select-wrap"><select value={value} onChange={e => change(e.target.value)}><option value="">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={16} /></span></label>
}
export function Audio({ value, lang, label = 'Read question aloud' }: { value: string; lang?: string; label?: string }) {
  const [error, setError] = useState(false)
  return <span className="audio-control"><button type="button" className="icon-button" title={label} aria-label={label} onClick={() => setError(!speak(value, lang))}><Volume2 size={19} /></button>{error && <small role="status">Voice unavailable</small>}</span>
}
export function Done({ children }: { children: ReactNode }) {
  return <span className="done"><Check size={15} />{children}</span>
}
