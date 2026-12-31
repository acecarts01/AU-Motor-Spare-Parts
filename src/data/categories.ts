import type { Category } from '../types/catalog';

export const CATEGORIES: Category[] = [
  {
    id: 'cat-01',
    slug: 'service-filtration',
    name: 'Service & Filtration',
    shortName: 'Service & Filters',
    description:
      'OEM-grade oil, air, cabin pollen, and diesel fuel filters, wiper blades, iridium spark plugs, glow plugs, and complete logbook service kits.',
    targetSkuCount: 80,
    subcategories: [
      'Oil Filters',
      'Air Filters',
      'Cabin & Pollen Filters',
      'Fuel & Diesel Filters',
      'Complete Service Kits',
      'Spark & Glow Plugs',
      'Wiper Blades',
    ],
    image: '/images/categories/service-filtration.webp',
  },
  {
    id: 'cat-02',
    slug: 'engine-drivetrain-cooling',
    name: 'Engine, Drivetrain & Cooling',
    shortName: 'Engine & Cooling',
    description:
      'Timing belt and chain kits, alloy radiators, water pumps, thermostats, cylinder head gaskets, heavy-duty clutches, CV axles, alternators, and starter motors.',
    targetSkuCount: 95,
    subcategories: [
      'Timing Belt & Chain Kits',
      'Radiators & Cooling',
      'Water Pumps & Thermostats',
      'Gaskets & Seals',
      'Engine Mounts',
      'Clutches & Flywheels',
      'CV Axles & Driveshafts',
      'Alternators & Starters',
    ],
    image: '/images/categories/engine-drivetrain-cooling.webp',
  },
  {
    id: 'cat-03',
    slug: 'brakes',
    name: 'Brakes',
    shortName: 'Brakes',
    description:
      'Low-dust ceramic & heavy-duty 4WD brake pads, standard and T2/T3 slotted ventilated rotors, calipers, rear shoes and drums, braided hoses, and wear sensors.',
    targetSkuCount: 55,
    subcategories: [
      'Brake Pads',
      'Slotted & Standard Rotors',
      'Pad & Rotor Combo Kits',
      'Brake Calipers',
      'Brake Shoes & Drums',
      'Brake Hoses & Sensors',
    ],
    image: '/images/categories/brakes.webp',
  },
  {
    id: 'cat-04',
    slug: 'batteries-auto-electrical',
    name: 'Batteries & Auto Electrical',
    shortName: 'Batteries & Electrical',
    description:
      'Australian-spec AGM, EFB, and calcium starter & deep-cycle batteries (ADG 7.8 road freight), ignition coils, O2/MAF/ABS wheel speed sensors, relays, and switches.',
    targetSkuCount: 50,
    subcategories: [
      'AGM & Starter Batteries',
      'Deep-Cycle 4x4 Batteries',
      'Ignition Coils',
      'O2, MAF & Engine Sensors',
      'ABS & Wheel Speed Sensors',
      'Relays & Switches',
    ],
    image: '/images/categories/batteries-auto-electrical.webp',
    adgRelevant: true,
  },
  {
    id: 'cat-05',
    slug: 'suspension-steering',
    name: 'Suspension & Steering',
    shortName: 'Suspension & Steering',
    description:
      'Gas shock absorbers, MacPherson struts, raised & standard coil springs, forged control arms, tie rod ends, ball joints, hub wheel bearings, and sway bar links.',
    targetSkuCount: 40,
    subcategories: [
      'Shock Absorbers & Struts',
      'Coil Springs',
      'Control Arms & Ball Joints',
      'Tie Rod Ends & Rack Ends',
      'Wheel Bearings & Hubs',
      'Sway Bar Links & Bushings',
    ],
    image: '/images/categories/suspension-steering.webp',
  },
  {
    id: 'cat-06',
    slug: 'exhaust-emissions',
    name: 'Exhaust & Emissions',
    shortName: 'Exhaust & Emissions',
    description:
      'ADR-compliant catalytic converters, Diesel Particulate Filters (DPFs), stainless performance mufflers, EGR valves, multi-layer exhaust gaskets, clamps, and hangers.',
    targetSkuCount: 35,
    subcategories: [
      'Diesel Particulate Filters (DPF)',
      'Catalytic Converters',
      'Mufflers & Cat-Back Systems',
      'EGR Valves & Coolers',
      'Exhaust Gaskets & Clamps',
    ],
    image: '/images/categories/exhaust-emissions.webp',
  },
  {
    id: 'cat-07',
    slug: '4x4-touring-towing',
    name: '4x4, Touring & Towing',
    shortName: '4x4 & Towing',
    description:
      'Heavy-duty ADR-rated tow bars, proportional electric trailer brake controllers, polyethylene snorkels, 2-inch lift kits, roof racks, recovery boards, and UHF CB gear.',
    targetSkuCount: 40,
    subcategories: [
      'Tow Bars & Wiring Looms',
      'Trailer Brake Controllers',
      '4x4 Snorkels',
      '2-Inch Suspension Lift Kits',
      'Roof Racks & Recovery',
      'UHF CB Radios & Antennas',
    ],
    image: '/images/categories/4x4-touring-towing.webp',
  },
  {
    id: 'cat-08',
    slug: 'body-mirrors-exterior',
    name: 'Body, Mirrors & Exterior',
    shortName: 'Body & Exterior',
    description:
      'Towing & standard side mirrors, power window regulators, exterior door handles, bonnet & tailgate gas struts, front grilles, and moulded mud flaps.',
    targetSkuCount: 30,
    subcategories: [
      'Side & Towing Mirrors',
      'Window Regulators',
      'Door Handles',
      'Bonnet & Tailgate Gas Struts',
      'Grilles & Mud Flaps',
    ],
    image: '/images/categories/body-mirrors-exterior.webp',
  },
  {
    id: 'cat-09',
    slug: 'lighting-globes',
    name: 'Lighting & Globes',
    shortName: 'Lighting & Globes',
    description:
      'ADR-approved H1/H4/H7/H11 halogen & LED globes, OEM-fitment headlight and tail light assemblies, and high-output 4x4 LED driving light bars & spotlights.',
    targetSkuCount: 25,
    subcategories: [
      'Headlight Globes (H1/H4/H7/H11)',
      'Headlight Assemblies',
      'Tail Light Assemblies',
      '4x4 LED Light Bars & Spotlights',
    ],
    image: '/images/categories/lighting-globes.webp',
  },
  {
    id: 'cat-10',
    slug: 'air-conditioning-heating',
    name: 'Air Conditioning & Heating',
    shortName: 'A/C & Heating',
    description:
      'Australian summer-rated A/C compressors, parallel-flow condensers, heater blower motors, resistor packs, cabin blend door actuators, and receiver driers.',
    targetSkuCount: 25,
    subcategories: [
      'A/C Compressors',
      'A/C Condensers',
      'Blower Motors & Resistors',
      'Cabin Blend Actuators',
    ],
    image: '/images/categories/air-conditioning-heating.webp',
  },
  {
    id: 'cat-11',
    slug: 'oils-fluids-chemicals',
    name: 'Oils, Fluids & Chemicals',
    shortName: 'Oils & Fluids',
    description:
      'Full-synthetic 5W-30, 0W-20, 10W-40 & C3 DPF-safe low-SAPS engine oils, OAT long-life coolants, multi-vehicle ATF, DOT 4 brake fluids, and workshop degreasers (ADG 7.8).',
    targetSkuCount: 25,
    subcategories: [
      'DPF-Safe Diesel Engine Oils',
      'Full Synthetic Petrol Oils',
      'Coolants & Antifreeze',
      'ATF & Gear Oils',
      'Brake Fluid & Cleaners',
    ],
    image: '/images/categories/oils-fluids-chemicals.webp',
    adgRelevant: true,
  },
  {
    id: 'cat-12',
    slug: 'tools-garage-equipment',
    name: 'Tools & Garage Equipment',
    shortName: 'Tools & Garage',
    description:
      'Calibrated torque wrenches, Australian-vehicle OBD2 bi-directional scan tools, low-profile trolley jacks, heavy-duty axle stands, glow plug sockets, and oil drain pans.',
    targetSkuCount: 20,
    subcategories: [
      'Torque Wrenches & Sockets',
      'OBD2 Diagnostic Scanners',
      'Trolley Jacks & Axle Stands',
      'Oil Service & Fluid Tools',
    ],
    image: '/images/categories/tools-garage-equipment.webp',
  },
];

export const CATEGORY_BY_SLUG = new Map<string, Category>(
  CATEGORIES.map((c) => [c.slug, c])
);

export const CATEGORY_BY_ID = new Map<string, Category>(
  CATEGORIES.map((c) => [c.id, c])
);
