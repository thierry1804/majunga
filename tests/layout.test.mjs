/** Mise en page de l'accueil : `npm test`. */
import { build } from 'esbuild'

const out = await build({ entryPoints: ['src/layout/layout.ts'], bundle: true, format: 'esm', write: false, logLevel: 'warning' })
const c = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
let fail = 0
const eq = (l, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); fail += ok ? 0 : 1; console.log(ok ? 'PASS' : 'FAIL', l, ok ? '' : JSON.stringify(a)) }
const ids = (s) => s.map((x) => x.id)
const DEF = ['hero', 'trust', 'about', 'tours', 'shuttle', 'booking']
const make = (order, hidden = []) => order.map((id) => ({ id, hidden: hidden.includes(id) }))

eq('page d\'origine', ids(c.DEFAULT_SECTIONS), DEF)
eq('ordre publié repris', c.parseLayout({ format: 1, sections: make(['hero', 'tours', 'trust', 'about', 'shuttle', 'booking'], ['trust']) }), make(['hero', 'tours', 'trust', 'about', 'shuttle', 'booking'], ['trust']))
eq('réponse vide ou inattendue : page d\'origine', [c.parseLayout({}), c.parseLayout('<html>'), c.parseLayout({ format: 2, sections: make(['booking']) })].map(ids), [DEF, DEF, DEF])
eq('section inconnue ignorée, manquante remise à sa place', ids(c.parseLayout({ format: 1, sections: make(['tours', 'intrus', 'hero', 'booking', 'tours']) })), ['tours', 'shuttle', 'hero', 'trust', 'about', 'booking'])
eq('la réservation n\'est jamais masquée', c.parseLayout({ format: 1, sections: make(DEF, ['booking']) }).at(-1).hidden, false)

eq('déplacer', ids(c.move(c.DEFAULT_SECTIONS, 3, 1)), ['hero', 'tours', 'trust', 'about', 'shuttle', 'booking'])
eq('déplacer hors limites : rien', [ids(c.move(c.DEFAULT_SECTIONS, 0, -1)), ids(c.move(c.DEFAULT_SECTIONS, 5, 6))], [DEF, DEF])
eq('masquer puis montrer', [c.toggle(c.DEFAULT_SECTIONS, 'tours')[3].hidden, c.toggle(c.toggle(c.DEFAULT_SECTIONS, 'tours'), 'tours')[3].hidden, c.toggle(c.DEFAULT_SECTIONS, 'booking')[5].hidden], [true, false, false])

const tones = (s) => c.withDividers(s).filter((x) => x.divider).map((x) => `${x.divider}>${x.id}`)
eq('vagues de la page d\'origine inchangées', tones(c.DEFAULT_SECTIONS), ['hero-to-sand>trust', 'sand-to-white>tours', 'sand-to-sand-light>shuttle', 'sand-light-to-white>booking'])
eq('vagues : seulement entre couleurs qui s\'accordent', tones(make(['hero', 'shuttle', 'tours', 'trust', 'about', 'booking'])), ['sand-light-to-white>tours', 'white-to-sand>trust', 'sand-to-white>booking'])
eq('section masquée non rendue', ids(c.withDividers(make(DEF, ['trust']))), ['hero', 'about', 'tours', 'shuttle', 'booking'])
eq('accueil en premier', [c.heroFirst(c.DEFAULT_SECTIONS), c.heroFirst(make(DEF, ['hero'])), c.heroFirst(c.move(c.DEFAULT_SECTIONS, 0, 2))], [true, false, false])

let h = c.history('a')
h = c.commit(c.commit(h, 'b'), 'c')
eq('annuler puis rétablir', [c.undo(h).present, c.undo(c.undo(h)).present, c.redo(c.undo(h)).present, c.undo(c.undo(c.undo(h))).present], ['b', 'a', 'c', 'a'])
eq('un nouveau geste oublie la suite', c.redo(c.commit(c.undo(h), 'd')).present, 'd')

// Enregistrement : un seul envoi à la fois, le dernier état gagne, la révision suit
const sent = []
let release
const saver = c.createSaver(3, (value, revision) => { sent.push([value, revision]); return new Promise((r) => { release = () => r(revision + 1) }) })
const first = saver.push('x'); saver.push('y'); const last = saver.push('z')
eq('un seul envoi en cours', sent, [['x', 3]])
release(); await new Promise((r) => setTimeout(r)); release(); await Promise.all([first, last])
eq('puis seulement le dernier état', [sent, saver.revision()], [[['x', 3], ['z', 4]], 5])
const broken = c.createSaver(1, () => Promise.reject(new Error('409')))
eq('un échec remonte et la révision ne bouge pas', [await broken.push('x').catch((e) => e.message), broken.revision()], ['409', 1])

const { readFileSync, existsSync } = await import('node:fs')
const php = '../majunga-bo/src/Content/LayoutRules.php'
if (existsSync(php)) {
  const server = [...readFileSync(php, 'utf8').match(/SECTIONS = \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1])
  eq('mêmes sections que le serveur', DEF, server)
}
process.exit(fail ? 1 : 0)
