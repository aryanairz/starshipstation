// Everything the owner can change lives here. The site reads it, and /admin edits it.
import { useSyncExternalStore } from 'react'
import { changes } from './changes'
import { clean } from './clean'
import { keepVersion, read, versions, watch, write } from './server'
export type Ticket = { id: string; name: string; note: string; price: number; fee: number; left: number | null; kind: 'adult' | 'kid' | 'vehicle' | 'night' }
export type Spot = { id: string; name: string; type: 'tent' | 'rv'; note: string; link: string; open: boolean; guests?: string; pets?: string; out?: string; rating?: string }
/** Rules with the same group are shown together under that heading. */
export type Rule = { title: string; text: string; group?: string }
export type Section = { title: string; text: string }
export type Rating = { score: string; text: string; link: string; note?: string }
/** text: the guest's own words. Parts can be cut out, but nothing is reworded. */
export type Quote = { name: string; text: string; from: string }
/** The privacy policy or the terms. In the text, {phone} turns into the phone number and web addresses turn into links. */
export type Paper = { title: string; updated: string; intro: string; parts: Section[] }
/** w and h are the size in pixels, so the gallery can lay out its rows before the pictures load */
export type Photo = { src: string; alt: string; w?: number; h?: number }
export type Content = {
  /** Goes up when the starting text changes, so that older saved copies can be brought up to date. */
  v: number
  notice: { on: boolean; text: string }
  launch: { name: string; date: string; time: string; estimated: boolean; selling: boolean; note: string; buyLink: string }
  tickets: Ticket[]; spots: Spot[]; rules: Rule[]; photos: Photo[]
  home: { intro: Section; view: Section; camp: Section; road: Section; catch: Section; sound: Section; tickets: Section }
  about: { title: string; text: string; facts: Rule[] }
  reviews: { title: string; text: string; ratings: Rating[]; quotes: Quote[] }
  buying: { covers: string[]; before: string[] }
  camping: { intro: string; note: string; tent: string; rv: string; host: string; here: string[]; not: string[]; bring: string[]; rules: Rule[] }
  gallery: { title: string; note: string }
  waiver: { title: string; text: string; link: string; needs: string[]; terms: string[] }
  contact: { phone: string; email: string; street: string; city: string; map: string; arrive: string; closure: string; facebook: string; x: string; youtube: string }
  privacy: Paper; terms: Paper
}
/** What the site shows until someone saves a change. Taken from thestarshipstation.com, its ticket page, its waiver form and its four Airbnb listings on December 30, 2026. */
export const START: Content = {
  v: 8,
  notice: { on: false, text: '' },
  launch: { name: 'Starship Flight 17 or 18', date: '2027-01-21', time: '17:45', estimated: true, selling: true, note: 'This date is an estimate. The official launch day has not been announced.', buyLink: '' },
  tickets: [
    { id: 'adult', name: 'Adult', note: 'General admission. Parking is not included.', price: 200, fee: 8.14, left: 58, kind: 'adult' },
    { id: 'kid', name: 'Kids 12 and under', note: '', price: 50, fee: 2.27, left: 2, kind: 'kid' },
    { id: 'small', name: 'Small vehicle parking', note: 'Under 19 feet', price: 50, fee: 2.27, left: 24, kind: 'vehicle' },
    { id: 'medium', name: 'Medium vehicle parking', note: '20 to 34 feet', price: 100, fee: 4.22, left: 6, kind: 'vehicle' },
    { id: 'large', name: 'Large vehicle parking', note: 'Over 35 feet', price: 200, fee: 8.14, left: null, kind: 'vehicle' },
    { id: 'night', name: 'Extra night', note: 'Adds one night to your 3 days', price: 55, fee: 2.47, left: 10, kind: 'night' },
  ],
  spots: [
    { id: 'T-01', name: 'Campsite T-01', type: 'tent', note: 'Smoking and commercial photography are allowed. No parties or events.', link: 'https://www.airbnb.com/rooms/1219637724011692431', open: true, guests: '16 or more', pets: '3 at most', out: 'Before 10 AM', rating: '5.0 from 5 reviews' },
    { id: 'T-02', name: 'Campsite T-02', type: 'tent', note: '', link: 'https://www.airbnb.com/rooms/1307348437642823957', open: true, guests: '16 or more', pets: '1 at most', out: 'Before 10 AM', rating: '5.0 from 1 review' },
    { id: 'R-01', name: 'RV lot R-01', type: 'rv', note: '', link: 'https://www.airbnb.com/rooms/1306605180778673864', open: true, guests: '16 or more', pets: '1 at most', out: 'Before 11 AM', rating: 'No reviews yet' },
    { id: 'R-02', name: 'RV lot R-02', type: 'rv', note: '', link: 'https://www.airbnb.com/rooms/1319632447036480220', open: true, guests: '10 at most', pets: '1 at most', out: 'Ask the host', rating: '5.0 from 1 review' },
  ],
  rules: [
    { group: 'Arriving', title: 'Length of stay', text: 'Ticket holders can arrive up to 2 days before launch and stay any 3 days total, before or after it. Launch day counts as one of the 3.' },
    { group: 'Arriving', title: 'When to arrive', text: 'Arrive at least 6 hours before launch to be sure of parking, or before the road closes if that comes first.' },
    { group: 'Arriving', title: 'Vehicles', text: 'Ask our staff before moving a vehicle in or out of the lot, and they will help you. Every vehicle needs proof of insurance and a driver with a valid license.' },
    { group: 'On the lot', title: 'Children', text: 'Watch for children playing when you drive in or out.' },
    { group: 'On the lot', title: 'Dogs', text: 'Keep dogs on a leash at all times. Dogs must be inside a vehicle 10 minutes before launch, with the windows cracked.' },
    { group: 'On the lot', title: 'The river', text: 'There is no barrier along the river bank. Keep children and dogs away from the edge.' },
    { group: 'On the lot', title: 'Quiet hours', text: 'Quiet hours start at 11 PM.' },
    { group: 'On the lot', title: 'Alcohol', text: 'No open drinking on the property.' },
    { group: 'On the lot', title: 'Trash', text: 'Get rid of your trash properly. If you do not, you may be charged extra or told to leave.' },
    { group: 'What to expect', title: 'What to bring', text: 'Bring your own tent, drinking water and food. There is no electricity or running water. Generators and low-volume music are fine.' },
    { group: 'What to expect', title: 'Food', text: 'Light food and drinks are available during launch events.' },
    { group: 'What to expect', title: 'Restrooms', text: 'There are portable restrooms with a handwashing station.' },
    { group: 'What to expect', title: 'Security', text: 'There is a security camera at the back of the property.' },
  ],
  gallery: { title: 'Gallery', note: '' },
  photos: [
    { src: 'img/gallery/launch.webp', w: 900, h: 520, alt: 'Starship lifting off past the launch tower at dusk, with orange smoke on both sides' },
    { src: 'img/gallery/pad-dusk.webp', w: 1280, h: 720, alt: 'Starship on the pad next to the launch tower under a pink sky, with yucca plants in front' },
    { src: 'img/gallery/rising.webp', w: 900, h: 514, alt: 'Starship leaving the pad, lit orange by its engines' },
    { src: 'img/gallery/climb.webp', w: 898, h: 508, alt: 'The rocket climbing above the launch tower and a wide cloud of orange and purple smoke' },
    { src: 'img/gallery/catch.webp', w: 900, h: 521, alt: 'The booster coming down between the arms of the tower with its engines lit' },
    { src: 'img/gallery/caught.webp', w: 900, h: 541, alt: 'The booster held by the arms of the tower at sunset' },
    { src: 'img/gallery/landing.webp', w: 1280, h: 853, alt: 'The booster leaning in toward the tower on a long flame, with birds flying past and yucca plants in front' },
    { src: 'img/gallery/booster.webp', w: 1280, h: 853, alt: 'The booster between the arms of the tower with its engines lit and white smoke on the ground' },
    { src: 'img/gallery/arms.webp', w: 900, h: 600, alt: 'The booster hanging from the tower in hazy light, seen between yucca plants' },
    { src: 'img/gallery/lot.webp', w: 900, h: 506, alt: 'People with cameras on tripods next to their trucks on the gravel lot, with a building on stilts behind them' },
    { src: 'img/gallery/towers.webp', w: 900, h: 600, alt: 'Both launch towers seen across the flats, with a booster standing on the pad' },
  ],
  home: {
    intro: { title: 'Watch Starship launch from 3.9 miles away', text: 'Launch viewing and camping on the Rio Grande in Brownsville, Texas.' },
    view: { title: 'A clear view of the launch pad', text: 'Our site is behind the soft checkpoint, with an open view of SpaceX launches and testing.' },
    camp: { title: 'Camp on site', text: 'Dry camping for tents and RVs, with fishing and birdwatching. Ticket holders can arrive 2 days early and stay any 3 days.' },
    road: { title: 'Arrive before the road closes', text: 'The road usually closes several hours before the launch window, and it has closed at midnight the night before. Come early so you can get in.' },
    catch: { title: 'Launch and catch on one ticket', text: 'Your ticket covers the launch and the catch, unless the catch is more than 48 hours after launch.' },
    sound: { title: '3.9 miles from the pad', text: 'The sound takes about 20 seconds to reach you.' },
    tickets: { title: 'Ticket prices', text: '' },
  },
  about: {
    title: 'About Starship Station',
    text: 'A quiet place to camp and watch Starship launch, on the Rio Grande in Brownsville, Texas. Launch events are organized by Maria Pointer.',
    facts: [
      { title: 'The view', text: '3.9 miles from the launch pad\nBehind the soft checkpoint\nNothing blocks the view' },
      { title: 'On site', text: 'Open gravel lot by the river\nPortable restrooms\nHandwashing station\nLight food and drinks at launch events' },
      { title: 'Come prepared', text: 'No electricity\nNo running water\nBring your own drinking water\nGenerators are fine' },
      { title: 'Things to do', text: 'Fishing\nBirdwatching\nGrilling\nFamily gatherings' },
    ],
  },
  reviews: {
    title: 'Reviews',
    text: 'See what others have to say.',
    ratings: [
      { score: '5.0', text: 'Google', note: '', link: 'https://www.google.com/maps?cid=4829894009270089206' },
      { score: '5.0', text: 'TicketsCandy', note: 'Flight 15', link: 'https://ticketscandy.com/e/spacex-starship-flight-15-launch-viewing-21315' },
      { score: '5.0', text: 'Airbnb', note: 'Campsite T-01', link: 'https://www.airbnb.com/rooms/1219637724011692431' },
    ],
    quotes: [
      { name: 'Kenneth S.', text: 'Insane views of Starship from their location. Friendly, accommodating hosts, and plenty of parking.', from: 'Google' },
      { name: 'Anthony L.', text: 'It was a once in a lifetime experience! The team here were fantastic.', from: 'TicketsCandy' },
      { name: 'Diego C.', text: 'Maria and Ray are great hosts!! Starship Station is by far the best viewing area.', from: 'Google' },
      { name: 'Eliana', text: 'Highly recommend. I stayed as a solo female camper and felt very safe.', from: 'Airbnb' },
      { name: 'Stephen G.', text: 'Probably the best place you can watch Starship launch. The group we met were awesome people.', from: 'Google' },
      { name: 'Heide F.', text: 'Best place to watch the Starship launches and landings.', from: 'TicketsCandy' },
      { name: 'Tyler', text: 'Starship Station is my new favorite spot to watch, and photograph a starship launch from!', from: 'Google' },
      { name: 'Beat', text: 'Great campground! Everything was clean, well maintained, and easy to access.', from: 'Airbnb' },
      { name: 'Jed H.', text: 'Pretty chill spot with an awesome view. Can’t wait for the launch in a few hours.', from: 'Google' },
      { name: 'Trevor S.', text: 'It was an awesome experience and one of the best spots to see the launch.', from: 'TicketsCandy' },
      { name: 'Stacey C.', text: 'Starship Station is by far the BEST spot not only for the location but for the hosts as well!', from: 'Google' },
      { name: 'Tarmo', text: 'This is a must go if you are looking to view the launch.', from: 'Airbnb' },
      { name: 'Brad S.', text: 'Amazing owners, hospitality, and views.', from: 'Google' },
      { name: 'Robert B.', text: 'Clear line of sight. Will go again!', from: 'TicketsCandy' },
      { name: 'John R.', text: 'Great views, and you have your vehicle so you can leave when you need to.', from: 'Google' },
    ],
  },
  buying: {
    covers: [
      'Entry for one person. Parking is sold separately, for each vehicle.',
      'The launch and the catch, unless the catch is more than 48 hours after launch.',
      'Tent or RV camping on the lot for any 3 days total, starting up to 2 days before launch.',
      'A clear view of the launch pad from behind the soft checkpoint.',
      'Portable restrooms and a handwashing station.',
    ],
    before: [
      'Each person needs their own signed waiver.',
      'Arrive at least 6 hours before launch to be sure of parking, or before the road closes if that comes first.',
      'Bring your own tent, drinking water and food. There is no electricity or running water.',
      'Each vehicle needs proof of insurance and a driver with a valid license.',
    ],
  },
  camping: {
    intro: 'Camp next to the Rio Grande with a view of Starbase. Book a site on Airbnb for a stay between launches.',
    note: 'These sites are only for stays outside a launch window. If you book one to watch a launch and the launch moves, another guest may already have the new date. To camp or park an RV during a launch, buy launch tickets instead.',
    tent: 'For cars and tents. Bring your own tent. RVs, buses and trucks over 19 feet need an RV lot.',
    rv: 'For RVs and campers. Bring your own. Vehicles under 19 feet can use a tent site.',
    host: 'Will is the host on Airbnb, a Superhost rated 4.96 from 26 reviews. Questions are usually answered within an hour, in English, Spanish, German, French, Italian, Dutch, Danish or Swedish. Check-in is flexible.',
    here: ['Portable restrooms', 'Free parking with your booking', 'Direct access to the Rio Grande', 'Open gravel for tents and vehicles', 'A security camera at the back of the lot'],
    not: ['Electricity or RV hookups', 'Running water or hot water', 'WiFi', 'A kitchen, washer or dryer', 'Smoke or carbon monoxide alarms'],
    bring: ['Your own tent, RV or camper', 'Drinking water and food', 'A propane or gas stove', 'Bags to take your trash with you', 'A generator, if you need power', 'A portable smoke and carbon monoxide alarm'],
    rules: [
      { title: 'Choosing a spot', text: 'Spots are first come, first served, and you share the lot with other campers. Take only the space your group needs. Park near the edges and keep the front, middle and back open so other campers can set up and drive through.' },
      { title: 'Cooking', text: 'Cook with propane or gas only. This is for fire safety.' },
      { title: 'Trash', text: 'Take all of your trash with you. The bin next to the restrooms is only for restroom waste.' },
      { title: 'Quiet hours', text: '11 PM to 7 AM.' },
      { title: 'Pets', text: 'Pets are allowed, up to the number listed for each site. Assistance animals are always allowed.' },
      { title: 'The river', text: 'There is no barrier along the river bank. Keep children and pets away from the edge.' },
      { title: 'Testing nearby', text: 'SpaceX tests at its Massey site close by. That can change how the campsite runs on a given day.' },
      { title: 'Leaving', text: 'Leave the site the way you found it, and latch the metal gate behind you.' },
    ],
  },
  waiver: {
    title: 'Waiver',
    text: 'Each person in your group must fill out their own waiver. Our insurance requires it, and it gives us contact details in case of an emergency.',
    needs: ['Email address', 'Full name', 'Date of birth', 'Phone number', 'For a child, the name of a parent or guardian and how they are related. Adults can type N/A for how they are related.', 'Your full name again and your initials, as your signature'],
    terms: [
      'You come at your own risk, and so do the guests you bring. The risks include extreme weather, traffic, loud noise, injury and damage to your property.',
      'You give up claims against Starship Station for injury, death, loss or damage, including when it is caused by negligence. You also agree to cover claims that come from your visit.',
      'Starship Station can use your name, and photos and videos of you, to promote the business without paying you.',
      'You follow the camping rules and get rid of your trash properly. If you do not, you may be charged extra or told to leave.',
      'You are respectful. No excessive noise, no disruptive behavior, and no misuse of alcohol or other intoxicants.',
      'Sending the form counts as your signature.',
    ],
    link: 'https://docs.google.com/forms/d/e/1FAIpQLSf1rVj4wdpAy-_uqiX5ILq_Linu07rpEG9FQcYg__RkWzLMlg/viewform',
  },
  contact: { phone: '(956) 551-9820', email: '', street: '41340 Tarpon Bend Dr', city: 'Brownsville, TX 78521', map: 'https://www.google.com/maps/dir/?api=1&destination=41340+Tarpon+Bend+Dr,+Brownsville,+TX+78521', arrive: 'Take Highway 4 (Boca Chica Blvd) east from Brownsville. Check for road closures before you leave. The entrance is a metal gate.', closure: 'The road usually closes several hours before the launch window, and it has closed at midnight the night before a launch. We post the closure time once the launch date and time are official. Every ticket holder should be here before the road closes.', facebook: 'https://www.facebook.com/SpaceXBocaChica', x: 'https://x.com/BocachicaMaria1', youtube: 'https://www.youtube.com/c/starshipbocachica' },
  privacy: {
    title: 'Privacy policy', updated: '2026-12-31',
    intro: 'What Starship Station collects, why, and who else handles it.',
    parts: [
      { title: 'What we collect', text: 'Ticket orders: your name, email, phone number and the tickets you picked.\nWaivers: your email, full name, date of birth, phone number and initials. For a child, the name of a parent or guardian and how they are related.\nCampsite bookings: Airbnb gives us the details of your booking, such as your name and dates.\nAt the site: a security camera at the back of the lot records video. We may also take photos and videos during events.' },
      { title: 'How we use it', text: 'We use it to check tickets and waivers, to tell you about changes to the launch date or the road closure, and to reach someone in an emergency. Our insurance requires the waiver. Photos and videos may be used to promote Starship Station.' },
      { title: 'Who else handles it', text: 'TicketsCandy sells our launch tickets. Card payments go through Square, and TicketsCandy says it does not keep full card numbers. https://ticketscandy.com/privacy\nGoogle runs the waiver form and the map. https://policies.google.com/privacy\nAirbnb handles campsite bookings and payments. https://www.airbnb.com/terms/privacy_policy\nWe may also share information when the law requires it.' },
      { title: 'This website', text: 'This website has no ads and no tracking cookies. It remembers the tickets you picked and what you typed in the order form, so a refresh does not lose them. That stays in your browser and is cleared when you close the tab. It also remembers whether to show you the 3D view or still pictures, for up to a year.' },
      { title: 'Children', text: 'A parent or guardian should fill out the waiver for a child.' },
      { title: 'Your information', text: 'Call {phone} to ask what information we have about you, to correct it, or to ask us to delete it. We may need to keep some records, such as signed waivers, for insurance or legal reasons.' },
      { title: 'Changes', text: 'If this policy changes, the new version will be on this page with a new date.' },
    ],
  },
  terms: {
    title: 'Terms', updated: '2026-12-30',
    intro: 'These terms cover launch tickets, visits to the site and this website. By ordering a ticket or visiting, you agree to them.',
    parts: [
      { title: 'Who we are', text: 'Starship Station is a private launch viewing and camping site at 41340 Tarpon Bend Dr, Brownsville, Texas. We are not part of SpaceX. We do not decide when a launch happens or when the road closes.' },
      { title: 'Launch dates', text: 'Launches can be delayed or called off, even on the day. A date marked as an estimate is not official. A ticket is for a place at our site. It does not promise that a launch or a catch will happen on a certain day.' },
      { title: 'What a ticket covers', text: 'One ticket is for one person. It covers the launch and the catch, unless the catch is more than 48 hours after launch. You can arrive up to 2 days before launch and stay any 3 days total, including launch day. Parking and extra nights are sold separately.' },
      { title: 'Refunds', text: 'TicketsCandy sells our launch tickets and treats sales as final. A refund is up to Starship Station, or required by law. If you cannot come, or the launch moves, call {phone}. https://ticketscandy.com/terms' },
      { title: 'Arriving', text: 'Get here before the road closes. We cannot get you past a closed road.' },
      { title: 'Waiver', text: 'Every person needs their own signed waiver. It has the full terms about risk, claims, and photos and videos.' },
      { title: 'Risk', text: 'You come at your own risk. The risks include extreme weather, traffic, loud noise, injury and damage to your property. There is no barrier along the river bank.' },
      { title: 'Site rules', text: 'Follow the rules on this website and what our staff ask you to do. If you break the rules or leave trash behind, you may be charged extra or told to leave.' },
      { title: 'Campsites and RV lots', text: 'Stays between launches are booked and paid on Airbnb, under its terms and the cancellation policy in the listing. Do not book one to watch a launch. If the launch moves, another guest may already have the new date.' },
      { title: 'Photos and videos', text: 'We may take photos and videos at the site and use them to promote Starship Station, including ones that show you, without paying you.' },
      { title: 'Changes', text: 'If these terms change, the new version will be on this page with a new date.' },
      { title: 'Questions', text: 'Call {phone}.' },
    ],
  },
}

/** Pictures that came with older versions of the site and are gone now. */
const GONE = /^img\/gallery\/(liftoff|night|pad|view|ignition|ship|camp|dock)\.webp$/
/** Fingerprints of the texts that a newer version replaced, by the version number they came with. Where a saved copy still has that text, nobody changed it, so the newer text is used. */
const WAS: Record<number, Record<string, number>> = {
  1: { tickets: 608288802, spots: -860040001, rules: 1016743776, 'home.road': -1072495474, 'camping.intro': -1552610409, 'camping.note': -875874153, 'waiver.text': -1179510993, 'waiver.needs': -915086317, 'waiver.terms': 397173097, 'contact.arrive': -1903198595, 'contact.facebook': 7815, 'contact.youtube': 7815, 'gallery.note': 631871992 },
  2: { rules: 1577805185, 'about.text': 381853930, 'about.facts': -886174267, 'reviews.text': -1246951741, 'reviews.ratings': 1098005997, 'reviews.quotes': 1491549041, 'buying.before': -428249580 },
  3: { rules: 1577805185, 'about.facts': 1269492089, 'reviews.text': -1246951741, 'reviews.ratings': -1838433997, 'reviews.quotes': 1491549041, 'buying.before': -428249580 },
  4: { 'reviews.text': -1683687037, 'reviews.ratings': -639439622, 'reviews.quotes': 1154300935 },
  5: { 'reviews.quotes': -743187089 },
  6: { 'reviews.quotes': 1750023636 },
  7: { 'privacy.parts': -1452416100 },
}
const print = (v: unknown) => [...JSON.stringify(v)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)
/** Brings anything that was saved, by any version of the site, into the form of today: missing parts are filled in, and values that make no sense are put right (see clean.ts). lost: where that happened. */
export function mend(raw: unknown): { c: Content; lost: string[] } {
  const s = structuredClone(START), out = s as unknown as Record<string, any>; if (raw == null) return { c: s, lost: [] }; if (typeof raw !== 'object' || Array.isArray(raw)) return { c: s, lost: ['all'] }
  const c = raw as Partial<Content>, was: Record<string, number> = Object.assign({}, ...Object.keys(WAS).reverse().filter(v => +v >= (c.v ?? 1)).map(v => WAS[+v])), mine = (path: string, v: unknown) => v !== undefined && !(path in was && print(v) === was[path])
  for (const [k, v] of Object.entries(c)) {
    if (k === 'v' || !Object.hasOwn(s, k)) continue
    if (Array.isArray(v) || typeof v !== 'object' || !v || Array.isArray(out[k])) { if (mine(k, v)) out[k] = v } else for (const [f, x] of Object.entries(v)) if (Object.hasOwn(out[k], f) && mine(k + '.' + f, x)) out[k][f] = x
  }
  const done = clean(s, START), n = done.c
  if (n.photos.some(p => GONE.test(p.src))) n.photos = [...structuredClone(START.photos), ...n.photos.filter(p => !GONE.test(p.src))]
  if (!c.v) n.spots = n.spots.map(x => ({ ...START.spots.find(y => y.id === x.id), ...x }))
  return done
}
let now = structuredClone(START), lost: string[] = []; const subs = new Set<() => void>(), tell = () => subs.forEach(f => f())
export const content = () => now
/** Parts of the saved content that could not be read. The admin page asks the owner to check them. */
export const unread = () => lost
export const useContent = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => now)
export async function load() { try { ({ c: now, lost } = mend(await read())) } catch (e) { console.error(e); lost = ['all'] } tell() }
let job = Promise.resolve()
/** Saves the content, or with null the one the site came with. Every version is also kept for the Undo page, starting with the one before the first save. If that fails, the content is saved all the same. */
export async function save(c: Content | null) {
  const before = now, next = structuredClone(c ?? START); await write(c); now = next; lost = []; tell()
  job = job.then(async () => { if (!(await versions()).length) await keepVersion(before, []); await keepVersion(next, c ? changes(before, next).map(x => x.text) : ['Start over: everything went back to the original content']) }).catch(e => console.error(e))
}
/** The versions, once the last save is among them. */
export const past = () => job.then(versions)
void load(); watch(() => void load())
