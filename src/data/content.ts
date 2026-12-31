import type { BlogArticle } from '../types/catalog';
import { SITE_CONFIG } from './siteConfig';

export const FAQ_ITEMS: Array<{ category: string; question: string; answer: string }> = [
  {
    category: 'Fitment & Verification',
    question: 'How do I confirm a part fits my exact Australian vehicle?',
    answer:
      'Use our 4-step Vehicle Fitment Finder (Year, Make, Model, and Engine Code) in the top bar. Every consolidated product page automatically displays a Confirmed Fit status and a complete Vehicle Compatibility Matrix showing exact chassis series (e.g., GUN126R, PX2, VF) and OEM cross-reference numbers. If you are unsure, message our Burton SA parts desk on WhatsApp with your 17-character VIN or Australian registration number.',
  },
  {
    category: 'Fitment & Verification',
    question: 'Will using aftermarket Ryco, Bendix, or Penrite parts void my new car warranty?',
    answer:
      'No. Under the Australian Consumer Law (ACCC), vehicle manufacturers cannot void your statutory warranty simply because you service your vehicle using quality aftermarket parts that meet or exceed OEM specifications. Every service kit and component includes an official Australian GST tax invoice from AUS AUTO SPARES PTY LTD (an ABN-verified Australian proprietary company).',
  },
  {
    category: 'Payment Methods',
    question: 'Which payment methods do you accept? Do you accept PayPal or credit cards?',
    answer:
      'We operate strictly on low-overhead direct payment rails so we can pass wholesale pricing directly to Australian drivers and workshops. We accept Direct Bank Transfer (EFT / PayID / OSKO), Cryptocurrency (Bitcoin BTC & USDT TRC20/ERC20 with an automatic 5% checkout discount), Buy Now Pay Later (Zip Money & Afterpay), and Direct WhatsApp Order Concierge. We do not accept credit/debit card gateways or PayPal.',
  },
  {
    category: 'Shipping & ADG 7.8 Freight',
    question: 'How much is shipping across Australia and what qualifies for free delivery?',
    answer:
      'Standard nationwide shipping via AusPost Express, StarTrack, or TNT is a flat $14.95 AUD, and FREE on orders over $199 AUD for standard automotive parts. Bulky freight (tow bars, exhaust systems, lift kits, towing mirrors) and ADG 7.8 Dangerous Goods (automotive batteries, engine oils, coolants, and workshop aerosols) require dedicated road freight handling and are excluded from free express air shipping.',
  },
  {
    category: 'Shipping & ADG 7.8 Freight',
    question: 'Why are automotive batteries and oils shipped via road freight only?',
    answer:
      'Under the Australian Dangerous Goods Code (ADG 7.8), lead-acid/AGM starter batteries (Class 8), lithium auxiliary batteries (Class 9 UN3480), engine oils, and pressurised aerosols cannot legally travel on domestic air freight or to Australia Post PO Boxes. We dispatch all DG items via licensed StarTrack and TNT Road Express directly to physical residential or workshop addresses nationwide.',
  },
  {
    category: 'Compliance & Warranty',
    question: 'Are your exhausts, DPFs, brake components, and headlights ADR compliant?',
    answer:
      'Yes. All road-going replacement braking parts (ADR 31/04), Euro-5 DPFs and catalytic converters (ADR 79/04), tow bars (ADR 62/02), and RHD headlight assemblies (ADR 46/00) are clearly marked with their applicable Australian Design Rules compliance. Off-road-only LED conversion globes are explicitly labelled for private or off-road use.',
  },
  {
    category: 'Wholesale & Trade',
    question: 'Do you supply mechanical workshops, fleet managers, and 4x4 fitters?',
    answer:
      'Yes. Australian ABN-registered mechanical workshops, auto electricians, and fleet operators can apply on our Wholesale / Trade Accounts page for tiered trade pricing, consolidated pallet freight from our Burton SA and Brisbane QLD dispatch hubs, and priority OEM VIN cross-referencing.',
  },
];

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'toyota-hilux-1gd-ftv-service-guide-australia',
    title: 'Toyota HiLux GUN126R 1GD-FTV 2.8L Logbook Service & DPF Oil Guide',
    category: 'Diesel Servicing',
    readMinutes: 6,
    publishedDate: '12 Dec 2026',
    excerpt:
      'Why choosing the wrong engine oil destroys 1GD-FTV Diesel Particulate Filters, plus the exact OEM filter numbers and 10,000km intervals for Australian touring conditions.',
    author: 'Callum Reid',
    authorRole: 'Lead Diesel Parts Technician, Burton SA',
    image: SITE_CONFIG.assets.serviceFiltration,
    sections: [
      {
        heading: '1. Always Specify ACEA C2 / C3 Low-SAPS Oil',
        body: 'The Toyota 2.8L 1GD-FTV common-rail diesel fitted to GUN126R HiLux and GDJ150R Prado relies on an active DPF with a 5th fuel injector. Using conventional high-ash diesel oil quickly clogs the silicon carbide DPF substrate, triggering forced regeneration loops and limp mode. Stick strictly to 5W-30 ACEA C2/C3 or JASO DL-1 full synthetic formulations such as Penrite Enviro+ 5W-30.',
      },
      {
        heading: '2. Common-Rail Fuel Filtration for Outback Diesel',
        body: 'Australian regional fuel bowsers can carry microscopic water contamination that scores high-pressure piezo injectors. Replace your primary 2-micron fuel filter element every 20,000km (or every 10,000km if towing off-road) and inspect the water-trap drain sensor during every oil change.',
      },
      {
        heading: '3. OEM Cross-Reference Checklist',
        body: 'Before clicking checkout, always verify your build plate engine code (1GD-FTV 2.8L vs 2GD-FTV 2.4L vs earlier KUN26R 1KD-FTV 3.0L). Our consolidated SKU pages map exact cartridge dimensions and sump plug crush washers to your saved vehicle.',
      },
    ],
  },
  {
    slug: 'slotted-vs-standard-brake-rotors-towing-australia',
    title: 'Slotted vs Standard Brake Rotors for 3.5-Tonne Caravan Towing in Australia',
    category: 'Brakes & Towing',
    readMinutes: 5,
    publishedDate: '04 Dec 2026',
    excerpt:
      'Descending steep Australian ranges like the Toowoomba Range or Clyde Mountain with a 3-tonne van pushes factory brakes past 500°C. Here is how T2 slotted iron rotors prevent brake fade.',
    author: 'Tahlia Mercer',
    authorRole: '4x4 & Towing Specialist',
    image: SITE_CONFIG.assets.brakes,
    sections: [
      {
        heading: 'Managing Thermal Stress Under Heavy GVM',
        body: 'Standard rotors rely on smooth faces that trap out-gassing friction resins between pad and disc during prolonged downhill braking. Bi-symmetrical slotted rotors such as DBA T2 Street Series continuously wipe glaze and vent gas while Kangaroo Paw internal vanes pump 20% more cooling airflow.',
      },
      {
        heading: 'Pair Rotors with Heavy-Duty Ceramic Pads & Fresh DOT 4 Fluid',
        body: 'Upgrading rotors without addressing brake fluid boiling point leaves pedal fade on the table. Flush old moisture-laden fluid with Super DOT 4 synthetic fluid and match slotted rotors with Bendix 4WD/SUV or Brembo ceramic compound pads.',
      },
      {
        heading: 'Do Not Neglect Proportional Electric Trailer Brakes',
        body: 'An ADR 38/05 proportional brake controller like the Redarc Tow-Pro Elite ensures your caravan carries its own deceleration load smoothly rather than overheating your tow vehicle front axle.',
      },
    ],
  },
  {
    slug: 'australian-dangerous-goods-adg-7-8-battery-oil-freight',
    title: 'Understanding ADG 7.8 Freight Rules for Car Batteries & Oils Online',
    category: 'Compliance & Freight',
    readMinutes: 4,
    publishedDate: '21 Nov 2026',
    excerpt:
      'Why AGM starter batteries, LiFePO4 dual batteries, and workshop aerosols travel via dedicated road express in Australia — and how we keep national transit fast.',
    author: 'Marko Vidovic',
    authorRole: 'Logistics & Compliance Manager, AUS AUTO SPARES PTY LTD',
    image: SITE_CONFIG.assets.batteriesElectrical,
    sections: [
      {
        heading: 'What Qualifies Under ADG 7.8?',
        body: 'Under edition 7.8 of the Australian Dangerous Goods Code, wet-cell and AGM batteries (Class 8), Lithium Iron Phosphate dual batteries (Class 9 UN3480), flammable brake cleaners (Class 2.1), and bulk lubricants require UN-certified spill containment cartons and placarded road linehaul.',
      },
      {
        heading: 'How to Ensure Smooth Delivery',
        body: 'Always enter a physical street or mechanical workshop address at checkout rather than a PO Box or Parcel Locker when ordering batteries or fluids. Our Burton SA dispatch centre dispatches daily road linehaul into Melbourne, Sydney, Brisbane, Perth, and regional depots.',
      },
    ],
  },
];
