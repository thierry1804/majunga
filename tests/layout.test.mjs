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

// Sections libres
const el = (n, type, more = {}) => ({ id: `e${String(n).padStart(8, '0')}`, type, ...more })
const free = { id: 's00000001', type: 'free', hidden: false, columns: [[el(1, 'title', { size: 'large', text: { fr: 'Bonjour' } })], [el(2, 'divider')]] }
const withFree = [...c.DEFAULT_SECTIONS, free]
const read = (sections) => c.parseLayout({ format: 1, sections })
eq('section libre relue', read(withFree).at(-1), free)
eq('textes vides du serveur ([]) relus', read([...c.DEFAULT_SECTIONS, { ...free, columns: [[el(1, 'image', { file: '', alt: [] })]] }]).at(-1).columns[0][0].alt, {})
eq('éléments douteux écartés à la lecture', read([...c.DEFAULT_SECTIONS, { ...free, columns: [[el(1, 'button', { label: {}, link: 'javascript:x' }), el(2, 'video'), el(3, 'image', { file: '../x', alt: {} }), el(4, 'divider')]] }]).at(-1).columns[0].map((e) => e.type), ['button', 'image', 'divider'])
eq('lien et fichier douteux vidés', read([...c.DEFAULT_SECTIONS, { ...free, columns: [[el(1, 'button', { label: {}, link: 'javascript:x' }), el(3, 'image', { file: '../x', alt: {} })]] }]).at(-1).columns[0].map((e) => e.link ?? e.file), ['', ''])
eq('langue vide : le français', [c.textIn({ fr: 'a', en: 'b' }, 'en'), c.textIn({ fr: 'a' }, 'it'), c.textIn({}, 'fr')], ['b', 'a', ''])

const added = c.addSection(c.DEFAULT_SECTIONS, 3)
eq('ajout avant la réservation', [added.length, added[5].type, added[5].columns.length, added[6].id], [7, 'free', 3, 'booking'])
eq('identifiants au format du serveur', /^s[a-z0-9]{8}$/.test(added[5].id), true)
const copy = c.duplicate(withFree, 's00000001')
eq('copie juste après, identifiants neufs', [copy.length, copy[7].columns[0][0].text, copy[7].id !== free.id, copy[7].columns[0][0].id !== 'e00000001'], [8, { fr: 'Bonjour' }, true, true])
eq('un bloc du site ne se copie ni ne se supprime', [c.duplicate(withFree, 'hero'), c.removeSection(withFree, 'hero')].map((s) => s.length), [7, 7])
eq('suppression', ids(c.removeSection(withFree, 's00000001')), DEF)

const cols = (s) => s.at(-1).columns.map((col) => col.map((e) => e.type))
eq('moins de colonnes : rien de perdu', cols(c.setColumns(withFree, 's00000001', 1)), [['title', 'divider']])
const fill = (n, from) => Array.from({ length: n }, (_, i) => el(from + i, 'divider'))
const crowded = [...c.DEFAULT_SECTIONS, { ...free, columns: [fill(12, 100), fill(12, 200)] }]
eq('réunir trop d\'éléments : refusé', [c.canSetColumns(crowded.at(-1), 1), cols(c.setColumns(crowded, 's00000001', 1)).map((x) => x.length), c.canSetColumns(crowded.at(-1), 3)], [false, [12, 12], true])
eq('image nommée par le serveur sans lettre', read([...c.DEFAULT_SECTIONS, { ...free, columns: [[el(1, 'image', { file: '-6b31.webp', alt: {} })]] }]).at(-1).columns[0][0].file, '-6b31.webp')
eq('plus de colonnes', cols(c.setColumns(withFree, 's00000001', 3)), [['title'], ['divider'], []])
eq('colonnes échangées', cols(c.moveColumn(withFree, 's00000001', 1, -1)), [['divider'], ['title']])
eq('ajouter un élément', cols(c.addElement(withFree, 's00000001', 1, c.newElement('spacer'))), [['title'], ['divider', 'spacer']])
eq('modifier un élément', c.updateElement(withFree, 'e00000001', { size: 'small' }).at(-1).columns[0][0].size, 'small')
eq('déplacer vers une autre colonne', cols(c.moveElement(withFree, 'e00000002', 0, 0)), [['divider', 'title'], []])
eq('copier un élément', cols(c.duplicateElement(withFree, 'e00000002')), [['title'], ['divider', 'divider']])
eq('supprimer un élément', cols(c.removeElement(withFree, 'e00000002')), [['title'], []])

eq('section vide : absente du site', ids(c.onScreen([...c.DEFAULT_SECTIONS, { ...free, columns: [[el(1, 'title', { size: 'large', text: {} }), el(2, 'spacer', { size: 'm' })]] }])), DEF)
eq('bouton vers une section masquée retiré', cols(c.onScreen([...make(DEF, ['tours']), { ...free, columns: [[el(1, 'button', { label: { fr: 'a' }, link: '#tours' }), el(2, 'button', { label: { fr: 'b' }, link: '#booking' })]] }])), [['button']])
eq('une section libre en tête : menu opaque', c.heroFirst([free, ...c.DEFAULT_SECTIONS]), false)

let typed = c.history('')
typed = c.commit(c.commit(typed, 'a', 'titre'), 'ab', 'titre')
eq('la frappe s\'annule en une fois', c.undo(typed).present, '')
eq('un autre champ repart', c.undo(c.commit(typed, 'abc', 'autre')).present, 'ab')
eq('après annulation, la frappe repart', c.undo(c.commit(c.undo(typed), 'z', 'titre')).present, '')

// Réglages de style
const styled = (id, style, base = c.DEFAULT_SECTIONS) => base.map((s) => (s.id === id ? { ...s, style } : s))
const about = { bg: '#062626', space: 'xl', hide: 'phone' }
eq('style d\'un bloc relu', read(styled('about', about))[2].style, about)
eq('réglages douteux ou interdits écartés', [read(styled('tours', { bg: 'red', space: '9px', css: 'x', color: '#000000' }))[3].style, read(styled('booking', { hide: 'phone' }))[5].style, read(styled('hero', { bg: '#ffffff' }))[0].style], [undefined, undefined, undefined])
const title = el(1, 'title', { size: 'xl', text: { fr: 'T' }, style: { color: '#c45c3e', font: 'sans', align: 'center', size: 'l' } })
const readTitle = read([...c.DEFAULT_SECTIONS, { ...free, style: { image: '../x', color: '#ffffff' }, columns: [[title]] }]).at(-1)
eq('section libre et élément stylés relus', [readTitle.style, readTitle.columns[0][0].size, readTitle.columns[0][0].style], [{ color: '#ffffff' }, 'xl', { color: '#c45c3e', font: 'sans', align: 'center' }])
eq('régler une section puis revenir à l\'origine', [c.restyle(c.DEFAULT_SECTIONS, 'tours', { bg: '#ffffff' })[3].style, 'style' in c.restyle(styled('tours', { bg: '#ffffff' }), 'tours', { bg: undefined })[3]], [{ bg: '#ffffff' }, false])
eq('régler un élément', c.restyle(withFree, 'e00000001', { align: 'right' }).at(-1).columns[0][0].style, { align: 'right' })
eq('contraste', [c.lowContrast('#2a2520', '#ffffff'), c.lowContrast('#2a2520', '#062626'), c.lowContrast('#ffffff', '#062626')], [false, true, false])
eq('voile selon le texte', [c.veil('#ffffff').startsWith('rgba(6'), c.veil('#2a2520').startsWith('rgba(255')], [true, true])
eq('classes par appareil', [c.hideClass({ hide: 'phone' }), c.hideClass({ hide: 'desktop' }), c.hideClass(undefined), c.hideClassFor(styled('tours', { hide: 'phone' }), '#tours'), c.hideClassFor(c.DEFAULT_SECTIONS, '#tours')], ['max-md:hidden', 'md:hidden', '', 'max-md:hidden', ''])
eq('vagues : suivent le fond choisi', tones(styled('tours', { bg: '#f5ede0' })), ['hero-to-sand>trust', 'sand-light-to-white>booking'])
eq('pas de vague près d\'une section masquée sur un appareil', tones(styled('tours', { hide: 'phone' })), ['hero-to-sand>trust', 'sand-light-to-white>booking'])
eq('accueil masqué sur un appareil : menu opaque', c.heroFirst(styled('hero', { hide: 'phone' })), false)

// Lisibilité sur une image, boutons, bandes vides
eq('sur une image : texte comparé au voile', [c.lowContrast('#2a2520', c.underVeil('#ffffff')), c.lowContrast('#ffffff', c.underVeil('#ffffff')), c.lowContrast('#c45c3e', c.underVeil('#c45c3e'))], [true, false, true])
eq('bouton fondu dans le fond', [c.tooClose('#145555', '#145555'), c.tooClose('#145555', '#ffffff')], [true, false])
const onlyTours = { ...free, columns: [[el(1, 'button', { label: { fr: 'a' }, link: '#tours' }), el(2, 'spacer', { size: 'm' })]] }
eq('section réduite à un bouton vers une section masquée sur téléphone : masquée avec elle', c.sectionClass(onlyTours, styled('tours', { hide: 'phone' })), 'max-md:hidden')
eq('avec un autre contenu : elle reste', c.sectionClass({ ...free, columns: [[onlyTours.columns[0][0], el(3, 'divider')]] }, styled('tours', { hide: 'phone' })), '')
eq('son propre réglage s\'ajoute', c.sectionClass({ ...onlyTours, style: { hide: 'desktop' } }, styled('tours', { hide: 'phone' })), 'max-md:hidden md:hidden')

const { readFileSync, existsSync } = await import('node:fs')
const php = '../majunga-bo/src/Content/LayoutRules.php'
if (existsSync(php)) {
  const server = [...readFileSync(php, 'utf8').match(/SECTIONS = \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1])
  eq('mêmes sections que le serveur', DEF, server)
}
process.exit(fail ? 1 : 0)
