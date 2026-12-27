/** Contenu du site modifiable : `npm test`. */
import { build } from 'esbuild'

const out = await build({ entryPoints: ['src/content/content.ts'], bundle: true, format: 'esm', write: false, logLevel: 'warning' })
const c = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
let fail = 0
const eq = (l, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); fail += ok ? 0 : 1; console.log(ok ? 'PASS' : 'FAIL', l, ok ? '' : JSON.stringify(a)) }

const defaults = { hero: { title: 'Découvrez', city: 'Majunga' }, about: { mission: { title: 'Notre mission' } }, footer: { address: 'Boulevard Joffre' } }
const merged = c.mergeBundle(defaults, { 'hero.title': 'Venez voir', 'about.mission.title': 'Ce que nous faisons', 'contact.phone': 'x' })
eq('texte remplacé, voisins gardés', [merged.hero, merged.about.mission.title], [{ title: 'Venez voir', city: 'Majunga' }, 'Ce que nous faisons'])
eq('les fichiers d\'origine ne sont pas modifiés', [defaults.hero.title, defaults.about.mission.title], ['Découvrez', 'Notre mission'])
eq('texte d\'origine par clé', c.lookup(defaults, 'about.mission.title'), 'Notre mission')

const origin = { fr: 'Découvrez', en: 'Discover', it: 'Scopri' }
eq('seules les langues différentes sont envoyées', c.overridesFor({ fr: ' Venez voir ', en: 'Discover', it: '' }, origin), { fr: 'Venez voir' })
eq('rien de changé : rien à garder', c.overridesFor({ ...origin }, origin), {})
eq('français changé sans les traductions : signalé', c.staleLocales({ fr: 'Venez', en: 'Discover', it: 'Venite' }, origin), ['en'])
eq('français inchangé : rien à signaler', c.staleLocales({ ...origin }, origin), [])

const before = { fr: 'Découvrez', en: 'Come', it: 'Scopri' }
eq('seule la langue touchée est envoyée', c.changesFor({ ...before, fr: 'Venez' }, before, origin), { fr: 'Venez' })
eq('langue vidée ou remise à l\'origine : effacée', c.changesFor({ ...before, en: ' ', fr: 'Découvrez' }, { ...before, fr: 'Venez' }, origin), { fr: null, en: null })
eq('rien de touché : rien à envoyer', c.changesFor({ ...before }, before, origin), {})
eq('téléphone avec (0)', c.telHref('+261 (0)32 64 782 91'), 'tel:+261326478291')
eq('contenu identique reconnu quel que soit l\'ordre', [c.sameContent({ fr: { a: '1', b: '2' } }, { fr: { b: '2', a: '1' }, en: {} }), c.sameContent({}, { fr: { a: '1' } })], [true, false])
eq('lien téléphone', c.telHref('+261 32 64 782 91'), 'tel:+261326478291')
eq('lien WhatsApp', c.whatsappHref('+261 32 64 782 91'), 'https://wa.me/261326478291')

eq('réponse du serveur acceptée', c.parseContent({ fr: { 'hero.title': 'A' }, '*': { 'contact.phone': '034' } }).fr['hero.title'], 'A')
eq('réponse inattendue ignorée', [c.parseContent('<html>'), c.parseContent([1]), c.parseContent({ fr: { a: 3 } })], [{}, {}, { fr: {} }])

const url = (f) => `/img/${f}`
eq('photo : la nouvelle d\'abord', c.pickPhoto('n.webp', 'ancienne.webp', url), '/img/n.webp')
eq('photo : sinon l\'ancien réglage', [c.pickPhoto(undefined, ' ancienne.webp ', url), c.pickPhoto('', 'https://x.test/a.jpg', url)], ['/img/ancienne.webp', 'https://x.test/a.jpg'])
eq('photo : sinon l\'illustration', c.pickPhoto(undefined, '', url), undefined)
eq('les trois photos ont leur ancien réglage', ['photo.hero', 'photo.aboutMain', 'photo.aboutSecondary'].map((k) => c.FIELDS[k]?.photo), ['hero_image', 'about_image_main', 'about_image_secondary'])
eq('photo trop lourde ou mauvais type : refusée', [!!c.photoProblem({ type: 'image/jpeg', size: 11 * 1024 * 1024 }), !!c.photoProblem({ type: 'application/pdf', size: 10 }), c.photoProblem({ type: 'image/png', size: 2000 })], [true, true, ''])
eq('grande photo réduite, proportions gardées', [c.fitWithin(4000, 3000, 2400), c.fitWithin(800, 600, 2400)], [[2400, 1800], [800, 600]])
eq('un JPEG est toujours redressé, même petit', c.mustRedraw({ type: 'image/jpeg', size: 1000 }, 800, 600), true)
eq('une petite image sans rotation reste telle quelle', [c.mustRedraw({ type: 'image/png', size: 1000 }, 800, 600), c.mustRedraw({ type: 'image/png', size: 2e6 }, 800, 600), c.mustRedraw({ type: 'image/webp', size: 1000 }, 3000, 600)], [false, true, true])
eq('nom de fichier raccourci', [c.shortName('a'.repeat(300) + '.HEIC.jpg', 'jpg').length, c.shortName('plage.png', 'png')], [64, 'plage.png'])
const pages = { fr: { 'page.terms': '<p>fr</p>' }, en: { 'page.terms': '<p>en</p>' } }
eq('page dans la langue du visiteur', c.pickPage(pages, 'page.terms', 'en'), '<p>en</p>')
eq('langue manquante : le français', c.pickPage(pages, 'page.terms', 'it'), '<p>fr</p>')
eq('page vide : rien, le lien reste inactif', c.pickPage(pages, 'page.privacy', 'fr'), '')
eq('seule une autre langue remplie', c.pickPage({ it: { 'page.privacy': '<p>it</p>' } }, 'page.privacy', 'fr'), '<p>it</p>')
eq('adresse de lien acceptée', [c.safeLink('madabooking.mg'), c.safeLink('https://a.mg/x'), c.safeLink('info@madabooking.mg'), c.safeLink('javascript:alert(1)'), c.safeLink('  ')], ['https://madabooking.mg', 'https://a.mg/x', 'mailto:info@madabooking.mg', '', ''])
const online = { fr: '<p>B</p>', en: '', it: '<p>i</p>' }
const resumed = c.resumeDraft({ fr: { text: '<p>A</p>', base: '<p>ancien</p>' }, en: { text: '<p>e</p>', base: '' }, it: { text: '<p>i</p>', base: '<p>x</p>' } }, online)
eq('brouillon repris par-dessus le texte en ligne', resumed.values, { fr: '<p>A</p>', en: '<p>e</p>', it: '<p>i</p>' })
eq('texte changé par un collègue depuis : signalé', resumed.conflicts, ['fr'])
eq('brouillon illisible ou ancien : ignoré', c.resumeDraft({ fr: '<p>A</p>' }, online), { values: online, conflicts: [], touched: false })
eq('chaque champ a un libellé', Object.values(c.FIELDS).filter((f) => !f.label).length, 0)
const fr = (await import('../src/i18n/locales/fr/translation.json', { with: { type: 'json' } })).default
eq('chaque texte traduit existe dans les fichiers', Object.entries(c.FIELDS).filter(([k, f]) => !f.shared && !f.page && typeof c.lookup(fr, k) !== 'string').map(([k]) => k), [])

const { readFileSync, existsSync } = await import('node:fs')
const php = '../majunga-bo/src/Content/ContentKeys.php'
if (existsSync(php)) {
  const server = [...readFileSync(php, 'utf8').split('public static function exists')[0].matchAll(/'((?:hero|about|trust|footer|contact|photo|page)\.[\w.]+)'/g)].map((m) => m[1])
  eq('mêmes clés que le serveur', Object.keys(c.FIELDS).sort(), server.sort())
}
process.exit(fail ? 1 : 0)
