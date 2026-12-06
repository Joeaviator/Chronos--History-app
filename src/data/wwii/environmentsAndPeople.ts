import {
  WwiiEnvironment,
  WwiiFigureProfile,
  WwiiTrenchCrossSectionLayer,
} from './types';

export const WWII_TRENCH_CROSS_SECTION: WwiiTrenchCrossSectionLayer[] = [
  {
    id: 'purpose-construction',
    title: '1. Why Trenches Were Constructed & Defensive Purpose',
    svgRegionLabel: 'Parapet & Fire Step (Depth ~1.8–2.1 m)',
    summary:
      'Although WWII featured fast tank spearheads, infantry spent far more time holding static lines, staging areas, and winter perimeters—where digging below ground level remained the single cheapest way to survive lethal artillery shrapnel.',
    details: [
      'Built in deliberate zig-zag ("traversed") bays so blast overpressure and shell splinters from a direct hit could travel no farther than one bay.',
      'Revetted with timber planks, corrugated iron ("elephant iron"), woven hurdles, or sandbags to stop rain-soaked earth walls from caving inward.',
      'Sandbag parapets (facing enemy lines) and rear parados mounds absorbed direct rifle bullets while shielding backs against rear shell bursts.',
    ],
  },
  {
    id: 'drainage-sanitation',
    title: '2. Drainage, Sanitation & Weather Challenges',
    svgRegionLabel: 'Duckboards & Drainage Sump Channel',
    summary:
      'Water was an unrelenting enemy across Normandy hedgerows, Italian mud, and Eastern European marshes: standing water turned trenches into collapsed quagmires and caused severe cold injuries.',
    details: [
      'A narrow central drainage sump trench (~30 cm deep) ran beneath raised wooden duckboard walkways so soldiers stood out of icy mud.',
      'Prolonged wet boots caused "trench foot" (immersion foot), requiring daily sock-changing inspections and whale-oil or grease foot care.',
      'Latrines were dug off isolated side spurs and regularly treated with lime to limit dysentery and lice-borne typhus.',
    ],
  },
  {
    id: 'living-conditions',
    title: '3. Daily Life & Physical/Psychological Conditions',
    svgRegionLabel: 'Timber-Shored Dugout Recess ("Funkloch")',
    summary:
      'Life at the front swung between exhausting boredom, sleepless vigilance, bitter winter cold or tropical humidity, and terrifying artillery barrages.',
    details: [
      'Soldiers carved "scrape" recesses or timber-shored underground dugouts covered with layers of logs, rocks, and soil to catch short sleep off-watch.',
      'Rations arrived cold or warmed carefully on smokeless hexamine/solid-fuel stoves (K-rations, bully beef, black rye bread) alongside water jerrycans.',
      'Continuous shelling and exhaustion produced severe combat fatigue ("battle exhaustion"), recognized increasingly by 1943–45 field psychiatrists.',
    ],
  },
  {
    id: 'comms-supply-medical',
    title: '4. Communication, Supply & Forward Medical Posts',
    svgRegionLabel: 'Buried Field Telephone Wire & Aid Dugout',
    summary:
      'Front trenches relied on buried communication trenches leading rearward to battalion aid stations, mortar pits, and ration dumps.',
    details: [
      'Insulated twin-wire field telephone lines (easily severed by shellfire and repaired at night by signallers) supplemented bulky SCR/WS field radios.',
      'Wounded soldiers moved via stretcher-bearers along wide communication trenches to sheltered Regimental Aid Posts (RAP), receiving sulfa powder, plasma transfusions, and—by 1944—penicillin before jeep ambulance evacuation.',
    ],
  },
  {
    id: 'theatre-differences',
    title: '5. How Field Fortifications Differed Across Theatres',
    svgRegionLabel: 'Global Geological Adaptation',
    summary:
      'Geology, water tables, and climate dictated totally different fortification forms from Normandy to Okinawa.',
    details: [
      'Western & Eastern Europe: Deep clay/loam trenches, concrete bunkers, and 6-tier anti-tank mine belts (Kursk, Gustav Line).',
      'North Africa: Shallow limestone bedrock forced soldiers to build above-ground stone "sangars" rather than deep trenches.',
      'Pacific Islands (Iwo Jima, Okinawa, Peleliu): Coral and volcanic stone prompted deep multi-level caves linked by subterranean tunnels resistant to naval shells.',
    ],
  },
];

export const WWII_ENVIRONMENTS: WwiiEnvironment[] = [
  {
    id: 'env-infantry-trench',
    title: 'Forward Infantry Fighting Trench',
    typeLabel: 'Field Fortification',
    theatreContext: 'Normandy, Gustav Line, Eastern Front (1941–1945)',
    dates: '1939–1945 (All theatres)',
    plateId: 'trench-coastal',
    geometryType: 'infantry-trench',
    overview:
      'A classic zig-zag traversed earthen slit trench lined with timber stakes, sandbag parapets, duckboard floor grating, and an underground sleeping recess.',
    documentedDetails: [
      'Manual dimensions specified ~1.8 m depth, fire-step at 1.35 m below parapet, and 6-to-10 m bays separating traversed angles.',
      'Raised slatted wooden duckboards protected boots over the central drainage sump.',
    ],
    reconstructionNotes: [
      'Exact soil colour, timber weathering, and sandbag weathering are artistic reconstructions generalized from Imperial War Museums field engineering manuals.',
    ],
    livingAndWorkingConditions:
      'Cramped, damp, and bitterly cold in winter; rotating two-hour sentry shifts kept soldiers awake while others huddled in blanket-draped scrapes.',
    features: [
      { id: 'parapet', label: 'Sandbag Parapet & Firing Step', category: 'documented', description: 'Built 45 cm above ground level to stop bullets and raise observers over the crest.', anchor3D: [0, 0.75, 1.1] },
      { id: 'duckboard', label: 'Wooden Duckboards & Drainage Sump', category: 'documented', description: 'Separated soldiers’ boots from rainwater pooling at the trench base.', anchor3D: [0, -0.35, 0] },
      { id: 'dugout', label: 'Log-Roofed Overhead Scrape Dugout', category: 'reconstruction', description: 'Timber-shored shelter protecting two soldiers against shell fragments.', anchor3D: [-1.1, 0.1, -0.8] },
    ],
    sources: [{ institution: 'The National Archives (UK)', title: 'Field Engineering Pamphlet No. 4: Field Defences', detail: 'Standardized Commonwealth trench cross-sections, 1942.' }],
  },
  {
    id: 'env-trench-network',
    title: 'Multi-Line Defensive Trench Network',
    typeLabel: 'System of Defence',
    theatreContext: 'Kursk Salient & Baltic/German Border Belts',
    dates: '1943–1945',
    plateId: 'trench-coastal',
    geometryType: 'trench-network',
    overview:
      'Interconnected forward fire trenches, deep rearward communication trenches, sunken command dugouts, mortar pits, and wire entanglement belts.',
    documentedDetails: [
      'At Kursk (July 1943), Red Army troops and civilians constructed layered networks several kilometres deep linked by winding communication trenches.',
      'Communication trenches ran roughly perpendicular to front lines to let stretcher bearers and ammo carriers move shielded from view.',
    ],
    reconstructionNotes: [
      'Compressed spatial scale in 3D allows viewing forward line, connecting zig-zag trench, and rear supply pit within one camera frame.',
    ],
    livingAndWorkingConditions:
      'Moving rations, hot soup containers, and wounded stretchers along narrow 90°-angle communication corridors required nocturnal discipline.',
    features: [
      { id: 'comm-trench', label: 'Perpendicular Communication Trench', category: 'documented', description: 'Protected rear supply route linking reserve dugouts to front firing bays.', anchor3D: [0, -0.1, -1.2] },
      { id: 'wire', label: 'Concertina Wire & Warning Stakes', category: 'documented', description: 'Channelled approaching infantry into pre-surveyed interlocking observation zones.', anchor3D: [0.5, 0.45, 1.8] },
      { id: 'aid-bay', label: 'Forward Aid & Ammunition Niche', category: 'reconstruction', description: 'Widened bay allowing stretcher parties to pass standing sentries.', anchor3D: [-1.3, 0, -0.6] },
    ],
    sources: [{ institution: 'National WWII Museum', title: 'Kursk Defensive Belts', detail: 'Red Army engineer trench network blueprints.' }],
  },
  {
    id: 'env-bunker',
    title: 'Reinforced Concrete Casemate Bunker',
    typeLabel: 'Permanent Fortification',
    theatreContext: 'Atlantic Wall, Siegfried Line & Maginot Extensions',
    dates: '1938–1945',
    plateId: 'trench-coastal',
    geometryType: 'concrete-bunker',
    overview:
      'Heavy steel-reinforced concrete Regelbau bunker featuring 2-meter-thick blast-deflecting ceilings, gas-lock air filtration entrances, and interior crew sleeping quarters.',
    documentedDetails: [
      'Rule-built (Regelbau) concrete thickness often exceeded 2.0 m to withstand direct aerial bombs and naval shells.',
      'Stepped embrasure slits reduced bullet ricochets into the observation aperture.',
    ],
    reconstructionNotes: [
      'Interior cutaway toggles the 2-meter reinforced roof slab open to show typical bunk stacks, stove flue, and optical periscope layout.',
    ],
    livingAndWorkingConditions:
      'Cool, damp concrete condensation caused constant mildew; air-filtration hand cranks and cramped triple bunks kept garrisons sealed during bombardments.',
    features: [
      { id: 'slab', label: '2m Reinforced Concrete Roof Slab', category: 'documented', description: 'Rebar-laced poured concrete absorbing blast pressure.', anchor3D: [0, 1.15, 0] },
      { id: 'step-slit', label: 'Stepped Anti-Ricochet Embrasure', category: 'documented', description: 'Stepped concrete jambs trapped grazing bullets before reaching the opening.', anchor3D: [0, 0.45, 1.3] },
      { id: 'crew-room', label: 'Interior Gas-Lock & Triple Bunks', category: 'reconstruction', description: 'Cutaway reveals sleeping frames, coal stove, and periscope mount.', anchor3D: [-0.7, 0.1, -0.4] },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Atlantic Wall Concrete Architecture', detail: 'Organisation Todt Regelbau survey files.' }],
  },
  {
    id: 'env-pillbox',
    title: 'Type 24 Hexagonal Pillbox',
    typeLabel: 'Home Defence / Tactical Strongpoint',
    theatreContext: 'British Stop Lines (1940), Normandy & Pacific Beaches',
    dates: '1940–1945',
    plateId: 'trench-coastal',
    geometryType: 'pillbox',
    overview:
      'Compact, rapidly poured octagonal/hexagonal concrete strongpoint with an internal Y-shaped anti-ricochet blast wall shielding 6–8 defenders.',
    documentedDetails: [
      'Over 28,000 British Type 22, 24, and 28 pillboxes were built rapidly in 1940–41 along river "stop lines" and airfields—many still standing today.',
      'Internal concrete baffle wall prevented one lucky hit through an aperture from spraying splinters across the whole room.',
    ],
    reconstructionNotes: [
      'Exterior camouflet ivy/turf mounding removed partially for architectural clarity.',
    ],
    livingAndWorkingConditions:
      'Sparse, chilly guard stations with narrow concrete shelves for ammunition boxes and shuttered observation slits.',
    features: [
      { id: 'y-wall', label: 'Internal Anti-Ricochet Y-Wall', category: 'documented', description: 'Divided the interior into protected bays behind each loophole.', anchor3D: [0, 0.35, 0] },
      { id: 'loophole', label: 'Splayed Steel-Lined Loopholes', category: 'documented', description: 'Five front/flank apertures offered wide observation arcs.', anchor3D: [0.65, 0.45, 0.9] },
    ],
    sources: [{ institution: 'The National Archives (UK)', title: 'Directorate of Fortifications & Works', detail: 'WO 199 Type 24 standard Home Forces drawing.' }],
  },
  {
    id: 'env-command-post',
    title: 'Underground Headquarters & Plotting Bunker',
    typeLabel: 'Subterranean Command Facility',
    theatreContext: 'Dover Castle Tunnels, Cabinet War Rooms, SHAEF Forward HQ',
    dates: '1939–1945',
    plateId: 'archive-desk',
    geometryType: 'command-post',
    overview:
      'Deep subterranean communications and map-plotting chamber protected beneath timbered beams, concrete ceilings, and steel ventilation ducts.',
    documentedDetails: [
      'Historical map tables used colour-coded plotting markers moved with wooden rakes as telephone, teleprinter, and radar reports arrived.',
      'Diesel backup generators and air-conditioning fans sustained continuous 24-hour shift operations underground.',
    ],
    reconstructionNotes: [
      'Cutaway ceiling lifts upper overburden earth and blast beams to illuminate the central plotting room and radio alcove.',
    ],
    livingAndWorkingConditions:
      'Windowless fluorescent/tungsten lighting, stale recycled air, incessant teleprinter clatter, and high-stress nocturnal briefing shifts.',
    features: [
      { id: 'map-table', label: 'Central Theatre Map Plotting Table', category: 'documented', description: 'Where intelligence & operations officers updated unit positions hourly.', anchor3D: [0, 0.1, 0] },
      { id: 'teleprinter', label: 'Cipher & Teleprinter Alcove', category: 'documented', description: 'Housed secure lines linking field corps and naval headquarters.', anchor3D: [-1.1, 0.2, -0.6] },
      { id: 'vent-duct', label: 'Overhead Blast Beams & Air Ducts', category: 'reconstruction', description: 'Pressurized air locks filtered outside dust and smoke.', anchor3D: [0.9, 0.95, 0.4] },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'Churchill War Rooms & Dover Hellfire Corner', detail: 'Preserved subterranean headquarters collections.' }],
  },
  {
    id: 'env-coastal-defence',
    title: 'Heavy Coastal Artillery Battery Casemate',
    typeLabel: 'Maritime Shoreline Fortification',
    theatreContext: 'Atlantic Wall (Normandy / Pas-de-Calais), Singapore & Wake Island',
    dates: '1940–1945',
    plateId: 'trench-coastal',
    geometryType: 'coastal-defence',
    overview:
      'Clifftop concrete casemate shielding coastal rangefinding optics and artillery behind deep seaward earthen glacis slopes and surrounding barbed-wire minefields.',
    documentedDetails: [
      'Casemate hoods curved deeply overhead to deflect bombs and battleship plunge shells while narrowing the visible target from offshore warships.',
      'Supported by separate concrete fire-control observation towers perched right along cliff edges.',
    ],
    reconstructionNotes: [
      'Interior cutaway displays ready-service hoist niches and rear blast-door loading corridor.',
    ],
    livingAndWorkingConditions:
      'Isolated coastal garrisons facing relentless salty wind, naval shelling, and Allied air bombardment prior to amphibious landings.',
    features: [
      { id: 'hood', label: 'Overhanging Concrete Blast Hood', category: 'documented', description: 'Shaded the aperture from aerial spotting and deflected steep shells.', anchor3D: [0, 0.85, 1.1] },
      { id: 'obs-slit', label: 'Cliff-Edge Rangefinder Slit', category: 'documented', description: 'Housed wide-base optical coincidence rangefinders.', anchor3D: [1.1, 0.95, 0.9] },
    ],
    sources: [{ institution: 'The National WWII Museum', title: 'Pointe du Hoc & Longues-sur-Mer Batteries', detail: 'Normandy coastal casemate architectural surveys.' }],
  },
  {
    id: 'env-fortification-line',
    title: 'Anti-Tank Obstacles & Fortified Border Belt',
    typeLabel: 'Strategic Barrier Zone',
    theatreContext: 'Siegfried Line (Westwall) & Normandy Beach Obstacles',
    dates: '1938–1945',
    plateId: 'trench-coastal',
    geometryType: 'fortification-line',
    overview:
      'Concrete "Dragon’s Teeth" pyramidal anti-tank barriers paired with steel Czech hedgehogs, flooded ditches, and interlocking bunker coverage.',
    documentedDetails: [
      'Staggered rows of reinforced concrete pyramids ("Höckerhindernisse") forced advancing tanks to belly-up and expose thinner undersides.',
      'Beaches combined angled timber ramps, steel Czech hedgehogs, and Belgian Gates designed to tear landing craft hulls at high tide.',
    ],
    reconstructionNotes: [
      'Representative cross-section brings beach/border obstacles together beside an overlooking concrete guardhouse.',
    ],
    livingAndWorkingConditions:
      'Maintenance patrols cleared encroaching vegetation and drifted sand constantly while engineers laid complex anti-personnel mines between teeth.',
    features: [
      { id: 'dragons-teeth', label: 'Staggered Concrete Dragon’s Teeth', category: 'documented', description: 'Anchored onto a shared concrete foundation mat beneath the soil.', anchor3D: [0, 0.15, 1.0] },
      { id: 'hedgehogs', label: 'Riveted Steel Czech Hedgehogs', category: 'documented', description: 'Welded/bolted I-beams capable of lifting tank tracks off the ground.', anchor3D: [-1.1, 0.1, 0.7] },
    ],
    sources: [{ institution: 'US National Archives', title: 'Breaching the Siegfried Line & Omaha Obstacles', detail: 'US Army Combat Engineer obstacle surveys.' }],
  },
  {
    id: 'env-battlefield-ruins',
    title: 'Urban Battlefield Ruins (Stalingrad / Cassino Typology)',
    typeLabel: 'Urban Devastation & Adapted Ruins',
    theatreContext: 'Stalingrad (1942), Ortona (1943), Monte Cassino & Warsaw (1944)',
    dates: '1941–1945',
    plateId: 'aftermath-hall',
    geometryType: 'battlefield-ruins',
    overview:
      'Shattered masonry factory facades and cellars where collapsing brick rubble ironically rendered mechanized armour ineffective and turned basements into subterranean strongholds.',
    documentedDetails: [
      'Both Soviet defenders at Stalingrad and German paratroopers at Cassino tunneled cellars together using "mouse-holing" charges so troops moved indoors without crossing exposed streets.',
      'Rubble choked roads against tanks while broken brick dust hung continuously in the air.',
    ],
    reconstructionNotes: [
      'Symbolic architectural study of a bombed factory shell and cellar shelter—avoiding gratuitous gore while conveying stark material devastation.',
    ],
    livingAndWorkingConditions:
      'Acute scarcity of clean drinking water, dust-choked breathing, constant sniper vigilance, and civilians trapped inside freezing basements.',
    features: [
      { id: 'mousehole', label: 'Interior "Mouse-Holed" Brick Partitions', category: 'documented', description: 'Enabled movement from room to room concealed from street snipers.', anchor3D: [-0.6, 0.4, 0] },
      { id: 'cellar', label: 'Sandbagged Cellar Shelter & Rubble Glacis', category: 'reconstruction', description: 'Reinforced basement ceiling beams held against upper wall collapse.', anchor3D: [0.5, -0.35, 0.3] },
    ],
    sources: [{ institution: 'Library of Congress', title: 'Urban Warfare in Stalingrad & Italy', detail: 'Engineer & civilian survivor oral archives.' }],
  },
  {
    id: 'env-military-airfield',
    title: 'Forward Dispersal Airfield & Curved Hangar',
    typeLabel: 'Aviation Logistics Complex',
    theatreContext: 'Southern England Fighter Sectors, East Anglia & Pacific Atolls',
    dates: '1939–1945',
    plateId: 'airfield-hangar',
    geometryType: 'military-airfield',
    overview:
      'Intersecting concrete/pierced-steel-planking runways linked by perimeter dispersal pens, corrugated Nissen/Blister hangars, fuel bowsers, and control tower.',
    documentedDetails: [
      'Aircraft were parked widely inside blast-walled "dispersal pens" rather than lined up on one ramp so a single air raid could not destroy an entire squadron.',
      'Pacific engineers laid interlocking Pierced Steel Planking (Marston Mat) over coral sand within days.',
    ],
    reconstructionNotes: [
      'Interior view opens the curved steel hangar bay displaying ground-crew trestles and fuel tanker scale.',
    ],
    livingAndWorkingConditions:
      'Ground armourers and mechanics worked 16-hour shifts outdoors in freezing rain or tropical sun patching flak holes overnight so planes flew again at dawn.',
    features: [
      { id: 'hangar', label: 'Corrugated Steel Dispersal Hangar', category: 'documented', description: 'Sheltered engine overhauls and airframe repairs out of rain.', anchor3D: [-0.9, 0.55, -0.4] },
      { id: 'control-tower', label: 'Watch Office / Airfield Control Tower', category: 'documented', description: 'Glass veranda coordinated landing flares and emergency crash trucks.', anchor3D: [1.3, 0.9, -0.9] },
      { id: 'revetment', label: 'Blast-Walled Earthen Dispersal Pen', category: 'documented', description: 'U-shaped earth/brick wall absorbing adjacent bomb shrapnel.', anchor3D: [1.0, 0.25, 0.8] },
    ],
    sources: [{ institution: 'Imperial War Museums', title: 'RAF Fighter & Bomber Airfield Architecture', detail: 'Air Ministry standard dispersal plans, 1940–44.' }],
  },
  {
    id: 'env-naval-port',
    title: 'Fortified Naval Port & Mulberry Artificial Harbour',
    typeLabel: 'Maritime Logistics Infrastructure',
    theatreContext: 'Scapa Flow, Brest Sub Pens, Normandy Mulberry "B" Harbour',
    dates: '1939–1945',
    plateId: 'pacific-fleet',
    geometryType: 'naval-port',
    overview:
      'Protected deep-water naval anchorage combining concrete breakwater caissons, crane quaysides, submarine dry-dock pens, and floating pontoon causeways.',
    documentedDetails: [
      'Facing heavily defended French ports, Allies towed hollow concrete "Phoenix" caissons across the English Channel in June 1944 to assemble instant artificial harbours ("Mulberry") off Normandy.',
      'Floating "Whale" roadways rode 20-foot Atlantic tides smoothly to unload thousands of tons of supplies daily.',
    ],
    reconstructionNotes: [
      'Combines submerged Phoenix breakwater blocks, steel pierhead dock, and quayside gantry crane in cutaway view.',
    ],
    livingAndWorkingConditions:
      'Stevedores, Merchant Mariners, and Royal Engineers worked under round-the-clock floodlights and anti-aircraft smoke screens to turn beaches into modern supply ports.',
    features: [
      { id: 'phoenix', label: 'Sunken "Phoenix" Concrete Caisson Breakwater', category: 'documented', description: '6,000-ton towed concrete blocks sunk deliberately to calm channel swells.', anchor3D: [0, 0.25, 1.55] },
      { id: 'whale-pier', label: 'Floating "Whale" Pontoon Roadway', category: 'documented', description: 'Flexible steel truss pierhead riding tides up and down.', anchor3D: [-0.4, 0.15, 0] },
      { id: 'quay-crane', label: 'Harbour Cargo Quay & Crane', category: 'reconstruction', description: 'Lifted crated engines, food, and ammunition off LSTs.', anchor3D: [0.9, 0.75, -1.2] },
    ],
    sources: [{ institution: 'The National Archives (UK)', title: 'Mulberry Harbour Engineering Dossiers', detail: 'WO 199 Phoenix & Whale structural drawings, 1944.' }],
  } as WwiiEnvironment,
];

export const WWII_FIGURES: WwiiFigureProfile[] = [
  {
    id: 'winston-churchill',
    name: 'Winston Churchill',
    country: 'United Kingdom',
    roleTitle: 'Prime Minister of the United Kingdom (1940–1945)',
    lifespan: '1874–1965',
    keyDates: 'Appointed Prime Minister: 10 May 1940 · End of term: July 1945',
    category: 'Allied Political',
    biography:
      'Having warned Parliament throughout the 1930s against Nazi rearmament while out of cabinet office, Winston Churchill became Prime Minister on the very day Germany invaded France and the Low Countries in May 1940. His radio addresses and coalition leadership stiffened British and Commonwealth resolve during the perilous summer of 1940, before he worked relentlessly to forge the Grand Alliance with Franklin D. Roosevelt and Joseph Stalin.',
    majorDecisions: [
      'Rejected diplomatic peace overtures with Nazi Germany in May 1940 War Cabinet debates.',
      'Authorized creation of the Special Operations Executive (SOE) and strongly championed Atlantic convoy defence and Bletchley Park cryptanalysis.',
      'Co-authored the Atlantic Charter (August 1941) with Roosevelt outlining postwar principles.',
    ],
    historicalAssessment:
      'Widely celebrated for decisive wartime leadership and moral clarity against Nazism in 1940–41; simultaneously critiqued by modern historians for imperial rigidities, contentious strategic diversions, and policies contributing to the 1943 Bengal Famine.',
    connectedFigureIds: ['franklin-roosevelt', 'joseph-stalin', 'dwight-eisenhower', 'charles-de-gaulle', 'bernard-montgomery'],
    relatedBattleIds: ['fall-of-france-dunkirk', 'battle-of-britain', 'battle-of-the-atlantic', 'el-alamein'],
    relatedTimelineIds: ['tl-1940-dunkirk', 'tl-1940-britain', 'tl-1945-veday'],
    sources: [{ institution: 'Imperial War Museums & Churchill Archives', title: 'War Cabinet & Prime Minister Papers', detail: 'CAB 65 & CHAR archival dossiers.' }],
  },
  {
    id: 'franklin-roosevelt',
    name: 'Franklin D. Roosevelt',
    country: 'United States',
    roleTitle: '32nd President of the United States (1933–1945)',
    lifespan: '1882–1945',
    keyDates: 'Lend-Lease: March 1941 · War leadership: Dec 1941 – 12 April 1945',
    category: 'Allied Political',
    biography:
      'Navigating intense domestic isolationism in 1939–1941, Franklin D. Roosevelt steered the United States into becoming the "Arsenal of Democracy" through Destroyers-for-Bases and the March 1941 Lend-Lease Act. After Pearl Harbor, he oversaw global industrial mobilization, backed the "Germany First" grand strategy, and worked tirelessly through conferences at Casablanca, Tehran, and Yalta to establish the postwar United Nations before dying in office weeks before V-E Day.',
    majorDecisions: [
      'Enacted Lend-Lease (1941) sustaining Britain, the USSR, and China materially.',
      'Authorized the Manhattan Project and championed the founding architecture of the United Nations.',
      'Signed Executive Order 9066 (1942), forcibly uprooting and interning ~120,000 Japanese Americans.',
    ],
    historicalAssessment:
      'Credited with marshaling American industry and coalition diplomacy into global victory and the UN; severely criticized today for signing Executive Order 9066 internment and for failing to relax strict US refugee quotas during the Holocaust.',
    connectedFigureIds: ['winston-churchill', 'joseph-stalin', 'dwight-eisenhower'],
    relatedBattleIds: ['pearl-harbor', 'battle-of-midway', 'operation-torch', 'normandy-dday', 'battle-of-the-atlantic'],
    relatedTimelineIds: ['tl-1941-lendlease', 'tl-1941-pearl', 'tl-1944-dday'],
    sources: [{ institution: 'Library of Congress & FDR Presidential Library', title: 'White House Map Room Papers', detail: 'Wartime diplomacy and fireside address transcripts.' }],
  },
  {
    id: 'joseph-stalin',
    name: 'Joseph Stalin',
    country: 'Soviet Union',
    roleTitle: 'General Secretary & Chairman of the State Defense Committee',
    lifespan: '1878–1953',
    keyDates: '1939 Pact · Supreme Commander 1941–1945',
    category: 'Allied Political',
    biography:
      'Totalitarian ruler of the Soviet Union whose 1937–38 Great Purges devastated Red Army leadership and whose August 1939 non-aggression pact with Nazi Germany divided Poland and left the USSR exposed to disaster on 22 June 1941. After early military catastrophes, Stalin’s ruthless mobilization evacuated whole factories east of the Urals, eventually learning to trust capable marshals like Georgy Zhukov while bargaining shrewdly at Tehran, Yalta, and Potsdam.',
    majorDecisions: [
      'Signed the 1939 Molotov–Ribbentrop Pact partitioning Eastern Europe and ignored dozens of intelligence warnings prior to June 1941.',
      'Issued severe "Not One Step Back" Order No. 227 (1942) alongside massive industrial evacuation east of the Urals.',
      'Secured Soviet political hegemony across Central and Eastern Europe during Allied summits.',
    ],
    historicalAssessment:
      'The Soviet Union bore the overwhelming brunt of destroying the Wehrmacht under his wartime state, yet Stalin’s pre-war repression, Katyn massacre orders, wartime deportations of entire ethnic nationalities, and postwar authoritarian subjugation of Eastern Europe inflicted immense suffering.',
    connectedFigureIds: ['georgy-zhukov', 'winston-churchill', 'franklin-roosevelt'],
    relatedBattleIds: ['invasion-of-poland', 'battle-of-moscow', 'battle-of-stalingrad', 'battle-of-kursk', 'operation-bagration', 'battle-of-berlin'],
    relatedTimelineIds: ['tl-1941-barbarossa', 'tl-1943-stalingrad-end', 'tl-1945-berlin'],
    sources: [{ institution: 'Library of Congress', title: 'Revelations from Russian Archives', detail: 'State Defense Committee (GKO) & NKVD archival documents.' }],
  },
  {
    id: 'dwight-eisenhower',
    name: 'Dwight D. Eisenhower',
    country: 'United States',
    roleTitle: 'Supreme Allied Commander, Expeditionary Force (SHAEF)',
    lifespan: '1890–1969',
    keyDates: 'Torch (1942) · Overlord / NW Europe (1944–1945)',
    category: 'Allied Military',
    biography:
      'Chosen by General George Marshall despite having never commanded troops in combat, Dwight D. Eisenhower proved a master diplomat-general able to weld prickly British, American, Canadian, and Free French commanders into one effective coalition team. After directing Allied victories in North Africa, Sicily, and Italy, he shouldered ultimate responsibility for launching D-Day on 6 June 1944 and directing the Allied drive across France into Germany.',
    majorDecisions: [
      'Made the agonizing weather decision to launch Operation Overlord on 6 June 1944 (having drafted a note taking full blame if it failed).',
      'Balanced Allied "broad front" logistics and responded swiftly to contain the December 1944 Battle of the Bulge.',
      'After visiting Ohrdruf concentration camp in April 1945, ordered maximum Allied media/official documentation so atrocities could never be denied.',
    ],
    historicalAssessment:
      'Historians acclaim Eisenhower as history’s premier coalition commander—prizing coalition cohesion, logistics, and moral witness over ego.',
    connectedFigureIds: ['winston-churchill', 'franklin-roosevelt', 'bernard-montgomery', 'charles-de-gaulle'],
    relatedBattleIds: ['operation-torch', 'invasion-of-sicily', 'normandy-dday', 'battle-of-the-bulge'],
    relatedTimelineIds: ['tl-1944-dday', 'tl-1944-bulge', 'tl-1945-veday'],
    sources: [{ institution: 'US National Archives & Eisenhower Library', title: 'SHAEF Supreme Commander Papers', detail: 'Overlord weather order & Ohrdruf inspection cables.' }],
  },
  {
    id: 'bernard-montgomery',
    name: 'Bernard Law Montgomery',
    country: 'United Kingdom',
    roleTitle: 'Field Marshal · Commander, Eighth Army & 21st Army Group',
    lifespan: '1887–1976',
    keyDates: 'El Alamein (1942) · Normandy & NW Europe (1944–1945)',
    category: 'Allied Military',
    biography:
      'Taking command of a battered British Eighth Army in August 1942, Bernard Montgomery immediately halted Axis attacks at Alam Halfa, restored troop morale, and orchestrated the decisive artillery-armour victory at Second El Alamein. Appointed overall ground commander for the initial Normandy landings in 1944, his meticulous set-piece planning pinned major German panzer units around Caen while US forces broke out in the west—before his ambitious Operation Market Garden stumbled at Arnhem.',
    majorDecisions: [
      'Refused to attack at El Alamein until logistics, training, and Operation Bertram deception were thoroughly prepared.',
      'Oversaw initial Normandy D-Day ground phase and absorbed heavy German armour on the Caen flank.',
      'Conceived Operation Market Garden (Sept 1944) aiming to cross the Lower Rhine at Arnhem.',
    ],
    historicalAssessment:
      'Brilliant, methodical trainer and set-piece planner who gave Britain its indispensable 1942 victory, though his prickly interpersonal relations with US generals and over-optimistic Arnhem gamble remain heavily debated.',
    connectedFigureIds: ['winston-churchill', 'dwight-eisenhower', 'erwin-rommel'],
    relatedBattleIds: ['el-alamein', 'invasion-of-sicily', 'normandy-dday', 'market-garden', 'battle-of-the-bulge'],
    relatedTimelineIds: ['tl-1942-alamein', 'tl-1944-dday'],
    sources: [{ institution: 'Imperial War Museums', title: 'Field Marshal Viscount Montgomery Papers', detail: 'Eighth Army & 21st Army Group operational directives.' }],
  },
  {
    id: 'erwin-rommel',
    name: 'Erwin Rommel',
    country: 'Germany',
    roleTitle: 'Field Marshal · Commander, Afrikakorps & Army Group B (Normandy)',
    lifespan: '1891–1944',
    keyDates: 'France (1940) · North Africa (1941–43) · Atlantic Wall (1944)',
    category: 'Axis & Imperial Military/Political',
    biography:
      'Leading the 7th Panzer Division during the 1940 Fall of France before commanding the Deutsches Afrikakorps in Libya and Egypt, Erwin Rommel earned fame among both German and Allied observers for daring desert manoeuvres and rapid battlefield improvisation—before Allied material superiority and his chronic disregard for fuel logistics broke his army at El Alamein. Transferred to inspect Atlantic Wall fortifications in 1944, he warned that Allied air superiority made halting Normandy on the beaches essential, before being implicated in the 20 July plot against Hitler and forced to take poison.',
    majorDecisions: [
      'Spearheaded deep mechanized thrusts in France (1940) and Cyrenaica (1941–42), repeatedly outrunning supply columns.',
      'Disagreed sharply with Rundstedt in 1944, insisting panzer reserves sit close to Normandy beaches away from Allied fighter-bombers.',
    ],
    historicalAssessment:
      'Modern historians carefully separate postwar "clean myth" propaganda from historical reality: while a skilled battlefield tactician, Rommel neglected logistics, benefited early from Nazi propaganda elevation, and fought willingly for Hitler’s wars of aggression until defeat loomed in 1944.',
    connectedFigureIds: ['bernard-montgomery', 'dwight-eisenhower'],
    relatedBattleIds: ['fall-of-france-dunkirk', 'siege-of-tobruk', 'battle-of-gazala', 'el-alamein', 'normandy-dday'],
    relatedTimelineIds: ['tl-1940-france-falls', 'tl-1942-alamein', 'tl-1944-dday'],
    sources: [{ institution: 'Imperial War Museums', title: 'Afrikakorps & Atlantic Wall Assessments', detail: 'Desert intelligence intercepts & 1944 Normandy OB West logs.' }],
  },
  {
    id: 'georgy-zhukov',
    name: 'Georgy Zhukov',
    country: 'Soviet Union',
    roleTitle: 'Marshal of the Soviet Union · Deputy Supreme Commander',
    lifespan: '1896–1974',
    keyDates: 'Khalkhin Gol (1939) · Moscow (1941) · Stalingrad · Kursk · Berlin (1945)',
    category: 'Allied Military',
    biography:
      'Starting as a Tsarist cavalry NCO before rising to become the Red Army’s foremost operational troubleshooter, Georgy Zhukov defeated Japanese forces at Khalkhin Gol (1939)—deterring Japan from attacking Siberia in 1941—before taking charge successively of the defences of Leningrad and Moscow, co-planning the Operation Uranus encirclement at Stalingrad, defeating Citadel at Kursk, coordinating Operation Bagration, and commanding the 1st Belorussian Front into Berlin.',
    majorDecisions: [
      'Directed the December 1941 winter counteroffensive saving Moscow.',
      'Persuaded Stalin in spring 1943 to fight a deliberate defensive battle at Kursk before counterattacking.',
      'Accepted the German Instrument of Surrender in Berlin on 8 May 1945.',
    ],
    historicalAssessment:
      'Widely regarded as the war’s most decisive operational ground strategist; simultaneously criticized for relentless acceptance of massive Red Army casualties during offensives such as Rzhev and the Seelow Heights.',
    connectedFigureIds: ['joseph-stalin', 'dwight-eisenhower'],
    relatedBattleIds: ['battle-of-moscow', 'battle-of-stalingrad', 'battle-of-kursk', 'operation-bagration', 'battle-of-berlin'],
    relatedTimelineIds: ['tl-1941-moscow', 'tl-1943-stalingrad-end', 'tl-1943-kursk', 'tl-1944-bagration', 'tl-1945-berlin'],
    sources: [{ institution: 'Library of Congress', title: 'Red Army General Staff Campaign Studies', detail: 'Zhukov wartime directives and Berlin surrender records.' }],
  },
  {
    id: 'charles-de-gaulle',
    name: 'Charles de Gaulle',
    country: 'France',
    roleTitle: 'Leader of Free France & Head of the Provisional French Government',
    lifespan: '1890–1970',
    keyDates: 'Appeal of 18 June 1940 · Liberation of Paris (1944)',
    category: 'Allied Political',
    biography:
      'An early interwar theorist of mechanized warfare ignored by French high command before 1940, Brigadier General Charles de Gaulle fled to London in June 1940 when France collapsed and broadcast the historic BBC "Appeal of 18 June," rallying French colonial forces and domestic underground networks under the banner of Free France. Unyieldingly protective of French sovereignty despite friction with Roosevelt and Churchill, he entered liberated Paris in August 1944 and secured France’s status as a major Allied victor.',
    majorDecisions: [
      'Refused the June 1940 Franco-German armistice and built Free French military and intelligence networks from scratch.',
      'Authorized Jean Moulin to unify fractured French domestic Resistance movements under the National Council of the Resistance (CNR).',
    ],
    historicalAssessment:
      'Preserved French national dignity and democratic continuity during Vichy collaboration; historians also analyze postwar tension between his unifying Resistance narrative and France’s complex record under Vichy.',
    connectedFigureIds: ['winston-churchill', 'dwight-eisenhower'],
    relatedBattleIds: ['fall-of-france-dunkirk', 'battle-of-gazala', 'operation-torch', 'normandy-dday'],
    relatedTimelineIds: ['tl-1940-france-falls', 'tl-1944-paris'],
    sources: [{ institution: 'Imperial War Museums & Archives Nationales', title: 'Free France (France Libre) BBC Broadcasts & CNR Files', detail: 'London Carlton Gardens archives, 1940–1944.' }],
  },
  {
    id: 'hideki-tojo',
    name: 'Hideki Tojo',
    country: 'Empire of Japan',
    roleTitle: 'Prime Minister of Japan (1941–1944) & Imperial Army General',
    lifespan: '1884–1948',
    keyDates: 'Appointed Prime Minister: Oct 1941 · Resigned: July 1944',
    category: 'Axis & Imperial Military/Political',
    biography:
      'A strict Imperial Japanese Army bureaucrat and former chief of staff of the Kwantung Army in Manchuria, Hideki Tojo served simultaneously as Prime Minister, Army Minister, and briefly Chief of the General Staff during Japan’s decision for war in late 1941. He presided over Pearl Harbor, rapid early conquests across Southeast Asia, harsh wartime military discipline and brutal occupation policies before the fall of Saipan in July 1944 forced his resignation. Convicted of Class A war crimes by the Tokyo Tribunal, he was executed in 1948.',
    majorDecisions: [
      'Led cabinet consensus in October–November 1941 authorizing war against the United States, Britain, and the Netherlands.',
      'Enforced rigid military mobilization and resisted negotiated concessions until US B-29s threatened from Saipan.',
    ],
    historicalAssessment:
      'Primary executive architect of Japan’s 1941–1944 Pacific War escalation and directly culpable for military expansionism, forced labour, and severe abuses inflicted on Allied POWs and occupied Asian civilians.',
    connectedFigureIds: ['emperor-hirohito'],
    relatedBattleIds: ['pearl-harbor', 'fall-of-singapore', 'battle-of-midway', 'imphal-kohima'],
    relatedTimelineIds: ['tl-1941-pearl', 'tl-1942-singapore', 'tl-1942-midway'],
    sources: [{ institution: 'US National Archives & Library of Congress', title: 'International Military Tribunal for the Far East (Tokyo Trial)', detail: 'IMTFE indictments and Imperial Conference logs.' }],
  },
  {
    id: 'emperor-hirohito',
    name: 'Emperor Hirohito (Shōwa)',
    country: 'Empire of Japan',
    roleTitle: 'Emperor of Japan (Reigned 1926–1989)',
    lifespan: '1901–1989',
    keyDates: '1937–1945 Wartime Sovereign · 15 August 1945 Broadcast',
    category: 'Axis & Imperial Military/Political',
    biography:
      'Reigning sovereign during Japan’s continental invasions and the Pacific War, Hirohito served constitutionally as supreme head of state and commander-in-chief of Imperial forces, presiding over key Imperial Conferences authorizing war in 1941. In August 1945, facing atomic devastation, naval blockade, and Soviet entry into Manchuria, he intervened personally to break a deadlocked cabinet and recorded a historic radio broadcast announcing Japan’s acceptance of the Potsdam surrender terms. Exempted from prosecution during US Occupation to preserve postwar stability, his exact wartime decision-making remains intensely researched.',
    majorDecisions: [
      'Granted formal imperial sanction at 1941 Imperial Conferences approving war plans in Asia and the Pacific.',
      'Issued the "Sacred Decision" (10 & 14 August 1945) overruling military hardliners to end the war.',
    ],
    historicalAssessment:
      'Modern scholarship (drawing on diaries and court records released since 1989) rejects earlier claims that he was merely a passive ceremonial figurehead, detailing an active informed monarch closely engaged in military briefings before his pivotal August 1945 surrender intervention.',
    connectedFigureIds: ['hideki-tojo'],
    relatedBattleIds: ['pearl-harbor', 'leyte-gulf', 'okinawa'],
    relatedTimelineIds: ['tl-1941-pearl', 'tl-1945-okinawa', 'tl-1945-hiroshima', 'tl-1945-vjday'],
    sources: [{ institution: 'Library of Congress', title: '1945 Imperial Rescript & Occupation Archives', detail: 'Gyokuon-hōsō radio text & Tokyo Trial historiography.' }],
  },
];
