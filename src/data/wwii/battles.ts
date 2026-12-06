import { WwiiBattle } from './types';

export const WWII_BATTLES: WwiiBattle[] = [
  // ================= EUROPEAN THEATRE (11) =================
  {
    id: 'invasion-of-poland',
    name: 'Invasion of Poland (1939)',
    theatreGroup: 'European',
    theatre: 'Eastern Front',
    dates: '1 September – 6 October 1939',
    yearStart: 1939,
    yearEnd: 1939,
    location: 'Second Polish Republic (Central Europe)',
    mapCoordinates: { x: 558, y: 105 },
    mapFocusBox: { x: 520, y: 80, w: 80, h: 55 },
    plateId: 'archive-desk',
    background:
      'Following Germany’s remilitarization and annexation of Austria and the Czechoslovak borderlands, Adolf Hitler demanded the Free City of Danzig and a corridor across western Poland.',
    causesAndContext:
      'The 23 August 1939 Molotov–Ribbentrop Pact secretly partitioned Poland into German and Soviet spheres, removing Hitler’s fear of immediate Soviet intervention while Britain and France guaranteed Polish independence.',
    participatingNations: {
      sideA: { label: 'Polish Armed Forces', forces: 'Polish Army, Air Force, Navy (~950,000 mobilized)' },
      sideB: { label: 'Nazi Germany & Soviet Union', forces: 'Wehrmacht (~1.5M troops) & Red Army invading from East (Sept 17)' },
    },
    commanders: {
      sideA: ['Marshal Edward Rydz-Śmigły', 'General Tadeusz Kutrzeba', 'General Franciszek Kleeberg'],
      sideB: ['Gerd von Rundstedt', 'Fedor von Bock', 'Semyon Timoshenko (USSR)'],
    },
    overview: [
      'At dawn on 1 September 1939, the German battleship Schleswig-Holstein shelled the Polish depot at Westerplatte while armoured and infantry columns struck from Pomerania, Silesia, and Slovakia.',
      'Polish units fought stubborn delaying actions—notably at the Bzura counteroffensive and during the siege of Warsaw—while Britain and France declared war on 3 September.',
      'On 17 September 1939, Soviet troops entered eastern Poland under the secret protocol of the Molotov–Ribbentrop Pact, sealing Poland’s encirclement despite resistance continuing until 6 October at Kock.',
    ],
    keyDevelopments: [
      'Early coordinated use of mechanized pincers and Luftwaffe tactical bombing (Junkers Ju 87) against rail hubs and cities.',
      'Poland’s Battle of the Bzura (9–19 Sept) mounted the largest Allied counterattack of the campaign.',
      'Polish cryptanalysts passed early Enigma cipher reconstructions to British and French intelligence before Warsaw fell.',
    ],
    outcome:
      'Poland was partitioned between Germany and the USSR, though a Polish Government-in-Exile and massive underground Home Army fought on through 1945.',
    significance:
      'Marked the formal outbreak of World War II in Europe and inaugurated brutal occupation regimes across Poland.',
    equipmentIds: ['bf109', 'ju87-stuka', 'panzer-iv'],
    relatedFigureIds: ['winston-churchill', 'joseph-stalin'],
    timelineEventIds: ['tl-1939-poland'],
    sources: [
      { institution: 'Imperial War Museums', title: 'How Europe Went to War: Poland 1939', detail: 'Diplomatic and operational campaign overview.' },
      { institution: 'The National Archives (UK)', title: 'Anglo-Polish Mutual Assistance Records', detail: 'FO 371 papers, September 1939.' },
    ],
  },
  {
    id: 'fall-of-france-dunkirk',
    name: 'Fall of France & Dunkirk Evacuation',
    theatreGroup: 'European',
    theatre: 'European (Western)',
    dates: '10 May – 25 June 1940',
    yearStart: 1940,
    yearEnd: 1940,
    location: 'Belgium, Netherlands, Luxembourg & France',
    mapCoordinates: { x: 507, y: 108 },
    mapFocusBox: { x: 475, y: 90, w: 65, h: 48 },
    plateId: 'trench-coastal',
    background:
      'After the inactive "Phoney War" winter of 1939–1940, Allied planners anticipated a repeat of WWI trench fronts anchored on France’s Maginot Line and a defensive advance into central Belgium.',
    causesAndContext:
      'German General Erich von Manstein proposed striking decisively through the wooded Ardennes hills—considered impassable by Allied command—to sever Allied forces along the English Channel.',
    participatingNations: {
      sideA: { label: 'Allied Forces', forces: 'France, British Expeditionary Force (BEF), Belgium, Netherlands (~3.3M personnel)' },
      sideB: { label: 'Axis Forces', forces: 'Wehrmacht (~3.35M) & Italy (entering 10 June 1940)' },
    },
    commanders: {
      sideA: ['Maurice Gamelin', 'Maxime Weygand', 'Lord Gort', 'Admiral Bertram Ramsay'],
      sideB: ['Gerd von Rundstedt', 'Fedor von Bock', 'Heinz Guderian', 'Erwin Rommel'],
    },
    overview: [
      'On 10 May 1940, Germany invaded the Low Countries, drawing the best French and British armies northward into Belgium just as Panzer divisions crossed the Meuse at Sedan and Dinant.',
      'By 20 May, German armour reached the Channel coast near Abbeville, trapping the BEF and French First Army in a shrinking pocket around Dunkirk.',
      'From 26 May to 4 June (Operation Dynamo), Royal Navy destroyers, trawlers, and civilian "Little Ships" evacuated 338,226 British, French, and Allied soldiers under heavy Luftwaffe attack before France signed an armistice on 22 June.',
    ],
    keyDevelopments: [
      'Breakthrough at Sedan bypassed the intact Maginot fortifications from the rear.',
      'French rearguards at Lille and British counterattacks at Arras bought vital days for the Dunkirk perimeter.',
      'Operation Dynamo rescued roughly 198,000 British and 140,000 French/Allied troops, though heavy vehicles stayed behind.',
    ],
    outcome:
      'German occupation of northern/western France and creation of the collaborationist Vichy regime; General Charles de Gaulle launched the Free French appeal from London.',
    significance:
      'Left Britain as the sole undefeated major Allied power in Western Europe in summer 1940.',
    equipmentIds: ['hurricane', 'bf109', 'ju87-stuka', 'panzer-iv'],
    relatedFigureIds: ['winston-churchill', 'charles-de-gaulle', 'erwin-rommel'],
    timelineEventIds: ['tl-1940-france-falls', 'tl-1940-dunkirk'],
    sources: [
      { institution: 'Imperial War Museums', title: 'Operation Dynamo & Fall of France', detail: 'Dover Castle Command & BEF diaries.' },
    ],
  },
  {
    id: 'battle-of-britain',
    name: 'Battle of Britain',
    theatreGroup: 'European',
    theatre: 'European (Western)',
    dates: '10 July – 31 October 1940',
    yearStart: 1940,
    yearEnd: 1940,
    location: 'Airspace over Southern England & English Channel',
    mapCoordinates: { x: 499, y: 106 },
    mapFocusBox: { x: 480, y: 88, w: 42, h: 30 },
    plateId: 'airfield-hangar',
    background:
      'After France fell, Germany prepared Operation Sea Lion—an amphibious cross-Channel invasion requiring total air superiority over southern England.',
    causesAndContext:
      'Hermann Göring’s Luftwaffe sought to destroy RAF Fighter Command in the air and on its sector airfields before barges could cross the Channel.',
    participatingNations: {
      sideA: { label: 'Royal Air Force & Allies', forces: 'UK, Canada, Poland, Czechoslovakia, Australia, New Zealand, South Africa, Belgium, Free France pilots' },
      sideB: { label: 'Luftwaffe', forces: 'Luftflotten 2, 3, and 5' },
    },
    commanders: {
      sideA: ['Air Chief Marshal Hugh Dowding', 'Air Vice-Marshal Keith Park', 'Trafford Leigh-Mallory'],
      sideB: ['Hermann Göring', 'Albert Kesselring', 'Hugo Sperrle'],
    },
    overview: [
      'Through July and August, German bombers targeted Channel convoys, Chain Home radar masts, and RAF forward airfields in Kent and Sussex, straining British pilot reserves to the limit.',
      'In early September, Hitler and Göring shifted focus toward bombing London—beginning the Blitz—giving RAF Fighter Command crucial breathing room to repair sector stations and squadrons.',
      'On 15 September 1940 ("Battle of Britain Day"), RAF squadrons broke massive daylight Luftwaffe formations, demonstrating German air superiority could not be achieved.',
    ],
    keyDevelopments: [
      'The "Dowding System" combined radar early warning, Observer Corps plots, and rapid sector radio vectoring.',
      'Hawker Hurricanes bore the brunt against bombers while Supermarine Spitfires dueled escorting Messerschmitt Bf 109s—operating at the extreme limit of Bf 109 fuel endurance.',
      'Roughly 20% of Fighter Command aircrew came from Commonwealth and Allied nations, including Squadron 303 (Polish).',
    ],
    outcome:
      'Hitler postponed Operation Sea Lion indefinitely; Germany turned to nocturnal city bombing (the Blitz) and began planning war against the USSR.',
    significance:
      'First major military campaign fought almost entirely in the air and the defeat of Germany’s westward offensive momentum.',
    equipmentIds: ['spitfire', 'hurricane', 'bf109', 'ju87-stuka'],
    relatedFigureIds: ['winston-churchill'],
    timelineEventIds: ['tl-1940-britain', 'tl-1940-blitz'],
    sources: [
      { institution: 'Imperial War Museums', title: 'The Battle of Britain Archive', detail: 'Sector control plots and "Few" combat reports.' },
    ],
  },
  {
    id: 'battle-of-moscow',
    name: 'Battle of Moscow',
    theatreGroup: 'European',
    theatre: 'Eastern Front',
    dates: '30 September 1941 – 7 January 1942',
    yearStart: 1941,
    yearEnd: 1942,
    location: 'Approaches to Moscow, Western Russia',
    mapCoordinates: { x: 604, y: 95 },
    mapFocusBox: { x: 580, y: 78, w: 50, h: 35 },
    plateId: 'trench-coastal',
    background:
      'Operation Barbarossa (June 1941) swept across the western USSR with massive encirclements at Minsk, Smolensk, and Kiev, bringing German Army Group Centre within striking range of the Soviet capital.',
    causesAndContext:
      'Operation Typhoon aimed to capture Moscow before winter, severing the centralized Soviet railway web and political headquarters.',
    participatingNations: {
      sideA: { label: 'Soviet Union', forces: 'Red Army Western, Kalinin & Reserve Fronts (~1.25M+ troops)' },
      sideB: { label: 'Nazi Germany', forces: 'Wehrmacht Army Group Centre (~1M+ troops)' },
    },
    commanders: {
      sideA: ['Marshal Georgy Zhukov', 'Ivan Konev', 'Konstantin Rokossovsky'],
      sideB: ['Fedor von Bock', 'Heinz Guderian', 'Günther von Kluge'],
    },
    overview: [
      'Initial Typhoon breakthroughs at Vyazma and Bryansk trapped massive Soviet forces in October, triggering panic before autumn mud slowed German mechanized spearheads to a crawl.',
      'As November frost hardened the ground, German units pushed within 25–30 km of Moscow, only to face fierce resistance at Mozhaisk, Tula, and Klin while lacking winter uniforms, antifreeze, and locomotive spares.',
      'On 5 December 1941, reinforced by fresh divisions transferred from Siberia after intelligence showed Japan would strike south, Zhukov launched a massive winter counteroffensive driving German forces up to 200 km back.',
    ],
    keyDevelopments: [
      'Stalin’s decision to hold the 7 November Revolution Day parade in Red Square bolstered morale directly before troops marched to the front.',
      'T-34 wide tracks and cold-weather resilience outperformed narrow-tracked German tanks in deep snow.',
    ],
    outcome:
      'Moscow remained securely in Soviet hands and German Army Group Centre suffered catastrophic winter attrition.',
    significance:
      'Irrevocably broke the Wehrmacht’s Blitzkrieg strategy and guaranteed a protracted industrial war of attrition.',
    equipmentIds: ['t34', 'panzer-iv', 'ju87-stuka'],
    relatedFigureIds: ['georgy-zhukov', 'joseph-stalin'],
    timelineEventIds: ['tl-1941-barbarossa', 'tl-1941-moscow'],
    sources: [
      { institution: 'The National WWII Museum', title: 'Operation Typhoon & Defense of Moscow', detail: 'Eastern Front strategic overview.' },
    ],
  },
  {
    id: 'battle-of-stalingrad',
    name: 'Battle of Stalingrad',
    theatreGroup: 'European',
    theatre: 'Eastern Front',
    dates: '23 August 1942 – 2 February 1943',
    yearStart: 1942,
    yearEnd: 1943,
    location: 'Stalingrad (Volgograd), Lower Volga River',
    mapCoordinates: { x: 624, y: 115 },
    mapFocusBox: { x: 598, y: 95, w: 54, h: 42 },
    plateId: 'trench-coastal',
    background:
      'Repulsed before Moscow, Germany shifted its 1942 summer campaign south toward Baku’s Caucasus oilfields and the Volga river transport artery at Stalingrad.',
    causesAndContext:
      'Hitler split Army Group South to pursue both Stalingrad and the Caucasus simultaneously, overextending exposed Axis flanks held by overstretched Romanian, Italian, and Hungarian armies.',
    participatingNations: {
      sideA: { label: 'Soviet Union', forces: 'Red Army Stalingrad, Don & Southwestern Fronts' },
      sideB: { label: 'Axis Powers', forces: 'German 6th Army & 4th Panzer Army plus Romanian, Italian, Hungarian armies' },
    },
    commanders: {
      sideA: ['Georgy Zhukov', 'Aleksandr Vasilevsky', 'Vasily Chuikov', 'Nikolai Voronov'],
      sideB: ['Friedrich Paulus', 'Erich von Manstein', 'Maximilian von Weichs'],
    },
    overview: [
      'Luftwaffe bombing turned Stalingrad into smoking rubble in August 1942—inadvertently creating ideal defensive terrain where Red Army 62nd Army soldiers "hugged" German lines inside ruined factories and grain elevators to neutralize German air and artillery advantages.',
      'While Chuikov’s defenders held razor-thin riverbanks across the Volga, Zhukov and Vasilevsky secretly massed over one million troops north and south of the city.',
      'On 19 November 1942, Operation Uranus shattered the Axis flanks and encircled ~300,000 soldiers of the German Sixth Army inside the "Kessel"; Manstein’s relief attempt failed, and Field Marshal Paulus surrendered on 31 January–2 February 1943.',
    ],
    keyDevelopments: [
      'Close-quarters "Rattenkrieg" (war of the rats) in Tractor Factory, Red October Plant, and Mamayev Kurgan.',
      'Operation Uranus (19–23 Nov 1942) executed one of the war’s cleanest strategic double-envelopments.',
    ],
    outcome:
      'Destruction of the German Sixth Army; roughly 2 million total military and civilian casualties across both sides.',
    significance:
      'Pivotal psychological and strategic turning point of World War II in Europe.',
    equipmentIds: ['t34', 'panzer-iv', 'ju87-stuka'],
    relatedFigureIds: ['georgy-zhukov', 'joseph-stalin'],
    timelineEventIds: ['tl-1942-stalingrad', 'tl-1943-stalingrad-end'],
    sources: [
      { institution: 'Library of Congress', title: 'Stalingrad Documentary Collections', detail: 'Red Army 62nd Army maps and civilian accounts.' },
    ],
  },
  {
    id: 'battle-of-kursk',
    name: 'Battle of Kursk',
    theatreGroup: 'European',
    theatre: 'Eastern Front',
    dates: '5 July – 23 August 1943',
    yearStart: 1943,
    yearEnd: 1943,
    location: 'Kursk Salient (Belgorod–Orel region, Russia/Ukraine)',
    mapCoordinates: { x: 601, y: 106 },
    mapFocusBox: { x: 578, y: 88, w: 46, h: 36 },
    plateId: 'trench-coastal',
    background:
      'After Soviet winter advances left a large 250 km westward bulge around Kursk, Germany prepared Operation Citadel to pinch off the salient using newly fielded Panther and Tiger tanks.',
    causesAndContext:
      'British intelligence (Ultra) and Soviet reconnaissance forewarned Moscow months ahead, enabling Zhukov to persuade Stalin to absorb the German blow in deep prepared defences before counterattacking.',
    participatingNations: {
      sideA: { label: 'Soviet Union', forces: 'Central, Voronezh & Steppe Fronts (~1.9M personnel, 5,000+ tanks/SPGs)' },
      sideB: { label: 'Germany', forces: 'Army Groups Centre & South (~780,000 troops, ~2,900 tanks)' },
    },
    commanders: {
      sideA: ['Georgy Zhukov', 'Konstantin Rokossovsky', 'Nikolai Vatutin', 'Ivan Konev'],
      sideB: ['Erich von Manstein', 'Günther von Kluge', 'Walter Model', 'Hermann Hoth'],
    },
    overview: [
      'Soviet engineers and mobilized civilians constructed up to six concentric defensive belts filled with millions of mines, interlocking anti-tank strongpoints ("pakfronts"), and over 5,000 km of trenches.',
      'Model’s northern pincer bogged down within days, while Hoth’s southern thrust reached Prokhorovka on 12 July—two days after Allied landings in Sicily prompted Hitler to begin diverting forces.',
      'Blunting Citadel completely, Soviet armies unleashed Operations Kutuzov and Polkovodets Rumyantsev, liberating Orel, Belgorod, and Kharkov by late August.',
    ],
    keyDevelopments: [
      'New German Panther tanks suffered severe early mechanical teething troubles before even reaching combat.',
      'Deep Steppe Front strategic reserves allowed the Red Army to shift instantly from attrition defence to broad offensive.',
    ],
    outcome:
      'Decisive Soviet strategic victory ending German offensive capability on the Eastern Front forever.',
    significance:
      'Combined with Sicily and Atlantic breakthroughs, July–August 1943 sealed Axis military defeat across Europe.',
    equipmentIds: ['t34', 'tiger-i', 'panther', 'ju87-stuka'],
    relatedFigureIds: ['georgy-zhukov', 'joseph-stalin'],
    timelineEventIds: ['tl-1943-kursk'],
    sources: [
      { institution: 'National WWII Museum', title: 'Kursk 1943: Defensive Belts & Counteroffensives', detail: 'Red Army General Staff post-battle analyses.' },
    ],
  },
  {
    id: 'normandy-dday',
    name: 'Normandy Landings (Operation Overlord / D-Day)',
    theatreGroup: 'European',
    theatre: 'European (Western)',
    dates: '6 June – 25 August 1944',
    yearStart: 1944,
    yearEnd: 1944,
    location: 'Normandy Coast & Interior, France',
    mapCoordinates: { x: 496, y: 114 },
    mapFocusBox: { x: 482, y: 102, w: 32, h: 24 },
    plateId: 'trench-coastal',
    background:
      'Since 1941, Stalin and Western planners had debated when and where to mount a decisive cross-Channel amphibious invasion against German-occupied France.',
    causesAndContext:
      'By June 1944, Allied air superiority, Atlantic convoy victory, and deception Operation Fortitude (convincing Hitler the landing would hit Pas-de-Calais) created conditions for Overlord.',
    participatingNations: {
      sideA: { label: 'Allied Expeditionary Force', forces: 'USA, UK, Canada, Free France, Poland, Norway, Belgium, Netherlands, Commonwealth naval/air forces' },
      sideB: { label: 'Nazi Germany', forces: 'OB West / Army Group B defending Atlantic Wall fortifications' },
    },
    commanders: {
      sideA: ['Dwight D. Eisenhower', 'Bernard Montgomery', 'Omar Bradley', 'Admiral Bertram Ramsay'],
      sideB: ['Gerd von Rundstedt', 'Erwin Rommel', 'Günther von Kluge'],
    },
    overview: [
      'Following airborne drops by US 82nd/101st and British 6th Airborne Divisions overnight, more than 5,000 vessels landed ~156,000 troops across Utah, Omaha, Gold, Juno, and Sword beaches on 6 June 1944.',
      'Fierce coastal obstacles caused heavy casualties at Omaha Beach before US and Allied troops fought inland, aided by prefabricated Mulberry artificial harbours and French Resistance sabotage.',
      'Weeks of grueling bocage hedgerow combat culminated in Operation Cobra’s breakout, the encirclement of German forces in the Falaise Pocket, and the Liberation of Paris on 25 August.',
    ],
    keyDevelopments: [
      'Operation Fortitude kept major German panzer formations pinned near Calais for crucial weeks after 6 June.',
      'Specialized "Hobart’s Funnies" tanks cleared mines and breached concrete seawalls on British and Canadian beaches.',
    ],
    outcome:
      'Allies secured France and Belgium, infusing massive momentum into the final year of the war in Europe.',
    significance:
      'The largest amphibious invasion in human history and a triumph of multinational logistics and coordination.',
    equipmentIds: ['m4-sherman', 'churchill-tank', 'cromwell', 'p51-mustang', 'spitfire', 'uss-fletcher', 'hms-belfast'],
    relatedFigureIds: ['dwight-eisenhower', 'bernard-montgomery', 'erwin-rommel', 'charles-de-gaulle'],
    timelineEventIds: ['tl-1944-dday', 'tl-1944-paris'],
    sources: [
      { institution: 'The National WWII Museum', title: 'D-Day & Battle of Normandy', detail: 'SHAEF operational charts and oral histories.' },
    ],
  },
  {
    id: 'operation-bagration',
    name: 'Operation Bagration',
    theatreGroup: 'European',
    theatre: 'Eastern Front',
    dates: '22 June – 19 August 1944',
    yearStart: 1944,
    yearEnd: 1944,
    location: 'Belarus, Eastern Poland & Baltic Approaches',
    mapCoordinates: { x: 577, y: 100 },
    mapFocusBox: { x: 550, y: 84, w: 50, h: 36 },
    plateId: 'archive-desk',
    background:
      'At the 1943 Tehran Conference, Allied leaders agreed to coordinate the Normandy invasion with a simultaneous massive Soviet summer offensive.',
    causesAndContext:
      'Effective Soviet operational deception ("maskirovka") convinced German command the main 1944 blow would strike Ukraine rather than forested/marshy Belarus.',
    participatingNations: {
      sideA: { label: 'Soviet Union', forces: '4 Red Army Fronts (~2.3M personnel) + Polish 1st Army + Partisan brigades' },
      sideB: { label: 'Germany', forces: 'Army Group Centre (~800,000 personnel)' },
    },
    commanders: {
      sideA: ['Georgy Zhukov', 'Aleksandr Vasilevsky', 'Konstantin Rokossovsky', 'Ivan Chernyakhovsky'],
      sideB: ['Ernst Busch', 'Walter Model'],
    },
    overview: [
      'Launched on 22 June 1944—three years to the day after Barbarossa—Operation Bagration followed pre-offensive partisan rail sabotage with overwhelming artillery and armoured assaults across swamp corridors using wooden corduroy roads.',
      'Vitebsk, Bobruisk, and Minsk fell in rapid double encirclements, destroying 28 of 34 divisions in German Army Group Centre and killing or capturing roughly 400,000 German soldiers.',
      'Within two months, Soviet armies advanced ~600 km to the Vistula River outside Warsaw and the borders of East Prussia.',
    ],
    keyDevelopments: [
      'Unprecedented coordination of partisan demolition behind German lines severed rail retreats.',
      'Led directly to the Soviet capture of Majdanek, the first major Nazi extermination camp liberated by Allied forces (July 1944).',
    ],
    outcome:
      'Germany’s worst single military catastrophe of WWII, shattering its eastern central front permanently.',
    significance:
      'Synchronized with Normandy to make Germany’s strategic collapse mathematical and inevitable.',
    equipmentIds: ['t34', 'tiger-i', 'panther', 'fw190'],
    relatedFigureIds: ['georgy-zhukov', 'joseph-stalin'],
    timelineEventIds: ['tl-1944-bagration', 'tl-1944-warsaw-uprising'],
    sources: [
      { institution: 'The National WWII Museum', title: 'Operation Bagration: Collapse of Army Group Centre', detail: 'Strategic synthesis & maskirovka studies.' },
    ],
  },
  {
    id: 'market-garden',
    name: 'Operation Market Garden',
    theatreGroup: 'European',
    theatre: 'European (Western)',
    dates: '17 – 25 September 1944',
    yearStart: 1944,
    yearEnd: 1944,
    location: 'Eindhoven, Nijmegen & Arnhem (Netherlands)',
    mapCoordinates: { x: 516, y: 106 },
    mapFocusBox: { x: 505, y: 98, w: 22, h: 18 },
    plateId: 'trench-coastal',
    background:
      'Following the rapid liberation of France and Brussels in August 1944, Allied supply lines stretched precariously thin while planners sought a bold crossing over the Lower Rhine before winter.',
    causesAndContext:
      'Field Marshal Bernard Montgomery proposed dropping three Allied airborne divisions to capture sequential Dutch river bridges ("Market") while British XXX Corps drove up a single narrow highway ("Garden").',
    participatingNations: {
      sideA: { label: 'Allied Forces', forces: 'UK 1st Airborne, Polish 1st Independent Parachute Brigade, US 82nd & 101st Airborne, British XXX Corps' },
      sideB: { label: 'Germany', forces: 'Army Group B including II SS Panzer Corps refitting near Arnhem' },
    },
    commanders: {
      sideA: ['Bernard Montgomery', 'Frederick Browning', 'Roy Urquhart', 'Brian Horrocks', 'Stanisław Sosabowski'],
      sideB: ['Walter Model', 'Wilhelm Bittrich', 'Kurt Student'],
    },
    overview: [
      'While US 101st and 82nd Airborne secured bridges near Eindhoven and Nijmegen alongside XXX Corps, British and Polish paratroopers dropped miles from the vital Arnhem road bridge over the Lower Rhine.',
      'Faulty field radios, German surprise retention of two battered SS panzer divisions nearby, and slow progress along the exposed single highway left Colonel John Frost’s battalion isolated at Arnhem bridge.',
      'After nine days of ferocious house-to-house combat, surviving airborne troops were evacuated south of the Rhine on 25 September.',
    ],
    keyDevelopments: [
      'Polish 1st Independent Parachute Brigade fought heroically across the Rhine at Driel under impossible conditions.',
      'Dutch rail strike and civilian assistance triggered harsh German reprisals and the tragic 1944–45 "Hunger Winter."',
    ],
    outcome:
      'Allies captured a 60-mile salient up to Nijmegen but failed to secure the final crossing at Arnhem.',
    significance:
      'Ended Allied hopes of finishing the European war in 1944 and underscored the necessity of clearing the Scheldt Estuary to open Antwerp port.',
    equipmentIds: ['cromwell', 'm4-sherman', 'panther'],
    relatedFigureIds: ['bernard-montgomery', 'dwight-eisenhower'],
    timelineEventIds: ['tl-1944-dday'],
    sources: [
      { institution: 'Imperial War Museums', title: 'Arnhem & Operation Market Garden', detail: 'Airborne radio logs and Netherlands Museum records.' },
    ],
  },
  {
    id: 'battle-of-the-bulge',
    name: 'Battle of the Bulge (Ardennes Counteroffensive)',
    theatreGroup: 'European',
    theatre: 'European (Western)',
    dates: '16 December 1944 – 25 January 1945',
    yearStart: 1944,
    yearEnd: 1945,
    location: 'Ardennes Forest (Belgium & Luxembourg)',
    mapCoordinates: { x: 516, y: 111 },
    mapFocusBox: { x: 505, y: 103, w: 26, h: 18 },
    plateId: 'trench-coastal',
    background:
      'With Soviet forces poised on the Vistula and Allied armies along the German border, Hitler gambled Germany’s last assembled strategic reserve on a surprise winter thrust to split Allied forces and retake Antwerp.',
    causesAndContext:
      'Overcast December skies grounded Allied aircraft during the initial assault against thinly held US sectors in the snowy Ardennes.',
    participatingNations: {
      sideA: { label: 'Allied Forces', forces: 'United States (~600,000+ personnel), United Kingdom, Belgian resistance' },
      sideB: { label: 'Germany', forces: '5th, 6th, and 7th Armies (~410,000 personnel, Tiger II & Panther armour)' },
    },
    commanders: {
      sideA: ['Dwight D. Eisenhower', 'Omar Bradley', 'Bernard Montgomery', 'George S. Patton', 'Anthony McAuliffe'],
      sideB: ['Gerd von Rundstedt', 'Walter Model', 'Hasso von Manteuffel'],
    },
    overview: [
      'On 16 December 1944, German panzers punched a 50-mile-wide bulge into Allied lines amid freezing fog and snow.',
      'Crucially, US troops stalled German spearheads at Elsenborn Ridge, St. Vith, and the encircled crossroads town of Bastogne, preventing German columns from capturing vital fuel depots.',
      'As skies cleared on 23 December, Allied P-47s, P-51s, and bombers pounded German columns while Patton’s Third Army relieved Bastogne and British XXX Corps blunted the western tip.',
    ],
    keyDevelopments: [
      'German logistics collapsed under fuel shortages and renewed Allied tactical air attacks.',
      'Largest and bloodiest pitched battle fought by the US Army in Western Europe (~19,000 US killed).',
    ],
    outcome:
      'Allies restored the front by late January 1945 while Germany lost irreplaceable tanks, planes, and veteran crews.',
    significance:
      'Accelerated the final collapse of German western defences when Allied troops crossed the Rhine weeks later.',
    equipmentIds: ['m4-sherman', 'tiger-ii', 'panther', 'p51-mustang'],
    relatedFigureIds: ['dwight-eisenhower', 'bernard-montgomery'],
    timelineEventIds: ['tl-1944-bulge'],
    sources: [
      { institution: 'US National Archives', title: 'The Ardennes: Battle of the Bulge', detail: '101st Airborne Bastogne & First Army records.' },
    ],
  },
  {
    id: 'battle-of-berlin',
    name: 'Battle of Berlin',
    theatreGroup: 'European',
    theatre: 'Eastern Front',
    dates: '16 April – 2 May 1945',
    yearStart: 1945,
    yearEnd: 1945,
    location: 'Oder River to Berlin City Centre, Germany',
    mapCoordinates: { x: 537, y: 104 },
    mapFocusBox: { x: 525, y: 95, w: 26, h: 18 },
    plateId: 'aftermath-hall',
    background:
      'By spring 1945, Western Allies had crossed the Rhine and Soviet armies stood just 60 km east of Berlin along the Oder River.',
    causesAndContext:
      'At Yalta, Allied powers divided future occupation zones, placing Berlin inside the Soviet zone while Marshal Zhukov’s 1st Belorussian Front and Marshal Konev’s 1st Ukrainian Front converged on the capital.',
    participatingNations: {
      sideA: { label: 'Soviet Union & Allies', forces: 'Red Army (~2.5M troops) + Polish 1st Army (~185,000 troops)' },
      sideB: { label: 'Nazi Germany', forces: 'Remnant Wehrmacht divisions, Waffen-SS, Volkssturm militia & Hitler Youth (~750,000 defenders)' },
    },
    commanders: {
      sideA: ['Georgy Zhukov', 'Ivan Konev', 'Konstantin Rokossovsky', 'Vasily Chuikov'],
      sideB: ['Gotthard Heinrici', 'Helmuth Weidling'],
    },
    overview: [
      'After fierce high-casualty fighting on the Seelow Heights (16–19 April), Soviet and Polish forces encircled Berlin by 25 April—the same day US and Soviet patrols met at Torgau on the Elbe.',
      'Brutal street-by-street and U-Bahn subway fighting devastated central Berlin amid immense civilian displacement and suffering.',
      'Adolf Hitler committed suicide in the Führerbunker on 30 April as Soviet soldiers raised the red banner atop the Reichstag; General Weidling surrendered the garrison on 2 May, followed by Germany’s unconditional surrender on 8 May 1945.',
    ],
    keyDevelopments: [
      'Polish 1st Army troops fought alongside the Red Army right into Berlin’s Tiergarten.',
      'Ended the Nazi dictatorship after 12 years and revealed massive destruction across Germany’s capital.',
    ],
    outcome:
      'Complete capitulation of the Third Reich and four-power Allied division of Germany and Berlin.',
    significance:
      'Directly ended World War II in Europe and drew the opening frontier of the postwar Cold War.',
    equipmentIds: ['t34', 'tiger-ii', 'panther'],
    relatedFigureIds: ['georgy-zhukov', 'joseph-stalin', 'dwight-eisenhower'],
    timelineEventIds: ['tl-1945-berlin', 'tl-1945-veday'],
    sources: [
      { institution: 'Imperial War Museums', title: 'The Fall of Berlin & V-E Day', detail: 'Photographic dossiers and 1945 surrender texts.' },
    ],
  },

  // ================= NORTH AFRICA & MEDITERRANEAN (6) =================
  {
    id: 'siege-of-tobruk',
    name: 'Siege of Tobruk',
    theatreGroup: 'North Africa & Mediterranean',
    theatre: 'North Africa & Mediterranean',
    dates: '10 April – 27 November 1941',
    yearStart: 1941,
    yearEnd: 1941,
    location: 'Tobruk Deep-Water Port, Eastern Libya',
    mapCoordinates: { x: 567, y: 161 },
    mapFocusBox: { x: 545, y: 148, w: 45, h: 25 },
    plateId: 'trench-coastal',
    background:
      'After British Commonwealth Operation Compass shattered Italian armies in Cyrenaica in winter 1940–41, Erwin Rommel arrived with the German Afrikakorps and pushed Allied units back toward Egypt.',
    causesAndContext:
      'Holding Tobruk denied Rommel’s coastal supply line a vital deep-water port, forcing Axis convoys to haul fuel and water over 1,500 km from Tripoli.',
    participatingNations: {
      sideA: { label: 'Allied Garrison', forces: 'Australian 9th Division, UK, Indian, Polish Independent Carpathian Brigade, Czechoslovak troops, Royal Navy "Tobruk Ferry"' },
      sideB: { label: 'Axis Besiegers', forces: 'Deutsches Afrikakorps & Italian Ariete, Brescia, Trento, Pavia divisions' },
    },
    commanders: {
      sideA: ['Leslie Morshead', 'Ronald Scobie'],
      sideB: ['Erwin Rommel', 'Ettore Bastico'],
    },
    overview: [
      'Under General Leslie Morshead, the garrison—famously nicknamed the "Rats of Tobruk" after Axis radio broadcasts—dug rock-hewn bunkers and minefields across a 50 km perimeter.',
      'Supplied only at night by British and Australian destroyers running the gauntlet of Stuka dive-bombers, defenders repulsed repeated Axis Easter and May assaults.',
      'In November 1941, British Eighth Army Operation Crusader broke through after fierce desert tank battles to relieve the 241-day siege.',
    ],
    keyDevelopments: [
      'Demonstrated how desert warfare hinged on port control rather than empty sand.',
      'First major land defeat inflicted on Rommel’s Afrikakorps.',
    ],
    outcome:
      'Tobruk held successfully through 1941, though a later Axis assault captured the port briefly in June 1942.',
    significance:
      'Inspired Commonwealth solidarity during one of Britain’s bleakest wartime years.',
    equipmentIds: ['hurricane', 'panzer-iv', 'ju87-stuka'],
    relatedFigureIds: ['erwin-rommel', 'winston-churchill'],
    timelineEventIds: [],
    sources: [
      { institution: 'Imperial War Museums', title: 'Siege of Tobruk 1941', detail: 'Australian 9th Div & Polish Carpathian Brigade accounts.' },
    ],
  },
  {
    id: 'battle-of-gazala',
    name: 'Battle of Gazala',
    theatreGroup: 'North Africa & Mediterranean',
    theatre: 'North Africa & Mediterranean',
    dates: '26 May – 21 June 1942',
    yearStart: 1942,
    yearEnd: 1942,
    location: 'Gazala Line & Bir Hakeim, Libya',
    mapCoordinates: { x: 564, y: 162 },
    mapFocusBox: { x: 545, y: 148, w: 45, h: 25 },
    plateId: 'archive-desk',
    background:
      'Following Axis recovery in early 1942, British Eighth Army fortified a north–south chain of fortified "boxes" and minefields stretching inland from Gazala to the Free French garrison at Bir Hakeim.',
    causesAndContext:
      'Both armies raced to build up tank strength before launching summer offensives across Cyrenaica.',
    participatingNations: {
      sideA: { label: 'Allied Forces', forces: 'UK Eighth Army, Commonwealth, Free French 1st Brigade at Bir Hakeim, Indian & South African divisions' },
      sideB: { label: 'Axis Forces', forces: 'Panzerarmee Afrika (Germany & Italy)' },
    },
    commanders: {
      sideA: ['Neil Ritchie', 'Claude Auchinleck', 'Marie-Pierre Kœnig (Free France)'],
      sideB: ['Erwin Rommel', 'Ettore Bastico'],
    },
    overview: [
      'On 26 May, Rommel swung around the southern desert flank past Bir Hakeim, only to become temporarily trapped in an exposed pocket nicknamed "The Cauldron" due to ferocious Free French resistance under General Kœnig.',
      'Piecemeal, poorly coordinated British armoured counterattacks failed to crush the trapped Axis tanks, allowing Rommel to clear supply gaps through the minefields and shatter British armour on 12–13 June.',
      'Eighth Army retreated rapidly into Egypt, abandoning Tobruk—where 33,000 Allied troops surrendered on 21 June.',
    ],
    keyDevelopments: [
      'Heroic 16-day defence of Bir Hakeim restored Free French military prestige globally.',
      'Exposed fatal flaws in British tank-infantry-artillery coordination that Montgomery later reformed.',
    ],
    outcome:
      'Rommel’s greatest tactical victory, earning him promotion to Field Marshal—yet overstretching his supply lines fatally toward Egypt.',
    significance:
      'Set the stage directly for the climatic stand at El Alamein just weeks later.',
    equipmentIds: ['panzer-iv', 'semovente-75-18', 'hurricane'],
    relatedFigureIds: ['erwin-rommel', 'charles-de-gaulle', 'winston-churchill'],
    timelineEventIds: [],
    sources: [
      { institution: 'Imperial War Museums', title: 'Gazala & Bir Hakeim 1942', detail: 'Eighth Army & Free French combat records.' },
    ],
  },
  {
    id: 'el-alamein',
    name: 'First & Second Battles of El Alamein',
    theatreGroup: 'North Africa & Mediterranean',
    theatre: 'North Africa & Mediterranean',
    dates: '1–27 July & 23 October – 4 November 1942',
    yearStart: 1942,
    yearEnd: 1942,
    location: 'El Alamein Corridor, Northern Egypt',
    mapCoordinates: { x: 580, y: 164 },
    mapFocusBox: { x: 560, y: 150, w: 40, h: 25 },
    plateId: 'trench-coastal',
    background:
      'Pursuing Eighth Army across Egypt to within 100 km of Alexandria, Rommel hit a 60 km gap bounded by the Mediterranean coast and the impassable Qattara salt depression.',
    causesAndContext:
      'Unable to outflank the line from the south and starved of fuel sunk by Malta-based ships and planes, Axis armies faced a head-on material battle.',
    participatingNations: {
      sideA: { label: 'British Eighth Army', forces: 'UK, Australia, New Zealand, India, South Africa, Free France, Greek brigades (~220,000 troops, M4 Shermans arriving)' },
      sideB: { label: 'Panzerarmee Afrika', forces: 'Germany & Italy (~116,000 troops)' },
    },
    commanders: {
      sideA: ['Claude Auchinleck (First)', 'Bernard Montgomery (Second)'],
      sideB: ['Erwin Rommel', 'Georg Stumme'],
    },
    overview: [
      'In First El Alamein (July 1942), General Claude Auchinleck halted Rommel’s exhausted spearhead and held Alam Halfa in early September under newly arrived commander Bernard Montgomery.',
      'After building overwhelming artillery, air, and American-built M4 Sherman tank strength—masked by Operation Bertram camouflage deception—Montgomery opened Second El Alamein with a deafening 882-gun barrage on 23 October 1942.',
      'Twelve days of grinding minefield clearance ("Operation Lightfoot" and "Supercharge") shattered Axis defences, forcing Rommel into an irreversible 2,000 km retreat.',
    ],
    keyDevelopments: [
      'Sappers cleared narrow corridors through half a million Axis mines ("Devil’s Gardens") under fire.',
      'Royal Air Force Desert Air Force perfected close air-ground coordination later used in Italy and Normandy.',
    ],
    outcome:
      'Decisive Allied strategic victory securing Egypt, the Suez Canal, and Middle Eastern oilfields.',
    significance:
      'Britain’s first major, irreversible land defeat of German forces in WWII.',
    equipmentIds: ['m4-sherman', 'churchill-tank', 'panzer-iv', 'semovente-75-18', 'hurricane'],
    relatedFigureIds: ['bernard-montgomery', 'erwin-rommel', 'winston-churchill'],
    timelineEventIds: ['tl-1942-alamein'],
    sources: [
      { institution: 'Imperial War Museums', title: 'El Alamein 1942 Collections', detail: 'Montgomery HQ papers, deception maps, and veteran interviews.' },
    ],
  },
  {
    id: 'operation-torch',
    name: 'Operation Torch (Allied Landings in NW Africa)',
    theatreGroup: 'North Africa & Mediterranean',
    theatre: 'North Africa & Mediterranean',
    dates: '8 – 16 November 1942',
    yearStart: 1942,
    yearEnd: 1942,
    location: 'Casablanca (Morocco), Oran & Algiers (Algeria)',
    mapCoordinates: { x: 479, y: 157 },
    mapFocusBox: { x: 465, y: 145, w: 60, h: 30 },
    plateId: 'pacific-fleet',
    background:
      'Unable to launch a cross-Channel invasion into France in 1942, Anglo-American leaders agreed to strike Vichy-controlled French North Africa just four days after El Alamein.',
    causesAndContext:
      'Opening a western Mediterranean front aimed to trap Axis forces in Tunisia between Eisenhower’s arriving armies and Montgomery’s Eighth Army.',
    participatingNations: {
      sideA: { label: 'Allied Task Forces', forces: 'United States, United Kingdom, Royal Canadian Navy (~107,000 troops)' },
      sideB: { label: 'Vichy France (initial) / Axis (Tunisia)', forces: 'Vichy coastal garrisons (ceasefire 10 Nov) followed by rapid German/Italian airlift into Tunisia' },
    },
    commanders: {
      sideA: ['Dwight D. Eisenhower', 'George S. Patton', 'Kenneth Anderson', 'Andrew Cunningham'],
      sideB: ['François Darlan (armistice)', 'Walther Nehring', 'Hans-Jürgen von Arnim'],
    },
    overview: [
      'Convoy armadas sailed straight from the United States and Britain to land simultaneously at Casablanca, Oran, and Algiers on 8 November 1942.',
      'After brief fighting against Vichy coastal batteries and French resistance coups in Algiers, a ceasefire brought French North African forces onto the Allied side.',
      'Allied columns raced eastward toward Tunis, triggering six months of fierce Tunisian mountain warfare (including Kasserine Pass) before ~230,000 Axis troops surrendered in May 1943.',
    ],
    keyDevelopments: [
      'First major Anglo-American combined amphibious operation under Eisenhower’s unified command.',
      'Exposed US troops to first combat trials against German veterans, rapidly forging seasoned combined-arms doctrine.',
    ],
    outcome:
      'Allied control of the entire North African coastline by May 1943.',
    significance:
      'Reopened Mediterranean shipping routes and provided the staging platform for invading Sicily and Italy.',
    equipmentIds: ['m4-sherman', 'spitfire', 'uss-fletcher'],
    relatedFigureIds: ['dwight-eisenhower', 'franklin-roosevelt', 'charles-de-gaulle'],
    timelineEventIds: [],
    sources: [
      { institution: 'US National Archives', title: 'Operation Torch Planning & Landings', detail: 'AFHQ Algiers & Patton Western Task Force reports.' },
    ],
  },
  {
    id: 'invasion-of-sicily',
    name: 'Invasion of Sicily (Operation Husky)',
    theatreGroup: 'North Africa & Mediterranean',
    theatre: 'North Africa & Mediterranean',
    dates: '9 July – 17 August 1943',
    yearStart: 1943,
    yearEnd: 1943,
    location: 'Island of Sicily, Italy',
    mapCoordinates: { x: 539, y: 146 },
    mapFocusBox: { x: 525, y: 135, w: 30, h: 22 },
    plateId: 'pacific-fleet',
    background:
      'Following victory in Tunisia, Churchill and Roosevelt agreed to knock Fascist Italy out of the war by striking Sicily across the central Mediterranean.',
    causesAndContext:
      'Operation Mincemeat—a famously elaborate British deception floating false papers off Spain—diverted German armour away from Sicily toward Greece and Sardinia.',
    participatingNations: {
      sideA: { label: 'Allied 15th Army Group', forces: 'UK Eighth Army, US Seventh Army, Canadian 1st Division (~467,000 personnel)' },
      sideB: { label: 'Axis Defenders', forces: 'Italian 6th Army & German XIV Panzer Corps' },
    },
    commanders: {
      sideA: ['Dwight D. Eisenhower', 'Harold Alexander', 'Bernard Montgomery', 'George S. Patton'],
      sideB: ['Alfredo Guzzoni', 'Hans-Valentin Hube', 'Albert Kesselring'],
    },
    overview: [
      'On 9–10 July 1943, Allied airborne and seaborne forces landed along southeastern Sicily despite gale-force winds and friendly-fire glider mishaps.',
      'US Seventh Army swept rapidly across western Sicily to Palermo before racing Eighth Army around volcanic Mount Etna toward Messina.',
      'News of the invasion prompted Italy’s Grand Council to depose Benito Mussolini on 25 July; Axis forces evacuated ~100,000 troops across the narrow Strait of Messina before Messina fell on 17 August.',
    ],
    keyDevelopments: [
      'Toppled Mussolini’s 21-year Fascist regime and paved the way for Italy’s September 1943 armistice.',
      'Provided crucial DUKW amphibious truck and beachhead air-support lessons applied directly at Normandy.',
    ],
    outcome:
      'Complete Allied capture of Sicily in 38 days.',
    significance:
      'Triggered Italy’s exit from the Axis alliance and forced Germany to commit dozens of divisions to defend northern and central Italy.',
    equipmentIds: ['m4-sherman', 'spitfire', 'tiger-i', 'semovente-75-18'],
    relatedFigureIds: ['dwight-eisenhower', 'bernard-montgomery'],
    timelineEventIds: [],
    sources: [
      { institution: 'The National WWII Museum', title: 'Operation Husky: Sicily 1943', detail: '15th Army Group & amphibious logistics collections.' },
    ],
  },
  {
    id: 'monte-cassino',
    name: 'Battle of Monte Cassino',
    theatreGroup: 'North Africa & Mediterranean',
    theatre: 'North Africa & Mediterranean',
    dates: '17 January – 18 May 1944',
    yearStart: 1944,
    yearEnd: 1944,
    location: 'Cassino & Liri Valley (Gustav Line), Italy',
    mapCoordinates: { x: 538, y: 135 },
    mapFocusBox: { x: 525, y: 125, w: 28, h: 20 },
    plateId: 'trench-coastal',
    background:
      'After Italy’s armistice, German Field Marshal Albert Kesselring constructed formidable fortified belts across Italy’s mountainous waist, anchoring the Gustav Line on Monte Cassino overlooking the Garigliano and Rapido rivers.',
    causesAndContext:
      'Controlling Highway 6 through the Liri Valley was mandatory to link Allied armies up to the pinned beachhead at Anzio and reach Rome.',
    participatingNations: {
      sideA: { label: 'Multinational Allied Coalition', forces: 'UK, USA, Polish II Corps, New Zealand, India, Canada, Free French Moroccan/Algerian Goumiers, Italian Co-Belligerents' },
      sideB: { label: 'Germany', forces: 'German Tenth Army & 1st Parachute Division' },
    },
    commanders: {
      sideA: ['Harold Alexander', 'Mark Clark', 'Oliver Leese', 'Władysław Anders', 'Alphonse Juin'],
      sideB: ['Albert Kesselring', 'Heinrich von Vietinghoff', 'Fridolin von Senger und Etterlin'],
    },
    overview: [
      'Three bitter winter and spring assaults (January–March 1944) ground forward through flooded valleys and jagged stone ridges; on 15 February, Allied bombers controversially destroyed the historic 6th-century Benedictine abbey—whose ruins German paratroopers immediately occupied.',
      'On 11 May 1944, Operation Diadem launched coordinated pressure across the front: General Juin’s French mountain troops outflanked the Aurunci peaks while Polish II Corps scaled Monastery Hill under devastating fire.',
      'On 18 May, surviving Polish soldiers raised their red-and-white banner over the ruined abbey, opening the highway to Rome.',
    ],
    keyDevelopments: [
      'One of the most cosmopolitan Allied coalitions of the entire war.',
      'Demonstrated how bombed urban/monastic ruins paradoxically strengthened defenders.',
    ],
    outcome:
      'Breakthrough of the Gustav Line and liberation of Rome on 4 June 1944.',
    significance:
      'Monument to multinational endurance, commemorated by the Polish, Commonwealth, German, and Italian war cemeteries surrounding the rebuilt abbey.',
    equipmentIds: ['churchill-tank', 'm4-sherman', 'spitfire'],
    relatedFigureIds: ['dwight-eisenhower', 'winston-churchill'],
    timelineEventIds: ['tl-1944-cassino'],
    sources: [
      { institution: 'Imperial War Museums', title: 'Monte Cassino & the Italian Campaign', detail: 'Commonwealth, Polish II Corps & Anzio dossiers.' },
    ],
  },

  // ================= PACIFIC & ASIAN THEATRE (9) =================
  {
    id: 'pearl-harbor',
    name: 'Attack on Pearl Harbor',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '7 December 1941',
    yearStart: 1941,
    yearEnd: 1941,
    location: 'Oahu, Territory of Hawaii',
    mapCoordinates: { x: 61, y: 191 },
    mapFocusBox: { x: 35, y: 175, w: 50, h: 35 },
    plateId: 'pacific-fleet',
    background:
      'Stalemated in its war in China and crippled by a US–British–Dutch oil and scrap-metal embargo in mid-1941, Tokyo chose southward expansion toward Southeast Asian oilfields.',
    causesAndContext:
      'Admiral Isoroku Yamamoto planned a preemptive carrier strike to neutralize the US Pacific Fleet at anchor while Japanese troops seized Malaya and the Philippines.',
    participatingNations: {
      sideA: { label: 'United States', forces: 'US Pacific Fleet & Army Air Forces on Oahu' },
      sideB: { label: 'Empire of Japan', forces: '1st Air Fleet (6 aircraft carriers: Akagi, Kaga, Soryu, Hiryu, Shokaku, Zuikaku)' },
    },
    commanders: {
      sideA: ['Husband E. Kimmel', 'Walter Short'],
      sideB: ['Isoroku Yamamoto', 'Chuichi Nagumo', 'Mitsuo Fuchida'],
    },
    overview: [
      'At 07:48 local time on Sunday 7 December 1941, 353 Japanese fighters, dive-bombers, and torpedo aircraft struck in two waves across Battleship Row and Oahu airfields.',
      'Eight battleships were sunk or damaged—USS Arizona exploded catastrophically with 1,177 crew killed—and 2,403 Americans died, yet Nagumo declined a third wave against oil tanks and submarine repair docks, and all US aircraft carriers were at sea.',
      'On 8 December, President Roosevelt addressed Congress calling 7 December "a date which will live in infamy," unifying American public opinion instantly.',
    ],
    keyDevelopments: [
      'Synchronized Japanese attacks hit Malaya, Hong Kong, Guam, Wake, and the Philippines within hours.',
      'Six of the eight damaged battleships were eventually salvaged, modernized, and returned to combat.',
    ],
    outcome:
      'Tactical shock victory for Japan that united US industrial might irreversibly against the Axis.',
    significance:
      'Transformed regional wars in Europe and Asia into a unified global struggle.',
    equipmentIds: ['a6m-zero', 'uss-enterprise'],
    relatedFigureIds: ['franklin-roosevelt', 'hideki-tojo', 'emperor-hirohito'],
    timelineEventIds: ['tl-1941-pearl'],
    sources: [
      { institution: 'US National Archives', title: 'Pearl Harbor Attack Records', detail: 'Pacific Fleet deck logs & Joint Committee evidence.' },
    ],
  },
  {
    id: 'fall-of-singapore',
    name: 'Fall of Singapore',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '8 – 15 February 1942 (Malayan Campaign from Dec 1941)',
    yearStart: 1941,
    yearEnd: 1942,
    location: 'Malaya & Singapore Island',
    mapCoordinates: { x: 788, y: 246 },
    mapFocusBox: { x: 765, y: 225, w: 46, h: 40 },
    plateId: 'trench-coastal',
    background:
      'Long touted as an impregnable naval bastion guarding British imperial interests in Southeast Asia, Singapore relied on naval relief and coastal artillery facing seawards.',
    causesAndContext:
      'Rapid Japanese landings in northern Malaya and Thailand, loss of HMS Prince of Wales and Repulse off Kuantan, and outdated Allied air defence left the island exposed from the northern landward side.',
    participatingNations: {
      sideA: { label: 'British Commonwealth & Local Defenders', forces: 'UK, Australian, Indian divisions, Malayan/Chinese volunteers (~85,000 defenders)' },
      sideB: { label: 'Imperial Japanese Army', forces: '25th Army (~36,000 experienced assault troops)' },
    },
    commanders: {
      sideA: ['Lieutenant-General Arthur Percival'],
      sideB: ['Lieutenant-General Tomoyuki Yamashita'],
    },
    overview: [
      'Sweeping 900 km down the Malayan peninsula in 70 days using bicycles, light Type 97 tanks, and coastal flanking landings, Yamashita’s forces crossed the Strait of Johor on 8 February.',
      'Cut off from primary water reservoirs and bombed without adequate fighter cover, Commonwealth units fought fierce final actions—notably the Malay Regiment at Bukit Chandu.',
      'With Japanese shells and dwindling ammunition threatening ~1 million civilians packed into the city, Percival surrendered on 15 February 1942.',
    ],
    keyDevelopments: [
      'Roughly 80,000 Allied troops became prisoners of war—many forced onto the brutal Burma–Thailand Railway.',
      'Tens of thousands of ethnic Chinese civilians in Singapore were murdered during the subsequent "Sook Ching" purge.',
    ],
    outcome:
      'Churchill called it "the worst disaster and largest capitulation in British history."',
    significance:
      'Exposed the fragility of European colonial empires across Southeast Asia and reshaped Australian security alignments.',
    equipmentIds: ['type-97-chiha', 'ki43-hayabusa', 'hurricane'],
    relatedFigureIds: ['winston-churchill', 'hideki-tojo'],
    timelineEventIds: ['tl-1942-singapore'],
    sources: [
      { institution: 'Imperial War Museums', title: 'Fall of Singapore Archives', detail: 'Malaya Command records and Changi POW testimonials.' },
    ],
  },
  {
    id: 'coral-sea',
    name: 'Battle of the Coral Sea',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '4 – 8 May 1942',
    yearStart: 1942,
    yearEnd: 1942,
    location: 'Coral Sea (between Australia, New Guinea & Solomon Islands)',
    mapCoordinates: { x: 931, y: 292 },
    mapFocusBox: { x: 900, y: 265, w: 60, h: 48 },
    plateId: 'pacific-fleet',
    background:
      'Aiming to sever maritime links between Hawaii and Australia, Imperial Japan dispatched an amphibious fleet to seize Port Moresby in southeastern New Guinea.',
    causesAndContext:
      'Allied naval intelligence decrypted Japanese radio plans, enabling US and Australian warships under Rear Admiral Frank Jack Fletcher to intercept the invasion force.',
    participatingNations: {
      sideA: { label: 'Allied Naval Forces', forces: 'US carriers Lexington & Yorktown plus Australian cruisers HMAS Australia & Hobart' },
      sideB: { label: 'Imperial Japanese Navy', forces: 'Carriers Shokaku, Zuikaku & light carrier Shoho' },
    },
    commanders: {
      sideA: ['Frank Jack Fletcher', 'John Crace (RAN)'],
      sideB: ['Shigeyoshi Inoue', 'Takeo Takagi'],
    },
    overview: [
      'On 7 May, US carrier dive-bombers sank the light carrier Shoho; the following morning, opposing carrier strike groups traded simultaneous air strikes across 200 miles of open ocean.',
      'Japanese bombs crippled USS Lexington—which later succumbed to internal fuel-vapour explosions—and damaged Yorktown, while US bombs battered Shokaku and decimated Zuikaku’s air wing.',
      'Fearing further air losses without carrier cover, Admiral Inoue called off the seaborne landing against Port Moresby.',
    ],
    keyDevelopments: [
      'First naval battle in history where opposing surface ships never saw or fired a single shell at each other.',
      'Damage to Shokaku and aircrew losses on Zuikaku kept both vital fleet carriers out of the Battle of Midway one month later.',
    ],
    outcome:
      'Tactical draw in ship losses, decisive strategic victory for the Allies checking Japan’s southern advance.',
    significance:
      'Heralded the age of carrier aviation warfare and saved Port Moresby from seaborne capture.',
    equipmentIds: ['a6m-zero', 'uss-enterprise'],
    relatedFigureIds: ['franklin-roosevelt'],
    timelineEventIds: [],
    sources: [
      { institution: 'US National Archives', title: 'Battle of the Coral Sea Action Reports', detail: 'Task Force 17 & Lexington damage reports.' },
    ],
  },
  {
    id: 'battle-of-midway',
    name: 'Battle of Midway',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '4 – 7 June 1942',
    yearStart: 1942,
    yearEnd: 1942,
    location: 'Midway Atoll, Central Pacific',
    mapCoordinates: { x: 12, y: 172 },
    mapFocusBox: { x: 0, y: 150, w: 60, h: 45 },
    plateId: 'pacific-fleet',
    background:
      'Admiral Yamamoto sought to lure the surviving US aircraft carriers into a decisive trap by attacking Midway Atoll northwest of Hawaii.',
    causesAndContext:
      'Station HYPO cryptanalysts led by Joseph Rochefort broke Japan’s JN-25 naval code and confirmed "AF" was Midway via a clever water-desalination deception message, allowing Admiral Nimitz to ambush the Japanese carriers first.',
    participatingNations: {
      sideA: { label: 'United States', forces: 'Task Forces 16 & 17 (USS Enterprise, Hornet, rapidly repaired Yorktown) & Midway garrison' },
      sideB: { label: 'Imperial Japanese Navy', forces: '1st Air Fleet (Akagi, Kaga, Soryu, Hiryu) plus Combined Fleet battleships' },
    },
    commanders: {
      sideA: ['Chester W. Nimitz', 'Raymond Spruance', 'Frank Jack Fletcher'],
      sideB: ['Isoroku Yamamoto', 'Chuichi Nagumo'],
    },
    overview: [
      'Early on 4 June, Nagumo launched an air strike against Midway before discovering US carriers nearby—catching Japanese hangar decks cluttered with re-arming aircraft and exposed fuel lines.',
      'As outdated US torpedo squadrons heroically drew Japanese Zero fighters down to sea level at catastrophic cost, Enterprise and Yorktown dive-bombers arrived overhead at 10:22 AM and within five minutes left Akagi, Kaga, and Soryu burning wrecks.',
      'Hiryu struck back to cripple Yorktown (later sunk by a submarine) before Enterprise planes sank Hiryu late that afternoon.',
    ],
    keyDevelopments: [
      'Codebreaking (Station HYPO) delivered crucial strategic surprise.',
      'Loss of four fleet carriers and hundreds of irreplaceable veteran Japanese naval aviators broke Japan’s offensive capacity.',
    ],
    outcome:
      'Decisive United States strategic victory establishing naval parity and shifting initiative permanently to the Allies.',
    significance:
      'Widely regarded as the turning point of the Pacific naval war.',
    equipmentIds: ['uss-enterprise', 'a6m-zero'],
    relatedFigureIds: ['franklin-roosevelt', 'hideki-tojo'],
    timelineEventIds: ['tl-1942-midway'],
    sources: [
      { institution: 'The National WWII Museum', title: 'Midway: Intelligence & Courage', detail: 'Enterprise air-group & Station HYPO records.' },
    ],
  },
  {
    id: 'guadalcanal',
    name: 'Guadalcanal Campaign',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '7 August 1942 – 9 February 1943',
    yearStart: 1942,
    yearEnd: 1943,
    location: 'Guadalcanal & "Ironbottom Sound", Solomon Islands',
    mapCoordinates: { x: 945, y: 277 },
    mapFocusBox: { x: 920, y: 255, w: 50, h: 42 },
    plateId: 'trench-coastal',
    background:
      'Discovering Japanese engineers building a forward bomber airstrip on Guadalcanal threatening shipping lanes to Australia, US planners launched their first Pacific offensive.',
    causesAndContext:
      'Holding Henderson Field determined who controlled daytime skies over the lower Solomon Islands, forcing Japan into costly nocturnal destroyer supply runs ("Tokyo Express").',
    participatingNations: {
      sideA: { label: 'Allied Forces', forces: 'US 1st Marine Division, US Army, US Navy, Royal Australian & Royal New Zealand Navy, Solomon Islands Scouts (Jacob Vouza)' },
      sideB: { label: 'Imperial Japan', forces: 'Japanese 17th Army & Combined Fleet naval task forces' },
    },
    commanders: {
      sideA: ['Alexander Vandegrift', 'Robert Ghormley', 'William Halsey', 'Alexander Patch'],
      sideB: ['Harukichi Hyakutake', 'Gunichi Mikawa', 'Raizo Tanaka'],
    },
    overview: [
      'Marines captured the unfinished airstrip cleanly on 7–8 August, only to be cut off temporarily after the disastrous Allied naval defeat at Savo Island forced transports to withdraw.',
      'For six months, Marines and Army reinforcements held the perimeter in malarial jungle ridges ("Bloody Ridge") while Allied and Japanese warships fought seven brutal night naval battles across Ironbottom Sound.',
      'As Allied radar, logistics, and USS Enterprise air cover strangled Japanese reinforcements, Tokyo evacuated surviving starveling troops in February 1943.',
    ],
    keyDevelopments: [
      'Indigenous Solomon Islands Coastwatchers and scouts (notably Sergeant Major Jacob Vouza) provided life-saving intelligence.',
      'Cactus Air Force operating off muddy Henderson Field forged close Marine–Navy air tactics.',
    ],
    outcome:
      'Total Allied victory at sea, in the air, and in the jungle.',
    significance:
      'Marked the permanent transition of the Pacific War into an Allied island-advance offensive.',
    equipmentIds: ['uss-enterprise', 'uss-fletcher', 'a6m-zero'],
    relatedFigureIds: ['franklin-roosevelt'],
    timelineEventIds: ['tl-1942-guadalcanal'],
    sources: [
      { institution: 'The National WWII Museum', title: 'Guadalcanal Six-Month Crucible', detail: '1st Marine Division & Coastwatcher accounts.' },
    ],
  },
  {
    id: 'imphal-kohima',
    name: 'Battles of Imphal and Kohima',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '8 March – 3 July 1944',
    yearStart: 1944,
    yearEnd: 1944,
    location: 'Manipur & Nagaland Frontier, Northeast India',
    mapCoordinates: { x: 761, y: 181 },
    mapFocusBox: { x: 740, y: 162, w: 42, h: 36 },
    plateId: 'trench-coastal',
    background:
      'To preempt an Allied offensive into Japanese-occupied Burma and disrupt airlifts over the Himalayas to China, Japan launched Operation U-Go across forested jungle mountains into northeast India.',
    causesAndContext:
      'Commander Renya Mutaguchi gambled on capturing British supply dumps inside the Imphal plain within three weeks because steep terrain could not support Japanese pack supply lines.',
    participatingNations: {
      sideA: { label: 'British Fourteenth Army', forces: 'Indian, British, Gurkha (Nepal), East/West African troops, RAF & USAAF airlift squadrons' },
      sideB: { label: 'Imperial Japanese Army & INA', forces: 'Japanese 15th Army & Indian National Army (Subhas Chandra Bose)' },
    },
    commanders: {
      sideA: ['Lieutenant-General William Slim', 'Geoffry Scoones', 'Montagu Stopford'],
      sideB: ['Lieutenant-General Renya Mutaguchi'],
    },
    overview: [
      'Instead of retreating when surrounded, General William Slim had Allied garrisons form fortified "boxes" supplied round-the-clock by Dakota transport aircraft—even flying an entire division straight from Arakan to Imphal.',
      'At Kohima, a tiny 1,500-man Commonwealth garrison held the vital ridge road—fighting hand-to-hand across the District Commissioner’s tennis court—until relieved.',
      'Broken by monsoon rains, starvation, disease, and relentless Allied air/artillery fire, Japanese forces retreated in chaos toward the Chindwin River.',
    ],
    keyDevelopments: [
      'Triumph of aerial resupply ("Forgotten Army") over impossible terrain.',
      'Voted in a 2013 National Army Museum public study as one of Britain’s most decisive yet least-remembered land victories.',
    ],
    outcome:
      'Over 50,000 Japanese casualties from combat and starvation—Japan’s worst land defeat up to July 1944.',
    significance:
      'Shattered the myth of Japanese jungle invincibility and launched the Allied liberation of Burma.',
    equipmentIds: ['hurricane', 'ki43-hayabusa', 'm4-sherman', 'type-97-chiha'],
    relatedFigureIds: ['winston-churchill', 'hideki-tojo'],
    timelineEventIds: ['tl-1944-imphal'],
    sources: [
      { institution: 'Imperial War Museums', title: 'Imphal & Kohima 1944 Collections', detail: 'Fourteenth Army dispatches & Indian Army oral archives.' },
    ],
  },
  {
    id: 'leyte-gulf',
    name: 'Battle of Leyte Gulf',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '23 – 26 October 1944',
    yearStart: 1944,
    yearEnd: 1944,
    location: 'Leyte Gulf, Sibuyan Sea, Surigao Strait & Cape Engaño, Philippines',
    mapCoordinates: { x: 847, y: 220 },
    mapFocusBox: { x: 825, y: 195, w: 45, h: 45 },
    plateId: 'pacific-fleet',
    background:
      'Returning to the Philippines fulfilled General Douglas MacArthur’s pledge and severed Japan’s sea lanes to Southeast Asian oil.',
    causesAndContext:
      'In a desperate bid ("Sho-Go 1"), Japan committed nearly every remaining warship—sending empty northern carriers as decoys to lure Admiral Halsey’s 3rd Fleet away while heavy battleships squeezed the beachhead.',
    participatingNations: {
      sideA: { label: 'Allied Navies', forces: 'US 3rd & 7th Fleets, Royal Australian Navy (HMAS Australia, Shropshire) (~300 vessels, 1,500+ aircraft)' },
      sideB: { label: 'Imperial Japanese Navy', forces: '4 converging task forces incl. battleships Yamato & Musashi (~67 warships)' },
    },
    commanders: {
      sideA: ['William Halsey', 'Thomas Kinkaid', 'Jesse Oldendorf', 'Clifton Sprague'],
      sideB: ['Soemu Toyoda', 'Takeo Kurita', 'Shoji Nishimura', 'Jisaburo Ozawa'],
    },
    overview: [
      'In four simultaneous engagements—Sibuyan Sea (where US carrier planes sank giant battleship Musashi), Surigao Strait (history’s last battleship-versus-battleship night duel), Cape Engaño, and Samar—the two navies clashed across hundreds of miles.',
      'Lured north after Ozawa’s decoy carriers, Halsey left San Bernardino Strait unguarded, allowing Yamato and Japanese cruisers to surprise tiny US escort carriers ("Taffy 3") off Samar.',
      'Heroic charges by destroyers like USS Johnston and escort-carrier aircraft deceived Admiral Kurita into believing he faced a major fleet, prompting him to turn back.',
    ],
    keyDevelopments: [
      'Witnessed the first large-scale organized kamikaze suicide aircraft strikes.',
      'Destroyers of the Fletcher class proved decisive in torpedo screens and close-quarters escorts.',
    ],
    outcome:
      'IJN lost 4 carriers, 3 battleships, 10 cruisers, and ~12,000 sailors—ceasing to exist as a coordinated fleet.',
    significance:
      'Largest naval battle in human history by tonnage and ships engaged.',
    equipmentIds: ['yamato', 'uss-enterprise', 'uss-iowa', 'uss-fletcher', 'a6m-zero'],
    relatedFigureIds: ['franklin-roosevelt', 'emperor-hirohito'],
    timelineEventIds: ['tl-1944-leyte'],
    sources: [
      { institution: 'US National Archives', title: 'Leyte Gulf Action Reports', detail: 'Taffy 3, Surigao Strait & Task Force 38 war diaries.' },
    ],
  },
  {
    id: 'iwo-jima',
    name: 'Battle of Iwo Jima',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '19 February – 26 March 1945',
    yearStart: 1945,
    yearEnd: 1945,
    location: 'Iwo Jima (Volcano Islands, Japan)',
    mapCoordinates: { x: 893, y: 181 },
    mapFocusBox: { x: 870, y: 162, w: 42, h: 35 },
    plateId: 'trench-coastal',
    background:
      'Situated halfway between Marianas B-29 bases and Tokyo, this small 8-square-mile volcanic island held radar early-warning stations and emergency airstrips.',
    causesAndContext:
      'Japanese commander General Tadamichi Kuribayashi abandoned suicidal shoreline counterattacks in favour of an interlocking network of 18 km of deep underground volcanic bunkers and pillboxes.',
    participatingNations: {
      sideA: { label: 'United States', forces: 'US 3rd, 4th, 5th Marine Divisions & Navy support (~70,000 assault troops)' },
      sideB: { label: 'Empire of Japan', forces: '~21,000 entrenched Army & Navy defenders' },
    },
    commanders: {
      sideA: ['Holland Smith', 'Harry Schmidt'],
      sideB: ['Lieutenant-General Tadamichi Kuribayashi'],
    },
    overview: [
      'Struggling across soft black volcanic ash under concealed crossfire from Mount Suribachi, US Marines suffered severe casualties on the first day yet captured Suribachi by 23 February—where Joe Rosenthal photographed the iconic second flag-raising.',
      'For four more weeks, fighting moved yard by yard across sulfur vents, pillboxes, and Motoyama plateau until resistance collapsed on 26 March.',
    ],
    keyDevelopments: [
      'Over 2,400 crippled B-29 bombers carrying ~26,000 aircrew later made emergency landings on Iwo Jima.',
      'Roughly 6,800 Americans and ~18,800 Japanese defenders died.',
    ],
    outcome:
      'Allied capture of all three airfields, used continuously until August 1945.',
    significance:
      'Illustrated the extreme casualty cost of overcoming Japanese subterranean fortifications.',
    equipmentIds: ['m4-sherman', 'p51-mustang', 'uss-fletcher'],
    relatedFigureIds: ['franklin-roosevelt'],
    timelineEventIds: ['tl-1945-iwo'],
    sources: [
      { institution: 'The National WWII Museum', title: 'Iwo Jima Oral Histories & Maps', detail: 'USMC combat photography and Japanese underground maps.' },
    ],
  },
  {
    id: 'okinawa',
    name: 'Battle of Okinawa (Operation Iceberg)',
    theatreGroup: 'Pacific & Asian',
    theatre: 'Pacific & Asian',
    dates: '1 April – 22 June 1945',
    yearStart: 1945,
    yearEnd: 1945,
    location: 'Okinawa Island, Ryukyu Archipelago, Japan',
    mapCoordinates: { x: 855, y: 177 },
    mapFocusBox: { x: 835, y: 158, w: 42, h: 35 },
    plateId: 'pacific-fleet',
    background:
      'Located just 340 miles from Kyushu, Okinawa was intended as the staging base for the anticipated Allied invasion of the Japanese home islands.',
    causesAndContext:
      'Japanese planners dug deep defensive ridges across southern Okinawa while unleashing ~1,900 mass kamikaze aircraft waves and dispatching battleship Yamato on a one-way surface mission (Operation Ten-Go).',
    participatingNations: {
      sideA: { label: 'Allied Coalition', forces: 'US Tenth Army (Army & Marine Corps), US 5th Fleet & British Pacific Fleet carrier task force' },
      sideB: { label: 'Empire of Japan', forces: 'Japanese 32nd Army (~100,000 soldiers & conscripted Okinawan militia)' },
    },
    commanders: {
      sideA: ['Simon Bolivar Buckner Jr. (KIA)', 'Roy Geiger', 'Raymond Spruance', 'Bernard Rawlings'],
      sideB: ['Mitsuru Ushijima', 'Isamu Cho'],
    },
    overview: [
      'Landing largely unopposed on Hagushi beaches on Easter Sunday 1 April, US forces soon slammed into fierce mud-bound fortifications along the Shuri and Kunishi ridges.',
      'Offshore, Allied fleets endured relentless kamikaze raids—losing 36 ships sunk and 368 damaged—while US carrier planes sank battleship Yamato on 7 April before it neared the beaches.',
      'Unlike uninhabited Iwo Jima, Okinawa was home to ~450,000 civilians caught inside crossfire, caves, and tragic coerced suicides; roughly 100,000–150,000 Okinawan civilians perished alongside ~12,500 US and ~77,000–110,000 Japanese military dead.',
    ],
    keyDevelopments: [
      'British Pacific Fleet armoured flight decks proved remarkably resilient against kamikaze impacts.',
      'Heavy casualties directly framed Allied policy debates leading into Potsdam and August 1945.',
    ],
    outcome:
      'Allied capture of Okinawa on 22 June 1945 after 82 days of combat.',
    significance:
      'Costliest Pacific island campaign and a grim watershed immediately preceding the end of WWII.',
    equipmentIds: ['yamato', 'uss-enterprise', 'uss-missouri', 'm4-sherman', 'spitfire'],
    relatedFigureIds: ['emperor-hirohito'],
    timelineEventIds: ['tl-1945-okinawa'],
    sources: [
      { institution: 'US National Archives', title: 'Okinawa: Tenth Army & Naval War Diaries', detail: 'Operational and Okinawan civilian memorial records.' },
    ],
  },

  // ================= NAVAL & ATLANTIC THEATRE (3) =================
  {
    id: 'battle-of-the-atlantic',
    name: 'Battle of the Atlantic',
    theatreGroup: 'Naval & Atlantic',
    theatre: 'Atlantic & Maritime',
    dates: '3 September 1939 – 8 May 1945',
    yearStart: 1939,
    yearEnd: 1945,
    location: 'North & South Atlantic, Arctic Convoys, Caribbean',
    mapCoordinates: { x: 405, y: 108 },
    mapFocusBox: { x: 320, y: 70, w: 180, h: 80 },
    plateId: 'pacific-fleet',
    background:
      'An island nation dependent on imported food, aviation fuel, raw ore, and factory machinery, Britain faced immediate strategic strangulation if merchant convoys could not cross the Atlantic safely.',
    causesAndContext:
      'German Admiral Karl Dönitz deployed Type VII U-boats in coordinated surface night "wolfpacks" alongside Focke-Wulf Condor patrol planes and surface raiders.',
    participatingNations: {
      sideA: { label: 'Allied Navies & Merchant Fleets', forces: 'Royal Navy, Royal Canadian Navy (400+ escorts), US Navy, Merchant Mariners (UK, Norway, Netherlands, Poland, Greece, India)' },
      sideB: { label: 'Kriegsmarine & Luftwaffe', forces: 'German U-boat Arm (~1,150 submarines built) & maritime patrol aircraft' },
    },
    commanders: {
      sideA: ['Percy Noble', 'Max Horton', 'Leonard Murray (RCN)', 'Ernest King'],
      sideB: ['Karl Dönitz', 'Erich Raeder'],
    },
    overview: [
      'During early "Happy Times" (1940–1942), U-boats sank millions of tons of shipping across the unpatrolled mid-Atlantic "air gap" and off the US East Coast in 1942.',
      'Allied defeat seemed plausible until May 1943 ("Black May"), when Allied scientists, cryptanalysts, and shipbuilders converged: Bletchley Park cracked 4-rotor Shark Enigma ciphers, centimetric 10 cm radar spotted periscopes through fog, Leigh Lights illuminated surfacing boats at night, and Escort Carriers closed the air gap.',
      'Forty-one U-boats were destroyed in May 1943 alone, breaking wolfpack supremacy permanently.',
    ],
    keyDevelopments: [
      'Longest continuous military campaign of World War II—lasting all 2,075 days of the European war.',
      'Capture of Enigma documents and wheels from U-110 (May 1941) and U-559 (Oct 1942) proved priceless.',
    ],
    outcome:
      'Complete Allied maritime control enabling massive buildup of troops and supplies for Normandy and Arctic convoys to Murmansk.',
    significance:
      'Winston Churchill judged it the single indispensable campaign upon which all European Allied victories depended.',
    equipmentIds: ['type-vii-uboat', 'uss-fletcher', 'hms-belfast', 'avro-lancaster'],
    relatedFigureIds: ['winston-churchill', 'franklin-roosevelt'],
    timelineEventIds: ['tl-1943-atlantic'],
    sources: [
      { institution: 'Imperial War Museums', title: 'Western Approaches & Atlantic Convoy Archive', detail: 'Convoy operational plots & merchant sailor testimonies.' },
    ],
  },
  {
    id: 'hunt-for-the-bismarck',
    name: 'Hunt for the Bismarck',
    theatreGroup: 'Naval & Atlantic',
    theatre: 'Atlantic & Maritime',
    dates: '21 – 27 May 1941',
    yearStart: 1941,
    yearEnd: 1941,
    location: 'Norwegian Sea, Denmark Strait & North Atlantic',
    mapCoordinates: { x: 418, y: 72 },
    mapFocusBox: { x: 390, y: 55, w: 95, h: 65 },
    plateId: 'pacific-fleet',
    background:
      'In May 1941, Germany deployed its newest 50,000-tonne battleship Bismarck alongside heavy cruiser Prinz Eugen under Operation Rheinübung to raid North Atlantic Allied convoys.',
    causesAndContext:
      'Spotted leaving Norway by Swedish cruiser Gotland and British reconnaissance Spitfires, the German squadron raced through icy northern waters toward open ocean.',
    participatingNations: {
      sideA: { label: 'Royal Navy & Commonwealth', forces: 'Home Fleet & Force H (HMS Hood, Prince of Wales, King George V, Rodney, Ark Royal, Norfolk, Suffolk, Polish destroyer ORP Piorun)' },
      sideB: { label: 'Kriegsmarine', forces: 'Battleship Bismarck & Heavy Cruiser Prinz Eugen' },
    },
    commanders: {
      sideA: ['Admiral John Tovey', 'Vice-Admiral Lancelot Holland (KIA)', 'James Somerville'],
      sideB: ['Admiral Günther Lütjens (KIA)', 'Ernst Lindemann (KIA)'],
    },
    overview: [
      'At dawn on 24 May 1941 in the Denmark Strait, Bismarck and Prinz Eugen engaged HMS Hood and the newly commissioned HMS Prince of Wales. Within minutes, a 38 cm shell penetrated Hood’s aft magazine, destroying Britain’s iconic battlecruiser with only 3 survivors out of 1,418 crew.',
      'Bleeding oil from a hit by Prince of Wales, Bismarck broke radar contact briefly before coastal patrol aircraft relocated her steaming toward Brest.',
      'Late on 26 May, obsolete Fairey Swordfish biplanes flying through fierce gales off HMS Ark Royal jammed Bismarck’s rudders with a single torpedo—allowing King George V and Rodney to batter the immobile battleship until she sank on 27 May.',
    ],
    keyDevelopments: [
      'Demonstrated how carrier aircraft could decide the fate of even the world’s mightiest dreadnoughts.',
      'Polish destroyer ORP Piorun famously shadowed and traded shells with Bismarck overnight.',
    ],
    outcome:
      'Sinking of Bismarck (~2,100 lost); her sister ship Tirpitz remained mostly confined to Norwegian fjords thereafter.',
    significance:
      'Ended German attempts to break heavy battleships out onto Atlantic convoy highways.',
    equipmentIds: ['bismarck', 'hms-hood', 'tirpitz', 'spitfire'],
    relatedFigureIds: ['winston-churchill'],
    timelineEventIds: ['tl-1941-bismarck'],
    sources: [
      { institution: 'The National Archives (UK)', title: 'Admiralty Sinking of Bismarck Report', detail: 'ADM 199/1188 battle dispatches & track charts.' },
    ],
  },
  {
    id: 'battle-of-the-river-plate',
    name: 'Battle of the River Plate',
    theatreGroup: 'Naval & Atlantic',
    theatre: 'Atlantic & Maritime',
    dates: '13 – 17 December 1939',
    yearStart: 1939,
    yearEnd: 1939,
    location: 'South Atlantic off Uruguay & Argentina (Río de la Plata)',
    mapCoordinates: { x: 344, y: 347 },
    mapFocusBox: { x: 315, y: 325, w: 60, h: 45 },
    plateId: 'pacific-fleet',
    background:
      'Dispatched into the South Atlantic before war began in September 1939, Germany’s diesel-powered "pocket battleship" Admiral Graf Spee sank nine Allied merchant ships without taking civilian or merchant-crew lives.',
    causesAndContext:
      'British and French hunting groups scoured millions of square miles until Commodore Henry Harwood correctly deduced Captain Hans Langsdorff would raid grain and meat traffic exiting the River Plate.',
    participatingNations: {
      sideA: { label: 'Royal Navy & New Zealand Division', forces: 'Heavy Cruiser HMS Exeter & Light Cruisers HMS Ajax & HMNZS Achilles' },
      sideB: { label: 'Kriegsmarine', forces: 'Panzerschiff Admiral Graf Spee (six 28 cm guns)' },
    },
    commanders: {
      sideA: ['Commodore Henry Harwood', 'Captain F.S. Bell', 'Captain W.E. Parry'],
      sideB: ['Kapitän zur See Hans Langsdorff'],
    },
    overview: [
      'Sighting smoke at 06:14 on 13 December, Harwood split his three lighter, faster cruisers to divide Admiral Graf Spee’s 28 cm turrets.',
      'Graf Spee battered HMS Exeter heavily—forcing her withdrawal—yet suffered critical hits to her fuel purification systems and galley infrastructure, prompting Captain Langsdorff to seek 72 hours of repairs in neutral Montevideo, Uruguay.',
      'Misled by British radio deception claiming overwhelming battleships awaited offshore, Langsdorff discharged his crew and scuttled Admiral Graf Spee outside Montevideo harbour on 17 December 1939.',
    ],
    keyDevelopments: [
      'First major surface naval engagement of World War II.',
      'Showcased Commonwealth maritime teamwork (HMNZS Achilles manned heavily by New Zealand sailors) and early wartime diplomatic intrigue in neutral South America.',
    ],
    outcome:
      'Loss of Admiral Graf Spee; crucial early morale uplift for the Allies during the "Phoney War."',
    significance:
      'Signaled that high-speed commerce raiders remained vulnerable to coordinated cruiser hunting groups.',
    equipmentIds: ['hms-belfast', 'bismarck'],
    relatedFigureIds: ['winston-churchill'],
    timelineEventIds: ['tl-1939-river-plate'],
    sources: [
      { institution: 'Imperial War Museums', title: 'River Plate Oral Histories & Logbooks', detail: 'HMS Exeter, Ajax, and Achilles battle narratives.' },
    ],
  },
];
