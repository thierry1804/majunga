/** Tests des données de l'admin : `npm test` (esbuild est déjà fourni par Vite). */
import { build } from 'esbuild'

const load = async (entry) => {
  const out = await build({ entryPoints: [entry], bundle: true, format: 'esm', write: false, define: { 'import.meta.env': '{"DEV":true}' }, logLevel: 'warning' })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }
const d = await load('src/components/admin/bookingData.ts')
const api = await load('src/api/madabookingApi.ts')
const sync = await load('src/components/admin/statusSync.ts')
let fail = 0
const eq = (l, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); fail += ok ? 0 : 1; console.log(ok ? 'PASS' : 'FAIL', l, ok ? '' : JSON.stringify(a)) }

// pagination
const pages={1:{member:[{id:'a'}],view:{next:'/api/bookings?page=2'}},2:{member:[{id:'b'}],view:{}}};
const urls=[];globalThis.fetch=async u=>{urls.push(String(u));return new Response(JSON.stringify(pages[String(u).includes('page=2')?2:1]))};
eq('toutes les pages sont lues',(await api.getBookings()).map(b=>b.id),['a','b']);
eq('page suivante sur le même serveur',urls[1],'https://127.0.0.1:8000/api/bookings?page=2');
const tours=[{id:'t1',title:'Cirque Rouge'}];
const shuttles=[{id:'s1',departureTime:'11:30',from:'Aéroport',to:'Centre',availableSeats:14,isActive:true},{id:'s0',departureTime:'06:00',route:'Ligne',availableSeats:8,isActive:true},{id:'s2',departureTime:'17:00',route:'X',availableSeats:8,isActive:false}];
const b=(id,o)=>({id,userName:id,userEmail:'',bookingDate:'2026-12-29T00:00:00+00:00',participants:2,totalPrice:'100',status:'pending',createdAt:'2026-12-02T10:00:00+00:00',...o});
const list=d.toBookings([
 b('tard',{tour:'/api/tours/t1',bookingDate:'2027-01-05T00:00:00+00:00'}),
 b('passe',{tour:'/api/tours/zz',bookingDate:'2026-12-20T00:00:00+00:00'}),
 b('nav',{serviceType:'shuttle',shuttleSchedule:'/api/shuttle_schedules/s1',participants:3,status:'confirmed'}),
 b('navx',{serviceType:'shuttle',shuttleSchedule:'/api/shuttle_schedules/s1',participants:5,status:'cancelled'}),
 b('tour',{tour:'/api/tours/t1',status:'confirmed',totalPrice:'250',createdAt:'2026-11-30T10:00:00+00:00'}),
],tours,shuttles);
eq('noms des services',list.map(x=>x.label),['Cirque Rouge','Circuit supprimé','Navette Aéroport → Centre, 11:30','Navette Aéroport → Centre, 11:30','Cirque Rouge']);
eq('à traiter : date la plus proche d\'abord',d.toProcess(list).map(x=>x.id),['passe','tard']);
const dep=d.departures('2026-12-29',list,shuttles);
eq('navettes actives, par heure, annulées exclues',dep.shuttles.map(s=>[s.time,s.reserved,s.capacity]),[['06:00',0,8],['11:30',3,14]]);
eq('circuits du jour',dep.tours.map(t=>[t.label,t.bookings,t.people]),[['Cirque Rouge',1,2]]);
eq('ce mois : créées dans le mois, montant des confirmées',d.monthSummary(list,'2026-12-27'),{count:4,revenue:100});
eq('jour suivant en fin d\'année',d.addDays('2026-12-31',1),'2027-01-01');
eq('WhatsApp numéro local',d.whatsappNumber('034 00 000 01'),'261340000001');
eq('WhatsApp international',[d.whatsappNumber('+33 6 12 34 56 78'),d.whatsappNumber('0033612345678')],['33612345678','33612345678']);
eq('WhatsApp illisible',[d.whatsappNumber(''),d.whatsappNumber('12')],[null,null]);

// relecture : départs
const dep2 = d.departures('2026-12-29', d.toBookings([
  b('cachee', { serviceType: 'shuttle', shuttleSchedule: '/api/shuttle_schedules/s2' }),
  b('effacee', { serviceType: 'shuttle', shuttleSchedule: null }),
], tours, shuttles), shuttles)
eq('une navette masquée mais réservée reste dans les départs', dep2.shuttles.map((s) => [s.time, s.reserved]), [['06:00', 0], ['11:30', 0], ['17:00', 2]])
eq('une réservation de navette supprimée reste dans les départs', dep2.other.map((x) => x.id), ['effacee'])
const secs = [{ id: 's9', departureTime: '06:00:00', route: 'R', availableSeats: 4, isActive: true }]
eq('heures sans les secondes', [d.departures('2026-12-29', [], secs).shuttles[0].time, d.toBookings([b('x', { serviceType: 'shuttle', shuttleSchedule: '/api/shuttle_schedules/s9' })], [], secs)[0].label], ['06:00', 'Navette R, 06:00'])
eq('listes indisponibles : pas de « supprimé »', d.toBookings([b('x', { tour: '/api/tours/t1' }), b('y', { serviceType: 'shuttle', shuttleSchedule: '/api/shuttle_schedules/s1' })], null, null).map((x) => x.label), ['Circuit', 'Navette'])
eq('année affichée si différente', [d.formatDay('2027-01-05', false, '2026-12-27').includes('2027'), d.formatDay('2026-12-29', false, '2026-12-27').includes('2026')], [true, false])
process.env.TZ = 'Indian/Antananarivo'
eq('jour de création en heure locale', d.createdDay('2026-12-31T22:00:00+00:00'), '2027-01-01')

// relecture : envois de statut
const calls = []
const deferred = () => { let ok, ko; const p = new Promise((a, c) => { ok = a; ko = c }); return { p, ok, ko } }
const make = () => { calls.length = 0; const s = sync.createStatusSync(() => { const x = deferred(); calls.push(x); return x.p }); const seen = []; s.subscribe((_, status) => seen.push(status)); return { s, seen } }
const tick = () => new Promise((r) => setTimeout(r, 0))

let { s, seen } = make()
const a = s.change('1', 'pending', 'confirmed').catch(() => 'refusé')
const u = s.change('1', 'confirmed', 'pending')
const c = s.change('1', 'pending', 'confirmed')
await tick(); calls[0].ko(new Error('x')); await tick(); calls[1].ok(); await tick(); calls[2].ok(); await Promise.all([a, u, c])
eq('un échec ancien n\'écrase pas un choix plus récent', seen.at(-1), 'confirmed')

;({ s, seen } = make())
const p1 = s.change('1', 'pending', 'confirmed')
const p2 = s.change('1', 'confirmed', 'pending').catch(() => 'refusé')
await tick(); calls[0].ok(); await tick(); calls[1].ko(new Error('x'))
eq('refus : retour à ce que le serveur a accepté', [await p2, seen.at(-1)], ['refusé', 'confirmed'])
await p1

;({ s, seen } = make())
const mark = s.mark()
const p3 = s.change('1', 'pending', 'confirmed')
let done = false
const waiting = s.settled().then(() => { done = true })
await tick(); eq('le rechargement attend l\'envoi en cours', done, false)
calls[0].ok(); await waiting; await p3
eq('une liste chargée pendant l\'envoi garde le nouveau statut', s.since(mark, [{ id: '1', status: 'pending' }])[0].status, 'confirmed')
eq('une liste chargée après n\'est pas retouchée', s.since(s.mark(), [{ id: '1', status: 'cancelled' }])[0].status, 'cancelled')

let now = 1000
const guard = sync.createTapGuard(500, () => now)
eq('double appui ignoré', [guard(), (now += 200, guard()), (now += 400, guard())], [true, false, true])

// modification d'un utilisateur
const sent = []
globalThis.fetch = async (u, o) => { sent.push([o.method, String(u).split('/api')[1], o.headers['Content-Type'], JSON.parse(o.body)]); return new Response('{}') }
await api.updateUser('7', { email: 'a@b.mg', role: 'ROLE_EDITOR', password: '' })
eq('modifier sans toucher au mot de passe', sent[0], ['PATCH', '/users/7', 'application/merge-patch+json', { email: 'a@b.mg', roles: ['ROLE_EDITOR'] }])
await api.updateUser('7', { email: 'a@b.mg', role: 'ROLE_ADMIN', password: 'secret' })
eq('nouveau mot de passe envoyé', sent[1][3].password, 'secret')

process.exit(fail ? 1 : 0)
