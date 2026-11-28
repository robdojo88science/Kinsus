import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { JSDOM, VirtualConsole } from 'jsdom'
import { categories, questions } from '../src/questions.ts'
import { lessons, mandarin } from '../src/learning.ts'

assert.equal(categories.length, 23)
assert.ok(questions.length >= 150)
assert.equal(new Set(questions.map(q => q.id)).size, questions.length)
for (const q of questions) {
  for (const field of ['prompt', 'answer', 'alternate', 'why', 'intent', 'mistake', 'difficulty', 'priority']) assert.ok(q[field]?.trim(), q.id + ' ' + field)
  assert.ok(q.keywords.length && q.followUps.length >= 2, q.id)
}
assert.equal(lessons.length, 18)
for (const lesson of lessons) assert.ok(lesson.choices.includes(lesson.correct))
assert.equal(new Set(mandarin.map(phrase => phrase[0])).size, 8)

const html = await readFile('dist/index.html', 'utf8')
const fileRefs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(match => match[1])
const assets = fileRefs.map(file => 'dist/' + file.replace(/^(\.\/|\/[^/]+\/)/, ''))
await Promise.all(assets.map(file => access(file)))
const worker = await readFile('dist/sw.js', 'utf8')
const listeners = {}
const cacheEntries = new Map()
const workerScope = 'https://example.test/Kinsus/'
const appCache = {
  addAll: files => Promise.all(files.map(async file => cacheEntries.set(new URL(file, workerScope).href, await readFile('dist/' + file)))),
  match: path => Promise.resolve(cacheEntries.get(new URL(typeof path === 'string' ? path : path.url, workerScope).href)),
}
runInNewContext(worker, {
  self: { registration: { scope: workerScope }, addEventListener: (name, fn) => { listeners[name] = fn }, clients: { claim: () => Promise.resolve() } },
  fetch: () => Promise.reject(new Error('Simulated offline')),
  caches: { open: () => Promise.resolve(appCache), keys: () => Promise.resolve([]) },
})
let waiting
listeners.install({ waitUntil: promise => { waiting = promise } })
await waiting
for (const ref of fileRefs) assert.ok(cacheEntries.has(new URL(ref, workerScope).href), ref)
const manifest = JSON.parse(await readFile('dist/manifest.webmanifest', 'utf8'))
for (const icon of manifest.icons) assert.ok(cacheEntries.has(new URL(icon.src, workerScope).href), icon.src)
for (const [path, mode] of [['', 'navigate'], ['manifest.webmanifest', 'cors']]) {
  listeners.fetch({ request: { method: 'GET', mode, url: workerScope + path }, respondWith: promise => { waiting = promise } })
  assert.ok((await waiting).length, path)
}
console.log('Content counts, production assets, and service worker offline routing passed.')

const bundle = await readFile(assets.find(file => file.endsWith('.js')), 'utf8')
const problems = []
const virtualConsole = new VirtualConsole()
virtualConsole.on('jsdomError', error => problems.push(error.message))
virtualConsole.on('error', message => problems.push(String(message)))
let lastBackup, lastSpoken, lastRegistered
const createApp = (backup, hash = '') => {
  const dom = new JSDOM(html, { url: workerScope + hash, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole })
  const { window } = dom
  Object.defineProperty(window.navigator, 'serviceWorker', { value: { register: url => { lastRegistered = url.href; return Promise.resolve() } } })
  window.scrollTo = () => undefined
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
  window.speechSynthesis = { getVoices: () => [{ lang: 'zh-TW' }], cancel: () => undefined, speak: utterance => { lastSpoken = utterance } }
  window.URL.createObjectURL = blob => { lastBackup = blob; return 'blob:about:blank' }
  window.URL.revokeObjectURL = () => undefined
  window.HTMLAnchorElement.prototype.click = () => undefined
  if (backup) window.localStorage.setItem('kinsus-coach-v1', backup)
  window.eval(bundle)
  return dom
}
const tick = () => new Promise(resolve => setTimeout(resolve, 30))
const text = node => node.textContent.replace(/\s+/g, ' ').trim()
const ui = dom => {
  const { window } = dom
  const { document } = window
  const get = (selector, label) => {
    const found = [...document.querySelectorAll(selector)].find(node => (node.getAttribute('aria-label') ?? text(node)) === label)
    assert.ok(found, 'Missing ' + label)
    return found
  }
  const click = async (label, selector = 'button') => {
    get(selector, label).dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }))
    await tick()
  }
  const change = async (node, value) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node), 'value').set.call(node, value)
    node.dispatchEvent(new window.Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
    await tick()
  }
  const file = async (index, data) => {
    const input = document.querySelectorAll('input[type=file]')[index]
    Object.defineProperty(input, 'files', { value: [{ size: data.length, text: () => Promise.resolve(data) }], configurable: true })
    input.dispatchEvent(new window.Event('change', { bubbles: true }))
    await tick()
  }
  const go = async (hash, heading) => {
    window.location.hash = hash
    await tick()
    assert.equal(text(document.querySelector('h1')), heading)
  }
  const data = () => JSON.parse(window.localStorage.getItem('kinsus-coach-v1'))
  const open = node => { node.open = true }
  return { document, get, click, change, file, go, data, open }
}

let dom = createApp()
try {
  await tick()
  const { document, click, change, file, go, data, open } = ui(dom)
  assert.equal(text(document.querySelector('h1')), 'Interview Overview')
  assert.equal(lastRegistered, workerScope + 'sw.js')
  await click('Switch to dark mode')
  assert.equal(document.documentElement.dataset.theme, 'dark')
  await click('Collapse sidebar')
  assert.ok(document.querySelector('.shell.collapsed'))
  await click('Expand sidebar')
  await click('Open navigation')
  assert.ok(document.querySelector('.shell.menu-open'))
  await click('Close menu')
  assert.ok(!document.querySelector('.shell.menu-open'))
  await click('Browse questions')
  assert.equal(text(document.querySelector('.results')), '161 questions')
  await change(document.querySelector('input[type=search]'), 'Tell me about yourself.')
  assert.equal(text(document.querySelector('.results')), '1 question')
  await change(document.querySelector('select'), 'Workplace safety')
  assert.equal(text(document.querySelector('.results')), '0 questions')
  await change(document.querySelector('select'), 'Personal introduction')
  await click('Bookmark question')
  await click('Bookmarked')
  assert.equal(text(document.querySelector('.results')), '1 question')
  open(document.querySelector('.question details'))
  await change(document.querySelectorAll('textarea')[0], 'My private example.')
  await change(document.querySelectorAll('textarea')[1], 'Practice at a steady pace.')
  await click('Easy')
  assert.equal(data().notes['personal-introduction-1'], 'Practice at a steady pace.')
  assert.equal(data().answers['personal-introduction-1'], 'My private example.')
  assert.equal(data().practice['personal-introduction-1'].rating, 3)
  await go('flashcards', 'Flashcards')
  await change(document.querySelector('select'), 'Personal introduction')
  await click('Shuffle')
  await click('Next')
  await click('Previous')
  document.querySelector('.flash-face').click()
  await tick()
  assert.ok(document.querySelector('.flash-answer'))
  await click('Difficult')
  assert.ok(Object.values(data().practice).some(card => card.rating === 1 && card.due > Date.now()))
  await go('technical', 'Technical Learning')
  await click('In the solder mask')
  assert.match(text(document.querySelector('[role=status]')), /Try again/)
  await click('On the semiconductor die')
  assert.ok(data().lessons.includes('Integrated circuits'))
  await click('Next lesson')
  assert.equal(text(document.querySelector('.lesson h2')), 'Semiconductor manufacturing')
  await go('communication', 'Communication Skills')
  assert.equal(document.querySelectorAll('article').length, 8)
  await go('mandarin', 'Basic Mandarin')
  await change(document.querySelector('select'), 'Safety')
  assert.equal(document.querySelectorAll('article').length, 4)
  await click('Pronounce Be careful')
  assert.equal(lastSpoken.text, '小心')
  await go('mock', 'Mock Interview')
  await change(document.querySelectorAll('select')[1], 'Strict')
  await change(document.querySelector('input[type=number]'), 1)
  await click('Begin interview')
  assert.match(text(document.querySelector('main')), /Session 1:00|Session 0:59/)
  await click('Read question aloud')
  assert.ok(lastSpoken.text)
  await change(document.querySelector('textarea'), 'I would check the current procedure and report the exact observation to my lead.')
  await click('Submit answer')
  assert.equal(document.querySelectorAll('.assessment').length, 0)
  await click('End interview')
  assert.ok(document.querySelector('.assessment'))
  await change(document.querySelector('.rubric select'), '4')
  await click('Save session')
  assert.equal(data().sessions[0].count, 1)
  assert.equal(data().sessions[0].selfScore, 4)
  await click('New interview')
  for (const mode of ['Intermediate', 'Advanced']) {
    await change(document.querySelectorAll('select')[1], mode)
    await click('Begin interview')
    assert.match(text(document.querySelector('main')), mode === 'Intermediate' ? /Answer 1:00/ : /Answer 0:45/)
    await click('End interview')
    await click('New interview')
  }
  await change(document.querySelectorAll('select')[1], 'Beginner')
  await click('Begin interview')
  await click('Skip question')
  assert.ok(document.querySelector('.assessment'))
  await click('Next question')
  assert.equal(document.querySelectorAll('.assessment').length, 0)
  await go('tools', 'Study Tools')
  document.querySelector('input[type=checkbox]').click()
  await tick()
  assert.equal(data().checklist.length, 1)
  await change(document.querySelector('input[type=number]'), 8)
  assert.equal(data().goal, 8)
  const profile = { 'personal-introduction-1': { answer: 'A private recommended answer.', alternate: 'A private alternative.' } }
  await file(0, JSON.stringify(profile))
  assert.equal(data().profile['personal-introduction-1'].answer, profile['personal-introduction-1'].answer)
  await click('Export progress')
  assert.ok(lastBackup.size)
  const backup = dom.window.localStorage.getItem('kinsus-coach-v1')
  await click('Reset study progress')
  await click('Cancel reset')
  assert.equal(data().bookmarks.length, 1)
  await click('Reset study progress')
  await click('Confirm reset')
  assert.equal(data().bookmarks.length, 0)
  await file(1, '{"version":1,"goal":0}')
  assert.match(text(document.querySelector('[role=status]')), /invalid study data/)
  await file(1, backup)
  await click('Replace progress')
  assert.equal(data().goal, 8)
  await go('questions?filter=saved', 'Question Bank')
  assert.equal(text(document.querySelector('.results')), '1 question')
  assert.match(text(document.querySelector('.question')), /A private recommended answer/)
  dom.window.close()
  dom = createApp(backup, '#questions?filter=saved')
  await tick()
  assert.equal(dom.window.document.documentElement.dataset.theme, 'dark')
  assert.match(text(dom.window.document.querySelector('.question')), /Practice at a steady pace/)
  const dueBackup = JSON.parse(backup)
  dueBackup.practice['personal-introduction-1'].due = 0
  dom.window.close()
  dom = createApp(JSON.stringify(dueBackup), '#flashcards')
  await tick()
  assert.match(text(dom.window.document.querySelector('.flash-face')), /Tell me about yourself/)
  assert.match(text(dom.window.document.querySelector('.flash-toolbar')), /1 of 1/)
  assert.deepEqual(problems, [])
  console.log('Built UI navigation, search, bookmarks, notes, flashcards, lessons, Mandarin, mock modes, rubric, backups, and persistence passed in JSDOM.')
} finally {
  dom.window.close()
}
