import { WwiiAmmunitionCategory, WwiiEquipment } from './types';

export const WWII_SELECTION_CRITERIA = {
  title: 'Curatorial Standard: Measuring Historical Engineering Impact',
  summary:
    'In museum historiography, famous equipment is not automatically the most effective. Chronos evaluates WWII aircraft, warships, and armoured vehicles using six empirical engineering criteria rather than romantic myth.',
  criteria: [
    {
      name: 'Industrial Scalability',
      detail: 'Could national factories mass-produce the design rapidly using available alloys, labour, and tooling (e.g., T-34, M4 Sherman, Fletcher-class)?',
    },
    {
      name: 'Field Maintainability',
      detail: 'How quickly could forward mechanics replace engines, transmissions, or damaged panels under mud, snow, salt spray, or jungle conditions?',
    },
    {
      name: 'Doctrinal & Strategic Fit',
      detail: 'Did the platform match the actual distances, fuels, and operational missions required by its nation (e.g., P-51 escort range, USS Enterprise damage control)?',
    },
    {
      name: 'Upgrade Potential',
      detail: 'Could the basic airframe, hull, or turret ring accept stronger engines, radar, or guns across six years of rapid escalation (e.g., Spitfire, Panzer IV, HMS Warspite)?',
    },
    {
      name: 'Crew Ergonomics & Survivability',
      detail: 'Did visibility, hatch placement, radios, escape routes, and damage-control compartments protect trained personnel?',
    },
    {
      name: 'Strategic Cost-Effectiveness',
      detail: 'Heavy bespoke designs like Yamato or Tiger II imposed enormous steel, fuel, and logistics burdens relative to tactical returns.',
    },
  ],
};

export const WWII_AMMUNITION_CATEGORIES: WwiiAmmunitionCategory[] = [
  {
    id: 'ammo-ap',
    code: 'AP / APCBC',
    name: 'Armour-Piercing (Solid Kinetic Shot)',
    eraContext: 'Primary anti-tank & naval heavy shell architecture (1939–1945)',
    physicalPrinciple:
      'Relies purely on high kinetic energy (KE = ½mv²) concentrated onto a hardened steel tip to punch through homogeneous or face-hardened armour plate. Capped variants (APCBC) added a soft piercing cap to prevent shatter against hard surfaces plus a ballistic windshield.',
    typicalHistoricalUse:
      'Naval battleship engagements and tank-versus-tank duels by 75mm, 76mm, 85mm, and 88mm ordnance.',
    engineeringTradeoffs:
      'Excels against flat or moderately sloped steel at medium range, but contains little or no bursting charge against soft structures or infantry compared to HE.',
  },
  {
    id: 'ammo-he',
    code: 'HE',
    name: 'High-Explosive (Blast & Fragmentation)',
    eraContext: 'Most widely expended artillery & tank shell of WWII (~70%+ of medium-tank loads)',
    physicalPrinciple:
      'Thin-walled steel casing packed with cast explosive compound (such as TNT or Amatol) designed to detonate on impact or via timed/proximity fuzes, projecting shockwaves and steel fragments.',
    typicalHistoricalUse:
      'Field artillery barrages, clearing anti-tank gun emplacements, bunkers, trucks, and coastal defences.',
    engineeringTradeoffs:
      'High-velocity thin barrels prioritized armour penetration over HE volume, whereas versatile medium tanks like the M4 Sherman’s 75mm and T-34 balanced strong HE blast capacity.',
  },
  {
    id: 'ammo-heat',
    code: 'HEAT',
    name: 'High-Explosive Anti-Tank (Shaped Charge)',
    eraContext: 'Introduced mid-war for infantry rockets (Bazooka, PIAT, Panzerfaust) and low-velocity guns',
    physicalPrinciple:
      'Applies the physical Munroe effect: an explosive cavity lined with a conical metal liner focuses detonation energy into a hyper-velocity copper/metal jet that penetrates steel by hydrodynamic pressure rather than impact speed.',
    typicalHistoricalUse:
      'Enabled short-barreled assault guns (like Semovente 75/18 or early Panzer IV) and portable infantry tubes to defeat thick tank armour regardless of range.',
    engineeringTradeoffs:
      'Spinning from rifled barrels dispersed the focused jet, reducing effectiveness until fin-stabilized postwar shells solved the physics problem; spaced "Schürzen" side skirts could disrupt early jets.',
  },
  {
    id: 'ammo-apcr',
    code: 'APCR / APDS',
    name: 'Sub-Caliber High-Velocity (Tungsten Core)',
    eraContext: 'Mid-to-late war response to thicker heavy tank frontal armour',
    physicalPrinciple:
      'Pairs a small, ultra-dense tungsten-carbide penetrator inside a lightweight aluminum body (APCR) or discarding petal sabot (British APDS, 1944). Lower mass yields vastly higher muzzle velocity while concentrating energy onto a tiny impact area.',
    typicalHistoricalUse:
      'Issued selectively in small numbers to British 17-pounder, US 76mm, Soviet 85mm, and German 75mm/88mm crews.',
    engineeringTradeoffs:
      'Light APCR decelerated rapidly over long range due to aerodynamic drag, whereas APDS discarded its outer collar after leaving the barrel to preserve velocity—though tungsten remained critically scarce worldwide.',
  },
];

export const WWII_EQUIPMENT: WwiiEquipment[] = [
  // ================= AIRCRAFT (10) =================
  {
    id: 'spitfire',
    name: 'Supermarine Spitfire',
    designation: 'Mk I – Mk XXIV Single-Seat Fighter',
    category: 'aircraft',
    subType: 'Interceptor & Air-Superiority Fighter',
    country: 'United Kingdom',
    manufacturer: 'Supermarine (Vickers-Armstrongs)',
    firstAppearance: 'First flight: 5 March 1936 · Service: August 1938',
    productionCount: '20,351 airframes (all variants)',
    historicalRole: 'Short-to-medium range interceptor, fleet carrier fighter (Seafire), and high-altitude photo reconnaissance.',
    notableOperations: ['Dunkirk Air Cover (1940)', 'Battle of Britain (1940)', 'Defence of Malta (1942)', 'Normandy Air Superiority (1944)'],
    plateId: 'airfield-hangar',
    geometryProfile: 'fighter-elliptical',
    specs: [
      { label: 'Powerplant (Mk IX)', value: 'Rolls-Royce Merlin 61 V-12 (1,565 hp)' },
      { label: 'Top Speed', value: '657 km/h (408 mph) at altitude' },
      { label: 'Combat Radius', value: '~700 km (435 mi) internal fuel' },
      { label: 'Wingspan / Length', value: '11.23 m / 9.12 m' },
    ],
    designCharacteristics: [
      'Thin, stressed-skin semi-elliptical wing minimized induced drag while housing cooling radiators and armament.',
      'Continuous Merlin-to-Griffon engine upgrades doubled available horsepower between 1938 and 1945.',
    ],
    strengths: [
      'Superb high-speed turn agility and harmonious control response.',
      'Extraordinary upgrade adaptability across 24 major marks.',
    ],
    limitations: [
      'Narrow-track inward-retracting landing gear required skilled ground handling.',
      'Short internal range made it unsuitable for deep bomber escort inside Germany.',
    ],
    whySuccessfulOrSignificant:
      'Rare among 1930s designs, the Spitfire remained frontline-competitive from 1939 to 1945 because chief designer R.J. Mitchell’s clean aerodynamic airframe tolerated massive power and weight growth.',
    interiorOverview: {
      title: 'Single-Seat Enclosed Cockpit Layout (Educational Overview)',
      summary: 'Compact pressurized or unpressurized cockpit prioritizing forward gunsight visibility and manual instrument monitoring.',
      stations: [
        'Reflector Sight & Windscreen: Armoured glass front panel above instrument coaming.',
        'Flight Instruments: Artificial horizon, altimeter, boost gauge, and spade-grip control column.',
        'Canopy & Escape Release: Sliding Perspex hood (later "bubble" cut-down rear fuselage) with quick jettison lever.',
      ],
    },
    components: [
      { id: 'merlin', name: 'Merlin / Griffon Engine Cowling', role: 'Propulsion', detail: 'Liquid-cooled V-12 driving a 3- or 4-blade constant-speed propeller.', anchor3D: [0, 0.05, 1.55] },
      { id: 'elliptical-wing', name: 'Elliptical Planform Wing', role: 'Aerodynamic Lift', detail: 'Minimizes wingtip vortex drag and houses armament bays and main landing gear.', anchor3D: [1.55, -0.05, 0.2] },
      { id: 'cockpit', name: 'Teardrop Canopy & Cockpit', role: 'Pilot Station', detail: 'Rear-sloping canopy over oxygen, radio, and flight instrumentation.', anchor3D: [0, 0.42, -0.2] },
      { id: 'empennage', name: 'Cantilever Tailplane & Rudder', role: 'Stability', detail: 'Rounded dorsal tail fin balancing high engine torque.', anchor3D: [0, 0.45, -1.9] },
    ],
    paintSchemes: [
      { id: 'bob-tls', name: '1940 Temperate Land (Dark Earth / Dark Green)', theatre: 'Battle of Britain', primaryHex: '#5c5340', secondaryHex: '#3f4a36', accentHex: '#b8c4c2', notes: 'Upper camouflage with Sky Type S undersurfaces.' },
      { id: 'normandy-stripes', name: '1944 Day Fighter + Invasion Stripes', theatre: 'NW Europe', primaryHex: '#636c70', secondaryHex: '#435043', accentHex: '#f1f5f9', notes: 'Ocean Grey / Dark Green with black-and-white Allied recognition bands.' },
      { id: 'med-sand', name: 'Mediterranean Desert / Malta Scheme', theatre: 'Malta & N. Africa', primaryHex: '#b8945e', secondaryHex: '#6e5236', accentHex: '#4ea1d3', notes: 'Middle Stone / Dark Earth over Azure Blue undersides.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Supermarine Spitfire Technical Dossier', detail: 'Air Ministry Pilot’s Notes & Flight Test logs.' }],
  },
  {
    id: 'hurricane',
    name: 'Hawker Hurricane',
    designation: 'Mk I – Mk IV Fighter & Fighter-Bomber',
    category: 'aircraft',
    subType: 'Air Defence & Tactical Strike Fighter',
    country: 'United Kingdom',
    manufacturer: 'Hawker Aircraft Ltd.',
    firstAppearance: 'First flight: 6 November 1935 · Service: December 1937',
    productionCount: '14,487 built (incl. Canada)',
    historicalRole: 'Primary Battle of Britain bomber-destroyer; later versatile night fighter, Malta defender, and Burma/Desert ground-attack aircraft.',
    notableOperations: ['Battle of France (1940)', 'Battle of Britain (60% of RAF victories)', 'Siege of Malta', 'North Africa & Burma'],
    plateId: 'airfield-hangar',
    geometryProfile: 'fighter-straight',
    specs: [
      { label: 'Powerplant', value: 'Rolls-Royce Merlin III / XX V-12 (1,030–1,280 hp)' },
      { label: 'Top Speed', value: '547 km/h (340 mph)' },
      { label: 'Wing Area / Span', value: '12.19 m wingspan · Thick cantilever airfoil' },
      { label: 'Undercarriage', value: 'Wide-track inward-folding gear' },
    ],
    designCharacteristics: [
      'Transitional construction combined a rugged Warren-truss steel-tube fuselage frame with fabric/metal skinning.',
      'Thick wing cross-section provided a rock-steady gun platform and wide landing-gear stance for rough grass fields.',
    ],
    strengths: [
      'Easier and faster to repair at forward grass strips than stressed-skin aircraft.',
      'Accounted for more enemy aircraft destroyed during the 1940 Battle of Britain than all other British defences combined.',
    ],
    limitations: [
      'Lower ceiling, climb rate, and top speed than the Bf 109 and Spitfire by 1941.',
    ],
    whySuccessfulOrSignificant:
      'Sydney Camm’s pragmatic transitional engineering gave Britain a combat-ready monoplane in large numbers exactly when 1940 survival hung in the balance.',
    interiorOverview: {
      title: 'Tubular Cockpit Architecture (Educational Overview)',
      summary: 'High-seated cockpit positioned above deep fuselage truss for strong forward visibility and rough-strip landing control.',
      stations: ['Armoured Seat Back', 'Reflector Sight Console', 'Wide-Stance Hydraulic Gear Quadrant'],
    },
    components: [
      { id: 'cowling', name: 'Merlin Nose & Radiator Bath', role: 'Cooling & Thrust', detail: 'Ventral chin-to-belly glycol radiator bath.', anchor3D: [0, -0.25, 0.35] },
      { id: 'thick-wing', name: 'Thick-Section Main Wing', role: 'Structural Stability', detail: 'Houses wide-track landing gear and fuel tanks.', anchor3D: [1.55, -0.08, 0.1] },
      { id: 'humpback', name: 'Fabric-Skinned Spine & Canopy', role: 'Fuselage', detail: 'Steel-tube internal frame allowing shells to pass cleanly without structural collapse.', anchor3D: [0, 0.38, -0.5] },
    ],
    paintSchemes: [
      { id: 'bob-303', name: 'No. 303 Squadron Battle of Britain', theatre: 'UK 1940', primaryHex: '#59503d', secondaryHex: '#3e4835', accentHex: '#c84b31', notes: 'Early-war brown/green camouflage.' },
      { id: 'seac-burma', name: 'SEAC Jungle Fighter-Bomber', theatre: 'Burma / Imphal 1944', primaryHex: '#4f4634', secondaryHex: '#2f4534', accentHex: '#9bd1e5', notes: 'Tropical Vokes chin dust filter configuration.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Hawker Hurricane Collections', detail: 'Fighter Command 1940 claim logs & SEAC maintenance records.' }],
  },
  {
    id: 'p51-mustang',
    name: 'North American P-51 Mustang',
    designation: 'P-51B / C / D Long-Range Escort Fighter',
    category: 'aircraft',
    subType: 'Long-Range Escort & Fighter-Bomber',
    country: 'United States',
    manufacturer: 'North American Aviation',
    firstAppearance: 'First flight: 26 October 1940 · P-51D service: 1944',
    productionCount: '15,586 built',
    historicalRole: 'All-weather long-range bomber escort over Germany and escort/ground strike in the Pacific.',
    notableOperations: ['Eighth Air Force Berlin Escorts (1944)', 'Normandy Interdiction', 'Iwo Jima–Tokyo B-29 Escorts (1945)'],
    plateId: 'airfield-hangar',
    geometryProfile: 'fighter-mustang',
    specs: [
      { label: 'Powerplant (P-51D)', value: 'Packard V-1650-7 Merlin V-12 (1,490 hp)' },
      { label: 'Top Speed', value: '703 km/h (437 mph) at 7,600 m' },
      { label: 'Ferry / Escort Range', value: '2,655 km (1,650 mi) with drop tanks' },
      { label: 'Wingspan', value: '11.28 m (Laminar-flow airfoil)' },
    ],
    designCharacteristics: [
      'Laminar-flow low-drag wing and Meredith-effect ventral radiator utilized exhaust heat for marginal net thrust gain.',
      'Marrying a US aerodynamic airframe to the British two-stage supercharged Merlin engine unlocked unmatched high-altitude escort endurance.',
    ],
    strengths: [
      'Could accompany heavy B-17s all the way to Berlin and back while outperforming Luftwaffe interceptors at 25,000+ ft.',
      'Bubble canopy (P-51D) gave 360-degree situational awareness.',
    ],
    limitations: [
      'Liquid-cooled engine and belly radiator were vulnerable to small-arms ground fire during low strafing.',
    ],
    whySuccessfulOrSignificant:
      'Solved the greatest operational crisis of the 1943–44 Combined Bomber Offensive—how to protect daylight bombers deep inside Germany—thereby breaking Luftwaffe air defence.',
    interiorOverview: {
      title: 'P-51D Bubble Canopy Ergonomic Cockpit (Educational Overview)',
      summary: 'All-round visibility canopy paired with oxygen system, K-14 gyroscopic computing sight, and rear fuselage fuel management.',
      stations: ['360° Teardrop Canopy', 'K-14 Sight & Instrument Panel', 'Aux Fuselage Fuel Tank Warning Indicator'],
    },
    components: [
      { id: 'packard-merlin', name: 'Packard V-1650 Nose Assembly', role: 'High-Altitude Power', detail: 'Two-stage supercharged Merlin engine driving 4-blade Hamilton Standard prop.', anchor3D: [0, 0.05, 1.6] },
      { id: 'laminar-wing', name: 'Laminar-Flow Wing & Drop Tanks', role: 'Long-Range Fuel', detail: 'Low-drag airfoil plus underwing pylons for external ferry tanks.', anchor3D: [1.5, -0.08, 0.15] },
      { id: 'belly-scoop', name: 'Ventral Radiator Scoop', role: 'Meredith Effect Cooling', detail: 'Uses heated cooling air expansion to offset radiator drag.', anchor3D: [0, -0.36, -0.35] },
      { id: 'bubble-canopy', name: 'D-Model Bubble Canopy', role: '360° Visibility', detail: 'Eliminated rear blind spots during high-altitude patrols.', anchor3D: [0, 0.45, -0.15] },
    ],
    paintSchemes: [
      { id: 'tuskegee-red', name: '332nd Fighter Group ("Red Tails" Natural Aluminum)', theatre: 'Mediterranean / Europe', primaryHex: '#b9c2ca', secondaryHex: '#b91c1c', accentHex: '#eab308', notes: 'Bare aluminum finish with distinctive red tail unit.' },
      { id: 'eighth-af', name: 'Eighth Air Force Olive / Checkered Nose', theatre: 'NW Europe 1944', primaryHex: '#4f5a44', secondaryHex: '#cbd5e1', accentHex: '#facc15', notes: 'Olive Drab upper coat with squadron nose markings.' },
    ],
    sources: [{ institution: 'National WWII Museum', title: 'P-51 Mustang & 332nd Fighter Group', detail: 'Eighth & Fifteenth Air Force escort mission records.' }],
  },
  {
    id: 'b17',
    name: 'Boeing B-17 Flying Fortress',
    designation: 'B-17G Four-Engine Heavy Bomber',
    category: 'aircraft',
    subType: 'Daylight Strategic Heavy Bomber',
    country: 'United States',
    manufacturer: 'Boeing / Douglas / Vega',
    firstAppearance: 'First flight: 28 July 1935 · Service: April 1938',
    productionCount: '12,731 built',
    historicalRole: 'High-altitude daylight precision/formation bombing over industrial Europe and maritime reconnaissance.',
    notableOperations: ['Schweinfurt–Regensburg Raids (1943)', 'Big Week (1944)', 'D-Day Preparatory Rail Strikes'],
    plateId: 'airfield-hangar',
    geometryProfile: 'bomber-4eng',
    specs: [
      { label: 'Powerplants', value: '4 × Wright R-1820 Cyclone radial engines (1,200 hp each)' },
      { label: 'Crew', value: '10 (Pilot, Co-pilot, Navigator, Bombardier, Engineer, Radio, 4 Gunners)' },
      { label: 'Wingspan / Length', value: '31.62 m / 22.66 m' },
      { label: 'Typical Bomb Load', value: '2,000–3,600 kg (short/long range)' },
    ],
    designCharacteristics: [
      'Rugged multi-spar wing and unpressurized high-altitude fuselage engineered with redundant manual cable runs to survive heavy flak and fighter hits.',
      'Turbocharged radial engines maintained rated power above 25,000 feet.',
    ],
    strengths: [
      'Legendary structural durability—numerous aircraft returned to England missing huge tail or wing sections.',
      'Combat box formations maximized mutual defensive fields of view.',
    ],
    limitations: [
      'Before long-range escort fighters arrived in 1944, unescorted formations suffered unsustainable crew losses.',
      'Unpressurized cabin forced crews to endure -40°C cold on heated suits and oxygen masks.',
    ],
    whySuccessfulOrSignificant:
      'Formed the daylight pillar of the Combined Bomber Offensive alongside the RAF’s nocturnal Avro Lancaster, exemplifying crew coordination and industrial endurance.',
    interiorOverview: {
      title: '10-Crew Unpressurized Heavy Airframe (Educational Overview)',
      summary: 'A narrow catwalk linked the plexiglass nose stations past the central bomb bay and radio room to the tail section.',
      stations: [
        'Nose Compartment: Navigator’s drift table & Norden optical bombsight station.',
        'Flight Deck & Dorsal Dome: Pilot, co-pilot, and flight engineer instrumentation.',
        'Radio Room & Waist Stations: Exposed waist windows manned in sub-zero slipstream.',
      ],
    },
    components: [
      { id: 'radials', name: '4 × Cyclone Turbocharged Radials', role: 'High-Altitude Propulsion', detail: 'Air-cooled radial engines resilient against cooling leaks.', anchor3D: [1.3, 0.05, 0.65] },
      { id: 'nose-plex', name: 'Glazed Bombardier Nose', role: 'Navigation & Optical Aiming', detail: 'Housed navigator charts and optical sighting glass.', anchor3D: [0, 0.08, 1.9] },
      { id: 'bombbay', name: 'Central Fuselage Bomb Bay', role: 'Payload Bay', detail: 'Narrow catwalk flanked by vertical rack shackles.', anchor3D: [0, -0.25, 0.1] },
      { id: 'dorsal-fin', name: 'Swept Vertical Stabilizer', role: 'Directional Control', detail: 'Iconic wide dorsal fillet improving directional stability at high altitude.', anchor3D: [0, 0.72, -1.9] },
    ],
    paintSchemes: [
      { id: 'od-1943', name: '1943 Olive Drab / Neutral Grey', theatre: 'Eighth Air Force UK', primaryHex: '#4a533c', secondaryHex: '#7e868c', accentHex: '#eab308', notes: 'Early-to-mid war tactical camouflage finish.' },
      { id: 'nmf-1944', name: '1944 Bare Aluminum (NMF)', theatre: 'Germany / Europe', primaryHex: '#cbd5e1', secondaryHex: '#94a3b8', accentHex: '#dc2626', notes: 'Unpainted metal reduced aerodynamic drag and paint weight once Allies held air superiority.' },
    ],
    sources: [{ institution: 'The National WWII Museum', title: 'B-17 Flying Fortress Aircrew Stories', detail: 'Eighth Air Force 100th & 91st Bomb Group collections.' }],
  },
  {
    id: 'avro-lancaster',
    name: 'Avro Lancaster',
    designation: 'B Mk I / Mk III Four-Engine Night Heavy Bomber',
    category: 'aircraft',
    subType: 'Night Heavy Bomber',
    country: 'United Kingdom',
    manufacturer: 'A.V. Roe & Co. (Avro)',
    firstAppearance: 'First flight: 9 January 1941 · Service: February 1942',
    productionCount: '7,377 built',
    historicalRole: 'RAF Bomber Command’s primary nocturnal heavy bomber and carrier of specialized oversized ordnance.',
    notableOperations: ['Operation Chastise / Dambusters (1943)', 'Tirpitz Sinking (1944)', 'Nocturnal Industrial & Rail Campaigns'],
    plateId: 'airfield-hangar',
    geometryProfile: 'bomber-twin-tail',
    specs: [
      { label: 'Powerplants', value: '4 × Rolls-Royce Merlin XX / Packard Merlin 28' },
      { label: 'Crew', value: '7 (Pilot, Flight Engineer, Navigator, Bomb Aimer, Wireless Operator, 2 Gunners)' },
      { label: 'Unobstructed Bomb Bay', value: '10.06 m continuous internal bay' },
      { label: 'Max Normal Payload', value: '6,350 kg (up to 10,000 kg special mods)' },
    ],
    designCharacteristics: [
      'Evolved rapidly from the underpowered twin-engine Avro Manchester by installing four Merlins on a reinforced longer wing.',
      'Continuous 33-foot unobstructed bomb bay carried far larger loads than contemporaries.',
    ],
    strengths: [
      'Unmatched payload capacity and spacious handling responsiveness for a 30-ton bomber.',
      'Twin vertical tail fins gave clear upper rear hemisphere visibility.',
    ],
    limitations: [
      'Lighter defensive turret calibre than US daylight bombers made unescorted daylight missions too perilous until 1944.',
      'Narrow escape hatches hindered crew bailout from spinning aircraft.',
    ],
    whySuccessfulOrSignificant:
      'Carried roughly 608,612 tons of bombs over 156,000 sorties, serving as Britain’s premier heavy bomber and technological testbed for H2S ground-mapping radar and Pathfinder navigation.',
    interiorOverview: {
      title: '7-Crew Night Navigation & Flight Deck (Educational Overview)',
      summary: 'Single-pilot flight deck assisted closely by the Flight Engineer behind blackened night curtains.',
      stations: [
        'Greenhouse Cockpit & Flight Engineer Panel: Single control yoke and four-throttle quadrant.',
        'Navigator & Wireless Compartments: Screened black-out curtain enclosing Gee/H2S radar & astro-compass.',
        '33-Foot Bomb Bay: Structural ceiling beam carrying standard or special stores.',
      ],
    },
    components: [
      { id: 'twin-fin', name: 'Twin Oval Tail Fins', role: 'Directional Stability', detail: 'Replaced the Manchester’s central fin for superior stability and rear gunner field of view.', anchor3D: [0.85, 0.5, -1.85] },
      { id: 'bombbay-lanc', name: 'Long Uninterrupted Bomb Bay', role: 'Heavy Payload', detail: '33-foot continuous bay unmatched by rival WWII heavy bombers.', anchor3D: [0, -0.25, 0.05] },
      { id: 'merlins', name: 'Four Liquid-Cooled Merlins', role: 'Propulsion', detail: 'In-line engines housed in streamlined nacelles.', anchor3D: [1.3, 0.02, 0.65] },
    ],
    paintSchemes: [
      { id: 'night-black', name: 'RAF Bomber Command Night Scheme', theatre: 'Europe Night Raids', primaryHex: '#3f4534', secondaryHex: '#18181b', accentHex: '#b91c1c', notes: 'Dark Green / Dark Earth upper pattern with matte black undersides against searchlights.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Avro Lancaster & Bomber Command', detail: 'H2S radar, Pathfinder, and No. 617 Squadron archives.' }],
  },
  {
    id: 'bf109',
    name: 'Messerschmitt Bf 109',
    designation: 'Bf 109E / F / G / K Fighter',
    category: 'aircraft',
    subType: 'Frontline Interceptor Fighter',
    country: 'Germany',
    manufacturer: 'Bayerische Flugzeugwerke / Messerschmitt AG',
    firstAppearance: 'First flight: 28 May 1935 · Service: 1937',
    productionCount: '33,984 built (most-produced fighter aircraft in history)',
    historicalRole: 'Standard Luftwaffe single-seat fighter from the Spanish Civil War and Poland through 1945.',
    notableOperations: ['Poland & France (1939–40)', 'Battle of Britain', 'Eastern Front (1941–45)', 'Defence of the Reich'],
    plateId: 'airfield-hangar',
    geometryProfile: 'fighter-angular',
    specs: [
      { label: 'Powerplant (G-6)', value: 'Daimler-Benz DB 605 inverted V-12 (1,475 hp, direct fuel injection)' },
      { label: 'Top Speed', value: '640 km/h (398 mph)' },
      { label: 'Combat Radius', value: '~580 km without drop tank' },
      { label: 'Empty / Loaded Weight', value: 'Compact 9.92 m wingspan (~3,150 kg loaded)' },
    ],
    designCharacteristics: [
      'Lightweight, compact airframe built around an inverted V-12 Daimler-Benz engine with Bosch direct fuel injection—preventing engine stalls during negative-G dives.',
      'Automatic leading-edge slats boosted low-speed lift and steep-turn handling.',
    ],
    strengths: [
      'Exceptional climb rate, acceleration, and diving response in 1939–1942.',
      'Produced in enormous numbers throughout bombing dispersion.',
    ],
    limitations: [
      'Narrow outwardly-splayed landing gear attached to the fuselage caused nearly 10% of airframes to be lost in takeoff/landing accidents.',
      'Tight cockpit and late-war heavy nose guns reduced agility compared to Spitfire IX and P-51D.',
    ],
    whySuccessfulOrSignificant:
      'Set the aerodynamic blueprint for compact high-speed monoplane interceptors in the late 1930s and served across every European and Mediterranean front until May 1945.',
    interiorOverview: {
      title: 'Compact Side-Hinged Cockpit (Educational Overview)',
      summary: 'Tightly wrapped cockpit prioritizing minimal frontal drag over pilot elbow space.',
      stations: ['Side-Hinged Framed Canopy (late Galland hood)', 'Revi Gunsight & Throttle Quadrant', 'Fuselage Fuel & Oxygen Lines'],
    },
    components: [
      { id: 'db605', name: 'Inverted DB 601/605 Engine Nose', role: 'Propulsion', detail: 'Fuel-injected inverted V-12 kept centre of gravity low.', anchor3D: [0, 0.05, 1.55] },
      { id: 'slats', name: 'Leading-Edge Handley-Page Slats', role: 'High-Angle Lift', detail: 'Automatically deployed at low airspeed to delay stall.', anchor3D: [1.35, -0.05, 0.3] },
      { id: 'strut-tail', name: 'High-Mounted Braced Tailplane', role: 'Rear Control', detail: 'Compact square-tipped fin and rudder.', anchor3D: [0, 0.42, -1.85] },
    ],
    paintSchemes: [
      { id: 'rlm-1940', name: '1940 Channel Scheme (RLM 71/02/65)', theatre: 'Channel / Britain', primaryHex: '#5b665d', secondaryHex: '#737c6d', accentHex: '#eab308', notes: 'High-visibility yellow nose markings used during the Battle of Britain.' },
      { id: 'winter-ost', name: '1943 Eastern Front Winter Whitewash', theatre: 'Eastern Front', primaryHex: '#cbd5e1', secondaryHex: '#64748b', accentHex: '#334155', notes: 'Washable white distemper over standard grey mottling.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Messerschmitt Bf 109 Captured Evaluation', detail: 'RAE Farnborough aerodynamic flight reports.' }],
  },
  {
    id: 'fw190',
    name: 'Focke-Wulf Fw 190 Würger',
    designation: 'Fw 190A / D / Ta 152 Multi-Role Fighter',
    category: 'aircraft',
    subType: 'Air Superiority & Strike Fighter',
    country: 'Germany',
    manufacturer: 'Focke-Wulf Flugzeugbau',
    firstAppearance: 'First flight: 1 June 1939 · Service: August 1941',
    productionCount: '~20,000 built',
    historicalRole: 'Fighter-interceptor, Dieppe/Channel superiority fighter, Eastern Front close ground support, and bomber interceptor.',
    notableOperations: ['Channel Dash (1942)', 'Defence of the Reich Bomber Interception', 'Battle of Kursk'],
    plateId: 'airfield-hangar',
    geometryProfile: 'fighter-radial',
    specs: [
      { label: 'Powerplant (Fw 190A-8)', value: 'BMW 801D-2 14-cyl twin-row radial (1,700 hp)' },
      { label: 'Top Speed', value: '656 km/h (A-8) · 685 km/h (D-9 inline)' },
      { label: 'Roll Rate', value: 'Fastest roll rate of any mid-war piston fighter (~160°/sec)' },
      { label: 'Gear Track', value: 'Wide inward-retracting main undercarriage' },
    ],
    designCharacteristics: [
      'Kurt Tank integrated a tightly cowled air-cooled radial engine with electric actuators (eliminating vulnerable hydraulic lines) and a wide-track landing gear.',
      'Late-war Fw 190D-9 replaced the radial with a liquid-cooled Jumo 213 engine for high-altitude bomber interception.',
    ],
    strengths: [
      'Blistering roll rate, sturdy airframe, and far easier ground handling than the Bf 109.',
      'Air-cooled radial absorbed battle damage better than glycol radiators.',
    ],
    limitations: [
      'A-series BMW 801 performance fell off noticeably above 20,000 ft until the D-9 appeared in late 1944.',
    ],
    whySuccessfulOrSignificant:
      'Delivered an immediate shock to RAF Spitfire Mk V squadrons upon debut in 1941 and became one of the war’s most adaptable multi-role fighters.',
    interiorOverview: {
      title: 'Electric-Control Reclined Cockpit (Educational Overview)',
      summary: 'Semi-reclined seat increased pilot G-tolerance while cockpit controls eliminated crowded levers.',
      stations: ['Bubble Sliding Hood', 'Semi-Reclined Bucket Seat', 'Automated Kommandogerät Engine Control'],
    },
    components: [
      { id: 'bmw801', name: 'Tightly Cowled Radial & Cooling Fan', role: 'Air-Cooled Propulsion', detail: '12-blade fan solved radial overheating behind streamlined cowling.', anchor3D: [0, 0.05, 1.5] },
      { id: 'wide-wing', name: 'Wide-Track Gear Wing', role: 'Landing Stability', detail: 'Robust wide stance tolerated rough forward airfields.', anchor3D: [1.45, -0.1, 0.2] },
    ],
    paintSchemes: [
      { id: 'grau-74', name: 'Western Front Greys (RLM 74/75/76)', theatre: 'Channel / Reich Defence', primaryHex: '#525b61', secondaryHex: '#76828a', accentHex: '#94a3b8', notes: 'Mottled fuselage grey to blend with overcast European skies.' },
    ],
    sources: [{ institution: 'US National Archives', title: 'Fw 190 Flight Evaluation Dossiers', detail: 'USAAF Wright Field captured technical analysis.' }],
  },
  {
    id: 'ju87-stuka',
    name: 'Junkers Ju 87 Stuka',
    designation: 'Ju 87B / D / G Dive-Bomber & Ground-Attack',
    category: 'aircraft',
    subType: 'Close Air Support Dive-Bomber',
    country: 'Germany',
    manufacturer: 'Junkers Flugzeug- und Motorenwerke',
    firstAppearance: 'First flight: 17 September 1935 · Service: 1936',
    productionCount: '~6,500 built',
    historicalRole: 'Precision steep-angle dive bombing against bridges, pillboxes, ships, and later anti-armour patrol on the Eastern Front.',
    notableOperations: ['Poland & France (1939–40)', 'Malta Convoys (1941)', 'Eastern Front (1941–44)'],
    plateId: 'airfield-hangar',
    geometryProfile: 'bomber-gullwing',
    specs: [
      { label: 'Powerplant (D-3)', value: 'Junkers Jumo 211J inverted V-12 (1,400 hp)' },
      { label: 'Max Speed', value: '410 km/h (255 mph)' },
      { label: 'Dive Angle', value: '70°–85° automated dive-recovery control' },
      { label: 'Crew', value: '2 (Pilot & Rear Gunner/Radio Operator)' },
    ],
    designCharacteristics: [
      'Inverted gull wing reduced fixed landing gear strut length while widening forward downward visibility.',
      'Underwing dive brakes slowed terminal dive speed while an automatic pull-out system prevented blackouts from crashing the aircraft.',
    ],
    strengths: [
      'Exceptional bombing accuracy in 1939–41 against point targets such as bridges and ships when skies were uncontested.',
    ],
    limitations: [
      'Slow cruise speed and fixed undercarriage made Ju 87s helpless whenever modern fighters intervened, forcing heavy losses in the 1940 Battle of Britain.',
    ],
    whySuccessfulOrSignificant:
      'Epitomized tactical air-ground coordination early in WWII—and equally proved that specialized dive-bombers could not survive without friendly air superiority.',
    interiorOverview: {
      title: 'Two-Crew Greenhouse Cockpit (Educational Overview)',
      summary: 'Glass belly window helped the pilot sight dive targets beneath the nose.',
      stations: ['Forward Pilot Dive Sight & Floor Window', 'Automatic Dive-Brake Pull-Out System', 'Rear Observer/Radio Station'],
    },
    components: [
      { id: 'gull-wing', name: 'Inverted Gull Wing & Fixed Spats', role: 'Aerodynamic Dive Form', detail: 'Distinctive W-shape wing lowered landing struts without retraction weight.', anchor3D: [1.45, -0.15, 0.2] },
      { id: 'dive-brakes', name: 'Underwing Perforated Dive Brakes', role: 'Speed Regulation', detail: 'Rotated 90° into airflow to limit dive speed to safe recovery limits.', anchor3D: [1.1, -0.22, 0.4] },
      { id: 'chin-rad', name: 'Deep Chin Oil & Coolant Scoop', role: 'Engine Cooling', detail: 'Boxy radiator beneath inverted Jumo V-12.', anchor3D: [0, -0.28, 1.35] },
    ],
    paintSchemes: [
      { id: 'splinter', name: '1940 European Splinter (RLM 70/71)', theatre: 'France / Channel', primaryHex: '#3f4a3c', secondaryHex: '#2f382f', accentHex: '#eab308', notes: 'Angular geometric green camouflage.' },
      { id: 'med-snake', name: 'North Africa Tropical Sand', theatre: 'Libya / Crete', primaryHex: '#b39562', secondaryHex: '#5c5340', accentHex: '#f8fafc', notes: 'Mediterranean theatre band and tropical sand finish.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Junkers Ju 87 Operational Analysis', detail: 'Dunkirk, Crete, and Eastern Front combat records.' }],
  },
  {
    id: 'a6m-zero',
    name: 'Mitsubishi A6M Zero (Reisen)',
    designation: 'A6M2 / A6M5 Naval Carrier Fighter',
    category: 'aircraft',
    subType: 'Long-Range Carrier Fighter',
    country: 'Japan',
    manufacturer: 'Mitsubishi Heavy Industries / Nakajima',
    firstAppearance: 'First flight: 1 April 1939 · Service: July 1940',
    productionCount: '10,939 built',
    historicalRole: 'Primary Imperial Japanese Navy carrier and land-based fighter throughout the Pacific War.',
    notableOperations: ['Pearl Harbor (1941)', 'Philippines & Coral Sea (1942)', 'Midway (1942)', 'Leyte Gulf (1944)'],
    plateId: 'airfield-hangar',
    geometryProfile: 'fighter-zero',
    specs: [
      { label: 'Powerplant (A6M2)', value: 'Nakajima Sakae 12 14-cyl radial (940 hp)' },
      { label: 'Top Speed', value: '533 km/h (A6M2) · 565 km/h (A6M5)' },
      { label: 'Maximum Ferry Range', value: '3,105 km (extraordinary for a 1940 fighter)' },
      { label: 'Empty Weight (A6M2)', value: 'Only 1,680 kg using ultra-light ESD alloy' },
    ],
    designCharacteristics: [
      'Designed by Jiro Horikoshi with radical weight reduction—extra-super duralumin alloys, flush riveting, and zero armour plate or self-sealing fuel tanks.',
      'Achieved unprecedented range and tight turning radius on a modest 940 hp engine.',
    ],
    strengths: [
      'Unrivaled low-speed dogfighting agility and unprecedented operational range in 1941–1942.',
    ],
    limitations: [
      'Lack of self-sealing wing fuel tanks and cockpit armour made it fatally fragile against newer US fighters (F6F Hellcat, F4U Corsair) in 1943–1945.',
      'Controls stiffened heavily at high dive speeds.',
    ],
    whySuccessfulOrSignificant:
      'Its initial superiority shocked Allied planners in 1941–42, yet its design philosophy also trapped Japan in a lightweight airframe unable to absorb heavy mid-war engines and armour.',
    interiorOverview: {
      title: 'Unarmoured Long-Range Cockpit (Educational Overview)',
      summary: 'Light framed canopy offering generous visibility with weight-saving cutouts across structural bulkheads.',
      stations: ['All-Round Framed Canopy', 'Sakae Radial Instrument Stack', 'Wing & Centreline Drop-Tank Selector'],
    },
    components: [
      { id: 'sakae', name: 'Nakajima Sakae Radial Cowling', role: 'Efficient Propulsion', detail: 'Compact twin-row radial prioritizing fuel economy and long range.', anchor3D: [0, 0.04, 1.48] },
      { id: 'esd-wing', name: 'Flush-Riveted Long-Span Wing', role: 'Lift & Integral Fuel', detail: 'Very low wing loading yielding ultra-tight turning radius.', anchor3D: [1.55, -0.05, 0.15] },
      { id: 'framed-canopy', name: 'Large Greenhouse Canopy', role: 'Observation', detail: 'Wide glass area around lightweight pilot seat.', anchor3D: [0, 0.42, -0.15] },
    ],
    paintSchemes: [
      { id: 'ijn-grey', name: 'Early Pacific Light Ash Grey (A6M2)', theatre: 'Pearl Harbor / Midway 1941–42', primaryHex: '#bfc4b8', secondaryHex: '#969c8e', accentHex: '#b91c1c', notes: 'Iconic early-war glossy grey-amber finish.' },
      { id: 'ijn-green', name: 'Late-War Dark Navy Green (A6M5)', theatre: 'Solomons / Marianas 1943–45', primaryHex: '#2c4033', secondaryHex: '#9ca3af', accentHex: '#dc2626', notes: 'Dark green upper surfaces to conceal parked aircraft under tropical foliage.' },
    ],
    sources: [{ institution: 'National WWII Museum', title: 'Akutan Zero Capture & Evaluation', detail: 'US Navy 1942 flight test findings & Pacific air combat reports.' }],
  },
  {
    id: 'ki43-hayabusa',
    name: 'Nakajima Ki-43 Hayabusa ("Oscar")',
    designation: 'Ki-43-I / II / III Imperial Army Fighter',
    category: 'aircraft',
    subType: 'Land-Based Tactical Fighter',
    country: 'Japan',
    manufacturer: 'Nakajima Aircraft Company / Tachikawa',
    firstAppearance: 'First flight: January 1939 · Service: May 1941',
    productionCount: '5,919 built',
    historicalRole: 'Most numerous Imperial Japanese Army Air Service fighter across China, Malaya, Burma, and New Guinea.',
    notableOperations: ['Malaya & Singapore Campaign (1941–42)', 'Burma Air Campaign (1942–44)', 'New Guinea'],
    plateId: 'airfield-hangar',
    geometryProfile: 'fighter-radial',
    specs: [
      { label: 'Powerplant (Ki-43-II)', value: 'Nakajima Ha-115 14-cyl radial (1,130 hp)' },
      { label: 'Top Speed', value: '530 km/h (329 mph)' },
      { label: 'Combat Flap Tech', value: 'Butterfly combat flaps extending during tight turns' },
      { label: 'Range', value: '1,760 km (3,200 km ferry)' },
    ],
    designCharacteristics: [
      'Built for extreme Army agility requirements, featuring innovative Fowler/butterfly combat flaps that boosted turn performance dramatically.',
      'Often misidentified by Allied pilots in 1941–42 as the naval Zero.',
    ],
    strengths: [
      'Superb maneuverability and ruggedness for forward dirt jungle airstrips in Malaya and Burma.',
    ],
    limitations: [
      'Lighter armament and minimal crew protection lagged behind mid-war Spitfires and P-38/P-51s.',
    ],
    whySuccessfulOrSignificant:
      'Dominated early Southeast Asian air battles over Malaya and Burma while illustrating the Japanese Army’s emphasis on maneuverability over structural protection.',
    interiorOverview: {
      title: 'Simplified Army Cockpit (Educational Overview)',
      summary: 'Built for forward jungle strip maintenance and agile dogfighting with butterfly-flap controls.',
      stations: ['Sliding Canopy', 'Manual Butterfly-Flap Lever', 'Minimalist Flight Gauges'],
    },
    components: [
      { id: 'ha115', name: 'Ha-115 Radial Cowling', role: 'Propulsion', detail: 'Shorter cowling with external collector exhausts.', anchor3D: [0, 0.04, 1.45] },
      { id: 'butterfly-flaps', name: 'Butterfly Combat Flaps', role: 'Turn Agility', detail: 'Significantly shrank turn circle in dogfights.', anchor3D: [1.3, -0.08, -0.15] },
    ],
    paintSchemes: [
      { id: 'burma-green', name: 'Burma Sentai Mottled Green', theatre: 'Burma / SE Asia', primaryHex: '#46543d', secondaryHex: '#a3a89c', accentHex: '#eab308', notes: 'Green field-applied mottling over natural metal.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Burma Air War Dossiers', detail: 'RAF vs JAAF combat assessment files, 1942–1944.' }],
  },

  // ================= NAVAL VESSELS & SUBMARINES (12) =================
  {
    id: 'hms-warspite',
    name: 'HMS Warspite (03)',
    designation: 'Queen Elizabeth-class Battleship ("The Grand Old Lady")',
    category: 'naval',
    subType: 'Modernized Super-Dreadnought Battleship',
    country: 'United Kingdom',
    manufacturer: 'HM Dockyard Devonport',
    firstAppearance: 'Commissioned: March 1915 · Major 1937 modernization',
    productionCount: '1 of 5 Queen Elizabeth-class battleships',
    historicalRole: 'Fleet flagship, Arctic & Mediterranean convoy cover, and Normandy/Walcheren naval gunfire support.',
    notableOperations: ['Second Battle of Narvik (1940)', 'Calabria & Cape Matapan (1940–41)', 'Salerno & Normandy D-Day (1943–44)'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-battleship',
    specs: [
      { label: 'Displacement', value: '36,450 tons deep load (1937 rebuild)' },
      { label: 'Main Battery', value: 'Eight 15-inch (381 mm) Mk I guns in 4 twin turrets' },
      { label: 'Top Speed', value: '24 knots' },
      { label: 'Service Record', value: 'Earned more battle honours (15 total) than any other RN warship' },
    ],
    designCharacteristics: [
      'Deep 1930s reconstruction fitted boxy "Queen Anne’s Mansions" bridgework, new oil-fired boilers, extra deck armour, and elevated 15-inch gun mounts.',
    ],
    strengths: [
      'Proven 15-inch gun reliability—scoring one of history’s longest moving warship shell hits (24 km at Calabria).',
      'Extraordinary damage endurance, surviving a guided Fritz X glide bomb hit off Salerno in 1943.',
    ],
    limitations: [
      '24-knot speed trailed newer 30-knot battleships, and hull fatigue worsened by 1944.',
    ],
    whySuccessfulOrSignificant:
      'Proved that a well-modernized WWI-era dreadnought with strong crew discipline and radar gunnery could remain strategically indispensable across both World Wars.',
    interiorOverview: {
      title: 'Queen Anne’s Mansions & Turret Trunk Overview (Educational)',
      summary: 'Protected armoured citadel and centralized radar plotting bridge directing heavy 15-inch turrets.',
      stations: ['Admiral’s Bridge & Radar Fire Control', 'Armoured Citadel Conning Tower', 'Turbine Boiler Compartments'],
    },
    components: [
      { id: 'twin-15', name: 'Twin 15-inch Gun Turrets (A, B, X, Y)', role: 'Main Armament', detail: 'Reliable 381 mm guns active from 1915 Jutland to 1944 Normandy.', anchor3D: [0, 0.35, 1.35] },
      { id: 'qam-bridge', name: '"Queen Anne’s Mansions" Superstructure', role: 'Command & Radar Bridge', detail: 'Distinctive blocky modernized tower housing directors.', anchor3D: [0, 0.85, 0.45] },
      { id: 'hangar-mid', name: 'Midships Aircraft Hangar & Funnel', role: 'Reconnaissance', detail: 'Truncated single funnel with crane for spotter floatplanes.', anchor3D: [0, 0.6, -0.25] },
    ],
    paintSchemes: [
      { id: 'med-grey', name: '1941 Mediterranean Admiralty Grey', theatre: 'Matapan / Malta', primaryHex: '#6b7280', secondaryHex: '#4b5563', accentHex: '#9ca3af', notes: 'Uniform 507B sea grey with dark wood-toned decks.' },
      { id: 'home-dazzle', name: '1944 Normandy Disruptive Camouflage', theatre: 'English Channel', primaryHex: '#475569', secondaryHex: '#cbd5e1', accentHex: '#1e293b', notes: 'Geometric Admiralty disruptive light/dark panels.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'HMS Warspite Service Logs', detail: 'Matapan, Salerno, and Normandy bombardment reports.' }],
  },
  {
    id: 'hms-hood',
    name: 'HMS Hood (51)',
    designation: 'Admiral-class Battlecruiser ("The Mighty Hood")',
    category: 'naval',
    subType: 'Fast Battlecruiser',
    country: 'United Kingdom',
    manufacturer: 'John Brown & Company, Clydebank',
    firstAppearance: 'Commissioned: 15 May 1920',
    productionCount: '1 completed (lead ship of class)',
    historicalRole: 'Symbol of Royal Navy global prestige between the wars and flagship against Atlantic surface raiders.',
    notableOperations: ['Force H Mediterranean Patrols (1940)', 'Battle of the Denmark Strait (24 May 1941)'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-battlecruiser',
    specs: [
      { label: 'Displacement', value: '47,430 tons full load (largest warship afloat 1920–1940)' },
      { label: 'Length / Speed', value: '262.3 m · 31 knots (original trials)' },
      { label: 'Main Armament', value: 'Eight 15-inch (381 mm) Mk I guns' },
      { label: 'Vulnerability', value: 'Lighter horizontal deck armour designed in 1916–1918' },
    ],
    designCharacteristics: [
      'Combined battleship firepower and length with cruiser-like 31-knot speed via long graceful hull lines and two raked funnels.',
    ],
    strengths: [
      'High speed and impressive silhouette projected diplomatic reach across the globe for 20 years.',
    ],
    limitations: [
      'Repeatedly postponed full horizontal deck modernization due to WWII outbreak left her vulnerable to steep plunging long-range fire.',
    ],
    whySuccessfulOrSignificant:
      'Her sudden tragic loss in May 1941 with 1,415 crew members shocked Britain and demonstrated how plunging fire and aviation had outpaced interwar battlecruisers.',
    interiorOverview: {
      title: 'Long-Hull Battlecruiser Layout (Educational)',
      summary: 'Vast internal machinery spaces generating 144,000 shp at the expense of upper deck thickness.',
      stations: ['Forward Tripod Mast & Spotting Top', 'Four Geared-Turbine Engine Rooms', 'Aft Magazine Compartments'],
    },
    components: [
      { id: 'hood-bow', name: 'Long Clipper Bow & Twin Turrets', role: 'High-Speed Seakeeping', detail: 'Graceful flared bow designed for 31-knot Atlantic steaming.', anchor3D: [0, 0.3, 1.5] },
      { id: 'hood-funnels', name: 'Twin Raked Funnels', role: 'High-Output Propulsion', detail: 'Vented 24 Yarrow boilers.', anchor3D: [0, 0.65, -0.1] },
      { id: 'hood-stern', name: 'Aft X & Y 15-inch Turrets', role: 'Rear Firepower', detail: 'Superfiring turrets over aft magazine spaces.', anchor3D: [0, 0.35, -1.5] },
    ],
    paintSchemes: [
      { id: 'hood-1941', name: 'Home Fleet Dark Grey (May 1941)', theatre: 'Denmark Strait', primaryHex: '#4b5563', secondaryHex: '#374151', accentHex: '#9ca3af', notes: 'Home Fleet Admiralty 507A dark slate grey.' },
    ],
    sources: [{ institution: 'The National Archives (UK)', title: 'Board of Inquiry on Loss of HMS Hood', detail: 'ADM 116/4351 eyewitness testimonies and technical findings.' }],
  },
  {
    id: 'uss-enterprise',
    name: 'USS Enterprise (CV-6)',
    designation: 'Yorktown-class Fleet Aircraft Carrier ("The Big E")',
    category: 'naval',
    subType: 'Fleet Aircraft Carrier',
    country: 'United States',
    manufacturer: 'Newport News Shipbuilding',
    firstAppearance: 'Commissioned: 12 May 1938',
    productionCount: '1 of 3 Yorktown-class carriers (sole survivor)',
    historicalRole: 'Cornerstone of US Pacific Fleet carrier operations from December 1941 through 1945.',
    notableOperations: ['Doolittle Raid Escort', 'Midway (1942)', 'Guadalcanal & Santa Cruz', 'Philippine Sea & Leyte Gulf (1944)', 'Okinawa'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-carrier',
    specs: [
      { label: 'Displacement', value: '25,500 tons full load (1943 refit)' },
      { label: 'Flight Deck Length', value: '247 m · Operated ~80–90 aircraft' },
      { label: 'Speed', value: '32.5 knots' },
      { label: 'Service Distinction', value: '20 Battle Stars—most decorated US ship of WWII' },
    ],
    designCharacteristics: [
      'Unarmoured wood-over-steel flight deck prioritized huge hangar capacity and fast elevator sortie rates, protected below by torpedo blisters and disciplined damage control.',
      '1943 refit added CXAM/SK radar, Combat Information Centre (CIC), and dense 40mm Bofors anti-aircraft batteries.',
    ],
    strengths: [
      'Rapid flight-deck cycle tempo and peerless damage-control teams repeatedly kept her fighting after severe bomb hits.',
    ],
    limitations: [
      'Wooden flight deck lacked the armoured resistance against heavy bombs/kamikazes compared to later Midway or British Illustrious classes.',
    ],
    whySuccessfulOrSignificant:
      'Carried the heaviest burden of the 1942 Pacific war—for a brief period standing as the sole operational US fleet carrier in the South Pacific—before serving right through Okinawa.',
    interiorOverview: {
      title: 'Carrier Hangar & Combat Information Centre (Educational)',
      summary: 'Multi-deck floating airbase coordinating radar fighter direction, aviation fuel safety, and catapult launches.',
      stations: ['Flight Deck & Hydraulic Arresting Wires', 'Open Hangar Bay & Elevators', 'Island CIC Radar Plotting Room'],
    },
    components: [
      { id: 'flight-deck', name: '247 m Timber-Planked Flight Deck', role: 'Air Operations', detail: 'Included catapult tracks forward and arresting wires aft.', anchor3D: [0, 0.55, 0] },
      { id: 'island', name: 'Starboard Island & Radar Masts', role: 'Command & Air Control', detail: 'Offset superstructure cleared landing paths while mounting SK/SG radars.', anchor3D: [0.42, 0.9, 0.15] },
      { id: 'hangar', name: 'Beneath-Deck Hangar Bay', role: 'Aircraft Maintenance', detail: 'Three vertical elevators lifted folded-wing fighters and dive-bombers.', anchor3D: [0, 0.25, -0.3] },
    ],
    paintSchemes: [
      { id: 'ms-21', name: 'US Navy Measure 21 Navy Blue', theatre: '1942–44 Pacific', primaryHex: '#2b3b4e', secondaryHex: '#1e293b', accentHex: '#64748b', notes: 'Low-visibility dark sea blue against aerial spotting.' },
      { id: 'ms-33', name: 'Measure 33 Dazzle Pattern', theatre: '1944–45 Pacific', primaryHex: '#475569', secondaryHex: '#94a3b8', accentHex: '#0f172a', notes: 'Disruptive geometric haze/ocean grey scheme.' },
    ],
    sources: [{ institution: 'US National Archives', title: 'USS Enterprise (CV-6) War Diaries', detail: 'Midway, Eastern Solomons, and Santa Cruz logs.' }],
  },
  {
    id: 'uss-iowa',
    name: 'USS Iowa (BB-61)',
    designation: 'Iowa-class Fast Battleship',
    category: 'naval',
    subType: 'Fast Battleship',
    country: 'United States',
    manufacturer: 'New York Navy Yard',
    firstAppearance: 'Commissioned: 22 February 1943',
    productionCount: '4 completed of 6 laid down',
    historicalRole: '33-knot fleet carrier escort, anti-aircraft citadel, and heavy amphibious shore-bombardment battleship.',
    notableOperations: ['Marshall Islands & Truk (1944)', 'Battle of the Philippine Sea', 'Leyte Gulf & Home Island Bombardment'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-fast-bb',
    specs: [
      { label: 'Displacement', value: '57,540 tons full load' },
      { label: 'Main Battery', value: 'Nine 16-inch / 50 cal Mk 7 guns in 3 triple turrets' },
      { label: 'Top Speed', value: '33 knots (fastest battleships ever built)' },
      { label: 'Beam', value: '33.0 m (specifically sized to transit the Panama Canal)' },
    ],
    designCharacteristics: [
      'Slender high-speed bow matched to 212,000 shp steam turbines allowed her to keep pace with Essex-class fleet carriers.',
      'Integrated Mk 38 analog mechanical fire-control computers with radar plotting.',
    ],
    strengths: [
      'Unrivaled combination of speed, accurate radar-directed 16-inch fire, and massive 40mm/20mm AA screen.',
    ],
    limitations: [
      'Enormous fuel appetite and large crew (~2,700) made fast battleships expensive compared to carrier wings.',
    ],
    whySuccessfulOrSignificant:
      'Represented the pinnacle of WWII battleship engineering—optimized not for isolated solo battles, but as high-speed heavy escorts for carrier task forces.',
    interiorOverview: {
      title: '16-Inch Triple Turret & Fire Control Citadel (Educational)',
      summary: 'Protected below-deck plotting rooms computed target elevation and lead angles continuously via radar inputs.',
      stations: ['Armoured Conning Tower', 'Mk 38 Plotting Room & Radar Directors', 'Triple 16-inch Barbette Shell Hoists'],
    },
    components: [
      { id: 'mk7-turrets', name: 'Three Triple 16-inch/50 Turrets', role: 'Heavy Shore & Surface Fire', detail: 'Two forward superfiring turrets and one aft turret.', anchor3D: [0, 0.35, 1.3] },
      { id: 'tall-tower', name: 'Armoured Bridge & Dual Funnels', role: 'Propulsion & Fire Control', detail: 'Raked dual funnels exhausting 212,000 shp turbines.', anchor3D: [0, 0.78, 0.1] },
    ],
    paintSchemes: [
      { id: 'ms-22', name: 'Measure 22 Graded Navy Blue', theatre: 'Pacific 1943–45', primaryHex: '#3b4f66', secondaryHex: '#7d8a99', accentHex: '#1e293b', notes: 'Dark hull lower half blending to light haze grey upperworks.' },
    ],
    sources: [{ institution: 'US National Archives', title: 'Iowa-Class Battleship Bureau of Ships Records', detail: 'Design plans and Pacific Fleet Task Force logs.' }],
  },
  {
    id: 'uss-missouri',
    name: 'USS Missouri (BB-63)',
    designation: 'Iowa-class Fast Battleship ("Mighty Mo")',
    category: 'naval',
    subType: 'Fast Battleship & Site of 1945 Surrender',
    country: 'United States',
    manufacturer: 'New York Navy Yard',
    firstAppearance: 'Commissioned: 11 June 1944',
    productionCount: '3rd completed Iowa-class battleship',
    historicalRole: 'Fast carrier screen off Iwo Jima and Okinawa; famous stage for the formal Japanese Instrument of Surrender on 2 September 1945.',
    notableOperations: ['Iwo Jima Screen (Feb 1945)', 'Okinawa Campaign', 'Tokyo Bay Formal Surrender (2 Sept 1945)'],
    plateId: 'aftermath-hall',
    geometryProfile: 'ship-fast-bb',
    specs: [
      { label: 'Displacement', value: '57,540 tons full load' },
      { label: 'Length', value: '270.4 m (887 ft 3 in)' },
      { label: 'Main Armament', value: 'Nine 16-inch / 50 cal Mk 7 guns + twenty 5-inch/38 dual-purpose' },
      { label: 'Historic Date', value: '2 September 1945 in Tokyo Bay (V-J Day)' },
    ],
    designCharacteristics: [
      'Featured enhanced late-war radar suites and dense dual-purpose 5-inch, 40mm, and 20mm anti-kamikaze batteries.',
    ],
    strengths: [
      'High endurance and rugged citadel protection withstood a low-altitude kamikaze hit off Okinawa in April 1945 with minimal damage.',
    ],
    limitations: [
      'Completed late in the naval war when aircraft carriers already dominated Pacific fleet combat.',
    ],
    whySuccessfulOrSignificant:
      'Selected by President Truman and Allied command to host the formal Allied–Japanese surrender ceremony on her starboard veranda deck, closing World War II globally.',
    interiorOverview: {
      title: 'Surrender Deck & Veranda Overlook (Educational)',
      summary: 'Teak main deck overlooking Tokyo Bay framed by No. 2 16-inch turret.',
      stations: ['01 Surrender Veranda Deck', 'Mk 37 Secondary Directors', 'CIC Combat Center'],
    },
    components: [
      { id: 'surrender-deck', name: 'Starboard Surrender Veranda Deck', role: 'Historic Diplomatic Site', detail: 'Site where Allied & Japanese delegates signed the Instrument of Surrender.', anchor3D: [0.32, 0.45, 0.45] },
      { id: 'turret-2', name: 'No. 2 Triple 16-inch Turret', role: 'Main Armament', detail: 'Towered directly over the 2 September 1945 ceremony.', anchor3D: [0, 0.42, 0.95] },
    ],
    paintSchemes: [
      { id: 'ms-22-mo', name: 'Measure 22 Tokyo Bay Finish (Sept 1945)', theatre: 'Tokyo Bay 1945', primaryHex: '#334155', secondaryHex: '#94a3b8', accentHex: '#f8fafc', notes: 'Standard late-war US Pacific fleet scheme.' },
    ],
    sources: [{ institution: 'US National Archives', title: 'Japanese Instrument of Surrender Collection', detail: '2 September 1945 USS Missouri deck photographs & documents.' }],
  },
  {
    id: 'uss-fletcher',
    name: 'USS Fletcher (DD-445) / Fletcher-class',
    designation: 'Fletcher-class Fleet Destroyer',
    category: 'naval',
    subType: 'Escort, Anti-Submarine & Radar Picket Destroyer',
    country: 'United States',
    manufacturer: 'Federal Shipbuilding & Yards Nationwide',
    firstAppearance: 'Commissioned: June 1942',
    productionCount: '175 ships built in 2 years (largest US destroyer class)',
    historicalRole: 'Fleet anti-aircraft/anti-submarine screen, night surface action, radar picket at Okinawa, and shore fire support.',
    notableOperations: ['Guadalcanal Night Battles', 'Battle off Samar (USS Johnston)', 'Okinawa Picket Duty', 'Atlantic Escorts'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-destroyer',
    specs: [
      { label: 'Displacement', value: '2,500 tons full load' },
      { label: 'Main Guns', value: 'Five 5-inch / 38 cal single dual-purpose turrets' },
      { label: 'Speed', value: '36.5 knots' },
      { label: 'Anti-Submarine Suite', value: 'Sonar + Depth Charge Racks & K-Guns + Torpedo Tubes' },
    ],
    designCharacteristics: [
      'Flush-deck hull offered superior seaworthiness and structural strength compared to older stepped destroyers.',
      'Dual-purpose 5-inch/38 guns paired with radar directors and VT proximity fuzes made it equally deadly against aircraft and ships.',
    ],
    strengths: [
      'Standardized modular mass production allowed 175 destroyers to enter service rapidly.',
      'Outstanding reliability, speed, and damage resistance (demonstrated heroically at Samar).',
    ],
    limitations: [
      'Late-war addition of heavy radar and AA batteries reduced metacentric stability margins.',
    ],
    whySuccessfulOrSignificant:
      'Arguably the most strategically decisive US warship type of the war—providing indispensable anti-submarine, radar-picket, and escort shields across every ocean.',
    interiorOverview: {
      title: 'Flush-Deck Destroyer CIC & Torpedo Stations (Educational)',
      summary: 'Compact high-speed hull packing twin boiler rooms, radar CIC, and five radar-directed 5-inch gun mounts.',
      stations: ['Open Pilot House & Mk 37 Gun Director', 'Sonar Sound Room', 'Two Independent Alternating Boiler/Engine Rooms'],
    },
    components: [
      { id: '5inch', name: 'Five 5-inch/38 Dual-Purpose Mounts', role: 'Surface & AA Defence', detail: 'Quick-elevating turrets armed with radar-fuzed shells.', anchor3D: [0, 0.32, 1.35] },
      { id: 'twin-stacks', name: 'Split Boiler Funnels & Torpedo Banks', role: 'Survivability', detail: 'Alternating engine rooms prevented one torpedo hit from dead-stopping the ship.', anchor3D: [0, 0.52, -0.05] },
    ],
    paintSchemes: [
      { id: 'ms-21-dd', name: 'Pacific Measure 21 Navy Blue', theatre: 'Solomons / Leyte', primaryHex: '#28384d', secondaryHex: '#475569', accentHex: '#cbd5e1', notes: 'Dark ocean camouflage.' },
    ],
    sources: [{ institution: 'National WWII Museum', title: 'Fletcher-Class Workhorse Destroyers', detail: 'Battle off Samar & Okinawa radar-picket histories.' }],
  },
  {
    id: 'yamato',
    name: 'Battleship Yamato',
    designation: 'Yamato-class Super-Battleship',
    category: 'naval',
    subType: 'Heavy Battleship',
    country: 'Japan',
    manufacturer: 'Kure Naval Arsenal',
    firstAppearance: 'Commissioned: 16 December 1941',
    productionCount: '2 completed as battleships (Yamato, Musashi) + 1 converted carrier (Shinano)',
    historicalRole: 'Symbol of Imperial Japanese Navy "decisive fleet battle" doctrine; last sortied on a one-way mission toward Okinawa.',
    notableOperations: ['Midway Reserve Force (1942)', 'Leyte Gulf / Samar (1944)', 'Operation Ten-Go (7 April 1945)'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-yamato',
    specs: [
      { label: 'Displacement', value: '72,800 tonnes full load (heaviest battleship ever built)' },
      { label: 'Main Battery', value: 'Nine 46 cm (18.1-inch) Type 94 guns—largest naval rifles ever mounted' },
      { label: 'Belt Armour', value: '410 mm inclined Vickers-hardened steel' },
      { label: 'Top Speed', value: '27 knots' },
    ],
    designCharacteristics: [
      'Designed in strict secrecy to outgun individually any US battleship restricted to Panama Canal width limits.',
      'Featured a bulbous underwater bow reducing wave resistance.',
    ],
    strengths: [
      'Unmatched 18.1-inch gun range (42 km) and monumental belt armour protection.',
    ],
    limitations: [
      'Prodigious fuel consumption kept her anchored in port for long stretches of Japan’s fuel crisis.',
      'Ultimately succumbed to ~11 torpedoes and 6+ bombs from waves of US carrier aircraft when operating without friendly air cover.',
    ],
    whySuccessfulOrSignificant:
      'Yamato’s career illustrates strategic doctrine overtaken by technology: an engineering colossus built for a classic gunnery duel that carrier aviation rendered obsolete.',
    interiorOverview: {
      title: '18.1-inch Barbettes & Pagoda Optical Mast (Educational)',
      summary: 'Giant 2,700-ton turrets paired with a 15-meter optical rangefinder tower.',
      stations: ['Armoured Citadels & 15m Optical Rangefinder', 'Turret Crew Decks', 'Anti-Aircraft Nest Wings (1945 Refit)'],
    },
    components: [
      { id: '18inch', name: 'Three Triple 46 cm (18.1-inch) Turrets', role: 'Super-Heavy Battery', detail: 'Each turret outweighed an entire Fletcher-class destroyer.', anchor3D: [0, 0.38, 1.35] },
      { id: 'pagoda', name: 'Cylindrical Pagoda Mast & Swept Funnel', role: 'Optical Direction', detail: 'High tower housed massive coincidence rangefinders.', anchor3D: [0, 0.88, 0.15] },
    ],
    paintSchemes: [
      { id: 'kure-grey', name: 'Kure Arsenal Dark Grey (1945 Ten-Go)', theatre: 'East China Sea', primaryHex: '#4b5563', secondaryHex: '#334155', accentHex: '#78716c', notes: 'Somber Kure naval arsenal grey.' },
    ],
    sources: [{ institution: 'US National Archives', title: 'Operation Ten-Go & Yamato Technical Analysis', detail: 'US Technical Mission to Japan warship reports.' }],
  },
  {
    id: 'bismarck',
    name: 'Battleship Bismarck',
    designation: 'Bismarck-class Battleship',
    category: 'naval',
    subType: 'Atlantic Surface Raider / Battleship',
    country: 'Germany',
    manufacturer: 'Blohm & Voss, Hamburg',
    firstAppearance: 'Commissioned: 24 August 1940',
    productionCount: '2 ships (Bismarck & Tirpitz)',
    historicalRole: 'Heavy surface warship intended to break Allied Atlantic convoy escorts.',
    notableOperations: ['Operation Rheinübung (May 1941)', 'Battle of the Denmark Strait'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-battleship',
    specs: [
      { label: 'Displacement', value: '50,300 tonnes full load' },
      { label: 'Main Armament', value: 'Eight 38 cm (15-inch) SK C/34 guns in 4 twin turrets' },
      { label: 'Top Speed', value: '30 knots' },
      { label: 'Beam', value: '36.0 m (exceptionally wide steady gun platform)' },
    ],
    designCharacteristics: [
      'Wide beam and WWI-derived "turtleback" sloped armour deck gave tremendous resistance against short-range shells, though rudder/steering shafts aft remained poorly protected.',
    ],
    strengths: [
      'Wide, steady hull, fast 30-knot speed, and accurate stereoscopic optical fire control.',
    ],
    limitations: [
      'Exposed twin rudders and triple-screw layout could be jammed by a single lucky torpedo hit—dooming her on 26 May 1941.',
      'Inefficient dual-system secondary guns and high-altitude AA weaknesses.',
    ],
    whySuccessfulOrSignificant:
      'Sank HMS Hood in dramatic minutes yet proved that a solitary surface raider could not evade overwhelming naval aviation and maritime scouting.',
    interiorOverview: {
      title: 'Turtleback Citadel & Twin Steering Gear (Educational)',
      summary: 'Thick waterline protection left rudder steering compartments exposed near the stern.',
      stations: ['Forward Admirals Bridge Tower', 'Main Engine Turbines', 'Twin Rudder Gear Aft'],
    },
    components: [
      { id: 'bismarck-turrets', name: 'Anton, Bruno, Caesar, Dora 38 cm Turrets', role: 'Main Battery', detail: 'Four twin turrets with rapid hydraulic loading.', anchor3D: [0, 0.35, 1.35] },
      { id: 'bismarck-rudder', name: 'Stern Twin-Rudder Assembly', role: 'Steering Vulnerability', detail: 'Jammed 12° to port by a Fairey Swordfish torpedo on 26 May 1941.', anchor3D: [0, -0.1, -1.75] },
    ],
    paintSchemes: [
      { id: 'baltic-stripes', name: 'May 1941 Baltic Black/White Stripes', theatre: 'Norway / Denmark Strait', primaryHex: '#64748b', secondaryHex: '#1e293b', accentHex: '#f8fafc', notes: 'Applied in Baltic trials and largely painted out before entering the Atlantic.' },
    ],
    sources: [{ institution: 'The National Archives (UK)', title: 'Sink the Bismarck Dossiers', detail: 'Home Fleet radar plots and Admiralty salvage surveys.' }],
  },
  {
    id: 'tirpitz',
    name: 'Battleship Tirpitz',
    designation: 'Bismarck-class Battleship ("Lonely Queen of the North")',
    category: 'naval',
    subType: 'Fleet-in-Being Battleship',
    country: 'Germany',
    manufacturer: 'Kriegsmarinewerft Wilhelmshaven',
    firstAppearance: 'Commissioned: 25 February 1941',
    productionCount: 'Sister ship to Bismarck',
    historicalRole: 'Stationed in Norwegian fjords as a strategic "fleet-in-being" tying down Royal Navy Home Fleet capital ships and menacing Arctic convoys.',
    notableOperations: ['PQ 17 Convoy Crisis (1942)', 'Operation Source Midget Subs (1943)', 'RAF Tallboy Bombing Sink (Nov 1944)'],
    plateId: 'trench-coastal',
    geometryProfile: 'ship-battleship',
    specs: [
      { label: 'Displacement', value: '52,600 tonnes full load (slightly heavier than Bismarck)' },
      { label: 'Main Battery', value: 'Eight 38 cm guns + heavier late-war AA suite & torpedo tubes' },
      { label: 'Speed', value: '30.8 knots' },
    ],
    designCharacteristics: [
      'Protected inside steep Norwegian fjords by anti-torpedo nets, smoke generators, radar posts, and anti-aircraft hillsides.',
    ],
    strengths: [
      'Pinned down major British battleships and carriers for nearly three years through mere threat of sortie.',
    ],
    limitations: [
      'Oil shortages and fear of losing a prestige hull kept her confined to fjords until RAF Lancasters capsized her with 5.4-ton Tallboy bombs at Tromsø.',
    ],
    whySuccessfulOrSignificant:
      'Classic historical textbook example of "fleet-in-being" strategy—demonstrating both its immense disruptive leverage (PQ 17) and its ultimate vulnerability to sustained special operations and heavy air precision raids.',
    interiorOverview: {
      title: 'Refitted Fjord Citadel Overview (Educational)',
      summary: 'Reinforced anti-aircraft galleries and watertight compartments tested repeatedly by X-Craft midget subs and heavy bombs.',
      stations: ['Armoured Bridge Tower', 'Enhanced 105mm/37mm AA Decks', 'Damage Control Stations'],
    },
    components: [
      { id: 'tirpitz-hull', name: 'Reinforced Broad Hull & AA Galleries', role: 'Fjord Defence', detail: 'Extensive light flak mounts added against carrier and bomber strikes.', anchor3D: [0, 0.4, 0.2] },
      { id: 'tirpitz-towers', name: 'Main Fire-Control Tower & Radar', role: 'Seaborne Deterrent', detail: 'Seetakt radar array atop forward director.', anchor3D: [0, 0.85, 0.55] },
    ],
    paintSchemes: [
      { id: 'fjord-dazzle', name: '1943 Altafjord Splinter Camouflage', theatre: 'Northern Norway', primaryHex: '#475569', secondaryHex: '#cbd5e1', accentHex: '#0f172a', notes: 'Angular fjord cliff-blending paint scheme.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Tirpitz Operations: Source, Tungsten & Catechism', detail: 'Royal Navy X-craft & RAF No. 617 Squadron files.' }],
  },
  {
    id: 'hms-belfast',
    name: 'HMS Belfast (C35)',
    designation: 'Town-class Light Cruiser',
    category: 'naval',
    subType: 'Cruiser Escort & Naval Fire Support',
    country: 'United Kingdom',
    manufacturer: 'Harland & Wolff, Belfast',
    firstAppearance: 'Commissioned: 5 August 1939',
    productionCount: '1 of 10 Town-class cruisers (now preserved in London)',
    historicalRole: 'Northern Patrol blockade, Arctic convoy escort, Battle of North Cape, and Normandy D-Day bombardment.',
    notableOperations: ['Arctic Convoys (1943)', 'Battle of North Cape / Scharnhorst (Dec 1943)', 'D-Day Gold/Juno Bombardment (1944)'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-cruiser',
    specs: [
      { label: 'Displacement', value: '11,550 tons standard' },
      { label: 'Main Battery', value: 'Twelve 6-inch (152 mm) Mk XXIII guns in 4 triple turrets' },
      { label: 'Top Speed', value: '32.5 knots' },
      { label: 'Preservation Status', value: 'Preserved today as an IWM museum ship on the River Thames' },
    ],
    designCharacteristics: [
      'Built to London Naval Treaty limits yet heavily armoured with radar-integrated gunnery after a 1939 magnetic mine repair broadened her hull blisters.',
    ],
    strengths: [
      'Versatile endurance across freezing Arctic gales, night radar-guided engagements, and 5-week sustained Normandy shore bombardment.',
    ],
    limitations: [
      'Lighter 6-inch shells lacked anti-battleship penetration against heavy belt armour without destroyer torpedo aid.',
    ],
    whySuccessfulOrSignificant:
      'Embarks visitors today on the River Thames as an authentic surviving museum ship illustrating Royal Navy convoy work, North Cape winter radar warfare, and D-Day support.',
    interiorOverview: {
      title: 'Preserved 9-Deck Cruiser Layout (Educational)',
      summary: 'Below-waterline engine rooms, shell-handling rooms, cramped messdecks, and Type 273 radar operations plot.',
      stations: ['Type 273 / 284 Radar Operations Room', '6-inch Triple Turret Shell Ring', 'Crew Hammock & Cafeteria Messdecks'],
    },
    components: [
      { id: 'belfast-triple', name: 'Four Triple 6-inch Turrets', role: 'Rapid Firepower', detail: 'High rate of fire ideal for Arctic surface actions and shore targets.', anchor3D: [0, 0.34, 1.35] },
      { id: 'belfast-masts', name: 'Twin Lattice Masts & Radar Plot', role: 'All-Weather Detection', detail: 'Located Scharnhorst in pitch-black Arctic storm (Dec 1943).', anchor3D: [0, 0.85, 0.4] },
    ],
    paintSchemes: [
      { id: 'admiralty-disruptive', name: 'Admiralty Disruptive Camouflage (1943–44)', theatre: 'North Cape / Normandy', primaryHex: '#5b6870', secondaryHex: '#cbd5e1', accentHex: '#334155', notes: 'As preserved at IWM London.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'HMS Belfast Curatorial Guide', detail: 'Living onboard, Arctic convoys & Normandy gun logs.' }],
  },
  {
    id: 'type-vii-uboat',
    name: 'German Type VII U-Boat (Submarine)',
    designation: 'Type VIIC Ocean-Going Submarine',
    category: 'naval',
    subType: 'Attack Submarine',
    country: 'Germany',
    manufacturer: 'Germaniawerft, Blohm & Voss & multiple yards',
    firstAppearance: 'Type VIIA: 1936 · Type VIIC: 1940',
    productionCount: '703 Type VII boats built (most-produced submarine class in history)',
    historicalRole: 'Primary German submarine of the Battle of the Atlantic wolfpack campaign.',
    notableOperations: ['Happy Times (1940–42)', 'Mid-Atlantic Convoy Battles (1942–43)', 'Inshore Snorkel Patrols (1944–45)'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-submarine',
    specs: [
      { label: 'Length / Displacement', value: '67.1 m · 769 tonnes surfaced / 871 tonnes submerged' },
      { label: 'Speed', value: '17.7 knots surfaced / 7.6 knots submerged' },
      { label: 'Test Crush Depth', value: 'Max ~230–250 m (rated operational 100 m)' },
      { label: 'Complement', value: '44–52 officers & crew in ultra-cramped hull' },
    ],
    designCharacteristics: [
      'Essentially a submersible surface torpedo boat powered by twin diesels on the surface and electric batteries underwater.',
      'Fast crash-dive (~30 seconds) and deep hull pressure tolerance helped boats survive early depth charges.',
    ],
    strengths: [
      'Small radar silhouette when trimmed low on the surface at night (before centimetric ASV radar).',
    ],
    limitations: [
      'Slow 7.6-knot underwater speed forced U-boats to travel surfaced to catch convoys—leaving them fatally exposed once Allies closed the air gap and cracked Enigma.',
      'Catastrophic attrition: ~75% of all U-boat sailors lost their lives.',
    ],
    whySuccessfulOrSignificant:
      'Demonstrated how commerce-warfare submarines could threaten Britain’s survival—and how scientific countermeasures (radar, Huff-Duff, Enigma decryption, escort carriers) defeated them.',
    interiorOverview: {
      title: 'Confined Pressure-Hull Interior (Educational)',
      summary: 'A 67-meter steel cylinder packed with torpedoes, hot diesel cylinders, battery banks, bunks shared in shifts, and Enigma cipher gear.',
      stations: ['Forward Torpedo / Living Space', 'Central Control Room & Periscope Well', 'Diesel & Electric Engine Room Aft'],
    },
    components: [
      { id: 'conning-tower', name: 'Conning Tower & Wintergarten AA Deck', role: 'Bridge & Snorkel Watch', detail: 'Elevated lookouts scanned horizons while surfaced at night.', anchor3D: [0, 0.55, 0.1] },
      { id: 'pressure-hull', name: 'Riveted/Welded Saddle-Tank Hull', role: 'Dive Buoyancy', detail: 'External saddle ballast tanks flooded for 30-second crash dives.', anchor3D: [0, 0.15, 0.9] },
      { id: 'twin-screws', name: 'Diesel/Electric Twin Propellers', role: 'Submerged Quiet Propulsion', detail: 'Battery drive underwater before snorkel tubes appeared in 1944.', anchor3D: [0, 0.05, -1.75] },
    ],
    paintSchemes: [
      { id: 'km-grey', name: 'Kriegsmarine Dunkelgrau Atlantic Hull', theatre: 'North Atlantic', primaryHex: '#475569', secondaryHex: '#334155', accentHex: '#94a3b8', notes: 'Dark grey conning tower over anti-fouling lower hull.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'U-Boat Campaign & U-505 / Bletchley Park Files', detail: 'Naval Intelligence submarine evaluations.' }],
  },
  {
    id: 'gato-submarine',
    name: 'US Gato-class Fleet Submarine',
    designation: 'SS-212 Fleet Submarine',
    category: 'naval',
    subType: 'Long-Range Fleet Submarine',
    country: 'United States',
    manufacturer: 'Electric Boat, Portsmouth & Manitowoc yards',
    firstAppearance: 'Commissioned: November 1941',
    productionCount: '77 Gato-class (plus ~120 improved Balao/Tench derivatives)',
    historicalRole: 'Long-range Pacific commerce interdiction, reconnaissance, lifeguard rescue of downed aircrew, and fleet screening.',
    notableOperations: ['Pacific Merchant Blockade (1942–45)', 'Leyte Gulf Scouting (USS Darter / Dace)', 'Lifeguard Aircrew Rescue off Japan'],
    plateId: 'pacific-fleet',
    geometryProfile: 'ship-submarine-us',
    specs: [
      { label: 'Length / Displacement', value: '95.0 m · 1,525 tons surfaced / 2,424 tons submerged' },
      { label: 'Cruising Range', value: '20,000 km (11,000 nmi) surfaced at 10 knots—75-day patrols' },
      { label: 'Speed', value: '20.25 knots surfaced / 8.75 knots submerged' },
      { label: 'Habitabilty', value: 'Air conditioning, freshwater evaporators & walk-in refrigeration' },
    ],
    designCharacteristics: [
      'Large, airy hull designed specifically for 10,000+ mile tropical Pacific patrols from Pearl Harbor and Brisbane to Japan’s coast.',
      'Surface & air-search radar enabled deadly night attacks once defective early-war Mk 14 torpedo exploders were fixed in late 1943.',
    ],
    strengths: [
      'Extraordinary range, crew comfort (reducing tropical fatigue), and superb radar-guided night targeting.',
      'Sank over 1,100 Japanese merchant ships and numerous warships, severing Japan’s imperial economy.',
    ],
    limitations: [
      'Early-war Mark 14 torpedo depth-keeping and magnetic-exploder defects severely crippled patrols until 1943.',
    ],
    whySuccessfulOrSignificant:
      'Mounted the only fully successful submarine maritime blockade of World War II, starving Japan’s war factories and merchant marine while fighting less than 2% of US Navy personnel.',
    interiorOverview: {
      title: 'Long-Range Habitable Fleet Submarine (Educational)',
      summary: 'Air-conditioned control spaces and distinct crew dining mess enabled sustained 2-month tropical patrols.',
      stations: ['SJ Surface Radar & TDC Plotting Control', 'Crews Quarters & Mess Compartments', 'Four Diesel-Electric Generator Bays'],
    },
    components: [
      { id: 'gato-sail', name: 'Cut-Down Conning Sail & Periscope Shears', role: 'Night Radar Attack', detail: 'SJ/SD radar domes reduced visual profile in late-war refits.', anchor3D: [0, 0.52, 0.05] },
      { id: 'gato-hull', name: '95-Meter Fleet Pressure Hull', role: 'Tropical Endurance', detail: 'Carried massive fuel bunkers and refrigeration for 75-day deployments.', anchor3D: [0, 0.14, 1.0] },
    ],
    paintSchemes: [
      { id: 'sub-black', name: 'Pacific Fleet Matte Black / Haze Upper', theatre: 'East China Sea / Solomons', primaryHex: '#1f2937', secondaryHex: '#475569', accentHex: '#9ca3af', notes: 'Night surface attack low-visibility scheme.' },
    ],
    sources: [{ institution: 'US National Archives', title: 'US Submarine Force Pacific War Patrol Reports', detail: 'RG 38 Bureau of Ordnance torpedo & patrol records.' }],
  },

  // ================= TANKS & ARMOURED VEHICLES (10) =================
  {
    id: 'm4-sherman',
    name: 'M4 Sherman',
    designation: 'Medium Tank M4 (75 mm / 76 mm / 17-pdr Firefly)',
    category: 'tank',
    subType: 'All-Purpose Medium Tank',
    country: 'United States',
    manufacturer: 'Chrysler Detroit Tank Arsenal, Lima, Pressed Steel & 8 plants',
    firstAppearance: 'Service debut: El Alamein (Oct 1942)',
    productionCount: '49,234 built (2nd most-produced WWII tank)',
    historicalRole: 'Standard Western Allied medium tank across North Africa, Italy, NW Europe, Burma, and the Pacific.',
    notableOperations: ['El Alamein (1942)', 'Normandy & Ardennes (1944–45)', 'Iwo Jima & Okinawa'],
    plateId: 'archive-desk',
    geometryProfile: 'tank-sherman',
    specs: [
      { label: 'Combat Weight', value: '30.3 – 33.6 tonnes' },
      { label: 'Main Ordnance', value: '75 mm M3 (early/mid) · 76 mm M1 / 17-pdr Firefly (late)' },
      { label: 'Frontal Hull Armour', value: '51 mm sloped at 56° (~91 mm effective line-of-sight)' },
      { label: 'Reliability', value: 'Outstanding rubber-bushed HVSS/VVSS tracks & modular drivetrain' },
    ],
    designCharacteristics: [
      'Engineered explicitly for transoceanic shipping weight/crane limits, assembly-line efficiency, crew ergonomics (spring-assisted hatches, gyro-stabilizer), and 75 mm infantry-support HE punch.',
    ],
    strengths: [
      'Extraordinary mechanical reliability—rarely broke down compared to heavier Axis tanks.',
      'Adaptable chassis spawned tank destroyers, bulldozer/flail engineers ("Funnies"), and 76 mm / Firefly anti-tank upgrades.',
      'Wet-stowage late models sharply lowered internal fire rates.',
    ],
    limitations: [
      'Tall profile and early 75 mm gun struggled frontally against Panther and Tiger tanks in 1944 before 76 mm/Firefly arrived.',
    ],
    whySuccessfulOrSignificant:
      'Historians emphasize the Sherman’s true genius lay in logistics, ergonomics, and shipping practicality—actually arriving in huge, reliable numbers across every ocean.',
    interiorOverview: {
      title: '5-Crew Ergonomic Fighting Compartment (Educational)',
      summary: 'Vertical stabilizer, generous turret escape hatches, and clear intercom radios boosted crew survival.',
      stations: ['Commander Cupola & Loader Hatches', 'Modular Lower-Hull Differential Housing', 'Wet-Rack Stowage Floor (M4A3)'],
    },
    components: [
      { id: 'sherman-turret', name: 'Cast/Welded Turret & 75/76 mm Mantlet', role: '360° Combined-Arms Support', detail: 'Fitted with gyrostabilizer and wide escape hatches.', anchor3D: [0, 0.72, 0.15] },
      { id: 'sherman-glacis', name: 'Sloped Front Glacis & Transmission Nose', role: 'Armour & Modular Maintenance', detail: '3-piece bolted nose housing allowed rapid gearbox swaps.', anchor3D: [0, 0.25, 1.35] },
      { id: 'vvss', name: 'VVSS / HVSS Bogie Suspension', role: 'Durability', detail: 'Simple coil-spring external bogies repaired rapidly in the field.', anchor3D: [0.95, -0.22, 0] },
    ],
    paintSchemes: [
      { id: 'olive-drab', name: 'US Army Olive Drab', theatre: 'NW Europe / Italy', primaryHex: '#4f583e', secondaryHex: '#333b28', accentHex: '#f8fafc', notes: 'Standard US Olive Drab with white recognition star.' },
      { id: 'desert-el', name: 'Eighth Army Desert Sand (1942)', theatre: 'El Alamein', primaryHex: '#bfa16c', secondaryHex: '#8c7246', accentHex: '#3f3f46', notes: 'Light Stone desert camouflage.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'M4 Sherman Survivability & Operational Studies', detail: 'RAC & US Army Ordnance crew-survivability surveys.' }],
  },
  {
    id: 't34',
    name: 'Soviet T-34 (76 & 85)',
    designation: 'T-34-76 / T-34-85 Medium Tank',
    category: 'tank',
    subType: 'Sloped-Armour Medium Tank',
    country: 'Soviet Union',
    manufacturer: 'KhPZ / Uralvagonzavod / Factory No. 112 & 183',
    firstAppearance: 'Produced: June 1940 · Combat debut: June 1941',
    productionCount: 'Over 57,000 built during WWII (~84,000 total)',
    historicalRole: 'Backbone of Red Army armoured spearheads from Moscow and Stalingrad to Berlin.',
    notableOperations: ['Moscow (1941)', 'Stalingrad (1942)', 'Kursk (1943)', 'Bagration & Berlin (1944–45)'],
    plateId: 'archive-desk',
    geometryProfile: 'tank-t34',
    specs: [
      { label: 'Powerplant', value: 'V-2-34 38.8L Aluminum V-12 Diesel (500 hp)' },
      { label: 'Ordnance', value: '76.2 mm F-34 (1941–43) · 85 mm ZiS-S-53 (1944–45)' },
      { label: 'Frontal Slope', value: '45 mm sloped at 60° (~90 mm effective line-of-sight)' },
      { label: 'Ground Pressure', value: 'Wide 500 mm tracks ideal for Russian mud & snow' },
    ],
    designCharacteristics: [
      'Pioneered all-around steeply sloped armour plates alongside a lightweight diesel engine and wide Christie-suspension tracks.',
      'T-34-85 (1944) finally resolved early crew issues by adding a spacious 3-man turret.',
    ],
    strengths: [
      'Sloped armour shocked German anti-tank gunners in 1941.',
      'Wide tracks and diesel power crossed mud and winter snow where German tanks sank.',
      'Simplified manufacturing doubled output even after whole factories evacuated east of the Urals.',
    ],
    limitations: [
      'Early 1941–43 T-34-76 models suffered cramped 2-man turrets, scarce radios, crude optics, and high clutch/transmission wear.',
    ],
    whySuccessfulOrSignificant:
      'Mikhail Koshkin’s revolutionary balance of sloped protection, wide-track mobility, diesel range, and wartime mass simplification fundamentally reset global tank design.',
    interiorOverview: {
      title: 'Sloped Hull & 1944 3-Man Turret Evolution (Educational)',
      summary: 'Diesel fuel tanks flanked fighting compartments while T-34-85 separated commander observation from gunner duties.',
      stations: ['Driver Forward Hatch', 'V-12 Aluminum Diesel Rear Bay', '3-Man 85 mm Cast Turret (1944)'],
    },
    components: [
      { id: 't34-glacis', name: '60° Sloped Frontal Glacis', role: 'Deflective Armour', detail: 'Caused flat-nosed 1941 shells to ricochet or double penetration thickness.', anchor3D: [0, 0.25, 1.35] },
      { id: 'christie', name: 'Wide Tracks & Christie Suspension', role: 'Mud/Snow Flotation', detail: 'Large roadwheels and 500 mm track shoes reduced ground pressure.', anchor3D: [0.95, -0.22, 0] },
      { id: 't34-turret', name: 'Cast T-34-85 Three-Man Turret', role: 'Ergonomics & Firepower', detail: 'Gave commander dedicated cupola separate from loader and gunner.', anchor3D: [0, 0.72, 0.25] },
    ],
    paintSchemes: [
      { id: '4bo-green', name: 'Red Army 4BO Protective Green', theatre: 'Kursk / Berlin', primaryHex: '#465439', secondaryHex: '#2f3827', accentHex: '#b91c1c', notes: 'Standard Soviet olive green.' },
      { id: 't34-winter', name: 'Moscow 1941 Snow Whitewash', theatre: 'Winter Front', primaryHex: '#e2e8f0', secondaryHex: '#465439', accentHex: '#dc2626', notes: 'Temporary chalk whitewash weathered over green.' },
    ],
    sources: [{ institution: 'The National WWII Museum', title: 'T-34 Engineering & Production History', detail: 'Red Army Ural industrial mobilization archives.' }],
  },
  {
    id: 'churchill-tank',
    name: 'Churchill Infantry Tank (A22)',
    designation: 'Mk IV / VII Heavy Infantry Support Tank',
    category: 'tank',
    subType: 'Heavy Infantry & Specialized Engineering Tank',
    country: 'United Kingdom',
    manufacturer: 'Vauxhall Motors & British Locomotive Builders',
    firstAppearance: '1941 · Redesigned Mk III/IV reliable by 1942',
    productionCount: '5,640 built',
    historicalRole: 'Heavily armoured infantry support, steep mountain-climbing in Tunisia/Italy, and D-Day specialized engineering chassis.',
    notableOperations: ['Tunisia Hills (1943)', 'Italy Gustav Line', 'Normandy D-Day ("Hobart’s Funnies" AVRE / Crocodile)'],
    plateId: 'trench-coastal',
    geometryProfile: 'tank-churchill',
    specs: [
      { label: 'Combat Weight', value: '39 – 40.7 tonnes' },
      { label: 'Frontal Armour (Mk VII)', value: '152 mm vertical thick plate (thicker than Tiger I’s 100 mm)' },
      { label: 'Max Road Speed', value: '24 km/h (15 mph) — walking/infantry pace' },
      { label: 'Trench Span', value: 'Up to 3.0 m gap crossing via full-length track horns' },
    ],
    designCharacteristics: [
      'Distinctive long tracks wrapped around hull panniers with side infantry escape doors and 11 small bogie wheels.',
      'High low-gear torque let Churchills scale rocky Tunisian hills German planners thought impassable.',
    ],
    strengths: [
      'Massive frontal protection and unmatched hill-climbing/obstacle-crossing ability.',
      'Ideal heavy chassis for AVRE engineering mortar, bridge-laying, and mine-clearing roles.',
    ],
    limitations: [
      'Slow top speed and early 1941 rushed mechanical bugs gave it a bumpy start until fixed in 1942.',
    ],
    whySuccessfulOrSignificant:
      'Proved the value of specialized close-infantry protection and military engineering vehicles on fortified beaches like Normandy.',
    interiorOverview: {
      title: 'Side-Door Heavy Hull Overview (Educational)',
      summary: 'Circular side doors through thick armoured panniers facilitated crew escape and ammo loading.',
      stations: ['Pannier Side Escape Hatches', 'Twin-Flat-12 Engine Bay', 'Thick 152mm Welded Driver Box'],
    },
    components: [
      { id: 'long-tracks', name: 'Full-Length Wrap-Around Tracks', role: 'Slope & Trench Crossing', detail: 'Allowed crossing wide trenches and steep rocky gradients.', anchor3D: [0.95, -0.08, 1.35] },
      { id: '152-hull', name: '152 mm Thick Cast/Welded Front', role: 'Infantry Shield', detail: 'Absorbed repeated hits supporting advancing foot soldiers.', anchor3D: [0, 0.35, 1.4] },
    ],
    paintSchemes: [
      { id: 'scc15', name: '1944 British SCC 15 Olive Drab', theatre: 'Normandy / Reichswald', primaryHex: '#4b543b', secondaryHex: '#333b28', accentHex: '#f8fafc', notes: 'Late-war standard UK olive tone.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: '79th Armoured Division & Churchill Tanks', detail: 'D-Day AVRE & Tunisian hill climbing files.' }],
  },
  {
    id: 'cromwell',
    name: 'Cromwell Cruiser Tank (A27M)',
    designation: 'Cromwell Mk IV – VIII Cruiser Tank',
    category: 'tank',
    subType: 'Fast Reconnaissance & Exploitation Cruiser',
    country: 'United Kingdom',
    manufacturer: 'Birmingham Railway Carriage / Leyland',
    firstAppearance: 'Service: Early 1944',
    productionCount: '4,016 (incl. Centaur)',
    historicalRole: 'Fast armoured reconnaissance and breakout pursuit in Normandy, France, Belgium, and Germany.',
    notableOperations: ['Normandy Breakout (1944)', 'Liberation of Brussels & Antwerp', 'Rhine Crossing (1945)'],
    plateId: 'archive-desk',
    geometryProfile: 'tank-cromwell',
    specs: [
      { label: 'Powerplant', value: 'Rolls-Royce Meteor 27L V-12 (adapted from Spitfire Merlin, 600 hp)' },
      { label: 'Top Speed', value: '64 km/h (40 mph) — fastest British tank of WWII' },
      { label: 'Ordnance', value: 'ROQF 75 mm dual-purpose gun' },
      { label: 'Weight', value: '27.9 tonnes' },
    ],
    designCharacteristics: [
      'Replacing unreliable Liberty engines with the Meteor V-12 (detuned tank derivative of the Spitfire Merlin) solved British tank reliability overnight.',
    ],
    strengths: [
      'Blistering 40 mph speed, low silhouette, and rapid agility during the pursuit to Antwerp.',
    ],
    limitations: [
      'Vertical turret armour limited protection, and the 75 mm struggled against heavy German tanks without Comet’s 77 mm upgrade.',
    ],
    whySuccessfulOrSignificant:
      'Finally delivered Britain a mechanically reliable, fast cruiser tank—and evolved directly into the Comet and postwar Centurion.',
    interiorOverview: {
      title: 'Low-Profile High-Speed Crew Bay (Educational)',
      summary: 'Riveted/welded box silhouette paired with reliable Christie coil suspension.',
      stations: ['Compact 4-Man Upper Fighting Bay', 'Rolls-Royce Meteor V-12 Deck', 'Vertical Driver Visor'],
    },
    components: [
      { id: 'meteor', name: 'Rolls-Royce Meteor V-12 Rear Bay', role: 'High-Speed Reliability', detail: '600 hp Merlin-derived engine ended British chronic engine breakdowns.', anchor3D: [0, 0.35, -1.25] },
      { id: 'crom-turret', name: 'Low Vertical Turret & 75 mm Gun', role: 'Fast Recon Firepower', detail: 'Low silhouette ideal for hedgerow & road scouting.', anchor3D: [0, 0.65, 0.15] },
    ],
    paintSchemes: [
      { id: 'crom-normandy', name: '7th Armoured "Desert Rats" Normandy Scheme', theatre: 'France / Belgium 1944', primaryHex: '#4f573f', secondaryHex: '#2f3626', accentHex: '#e2e8f0', notes: 'SCC 15 olive drab with Allied recognition star.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Cromwell & Meteor Engine Records', detail: 'NW Europe 1944 armoured division reports.' }],
  },
  {
    id: 'panzer-iv',
    name: 'Panzerkampfwagen IV',
    designation: 'Pz.Kpfw. IV Ausf. F2 / G / H / J Medium Tank',
    category: 'tank',
    subType: 'Core Wehrmacht Medium Tank',
    country: 'Germany',
    manufacturer: 'Krupp, Vomag, Nibelungenwerk',
    firstAppearance: '1937 · Up-gunned Ausf. F2/G in 1942',
    productionCount: '~8,553 built (only German tank produced continuously 1939–45)',
    historicalRole: 'Workhorse medium tank of every German Panzer division from Poland and Africa to Normandy.',
    notableOperations: ['France (1940)', 'North Africa (1941–43)', 'Eastern Front (1941–45)', 'Normandy (1944)'],
    plateId: 'archive-desk',
    geometryProfile: 'tank-panzer4',
    specs: [
      { label: 'Weight (Ausf. H)', value: '25.0 tonnes' },
      { label: 'Main Ordnance', value: '7.5 cm KwK 40 L/48 high-velocity gun' },
      { label: 'Crew', value: '5 (Commander, Gunner, Loader, Driver, Radio)' },
      { label: 'Armour Side Skirts', value: 'Optional 5 mm Schürzen spacing plates (1943+)' },
    ],
    designCharacteristics: [
      'Originally built with a short 75 mm infantry support howitzer, its spacious turret ring allowed dramatic mid-war re-arming with the long L/43 and L/48 anti-tank guns.',
      'Ergonomic 5-man layout with central commander cupola maximized tactical coordination.',
    ],
    strengths: [
      'Far easier to maintain, fuel, and cross bridges than heavier Tigers and Panthers.',
      'Excellent crew visibility and balanced 75 mm L/48 punch.',
    ],
    limitations: [
      'Vertical 80 mm bolted/welded armour fell behind sloped-armour rivals by 1943 and heavy upgrades strained front leaf springs.',
    ],
    whySuccessfulOrSignificant:
      'Served as Germany’s indispensable workhorse across all six years of war, proving adaptability and crew ergonomics outweighed exotic prototypes.',
    interiorOverview: {
      title: 'Pioneering 5-Man Turret Ergonomics (Educational)',
      summary: 'Clean separation of commander, gunner, and loader roles set the industry standard for WWII tanks.',
      stations: ['Armoured Commander Cupola', 'Spacious Turret Basket', 'Maybach HL 120 Rear Engine'],
    },
    components: [
      { id: 'kwk40', name: 'Long 7.5 cm KwK 40 L/48 Barrel', role: 'Anti-Armour Upgrade', detail: 'Transformed an infantry tank into a lethal 1942–45 medium combatant.', anchor3D: [0, 0.68, 1.35] },
      { id: 'schurzen', name: 'Spaced "Schürzen" Side Skirts', role: 'Anti-Rifle & Shaped-Charge Defence', detail: 'Added against Soviet 14.5 mm anti-tank rifles and early HEAT.', anchor3D: [0.95, 0.25, 0] },
    ],
    paintSchemes: [
      { id: 'panzer-grey', name: 'Early-War Dunkelgrau (1939–42)', theatre: 'France / Early USSR', primaryHex: '#474c52', secondaryHex: '#32363b', accentHex: '#e2e8f0', notes: 'Dark anthracite grey standard.' },
      { id: 'dunkelgelb', name: '1943+ Dunkelgelb Tri-Tone', theatre: 'Kursk / Normandy', primaryHex: '#b8a06a', secondaryHex: '#596342', accentHex: '#734b35', notes: 'Dark Yellow base with field-applied green & red-brown camo.' },
    ],
    sources: [{ institution: 'The National WWII Museum', title: 'Panzer IV Comparative Assessment', detail: 'Ordnance & logistical reliability records.' }],
  },
  {
    id: 'panther',
    name: 'Panzerkampfwagen V Panther',
    designation: 'Pz.Kpfw. V Ausf. D / A / G Medium Tank',
    category: 'tank',
    subType: 'Heavy-Medium Anti-Armour Tank',
    country: 'Germany',
    manufacturer: 'MAN, Daimler-Benz, MNH',
    firstAppearance: 'Combat debut: Battle of Kursk (July 1943)',
    productionCount: '~6,000 built',
    historicalRole: 'Germany’s sloped-armour response to the Soviet T-34, blending high-velocity penetration with heavy frontal protection.',
    notableOperations: ['Kursk (1943)', 'Normandy Bocage (1944)', 'Warsaw & Ardennes (1944)'],
    plateId: 'archive-desk',
    geometryProfile: 'tank-panther',
    specs: [
      { label: 'Combat Weight', value: '44.8 tonnes (heavier than many Allied "heavy" tanks)' },
      { label: 'Ordnance', value: '7.5 cm KwK 42 L/70 ultra-high-velocity gun' },
      { label: 'Frontal Hull', value: '80 mm sloped at 55° (~140 mm effective)' },
      { label: 'Powerplant', value: 'Maybach HL 230 P30 V-12 (700 hp)' },
    ],
    designCharacteristics: [
      'Combined steeply sloped frontal armour and overlapping interleaved roadwheels with a long 70-caliber 75 mm gun boasting flat trajectory.',
    ],
    strengths: [
      'Outstanding long-range frontal gunnery and tough frontal glacis.',
    ],
    limitations: [
      'Rushed into Kursk with catastrophic transmission fires; weak final drives (often failing after ~150 km) and thin 40–50 mm side armour.',
      'Interleaved roadwheels packed solid with frozen Russian mud and took hours to repair.',
    ],
    whySuccessfulOrSignificant:
      'Brilliant in defensive ambushes on paper, yet weighed down by fragile final drives, scarce maintenance parts, and steep cost that crippled operational availability.',
    interiorOverview: {
      title: 'Interleaved Suspension & Narrow Turret Overview (Educational)',
      summary: 'High-velocity 75 mm breech dominated the interior while final-drive gears sat tightly behind the driver.',
      stations: ['Long 7.5 cm Breech Guard', 'Fragile Epicyclic Final Drives', 'Optical Zeiss Gunner Sight'],
    },
    components: [
      { id: 'kwk42', name: 'Ultra-Long 7.5 cm KwK 42 L/70', role: 'High-Velocity Penetration', detail: 'Out-penetrated even the Tiger I’s 88 mm at flat target plates.', anchor3D: [0, 0.72, 1.55] },
      { id: 'interleaved', name: 'Overlapping Interleaved Roadwheels', role: 'Smooth Ride vs Mud', detail: 'Gave stable gun rides but packed solid with mud and ice.', anchor3D: [0.98, -0.2, 0] },
    ],
    paintSchemes: [
      { id: 'panther-ambush', name: '1944 Normandy "Hinterhalt" Ambush Pattern', theatre: 'Normandy / Ardennes', primaryHex: '#b09760', secondaryHex: '#4f5c3d', accentHex: '#6b422d', notes: 'Dotted foliage camouflage.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'French Postwar Panther Technical Report', detail: '1947 French Army reliability evaluation of captured Panthers.' }],
  },
  {
    id: 'tiger-i',
    name: 'Panzerkampfwagen VI Tiger I',
    designation: 'Pz.Kpfw. VI Ausf. E Heavy Breakthrough Tank',
    category: 'tank',
    subType: 'Heavy Tank',
    country: 'Germany',
    manufacturer: 'Henschel & Son, Kassel',
    firstAppearance: 'Combat debut: Leningrad Sector (Aug 1942) · Tunisia (Dec 1942)',
    productionCount: '1,347 built',
    historicalRole: 'Employed in independent heavy tank battalions (Schwere Panzerabteilungen) to spearhead breakthroughs or shore up collapsing sectors.',
    notableOperations: ['Tunisia (1943)', 'Kursk (1943)', 'Villers-Bocage / Normandy (1944)'],
    plateId: 'trench-coastal',
    geometryProfile: 'tank-tiger1',
    specs: [
      { label: 'Combat Weight', value: '57.0 tonnes' },
      { label: 'Main Ordnance', value: '8.8 cm KwK 36 L/56' },
      { label: 'Armour', value: '100 mm flat vertical hull front / 120 mm turret mantlet' },
      { label: 'Track Width', value: '725 mm combat tracks (required narrower rail tracks for trains)' },
    ],
    designCharacteristics: [
      'Un-sloped thick vertical boxy hull driven via sophisticated regenerative steering and wide combat tracks.',
      'Mounted a tank adaptation of the famous 8.8 cm anti-aircraft gun.',
    ],
    strengths: [
      'Formidable long-range 88 mm firepower and all-around protection in 1942–1943.',
      'Surprising off-road flotation thanks to very wide 725 mm tracks.',
    ],
    limitations: [
      'Extraordinarily expensive to manufacture (~250,000 RM and 300,000 man-hours each).',
      'Too heavy for most bridges; required switching tracks before every rail move and consumed immense fuel.',
    ],
    whySuccessfulOrSignificant:
      'Commanded legendary tactical fear yet exemplified Germany’s strategic over-engineering dilemma—1,347 Tigers could not offset 106,000+ Allied Shermans and T-34s.',
    interiorOverview: {
      title: 'Over-Engineered Heavy Compartment (Educational)',
      summary: 'Included complex steering clutches, deep-wading snorkel tubes, and 88 mm ammunition bins.',
      stations: ['8.8 cm KwK 36 Turret', 'Regenerative Dual-Radius Steering', 'Maybach Engine & Fuel System'],
    },
    components: [
      { id: 'tiger-88', name: '8.8 cm KwK 36 L/56 & Muzzle Brake', role: 'Long-Range Precision', detail: 'Adapted from Flak 36 anti-aircraft ordnance.', anchor3D: [0, 0.72, 1.45] },
      { id: 'tiger-mantlet', name: '120 mm Cast Turret Mantlet', role: 'Frontal Protection', detail: 'Boxy 100–120 mm vertical plate dominated 1943 clashes.', anchor3D: [0, 0.7, 0.55] },
    ],
    paintSchemes: [
      { id: 'tiger-131', name: 'Tunisia 1943 Olive/Khaki (Tiger 131)', theatre: 'North Africa', primaryHex: '#8d8259', secondaryHex: '#5c533c', accentHex: '#3f3f46', notes: 'Captured intact in Tunisia; maintained running at The Tank Museum, Bovington.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Tiger I Capture Evaluation (No. 131)', detail: 'British School of Tank Technology inspection reports.' }],
  },
  {
    id: 'tiger-ii',
    name: 'Panzerkampfwagen VI Ausf. B Tiger II ("King Tiger")',
    designation: 'Sd.Kfz. 182 Heavy Tank',
    category: 'tank',
    subType: 'Super-Heavy Tank',
    country: 'Germany',
    manufacturer: 'Henschel & Son',
    firstAppearance: 'Combat debut: Normandy & Eastern Front (Summer 1944)',
    productionCount: '492 built',
    historicalRole: 'Late-war defensive heavy anchor combining sloped armour with the massive 88 mm L/71 gun.',
    notableOperations: ['Normandy Caen Sector (1944)', 'Vistula Salient (1944)', 'Ardennes / Battle of the Bulge (1944–45)'],
    plateId: 'trench-coastal',
    geometryProfile: 'tank-tiger2',
    specs: [
      { label: 'Combat Weight', value: '69.8 tonnes' },
      { label: 'Main Gun', value: '8.8 cm KwK 43 L/71 (penetrated nearly any Allied tank over 2 km)' },
      { label: 'Frontal Armour', value: '150 mm sloped at 50° (~233 mm effective)' },
      { label: 'Operational Range', value: 'Only ~110 km cross-country on 860 L fuel' },
    ],
    designCharacteristics: [
      'Merged Tiger I’s massive size with Panther-inspired steep sloped armour and an extra-long 71-caliber 88 mm barrel.',
    ],
    strengths: [
      'Virtually impervious across its upper frontal glacis to standard 1944 tank guns.',
    ],
    limitations: [
      '70-tonne mass overloaded the same 700 hp engine used in the lighter Panther—causing chronic breakdowns, collapsed bridges, and massive scuttling by crews once fuel ran dry in the Ardennes.',
    ],
    whySuccessfulOrSignificant:
      'Textbook demonstration of diminishing returns in heavy armour: imposing in static hull-down ambushes yet strategically crippled by fuel poverty, poor steel metallurgy, and mechanical overload.',
    interiorOverview: {
      title: '69.8-Tonne Overburdened Hull (Educational)',
      summary: 'Thick 150 mm slopes left minimal spare space around 6.3-meter-long 88 mm ammunition.',
      stations: ['Massive 8.8 cm L/71 Turret & Bustle', 'Overloaded 700 hp Transmission', '150 mm Sloped Upper Glacis'],
    },
    components: [
      { id: 'kwk43', name: '8.8 cm KwK 43 L/71 Long Barrel', role: 'Extreme-Range Gun', detail: '6.3-meter barrel stretched well ahead of the bow.', anchor3D: [0, 0.72, 1.7] },
      { id: 'tiger2-glacis', name: '150 mm Sloped Nose Plate', role: 'Heavy Frontal Shield', detail: 'Never recorded penetrated cleanly in WWII combat.', anchor3D: [0, 0.25, 1.4] },
    ],
    paintSchemes: [
      { id: 'ardennes-tri', name: 'Ardennes Winter Tri-Colour Ambush', theatre: 'Belgium 1944', primaryHex: '#9e8859', secondaryHex: '#4f593b', accentHex: '#693c28', notes: 'Dunkelgelb base with factory-applied camouflage.' },
    ],
    sources: [{ institution: 'US National Archives', title: 'Kampfgruppe Peiper & Ardennes Abandoned Armour', detail: 'US Ordnance Technical Intelligence photographs.' }],
  },
  {
    id: 'type-97-chiha',
    name: 'Type 97 Chi-Ha (and Shinhoto Chi-Ha)',
    designation: 'Imperial Japanese Army Medium Tank',
    category: 'tank',
    subType: 'Light-Weight Infantry Support Tank',
    country: 'Japan',
    manufacturer: 'Mitsubishi Heavy Industries / Hitachi',
    firstAppearance: '1938 · Shinhoto 47 mm upgrade 1942',
    productionCount: '2,123 built (most-produced Japanese medium tank)',
    historicalRole: 'Infantry-accompanying jungle & island tank across China, Malaya, Burma, Philippines, and Okinawa.',
    notableOperations: ['Malaya & Singapore (1941–42)', 'Corregidor & Bataan (1942)', 'Leyte & Okinawa (1944–45)'],
    plateId: 'trench-coastal',
    geometryProfile: 'tank-chiha',
    specs: [
      { label: 'Combat Weight', value: '15.0 – 15.8 tonnes (designed for light Asian bridges & ships)' },
      { label: 'Ordnance', value: '57 mm low-velocity infantry howitzer (early) / 47 mm Type 1 (Shinhoto)' },
      { label: 'Powerplant', value: 'Mitsubishi Type 97 air-cooled V-12 Diesel (170 hp)' },
      { label: 'Max Armour', value: '25–33 mm riveted plate' },
    ],
    designCharacteristics: [
      'Compact 15-tonne frame paired an early air-cooled diesel engine with bell-crank suspension specifically to negotiate narrow jungle trails, mud dikes, and coastal barges.',
    ],
    strengths: [
      'Early war success in Malaya and Philippines where Commonwealth units lacked dedicated tanks.',
      'Air-cooled diesel avoided radiator leaks in tropical heat.',
    ],
    limitations: [
      'Thin 25 mm riveted armour was easily penetrated by M4 Sherman 75 mm guns and even light anti-tank rifles in 1943–45.',
    ],
    whySuccessfulOrSignificant:
      'Reflects Japan’s strategic prioritization of naval steel and aircraft over heavy tanks—making Chi-Ha agile in 1941 Malaya yet hopelessly outmatched by Allied M4 Shermans in 1944–45.',
    interiorOverview: {
      title: 'Compact 4-Man Air-Cooled Diesel Layout (Educational)',
      summary: 'Tightly riveted interior with offset asymmetric commander cupola.',
      stations: ['Shinhoto 47 mm Turret', 'Air-Cooled V-12 Diesel Deck', 'Bell-Crank Bogie Suspension'],
    },
    components: [
      { id: 'shinhoto-turret', name: 'Offset Turret & 47 mm High-Velocity Gun', role: 'Mid-War Anti-Armour Upgrade', detail: 'Extended rear bustle turret added in 1942.', anchor3D: [0, 0.65, 0.1] },
      { id: 'chiha-hull', name: 'Compact 15-Tonne Riveted Hull', role: 'Bridge & Barge Mobility', detail: 'Lightweight design crossed weak rural timber bridges across SE Asia.', anchor3D: [0, 0.25, 1.0] },
    ],
    paintSchemes: [
      { id: 'ija-earth', name: 'IJA Earth Brown / Willow Green', theatre: 'Malaya / Luzon', primaryHex: '#6e583b', secondaryHex: '#4f5c3e', accentHex: '#c2a65a', notes: 'Disruptive tropical pattern with yellow command stripe.' },
    ],
    sources: [{ institution: 'US National Archives', title: 'Japanese Armoured Vehicles Handbook', detail: 'War Department Technical Bulletin TM-E 30-480.' }],
  },
  {
    id: 'semovente-75-18',
    name: 'Semovente da 75/18',
    designation: 'Semovente M40/41/42 Assault Gun & Tank Destroyer',
    category: 'tank',
    subType: 'Turretless Assault Gun (Self-Propelled)',
    country: 'Italy',
    manufacturer: 'Fiat-Ansaldo',
    firstAppearance: 'Combat debut: North Africa (Early 1942)',
    productionCount: '467 built',
    historicalRole: 'Italy’s most effective armoured fighting vehicle of WWII—serving as desert anti-tank support and artillery.',
    notableOperations: ['Gazala (1942)', 'El Alamein (1942)', 'Tunisia & Sicily (1943)'],
    plateId: 'archive-desk',
    geometryProfile: 'tank-semovente',
    specs: [
      { label: 'Combat Weight', value: '13.1 – 14.4 tonnes' },
      { label: 'Ordnance', value: '75 mm Obice da 75/18 M34 in fixed casemate' },
      { label: 'Ammunition Breakthrough', value: '"Effetto Pronto" (EP) 75 mm HEAT shaped-charge shells' },
      { label: 'Height', value: 'Only 1.85 m low desert ambush silhouette' },
    ],
    designCharacteristics: [
      'Inspired by the German StuG III, Italian engineer Sergio Berlese mounted a 75 mm mountain howitzer onto the reliable M13/M14 tank chassis without a heavy turret.',
      'Crucially, low-velocity 75 mm HEAT shells defeated thicker Allied tank armour regardless of range.',
    ],
    strengths: [
      'Very low silhouette easily concealed behind desert dunes.',
      'Gave Italian armoured divisions (Ariete, Littorio) genuine anti-tank punch where standard M13/40 tanks failed.',
    ],
    limitations: [
      'Limited traverse without a rotating turret and thin riveted side armour.',
    ],
    whySuccessfulOrSignificant:
      'Illustrates how resourceful casemate engineering salvaged an obsolete light chassis into an effective desert fighting vehicle admired by Allied and German crews alike.',
    interiorOverview: {
      title: 'Low-Slung Casemate Overview (Educational)',
      summary: 'Three-man fighting room crammed cleanly below 1.85 m roof height.',
      stations: ['Ball-Mounted 75 mm Howitzer Cradle', 'Casemate Roof Hatch', 'Rear V-8 Diesel Engine'],
    },
    components: [
      { id: 'casemate-75', name: 'Fixed Low-Profile Casemate & 75 mm Gun', role: 'Desert Ambush & Support', detail: 'Fired both HE infantry shells and EP shaped-charge anti-tank rounds.', anchor3D: [0, 0.45, 0.85] },
      { id: 'leaf-bogies', name: 'M14/41 Leaf-Spring Suspension', role: 'Chassis Reuse', detail: 'Economized industrial tooling by reusing existing tank hulls.', anchor3D: [0.85, -0.2, 0] },
    ],
    paintSchemes: [
      { id: 'sahara-giallo', name: 'Regio Esercito Giallo Sabbia', theatre: 'Libya / Tunisia 1942', primaryHex: '#c2a673', secondaryHex: '#8a7248', accentHex: '#3f3f46', notes: 'North African desert ochre finish.' },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Italian Armour in North Africa', detail: 'Captured Ariete Division technical evaluations, 1942.' }],
  },
];
