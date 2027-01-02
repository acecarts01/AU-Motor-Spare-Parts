// Picks on-page keywords from the Semrush pool. Run: npx tsx docs/build-page-seo.mts
import { readFileSync, writeFileSync } from 'node:fs';
import { CATEGORIES } from '../src/data/categories';
import { FITMENTS } from '../src/data/fitments';
import { PRODUCTS } from '../src/data/products';
import { VEHICLES } from '../src/data/vehicles';
import { BRANDS, brandsOf, SUBCATEGORIES } from '../src/data/taxonomy';

type Kw = { kw: string; vol: number; kd: number; intent: string };

const GROUPS = `oil filter wrench|oil filter tool
oil filter
cabin air filter|cabin filter|pollen filter
air filter
fuel filter|diesel filter
wiper blade|wiper
spark plug
glow plug relay
glow plug
service kit|filter kit
timing chain
timing belt
radiator
water pump
thermostat
gasket
engine mount
clutch
cv axle|cv joint|cv shaft|drive shaft|driveshaft
alternator
starter motor
brake pad
disc rotor|brake rotor|brake disc|rotor
brake caliper|caliper
brake shoe
brake drum
brake hose|brake line
brake controller
brake fluid
brake cleaner|parts cleaner
car battery|battery
ignition coil
maf sensor|air flow sensor|mass air flow sensor|mass airflow sensor
oxygen sensor|o2 sensor
abs sensor|wheel speed sensor
relay
gas strut
shock absorber|shock|strut
coil spring
control arm|ball joint
tie rod|rack end
wheel bearing|wheel hub|hub bearing
sway bar link|sway bar
diesel particulate filter|dpf
catalytic converter
muffler|exhaust system|exhaust
egr valve|egr cooler|egr
towbar|tow bar
snorkel
lift kit
roof rack|roof tray|roof crossbar
recovery track
uhf radio|cb radio|uhf
uhf antenna|antenna
towing mirror
window regulator
door handle|tailgate handle
grille
mud flap
headlight globe|headlight bulb|led headlight
headlight assembly|headlight
tail light
light bar
spotlight|driving light
ac compressor|a c compressor|air conditioning compressor
ac condenser|a c condenser|condenser
blower motor
blend door actuator|actuator
engine oil|diesel oil|motor oil
transmission fluid|gear oil|diff oil|cvt fluid|atf
coolant
torque wrench
socket set|spark plug socket|socket
scan tool|obd2 scanner|obd scanner|obd2
trolley jack
axle stand|jack stand
drain pan`.split('\n').map((l) => l.split('|'));

const norm = (s: string) =>
  ' ' +
  s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    .split(' ')
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !['bosch', 'brakes'].includes(w) ? w.slice(0, -1) : w === 'brakes' ? 'brake' : w))
    .join(' ') +
  ' ';

const PHRASES = GROUPS.flatMap((g, id) => g.map((p) => ({ id, p: norm(p) }))).sort((a, b) => b.p.length - a.p.length);

function groupsIn(text: string): Set<number> {
  let t = norm(text);
  const found = new Set<number>();
  for (const { id, p } of PHRASES) {
    if (t.includes(p)) {
      found.add(id);
      t = t.split(p).join(' | ');
    }
  }
  return found;
}

const words = (s: string) => norm(s).trim().split(' ');
const GENERIC = new Set(words(
  'buy for sale online price australia au cheap best genuine replacement aftermarket oem new car vehicle auto automotive 4x4 4wd ute set kit pair the a and of my diesel petrol engine heavy duty performance premium quality 12v shop deal order'
));
const phraseWords = (groups: Set<number>) =>
  new Set(PHRASES.filter((p) => groups.has(p.id)).flatMap((p) => p.p.trim().split(' ')));

const pool: Kw[] = (JSON.parse(readFileSync('docs/keywords-clean.json', 'utf8')) as Kw[]).filter(
  (k) => k.vol >= 10 && k.kd >= 1 && k.kd <= 28
);
const map = JSON.parse(readFileSync('docs/keyword-map-data.json', 'utf8'));
const homeEntry = map.find((p: any) => p.type === 'homepage');

const used = new Set<string>([homeEntry.primary, ...homeEntry.supporting, ...homeEntry.tags].map((k: Kw) => norm(k.kw)));

const vehicleById = new Map(VEHICLES.map((v) => [v.vehicle_id, v]));
const vehicleWords = (ids: string[]) =>
  new Set(ids.flatMap((id) => {
    const v = vehicleById.get(id);
    return v ? words(`${v.make} ${v.model} ${v.series} ${v.engine_code}`).filter((w) => w.length > 1) : [];
  }));
const ALL_VEHICLE_WORDS = vehicleWords(VEHICLES.map((v) => v.vehicle_id));

const tier = (intent: string, order: string[]) => {
  const i = order.findIndex((x) => intent.includes(x));
  return i === -1 || (intent.includes('I') && order[i] !== 'T') ? -1 : i;
};

function candidates(groups: Set<number>, brands: Set<string>, vehicles: Set<string>, name: string, order: string[]) {
  const nameWords = new Set(words(name));
  const partWords = phraseWords(groups);
  return pool
    .map((k) => {
      const t = tier(k.intent, order);
      if (t < 0) return null;
      const g = groupsIn(k.kw);
      if (!g.size || ![...g].every((x) => groups.has(x))) return null;
      const w = words(k.kw);
      if (!w.every((x) => GENERIC.has(x) || partWords.has(x) || brands.has(x) || vehicles.has(x))) return null;
      if (['front', 'rear'].some((x) => w.includes(x) && !nameWords.has(x))) return null;
      const specific = w.filter((x) => brands.has(x) || vehicles.has(x)).length;
      return { k, score: [t, -specific, -k.vol, k.kd] };
    })
    .filter((x): x is { k: Kw; score: number[] } => x !== null)
    .sort((a, b) => a.score.reduce((r, v, i) => r || v - b.score[i], 0))
    .map((x) => x.k);
}

type Pick = { primary?: string; supporting: string[]; tags: string[] };

// Every page gets a main keyword before any page gets supporting ones; tags come last.
function assign(...groups: { slug: string; list: Kw[] }[][]) {
  const out = groups.map((pages) => Object.fromEntries(pages.map((p) => [p.slug, { supporting: [], tags: [] } as Pick])));
  const queue = groups.flatMap((pages, g) =>
    [...pages].sort((x, y) => x.list.length - y.list.length).map((p) => ({ ...p, pick: out[g][p.slug] }))
  );
  const take = (list: Kw[], put: (kw: string) => void) => {
    const next = list.find((k) => !used.has(norm(k.kw)));
    if (!next) return;
    used.add(norm(next.kw));
    put(next.kw);
  };
  for (const p of queue) take(p.list, (k) => (p.pick.primary = k));
  for (const field of ['supporting', 'tags'] as const)
    for (let i = 0; i < 5; i++)
      for (const p of queue) if (p.pick.primary) take(p.list, (k) => p.pick[field].push(k));
  return out;
}

const [categories] = assign(
  CATEGORIES.map((c) => ({
    slug: c.slug,
    list: candidates(
      groupsIn([c.description, ...c.subcategories].join(' , ').replace(/DPF-Safe/gi, '')),
      new Set(PRODUCTS.filter((p) => p.category_slug === c.slug).flatMap((p) => words(p.brand))),
      ALL_VEHICLE_WORDS,
      'front rear',
      ['N', 'T', 'C']
    ),
  }))
);

// Only groups found in a good share of the parts, so "compressor with clutch" does not make a clutch page.
const commonGroups = (names: string[]) => {
  const counts = new Map<number, number>();
  for (const n of names) for (const g of groupsIn(n)) counts.set(g, (counts.get(g) ?? 0) + 1);
  return new Set([...counts].filter(([, c]) => c >= names.length * 0.3).map(([g]) => g));
};

const subcategoryPages = (
  SUBCATEGORIES.map((s) => {
    const parts = PRODUCTS.filter((p) => p.category_slug === s.categorySlug && p.subcategory_id === s.name);
    const groups = new Set([...commonGroups(parts.map((p) => p.part_name)), ...groupsIn(s.name)]);
    return {
      slug: `${s.categorySlug}/${s.slug}`,
      list: candidates(groups, new Set(parts.flatMap((p) => words(p.brand))), ALL_VEHICLE_WORDS, 'front rear', ['N', 'T', 'C']),
    };
  })
);

const brandPages = (
  BRANDS.map((b) => {
    const parts = PRODUCTS.filter((p) => brandsOf(p.brand).includes(b.name));
    const groups = new Set(parts.flatMap((p) => [...groupsIn(p.part_name)]));
    const brandWords = words(b.name);
    const vehicles = vehicleWords(FITMENTS.filter((f) => parts.some((p) => p.sku === f.sku)).map((f) => f.vehicle_id));
    const allowed = new Set([...GENERIC, ...phraseWords(groups), ...brandWords, ...vehicles, 'accessory', 'product', 'australia']);
    return {
      slug: b.slug,
      list: pool
        .filter((k) => {
          const w = words(k.kw);
          if (!brandWords.every((x) => w.includes(x)) || !w.every((x) => allowed.has(x))) return false;
          if (![...groupsIn(k.kw)].every((g) => groups.has(g))) return false;
          // A one-word brand name alone ("safari", "launch") needs proof it means car parts.
          return brandWords.length > 1 || groupsIn(k.kw).size > 0 || w.includes('part') || w.includes('australia');
        })
        .filter((k) => tier(k.intent, ['N', 'T', 'C']) >= 0)
        .sort((a, c) => tier(a.intent, ['N', 'T', 'C']) - tier(c.intent, ['N', 'T', 'C']) || c.vol - a.vol || a.kd - c.kd),
    };
  })
);

const productPages = (
  PRODUCTS.map((p) => ({
    slug: p.slug,
    list: candidates(
      groupsIn(p.part_name),
      new Set(words(p.brand)),
      vehicleWords(FITMENTS.filter((f) => f.sku === p.sku).map((f) => f.vehicle_id)),
      p.part_name,
      ['T', 'C', 'N']
    ),
  }))
);

const [subcategories, brands, products] = assign(subcategoryPages, brandPages, productPages);

writeFileSync('src/data/pageSeo.json', JSON.stringify({ categories, subcategories, brands, products }, null, 1) + '\n');

for (const [label, set] of [['categories', categories], ['subcategories', subcategories], ['brands', brands], ['products', products]] as const) {
  const v = Object.values(set);
  console.log(label, v.length, 'with main keyword:', v.filter((x) => x.primary).length, 'with all 5 supporting:', v.filter((x) => x.supporting.length === 5).length);
}
for (const [s, x] of Object.entries(categories)) console.log(s, '|', x.primary, '|', x.supporting.join('; '));
console.log(Object.entries(subcategories).map(([s, x]) => `${s.split('/')[1]}: ${x.primary ?? '-'}`).join(' | '));
console.log(Object.entries(brands).map(([s, x]) => `${s}: ${x.primary ?? '-'}`).join(' | '));
console.log(Object.entries(products).filter((_, i) => i % 17 === 0).map(([s, x]) => `${s} => ${x.primary ?? '-'} | ${x.supporting.slice(0, 2).join('; ')}`).join('\n'));
