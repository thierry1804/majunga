/** Brouillon des textes : annulation et liste des changements. `npm test`. */
import { build } from 'esbuild'

const out = await build({ stdin: { contents: "export * from './src/content/draft'; export { history, commit, undo, redo } from './src/layout/layout'", resolveDir: '.', loader: 'ts' }, bundle: true, format: 'esm', write: false, logLevel: 'warning' })
const c = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
let fail = 0
const eq = (l, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); fail += ok ? 0 : 1; console.log(ok ? 'PASS' : 'FAIL', l, ok ? '' : JSON.stringify(a)) }

const content = { fr: { 'hero.title': 'A', 'hero.city': 'C' }, en: { 'hero.title': 'B' }, '*': { 'photo.hero': 'a.webp' } }
eq('valeurs d\'un champ dans toutes les langues', c.valuesOf(content, 'hero.title'), { fr: 'A', en: 'B' })
eq('champ remplacé dans toutes les langues', c.withValues(content, 'hero.title', { fr: 'Z' }), { fr: { 'hero.city': 'C', 'hero.title': 'Z' }, '*': { 'photo.hero': 'a.webp' } })

const start = c.history({ sections: 1, texts: {} })
const first = c.recordText(start, 'hero.title', { fr: 'A', en: 'B' }, { fr: 'A2', en: 'B' })
eq('un enregistrement fait une étape', [first.past.length, first.present.texts['hero.title'].fr, first.past[0].texts['hero.title'].fr], [1, 'A2', 'A'])
const back = c.undo(first)
eq('annuler réécrit la seule langue changée', c.textWrites(first.present.texts, back.present.texts), [{ key: 'hero.title', changes: { fr: 'A' } }])
eq('rétablir la remet', c.textWrites(back.present.texts, c.redo(back).present.texts), [{ key: 'hero.title', changes: { fr: 'A2' } }])

// Deux champs : annuler le second ne touche pas au premier
const second = c.recordText(first, 'photo.hero', {}, { '*': 'b.webp' })
eq('annuler une première photo : retour à l\'origine', c.textWrites(second.present.texts, c.undo(second).present.texts), [{ key: 'photo.hero', changes: { '*': null } }])
eq('les étapes d\'avant connaissent le nouveau champ', second.past.map((s) => s.texts['photo.hero']), [{}, {}])
const moved = c.commit(first, { ...first.present, sections: 2 })
eq('annuler un déplacement ne réécrit aucun texte', c.textWrites(moved.present.texts, c.undo(moved).present.texts), [])
eq('enregistrer sans rien changer : pas d\'étape', c.recordText(first, 'hero.city', { fr: 'C' }, { fr: 'C' }) === first, true)

// Reprendre une version : tout en une seule étape
const restored = c.recordTexts(first, [{ key: 'hero.title', before: { fr: 'A2', en: 'B' }, after: { fr: 'V' } }, { key: 'hero.city', before: { fr: 'C' }, after: {} }], { sections: 9 })
eq('une seule étape pour toute une version', [restored.past.length, restored.present.sections, c.undo(restored).present.sections], [2, 9, 1])
eq('et annuler la défait entièrement', c.textWrites(restored.present.texts, c.undo(restored).present.texts), [{ key: 'hero.title', changes: { fr: 'A2', en: 'B' } }, { key: 'hero.city', changes: { fr: 'C' } }])

eq('changements à publier', c.changedTexts({ fr: { 'hero.title': 'A' }, '*': { 'photo.hero': 'a.webp' } }, { fr: { 'hero.title': 'Z', 'hero.city': 'N' }, en: { 'hero.title': 'E' } }), [
  { key: 'hero.city', locales: ['fr'] },
  { key: 'hero.title', locales: ['fr', 'en'] },
  { key: 'photo.hero', locales: ['*'] },
])
eq('rien à publier', c.changedTexts(content, JSON.parse(JSON.stringify(content))), [])
process.exit(fail ? 1 : 0)
