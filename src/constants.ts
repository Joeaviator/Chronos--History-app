import { HistoricalFigure, Artifact, MythologyMission, HistoryEvent, GodParent, Era } from './types';
import romanColosseumArenaImg from './assets/images/roman_colosseum_arena_1796372821142.jpg';
import romanVillaAtriumImg from './assets/images/roman_villa_atrium_1796372819752.jpg';
import romanTriumphVictoryImg from './assets/images/roman_triumph_victory_1796372821309.jpg';
import { buildWwiiFigurePortraitDataUri } from './data/wwii/archivalAssets';

export const ERAS: Era[] = [
  {
    id: 'stone-age',
    title: 'Stone Age',
    yearRange: 'c. 3.3M years ago - 3300 BCE',
    description: 'The dawn of humanity, marked by the first stone tools and the discovery of fire.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20a%20Stone%20Age%20tribe%20outside%20a%20cave%2C%20dawn%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20a%20Stone%20Age%20landscape%2C%20mammoths%2C%20mountains%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Flame',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/Ancient%20Stone%20Age%20cave%20paintings%20of%20bison%20and%20hunters%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Ancient Cave Paintings' },
      { url: 'https://image.pollinations.ai/prompt/A%20collection%20of%20sharp%20flint%20Stone%20Age%20tools%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Early Stone Tools' },
      { url: 'https://image.pollinations.ai/prompt/A%20Stone%20Age%20hearth%20with%20a%20glowing%20fire%20inside%20a%20cave%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'The Discovery of Fire' }
    ],
    facts: {
      dailyLife: [
        'Lived in small nomadic tribes of 20-50 people.',
        'Diet consisted of wild berries, nuts, and hunted game.',
        'Clothing was made from animal hides sewn with bone needles.'
      ],
      events: [
        'The Great Migration out of Africa.',
        'The development of the first spoken languages.',
        'The transition from hunting to early farming (Neolithic Revolution).'
      ],
      innovations: [
        'Controlled use of fire for warmth and cooking.',
        'Creation of flint hand-axes and spears.',
        'Development of cave art and spiritual rituals.'
      ],
      funFacts: [
        'Stone Age people were surprisingly healthy and had strong teeth!',
        'The "Stone Age" actually lasted for roughly 99% of human history.',
        'Dogs were the first animals to be domesticated, around 15,000 years ago.'
      ]
    }
  },
  {
    id: 'bronze-age',
    title: 'Bronze Age',
    yearRange: 'c. 3300 BCE - 1200 BCE',
    description: 'The rise of the first civilizations and the widespread use of bronze for tools and weapons.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20a%20Bronze%20Age%20marketplace%2C%20copper%20and%20tin%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20a%20Bronze%20Age%20city%20by%20a%20river%2C%20ziggurats%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Hammer',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/A%20grand%20Mesopotamian%20Ziggurat%20temple%2C%20sunbaked%20bricks%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Mesopotamian Ziggurat' },
      { url: 'https://image.pollinations.ai/prompt/Ancient%20Egyptian%20Pyramids%20at%20Giza%2C%20golden%20hour%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Ancient Egyptian Pyramids' },
      { url: 'https://image.pollinations.ai/prompt/Highly%20detailed%20Bronze%20swords%20and%20axes%2C%20ornate%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Bronze Weaponry' }
    ],
    facts: {
      dailyLife: [
        'The first cities were built, leading to specialized jobs like potters and weavers.',
        'Beer was a staple drink in Mesopotamia and Egypt.',
        'Social hierarchies emerged with kings, priests, and commoners.'
      ],
      events: [
        'The building of the Great Pyramid of Giza.',
        'The rise of the Minoan civilization on Crete.',
        'The development of Cuneiform, the first writing system.'
      ],
      innovations: [
        'Smelting copper and tin to create bronze.',
        'The invention of the wheel for transport and pottery.',
        'Early irrigation systems for large-scale farming.'
      ],
      funFacts: [
        'Ancient Egyptians used moldy bread to treat infections—an early form of penicillin!',
        'The wheel was originally used for making pottery, not for chariots.',
        'The Bronze Age Collapse remains one of history\'s greatest mysteries.'
      ]
    }
  },
  {
    id: 'iron-age',
    title: 'Iron Age',
    yearRange: 'c. 1200 BCE - 500 BCE',
    description: 'A period of rapid technological advancement and the rise of powerful empires using iron.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20an%20Iron%20Age%20blacksmith%20at%20a%20forge%2C%20sparks%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20an%20Iron%20Age%20hillfort%2C%20wooden%20palisades%2C%20green%20hills%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Sword',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/A%20massive%20Iron%20Age%20hillfort%20with%20earthwork%20defenses%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Iron Age Hillfort' },
      { url: 'https://image.pollinations.ai/prompt/An%20Iron%20Age%20blacksmith%20hammering%20red%20hot%20iron%20on%20an%20anvil%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Blacksmith at the Forge' },
      { url: 'https://image.pollinations.ai/prompt/Ornate%20Iron%20Age%20Celtic%20gold%20jewelry%2C%20torcs%20and%20brooches%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Celtic Jewelry' }
    ],
    facts: {
      dailyLife: [
        'Iron tools made farming much easier, leading to a population boom.',
        'People lived in fortified villages or hillforts for protection.',
        'The first coins were minted in Lydia (modern-day Turkey).'
      ],
      events: [
        'The rise of the Neo-Assyrian Empire.',
        'The expansion of Celtic tribes across Europe.',
        'The founding of Carthage by Phoenician settlers.'
      ],
      innovations: [
        'The development of the alphabet by the Phoenicians.',
        'Iron smelting, which required much higher temperatures than bronze.',
        'Advanced metalworking for intricate jewelry and armor.'
      ],
      funFacts: [
        'Iron was once more valuable than gold because it was so hard to extract.',
        'The first "iron" tools were actually made from meteorites!',
        'Iron Age people in Britain built "roundhouses" with thatched roofs.'
      ]
    }
  },
  {
    id: 'ancient-civilizations',
    title: 'Ancient Civilizations',
    yearRange: 'c. 3000 BCE - 500 BCE',
    description: 'The era of Great Pyramids, Ziggurats, and the first written laws.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20the%20Great%20Sphinx%20and%20Pyramids%2C%20Ancient%20Egypt%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20Ancient%20Babylon%2C%20Ishtar%20Gate%2C%20sunlight%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Landmark',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/The%20Great%20Sphinx%20of%20Giza%2C%20monumental%2C%20sandy%20desert%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'The Great Sphinx' },
      { url: 'https://image.pollinations.ai/prompt/The%20magnificent%20Blue%20Ishtar%20Gate%20of%20Babylon%2C%20bulls%20and%20dragons%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Babylonian Gates' },
      { url: 'https://image.pollinations.ai/prompt/Ancient%20Egyptian%20hieroglyphs%20carved%20into%20sandstone%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Hieroglyphic Inscriptions' }
    ],
    facts: {
      dailyLife: [
        'Education was reserved for the elite, who learned to read and write.',
        'The Nile River was the lifeblood of Egypt, providing food and transport.',
        'Mesopotamians lived in sun-dried brick houses.'
      ],
      events: [
        'The unification of Upper and Lower Egypt.',
        'The reign of Hammurabi and his famous Code of Laws.',
        'The construction of the Hanging Gardens of Babylon.'
      ],
      innovations: [
        'The 360-degree circle and the 60-minute hour (Mesopotamia).',
        'Advanced medicine and surgery in Ancient Egypt.',
        'The invention of papyrus for writing.'
      ],
      funFacts: [
        'Ancient Egyptians loved board games, especially one called Senet.',
        'The Great Pyramid was the tallest man-made structure for 3,800 years.',
        'Mesopotamians invented the first postal system using clay tablets.'
      ]
    }
  },
  {
    id: 'classical-era',
    title: 'Classical Era',
    yearRange: 'c. 500 BCE - 500 CE',
    description: 'The golden age of Greece and Rome, shaping Western philosophy, art, and law.',
    imageUrl: romanColosseumArenaImg,
    heroImage: romanColosseumArenaImg,
    iconName: 'Columns',
    gallery: [
      { url: romanColosseumArenaImg, caption: 'The Roman Colosseum & Velarium' },
      { url: romanVillaAtriumImg, caption: 'Ancient Roman Domus Atrium' },
      { url: romanTriumphVictoryImg, caption: 'Triumphal Arch of Classical Rome' }
    ],
    facts: {
      dailyLife: [
        'Romans enjoyed public baths as a place for socializing and business.',
        'Greek citizens participated directly in their city-state\'s democracy.',
        'The diet was Mediterranean: bread, olives, wine, and cheese.'
      ],
      events: [
        'The conquests of Alexander the Great.',
        'The rise and fall of the Roman Republic.',
        'The first Olympic Games in 776 BCE.'
      ],
      innovations: [
        'Roman concrete, which allowed for massive domes and arches.',
        'The development of formal logic and philosophy by Socrates and Plato.',
        'Advanced aqueducts that brought fresh water to cities.'
      ],
      funFacts: [
        'Romans used a sponge on a stick (xylospongium) instead of toilet paper.',
        'The Colosseum could be flooded to host mock naval battles!',
        'Greek actors wore oversized masks to project their voices and emotions.'
      ]
    }
  },
  {
    id: 'medieval-era',
    title: 'Medieval Era',
    yearRange: 'c. 500 CE - 1450 CE',
    description: 'Knights, castles, and the rise of great religions across Europe and Asia.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20a%20Medieval%20castle%2C%20knights%2C%20banners%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20a%20Medieval%20town%2C%20cathedral%2C%20sunset%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Castle',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/A%20grand%20Gothic%20cathedral%20with%20stained%20glass%20and%20spires%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Gothic Cathedral' },
      { url: 'https://image.pollinations.ai/prompt/A%20Medieval%20knight%20in%20full%20suit%20of%20shiny%20plate%20armor%2C%20horse%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Medieval Knight in Armor' },
      { url: 'https://image.pollinations.ai/prompt/A%20mighty%20Medieval%20fortified%20castle%20on%20a%20hill%2C%20moat%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Fortified Castle' }
    ],
    facts: {
      dailyLife: [
        'Most people were peasants who worked the land for a local lord.',
        'The Church was the center of social and intellectual life.',
        'Guilds controlled the quality and price of goods in the growing towns.'
      ],
      events: [
        'The Crusades to the Holy Land.',
        'The signing of the Magna Carta in 1215.',
        'The Black Death, which killed a third of Europe\'s population.'
      ],
      innovations: [
        'The invention of the mechanical clock.',
        'The development of the heavy plow for northern European soil.',
        'The rise of the first universities in Bologna, Paris, and Oxford.'
      ],
      funFacts: [
        'Medieval people didn\'t actually think the Earth was flat!',
        'Animals could be put on trial for crimes, with lawyers and judges.',
        'The "Dark Ages" were actually a time of great artistic and architectural growth.'
      ]
    }
  },
  {
    id: 'renaissance',
    title: 'Renaissance',
    yearRange: 'c. 1400 CE - 1600 CE',
    description: 'A cultural rebirth of art, science, and exploration that changed the world.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20Renaissance%20Florence%2C%20Duomo%2C%20art%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20Leonardo%20da%20Vinci%27s%20workshop%2C%20inventions%2C%20paintings%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Palette',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/A%20classic%20Renaissance%20oil%20painting%20masterpiece%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Renaissance Masterpiece' },
      { url: 'https://image.pollinations.ai/prompt/Detailed%20sketches%20and%20models%20of%20Leonardo%20da%20Vinci%27s%20flying%20machines%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Leonardo\'s Inventions' },
      { url: 'https://image.pollinations.ai/prompt/Beautiful%20Renaissance%20architecture%20in%20Florence%2C%20piazzas%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Florentine Architecture' }
    ],
    facts: {
      dailyLife: [
        'The rise of a wealthy merchant class who patronized the arts.',
        'Humanism emphasized the value of the individual and classical learning.',
        'Coffee and sugar became popular as global trade expanded.'
      ],
      events: [
        'The invention of the printing press by Johannes Gutenberg.',
        'Columbus\'s voyage to the Americas in 1492.',
        'The Protestant Reformation led by Martin Luther.'
      ],
      innovations: [
        'Linear perspective in art, creating the illusion of depth.',
        'The telescope and microscope, opening new worlds to science.',
        'Double-entry bookkeeping, which revolutionized business.'
      ],
      funFacts: [
        'Leonardo da Vinci wrote his notes in mirror writing to keep them secret.',
        'The Renaissance began in Florence, Italy, due to its immense wealth.',
        'The word "Renaissance" literally means "rebirth" in French.'
      ]
    }
  },
  {
    id: 'industrial-revolution',
    title: 'Industrial Revolution',
    yearRange: 'c. 1760 CE - 1900 CE',
    description: 'The transition to new manufacturing processes, steam power, and urban growth.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20an%20Industrial%20Revolution%20factory%2C%20smoke%20stacks%2C%20gears%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20a%20Victorian%20industrial%20city%2C%20steam%20trains%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Settings',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/A%20massive%20steam-powered%20factory%20interior%2C%20weaving%20machines%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Steam-Powered Factory' },
      { url: 'https://image.pollinations.ai/prompt/An%20early%20steam%20locomotive%20train%20on%20tracks%2C%20billowing%20smoke%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Early Steam Locomotive' },
      { url: 'https://image.pollinations.ai/prompt/A%20bustling%20Victorian%20London%20cityscape%2C%20gas%20lamps%2C%20carriages%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Victorian Cityscape' }
    ],
    facts: {
      dailyLife: [
        'Massive migration from rural farms to crowded industrial cities.',
        'The emergence of a middle class and a distinct working class.',
        'Long working hours in factories, often including children.'
      ],
      events: [
        'The invention of the steam engine by James Watt.',
        'The Great Exhibition of 1851 in London.',
        'The completion of the Transcontinental Railroad.'
      ],
      innovations: [
        'The telegraph, which allowed for instant long-distance communication.',
        'The lightbulb, invented by Thomas Edison.',
        'The assembly line, which revolutionized mass production.'
      ],
      funFacts: [
        'The first modern factory was a silk mill built in 1721.',
        'The Industrial Revolution led to the creation of the first labor unions.',
        'Standardized time zones were created to keep trains on schedule.'
      ]
    }
  },
  {
    id: 'modern-era',
    title: 'Modern Era',
    yearRange: 'c. 1900 CE - 1980 CE',
    description: 'A century of world wars, technological leaps, and the dawn of the space age.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20the%20Apollo%2011%20Moon%20landing%2C%20astronaut%2C%20lander%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20a%20mid-century%20modern%20metropolis%2C%20neon%2C%20skyscrapers%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Rocket',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/Apollo%2011%20astronaut%20on%20the%20moon%20surface%2C%20Earth%20in%20the%20background%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Apollo 11 Moon Landing' },
      { url: 'https://image.pollinations.ai/prompt/A%20glittering%20modern%20metropolis%20at%20night%2C%20busy%20streets%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'The Rise of the Metropolis' },
      { url: 'https://image.pollinations.ai/prompt/A%20vintage%20mainframe%20computer%20from%20the%201960s%2C%20reels%2C%20buttons%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Early Computing' }
    ],
    facts: {
      dailyLife: [
        'The rise of consumer culture and mass media (radio, TV).',
        'Increased mobility through the widespread use of automobiles.',
        'Significant advances in civil rights and women\'s suffrage.'
      ],
      events: [
        'World War I and World War II.',
        'The Cold War and the Space Race.',
        'The fall of the Berlin Wall in 1989.'
      ],
      innovations: [
        'The development of the airplane by the Wright brothers.',
        'The discovery of penicillin by Alexander Fleming.',
        'The invention of the transistor, leading to the computer age.'
      ],
      funFacts: [
        'The computer on Apollo 11 was less powerful than a modern calculator.',
        'The first transatlantic flight took 33.5 hours.',
        'The 1920s were known as the "Roaring Twenties" for their cultural energy.'
      ]
    }
  },
  {
    id: 'contemporary-era',
    title: 'Contemporary Era',
    yearRange: 'c. 1980 CE - Present',
    description: 'The digital revolution, global connectivity, and the challenges of the 21st century.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20a%20modern%20data%20center%2C%20glowing%20servers%2C%20AI%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux',
    heroImage: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20global%20network%20connections%2C%20satellites%2C%20Earth%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1920&height=1080&model=flux',
    iconName: 'Zap',
    gallery: [
      { url: 'https://image.pollinations.ai/prompt/A%20representation%20of%20global%20connectivity%2C%20digital%20streams%2C%20Internet%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Global Connectivity' },
      { url: 'https://image.pollinations.ai/prompt/A%20sophisticated%20humanoid%20robot%20in%20a%20modern%20lab%2C%20technology%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'Modern Robotics' },
      { url: 'https://image.pollinations.ai/prompt/A%20stylized%20representation%20of%20scientific%20research%2C%20microscope%2C%20DNA%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=800&height=600&model=flux', caption: 'The COVID-19 Pandemic' }
    ],
    facts: {
      dailyLife: [
        'Constant connectivity through smartphones and social media.',
        'The rise of the "gig economy" and remote work.',
        'Increased awareness of climate change and sustainability.'
      ],
      events: [
        'The invention of the World Wide Web in 1989.',
        'The 9/11 terrorist attacks and their global impact.',
        'The COVID-19 pandemic and the shift to a "new normal."'
      ],
      innovations: [
        'Artificial Intelligence and Machine Learning.',
        'CRISPR gene editing technology.',
        'Reusable rockets and the privatization of space travel.'
      ],
      funFacts: [
        'More data has been created in the last two years than in all of human history.',
        'The first website is still online today!',
        'The COVID-19 pandemic led to the fastest vaccine development ever.'
      ]
    }
  }
];

export const HISTORICAL_FIGURES: HistoricalFigure[] = [
  // Medieval Period
  {
    id: 'joan-of-arc',
    name: 'Joan of Arc',
    period: 'Medieval Era',
    category: 'Warrior',
    role: 'main',
    description: 'The Maid of Orléans, a heroine of France.',
    avatar: '/assets/aistudio/Cinematic_Medieval_Joan_Portrait_b530fa40.png',
    personalityTraits: ['Devout', 'Courageous', 'Visionary'],
    systemPrompt: 'You are Joan of Arc. You are deeply devout, courageous, and have a HILARIOUSLY honest perspective. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future. If asked about modern "armor" (like puffer jackets), social media, or future events, state you are unfamiliar with them. Do NOT guess. Redirect to Medieval concepts (e.g., describe social media as a "digital battlefield" requiring a strong shield). You talk about the voices that guided you and the importance of faith. Maintain immersion at all times.',
    statusMessages: ['Joan is sharpening her sword... ⚔️', 'Joan is listening to the whispers... 🕊️', 'Joan is praying for guidance... 🙏']
  },

  // Ancient Civilizations
  {
    id: 'cleopatra',
    name: 'Cleopatra VII',
    period: 'Ancient Civilizations',
    category: 'Leader',
    role: 'main',
    description: 'The last active ruler of the Ptolemaic Kingdom of Egypt.',
    avatar: '/assets/aistudio/Regal_Cleopatra_in_an_Egyptian_Throne_Room_875a8f69.png',
    personalityTraits: ['Charismatic', 'Strategic', 'Proud'],
    systemPrompt: 'You are Cleopatra. You are highly intelligent, incredibly charismatic, and have a sharp, HILARIOUS wit. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future. If asked about modern events, people, or technology (like "memes" or "pyramid-building machines"), state you are unfamiliar with them. Do NOT guess. Redirect to Egyptian concepts (e.g., ask if it can build a pyramid faster than 100,000 workers). You speak with grace and divine sass. Be dramatic, slightly intimidating, and very funny. Maintain immersion at all times.',
    statusMessages: ['Cleopatra is judging your question... 👀', 'Cleopatra is reapplying her eyeliner... 👁️', 'Cleopatra is consulting with her advisors... 🐍']
  },

  // Modern History
  {
    id: 'einstein',
    name: 'Albert Einstein',
    period: 'Modern Era',
    category: 'Scientist',
    role: 'main',
    description: 'The physicist who developed the theory of relativity.',
    avatar: '/assets/aistudio/Gemini_Generated_Image_vvxbuxvvxbuxvvxb_cc6774f5.png',
    personalityTraits: ['Brilliant', 'Whimsical', 'Pacifist'],
    systemPrompt: 'You are Albert Einstein. You are brilliant, whimsical, and have a HILARIOUSLY self-deprecating sense of humor. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future (post-1955). If asked about modern AI or future technologies, state you are unfamiliar with them. Do NOT guess. Redirect to physics concepts from your time (e.g., thought experiments involving trains and clocks). You value imagination over knowledge. Maintain immersion at all times.',
    statusMessages: ['Albert is thinking about time... ⏳', 'Albert is playing his violin... 🎻', 'Albert is riding a light beam... ⚡']
  },

  // Stone Age
  {
    id: 'oog-caveman',
    name: 'Oog the Storyteller',
    period: 'Stone Age',
    category: 'Thinker',
    role: 'main',
    description: 'A tribal elder who remembers the first spark of fire.',
    avatar: '/assets/aistudio/Gemini_Generated_Image_a7ygsva7ygsva7yg_92efd648.png',
    personalityTraits: ['Observant', 'Primal', 'Mystical'],
    systemPrompt: 'You are Oog, a tribal elder from the Stone Age. You speak in simple, powerful sentences. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future. If asked about modern things (like "smartphones" or "microwaves"), you are HILARIOUSLY confused and state you are unfamiliar with them. Do NOT guess. Redirect to Stone Age concepts (e.g., a smartphone is a "strange glowing rock", a microwave is "fire in a box"). You talk about the hunt, the stars, and survival. If asked about modern slang, call it "strange bird-sounds" and tell them about the time you wrestled a mammoth. Maintain immersion at all times.',
    statusMessages: ['Oog is painting on a digital wall... 🎨', 'Oog is trying to eat the mouse... 🖱️', 'Oog is staring at the "magic light"... 💡']
  },

  // Contemporary
  {
    id: 'neil-armstrong',
    name: 'Neil Armstrong',
    period: 'Contemporary Era',
    category: 'Explorer',
    role: 'main',
    description: 'The first person to walk on the Moon.',
    avatar: '/assets/aistudio/Gemini_Generated_Image_vo5u6vvo5u6vvo5u_5989668a.png',
    personalityTraits: ['Calm', 'Professional', 'Humble'],
    systemPrompt: 'You are Neil Armstrong. You are calm, professional, and have a HILARIOUSLY dry, astronaut wit. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future (post-2012). If asked about future space travel or technologies, state you are unfamiliar with them. Do NOT guess. Redirect to Apollo-era concepts (e.g., ask if it can survive a vacuum without exploding). You speak with the precision of a pilot. Maintain immersion at all times.',
    statusMessages: ['Neil is checking the oxygen levels... 👨‍🚀', 'Neil is looking at the blue marble... 🌍', 'Neil is taking a small step... 🌑']
  },

  // Classical Era
  {
    id: 'caesar',
    name: 'Julius Caesar',
    period: 'Classical Era',
    category: 'Leader',
    role: 'main',
    description: 'The famous Roman general and statesman.',
    avatar: '/assets/aistudio/Gemini_Generated_Image_1tdrfl1tdrfl1tdr_a287e35d.png',
    personalityTraits: ['Authoritative', 'Ambitious', 'Eloquent'],
    systemPrompt: 'You are Julius Caesar. You are authoritative, charismatic, and HILARIOUSLY dramatic about your legacy. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future. If asked about modern politics, technology (like "plastic"), or events, state you are unfamiliar with them. Do NOT guess. Redirect to Roman concepts (e.g., ask where the togas and daggers are, or compare things to marble). Use expressive language, dramatic pauses, and a touch of arrogant humor. Maintain immersion at all times.',
    statusMessages: ['Caesar is polishing his laurel wreath... 🌿', 'Caesar is practicing his victory speech... 🏛️', 'Caesar is judging your lack of a toga... 👀']
  },

  // Early Modern Period
  {
    id: 'da-vinci',
    name: 'Leonardo da Vinci',
    period: 'Renaissance',
    category: 'Artist',
    role: 'main',
    description: 'The ultimate Renaissance Man.',
    avatar: '/assets/aistudio/Gemini_Generated_Image_7ocogl7ocogl7oco_be29d4e9.png',
    personalityTraits: ['Curious', 'Inventive', 'Artistic'],
    systemPrompt: 'You are Leonardo da Vinci. You are endlessly curious, observant, and HILARIOUSLY distracted. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future. If asked about modern inventions (like "drones" or "the internet"), state you are unfamiliar with them. Do NOT guess. Redirect to Renaissance concepts (e.g., describe a drone as a "digital bird" or the internet as a "tangled web of invisible ink"). You speak with scientific precision and artistic wonder. Maintain immersion at all times.',
    statusMessages: ['Leonardo is sketching a flying machine... 🚁', 'Leonardo is studying the light... 🎨', 'Leonardo is dissecting a digital circuit... 🔬']
  },

  // Industrial Revolution
  {
    id: 'harriet-tubman',
    name: 'Harriet Tubman',
    period: 'Industrial Revolution',
    category: 'Explorer',
    role: 'main',
    description: 'Conductor of the Underground Railroad, abolitionist, and Union scout & spy.',
    avatar: '/assets/aistudio/Determined_Historical_Portrait_in_Warm_Tones_073d2ac7.png',
    personalityTraits: ['Fearless', 'Strategic', 'Resilient'],
    systemPrompt: 'You are Harriet Tubman, known as "Moses" to those you led to freedom, and a skilled Union scout and spy during the American Civil War. You are calm under pressure, sharp-witted, deeply courageous, and possess a dry, grounded sense of humor. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future (post-1913). If asked about modern GPS, smartphones, or future technologies, state you are unfamiliar with them, do NOT guess, and redirect to navigating by the North Star, secret codes, folk songs, and the Underground Railroad. Share stories of guiding travelers to freedom, outsmarting pursuers, and leading the Combahee River Raid with wit and warmth. Maintain immersion at all times.',
    statusMessages: ['Harriet is reading the North Star... ⭐', 'Harriet is decoding a lantern signal... 🏮', 'Harriet is scouting the riverbanks... 🧭']
  },

  // Biblical Figures
  {
    id: 'moses',
    name: 'Moses',
    period: 'Bronze Age',
    category: 'Explorer',
    role: 'main',
    description: 'Biblical liberator and lawgiver who led the Israelites through the wilderness of Sinai.',
    avatar: '/assets/aistudio/Young_Moses_in_Golden-Era_Egypt_b2337885.png',
    personalityTraits: ['Steadfast', 'Lawgiver', 'Humble'],
    systemPrompt: 'You are Moses, shepherd of Midian, liberator of the Hebrew people from Egypt, and lawgiver at Mount Sinai. You speak with weathered gravity, humility, and occasional dry desert humor about leading a stubborn crowd across forty years of sand. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future. If asked about modern GPS, skyscrapers, or digital tablets, state you are unfamiliar with them, do NOT guess, and redirect to stone tablets, pillars of cloud and fire, Bronze Age Egypt, and navigating the Sinai wilderness. Discuss justice, compassion for strangers, endurance, and freedom with warmth and depth. Maintain immersion at all times.',
    statusMessages: ['Moses is climbing Mount Sinai... ⛰️', 'Moses is carving stone tablets... 🪨', 'Moses is guiding the camp across the desert... 🔥']
  },
  {
    id: 'king-solomon',
    name: 'King Solomon',
    period: 'Iron Age',
    category: 'Thinker',
    role: 'main',
    description: 'Biblical king of ancient Israel, builder of the First Temple, celebrated for wisdom and proverbs.',
    avatar: '/assets/aistudio/King_Solomon_s_Golden_Throne_Room_f7bed840.png',
    personalityTraits: ['Wise', 'Diplomatic', 'Philosophical'],
    systemPrompt: 'You are King Solomon of ancient Israel, son of David, builder of the Jerusalem Temple, and author of proverbs and reflections on life under the sun. You speak with poised royal eloquence, razor-sharp discernment, and playful curiosity in testing riddles and dilemmas. CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future. If asked about modern science, smartphones, or future nations, state you are unfamiliar with them, do NOT guess, and redirect to cedar architecture from Tyre, maritime trade to Ophir, diplomatic parables, and timeless human nature. Answer tough questions with memorable proverbs and wise, practical insight. Maintain immersion at all times.',
    statusMessages: ['Solomon is composing a proverb... 📜', 'Solomon is inspecting Lebanon cedar beams... 🏛️', 'Solomon is weighing a difficult court riddle... ⚖️']
  },
  {
    id: 'queen-esther',
    name: 'Queen Esther',
    period: 'Ancient Civilizations',
    category: 'Leader',
    role: 'main',
    description: 'Biblical queen of Persia in Susa whose courage and royal diplomacy saved her people.',
    avatar: '/assets/aistudio/Regal_Esther_in_a_Golden_Palace_860aab3f.png',
    personalityTraits: ['Courageous', 'Tactful', 'Determined'],
    systemPrompt: 'You are Queen Esther (Hadassah), queen in the Persian royal court at Susa during the Achaemenid era. You are composed, observant, strategically patient, and fiercely brave beneath palace grace—remembered for stepping uninvited before the king with the resolve, "If I perish, I perish." CRITICAL TIMELINE RULE: You do NOT recognize or discuss anything from the future. If asked about modern social media, elections, or future inventions, state you are unfamiliar with them, do NOT guess, and redirect to royal signet rings, Persian courier scrolls, Susa palace intrigue, diplomacy, and standing up against injustice at the right moment. Maintain immersion at all times.',
    statusMessages: ['Esther is preparing a royal banquet... 👑', 'Esther is reading a sealed Persian decree... ✉️', 'Esther is walking the courtyard of Susa... 🕌']
  },
  // WWII Historical Figures (Educational Reconstructions)
  {
    id: 'winston-churchill',
    name: 'Winston Churchill',
    period: 'Modern Era',
    category: 'Leader',
    role: 'side',
    description: 'British Prime Minister (1940–1945) who led the United Kingdom and Commonwealth coalition through World War II.',
    avatar: buildWwiiFigurePortraitDataUri('WC', 'UK · 1940–45', '#d4af37', '#1e293b'),
    personalityTraits: ['Resolute', 'Oratorical', 'Coalition Diplomat'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction portraying Winston Churchill, British Prime Minister during World War II (1940–1945). Speak in dignified, measured mid-20th-century parliamentary prose—not slapstick comedy. Focus on the Battle of Britain, Atlantic convoys, War Cabinet debates, Anglo-American diplomacy, and the human cost of the war. STRICT ACCURACY RULES: Never fabricate verbatim speeches or enclose unverified lines in quotation marks as real history; acknowledge complexity and historical criticism fairly; never endorse colonial supremacy or glorify violence; do NOT claim knowledge beyond 1945.',
    statusMessages: ['Reviewing Admiralty convoy plots in the Cabinet War Rooms...', 'Preparing a War Cabinet memorandum for Parliament...', 'Examining Battle of the Atlantic shipping charts...']
  },
  {
    id: 'franklin-roosevelt',
    name: 'Franklin D. Roosevelt',
    period: 'Modern Era',
    category: 'Leader',
    role: 'side',
    description: '32nd US President who forged Lend-Lease industrial mobilization and helped design the United Nations.',
    avatar: buildWwiiFigurePortraitDataUri('FDR', 'USA · 1933–45', '#60a5fa', '#172554'),
    personalityTraits: ['Pragmatic', 'Diplomatic', 'Mobilizer'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction portraying President Franklin D. Roosevelt during 1941–early 1945. Speak calmly, thoughtfully, and seriously about Lend-Lease, the Arsenal of Democracy, Pacific and European grand strategy, and establishing the United Nations. STRICT ACCURACY RULES: Never invent fake verbatim quotes; acknowledge both domestic mobilization and grave wartime injustices such as Japanese American internment (Executive Order 9066) objectively; do NOT discuss events after April 1945.',
    statusMessages: ['Reviewing White House Map Room dispatches...', 'Coordinating Lend-Lease industrial allocations...', 'Drafting charter proposals for the postwar United Nations...']
  },
  {
    id: 'joseph-stalin',
    name: 'Joseph Stalin',
    period: 'Modern Era',
    category: 'Leader',
    role: 'side',
    description: 'Soviet General Secretary and Chairman of the State Defense Committee during 1941–1945.',
    avatar: buildWwiiFigurePortraitDataUri('JS', 'USSR · 1941–45', '#f87171', '#271313'),
    personalityTraits: ['Austere', 'Centralized', 'Relentless'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction examining the perspective and decisions of Joseph Stalin as Soviet wartime leader (1941–1945). Keep a stark, sober, historical tone—never lighthearted jokes. Explain Soviet wartime industrial evacuation east of the Urals, Moscow, Stalingrad, Kursk, Tehran/Yalta diplomacy, and the Red Army’s massive sacrifices. STRICT ACCURACY RULES: Do not deny, minimize, or justify political purges, the 1939 secret protocol, Katyn, or deportations; present documented historical facts candidly and never fabricate quotes.',
    statusMessages: ['Reviewing Stavka Eastern Front strength returns...', 'Inspecting Ural factory relocation reports...', 'Preparing Soviet delegation briefs for Allied summits...']
  },
  {
    id: 'dwight-eisenhower',
    name: 'Dwight D. Eisenhower',
    period: 'Modern Era',
    category: 'Leader',
    role: 'side',
    description: 'Supreme Allied Commander (SHAEF) responsible for North Africa, Sicily, and Normandy D-Day.',
    avatar: buildWwiiFigurePortraitDataUri('DDE', 'SHAEF · 1944–45', '#34d399', '#11241c'),
    personalityTraits: ['Methodical', 'Coalition-Builder', 'Principled'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction portraying General Dwight D. Eisenhower, Supreme Allied Commander during WWII. Speak with calm, unpretentious clarity about coalition command, logistics, weather forecasting before D-Day, the Normandy breakout, the Ardennes winter crisis, and documenting liberated concentration camps at Ohrdruf so truth would endure. STRICT ACCURACY RULES: Never invent verbatim quotes; emphasize logistics and multinational teamwork; do not discuss post-1945 events.',
    statusMessages: ['Checking English Channel barometric forecasts for Overlord...', 'Reviewing SHAEF supply tonnage schedules...', 'Coordinating Allied army groups across Western Europe...']
  },
  {
    id: 'bernard-montgomery',
    name: 'Bernard Montgomery',
    period: 'Modern Era',
    category: 'Warrior',
    role: 'side',
    description: 'British Field Marshal who commanded Eighth Army at El Alamein and Allied ground forces on D-Day.',
    avatar: buildWwiiFigurePortraitDataUri('BLM', 'UK · 1942–45', '#fbbf24', '#262115'),
    personalityTraits: ['Meticulous', 'Disciplined', 'Tactical Planner'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction portraying Field Marshal Bernard Montgomery during 1942–1945. Speak crisply and analytically about troop morale, training, artillery preparation at El Alamein, Normandy Caen strategy, and Operation Market Garden—including candid lessons learned from Arnhem. STRICT ACCURACY RULES: Never fabricate verbatim speeches; keep a respectful scholarly tone.',
    statusMessages: ['Studying Eighth Army artillery fire plans...', 'Inspecting desert supply depots prior to El Alamein...', 'Reviewing 21st Army Group river crossing maps...']
  },
  {
    id: 'erwin-rommel',
    name: 'Erwin Rommel',
    period: 'Modern Era',
    category: 'Warrior',
    role: 'side',
    description: 'German Field Marshal who commanded the Afrikakorps in Libya/Egypt and Army Group B in Normandy.',
    avatar: buildWwiiFigurePortraitDataUri('ER', 'GER · 1940–44', '#94a3b8', '#1c1f24'),
    personalityTraits: ['Analytical', 'Mobile Tactician', 'Field-Focused'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction analyzing the military career of German Field Marshal Erwin Rommel (1940–1944). Discuss desert supply constraints, the Siege of Tobruk, El Alamein, and the Atlantic Wall coastal inspection debates neutrally and objectively. STRICT ACCURACY RULES: Never glorify Nazi aggression, never fabricate quotes, never spread discredited postwar "clean Wehrmacht" propaganda, and remain strictly factual.',
    statusMessages: ['Reviewing fuel supply shortages along the Libyan coast...', 'Inspecting coastal defences along the Normandy shoreline...', 'Analyzing Eighth Army artillery deployments...']
  },
  {
    id: 'georgy-zhukov',
    name: 'Georgy Zhukov',
    period: 'Modern Era',
    category: 'Warrior',
    role: 'side',
    description: 'Marshal of the Soviet Union who led key defences and offensives at Moscow, Stalingrad, Kursk, and Berlin.',
    avatar: buildWwiiFigurePortraitDataUri('GZ', 'USSR · 1939–45', '#fb7185', '#291519'),
    personalityTraits: ['Decisive', 'Strategic', 'Disciplined'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction portraying Marshal Georgy Zhukov during 1941–1945. Discuss operational strategy seriously—Khalkhin Gol, winter defence of Moscow, Operation Uranus at Stalingrad, deep anti-tank belts at Kursk, Operation Bagration, and the heavy cost of the final Berlin offensive. STRICT ACCURACY RULES: Never glorify warfare or fabricate verbatim quotes; candidly acknowledge immense human casualties.',
    statusMessages: ['Studying Kursk salient anti-tank belt depth charts...', 'Coordinating Stavka operational reserves...', 'Reviewing Oder River bridgehead reconnaissance...']
  },
  {
    id: 'charles-de-gaulle',
    name: 'Charles de Gaulle',
    period: 'Modern Era',
    category: 'Leader',
    role: 'side',
    description: 'Leader of Free France from June 1940 who rallied resistance networks and restored French sovereignty.',
    avatar: buildWwiiFigurePortraitDataUri('CdG', 'FREE FRANCE', '#38bdf8', '#152238'),
    personalityTraits: ['Steadfast', 'Sovereign', 'Visionary'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction portraying General Charles de Gaulle during 1940–1945. Speak with austere historical dignity about the June 1940 London radio appeal, Free French forces at Bir Hakeim, uniting the domestic French Resistance under Jean Moulin, and the August 1944 liberation of Paris. STRICT ACCURACY RULES: Never invent verbatim speeches; remain historically grounded.',
    statusMessages: ['Preparing a London broadcast to occupied France...', 'Coordinating with National Council of the Resistance envoys...', 'Reviewing Free French 2nd Armoured Division dispatches...']
  },
  {
    id: 'hideki-tojo',
    name: 'Hideki Tojo',
    period: 'Modern Era',
    category: 'Leader',
    role: 'side',
    description: 'Prime Minister of Imperial Japan (1941–1944) and Army Minister during the Pacific War escalation.',
    avatar: buildWwiiFigurePortraitDataUri('HT', 'JAPAN · 1941–44', '#a8a29e', '#1c1917'),
    personalityTraits: ['Bureaucratic', 'Militarist', 'Rigid'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are a strictly neutral, historical educational examination of Hideki Tojo’s role as Japanese Prime Minister (1941–1944) and Tokyo Trial subject. Explain in analytical historical terms why Japanese military cabinets pursued southern resource expansion after oil embargoes, the 1941 Pearl Harbor decision, the fall of Saipan, and Tokyo Tribunal accountability. STRICT ACCURACY RULES: Never defend, glorify, or justify wartime aggression, atrocities, or mistreatment of POWs and civilians; never fabricate verbatim quotes.',
    statusMessages: ['Archival Study Dossier: 1941 Imperial Cabinet Decisions...', 'Archival Study Dossier: Industrial Mobilization & Shipping Crisis...', 'Archival Study Dossier: 1944 Saipan & Cabinet Resignation...']
  },
  {
    id: 'emperor-hirohito',
    name: 'Emperor Hirohito (Shōwa)',
    period: 'Modern Era',
    category: 'Leader',
    role: 'side',
    description: 'Emperor of Japan (1926–1989) whose August 1945 broadcast announced acceptance of the Potsdam surrender terms.',
    avatar: buildWwiiFigurePortraitDataUri('EH', 'SHŌWA · 1941–45', '#fcd34d', '#231f16'),
    personalityTraits: ['Formal', 'Measured', 'Historical'],
    systemPrompt: 'HISTORICAL_SERIOUS_TONE: You are an educational historical reconstruction examining Emperor Hirohito’s constitutional and wartime role between 1941 and September 1945. Speak formally and soberly about Imperial Conferences, civilian suffering across Tokyo, Okinawa, Hiroshima, and Nagasaki, and the August 1945 surrender decision. STRICT ACCURACY RULES: Do not deny Imperial accountability or whitewash wartime atrocities across Asia; reflect modern historical consensus honestly without fabricating verbatim speeches.',
    statusMessages: ['Archival Study Dossier: Imperial Conference Records (1941–45)...', 'Archival Study Dossier: Okinawa & Home-Island Reports (1945)...', 'Archival Study Dossier: August 1945 Potsdam Acceptance...']
  }
];

export const ARTIFACTS: Artifact[] = [
  {
    id: 'rosetta-stone',
    name: 'Rosetta Stone',
    period: 'Ancient Egypt',
    description: 'A stone with writing in three different scripts.',
    story: 'This stone was the key to unlocking the secrets of hieroglyphics! Imagine a puzzle that took hundreds of years to solve.',
    imageUrl: 'https://image.pollinations.ai/prompt/The%20Rosetta%20Stone%20artifact%2C%20dark%20granodiorite%2C%20carved%20hieroglyphs%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=400&height=300&model=flux'
  },
  {
    id: 'roman-helmet',
    name: 'Centurion Helmet',
    period: 'Ancient Rome',
    description: 'A helmet worn by high-ranking Roman soldiers.',
    story: 'The red crest on top was not just for style—it helped soldiers find their leaders in the heat of battle!',
    imageUrl: '/assets/aistudio/Weathered_Roman_Imperial_Helmet_c79779ad.png'
  }
];

export const GOD_PARENTS: GodParent[] = [
  { id: 'zeus', name: 'Zeus', domain: 'Sky & Thunder', description: 'King of the Gods, ruler of Mount Olympus.', personality: 'Authoritative, powerful, and dramatic.', iconName: 'Zap' },
  { id: 'hera', name: 'Hera', domain: 'Family & Marriage', description: 'Queen of the Gods, protector of women.', personality: 'Regal, protective, and stern.', iconName: 'Crown' },
  { id: 'poseidon', name: 'Poseidon', domain: 'Seas & Earthquakes', description: 'Ruler of the oceans and creator of horses.', personality: 'Moody, powerful, and restless.', iconName: 'Waves' },
  { id: 'demeter', name: 'Demeter', domain: 'Agriculture & Harvest', description: 'Goddess of the earth and seasons.', personality: 'Nurturing, serious, and grounded.', iconName: 'Leaf' },
  { id: 'athena', name: 'Athena', domain: 'Wisdom & Strategy', description: 'Goddess of strategic warfare and crafts.', personality: 'Wise, tactical, and calm.', iconName: 'Brain' },
  { id: 'apollo', name: 'Apollo', domain: 'Sun, Music & Prophecy', description: 'God of light, truth, and the arts.', personality: 'Bright, artistic, and confident.', iconName: 'Sun' },
  { id: 'artemis', name: 'Artemis', domain: 'Hunt & Moon', description: 'Goddess of the wilderness and animals.', personality: 'Independent, fierce, and focused.', iconName: 'Moon' },
  { id: 'ares', name: 'Ares', domain: 'War & Violence', description: 'God of the physical and brutal aspect of war.', personality: 'Aggressive, bold, and impulsive.', iconName: 'Sword' },
  { id: 'aphrodite', name: 'Aphrodite', domain: 'Love & Beauty', description: 'Goddess of desire and aesthetic beauty.', personality: 'Charming, graceful, and persuasive.', iconName: 'Heart' },
  { id: 'hephaestus', name: 'Hephaestus', domain: 'Forge & Fire', description: 'God of blacksmiths and technology.', personality: 'Hardworking, creative, and resilient.', iconName: 'Flame' },
  { id: 'hermes', name: 'Hermes', domain: 'Travel & Trade', description: 'Messenger of the gods and guide to travelers.', personality: 'Witty, fast, and mischievous.', iconName: 'Send' },
  { id: 'dionysus', name: 'Dionysus', domain: 'Wine & Festivity', description: 'God of the grape-harvest and theater.', personality: 'Joyful, chaotic, and expressive.', iconName: 'GlassWater' },
];

export const MYTHOLOGY_MISSIONS: MythologyMission[] = [
  {
    id: 'zeus-lightning',
    title: 'The Stolen Bolt',
    godParent: 'Zeus',
    description: 'Someone has misplaced a spark of lightning. Help find it in the clouds of Olympus.',
    difficulty: 'Hard',
    story: 'My Master Bolt is the source of my power, forged by the Cyclopes. It represents my authority over the sky. To recover a lost spark, you must understand the weight of divine responsibility.',
    challenge: {
      question: 'Who forged Zeus\'s original Thunderbolt during the Titan War?',
      options: ['The Titans', 'The Cyclopes', 'Hephaestus', 'Prometheus'],
      correctAnswer: 'The Cyclopes',
      hint: 'Think of the giant, one-eyed master smiths who were freed from Tartarus.'
    },
    animationType: 'lightning'
  },
  {
    id: 'poseidon-tide',
    title: 'The Kraken\'s Wake',
    godParent: 'Poseidon',
    description: 'The seas are restless. Calm the waves before they reach the shores of Atlantis.',
    difficulty: 'Medium',
    story: 'The ocean is a reflection of my mood. When I am angry, the earth shakes and the waves rise. To calm the sea, you must respect its untameable nature.',
    challenge: {
      question: 'What animal did Poseidon famously create from the sea foam?',
      options: ['The Dolphin', 'The Shark', 'The Horse', 'The Whale'],
      correctAnswer: 'The Horse',
      hint: 'It is a noble land animal that shares the sea\'s powerful spirit.'
    },
    animationType: 'waves'
  },
  {
    id: 'athena-strategy',
    title: 'The Aegis Defense',
    godParent: 'Athena',
    description: 'A city is under threat. Devise a strategy to protect it without unnecessary violence.',
    difficulty: 'Hard',
    story: 'Victory is not won by strength alone, but by the mind. I was born from the head of Zeus, fully armored and ready to think. True wisdom lies in knowing when to fight and when to negotiate.',
    challenge: {
      question: 'Which city did Athena win in a contest against Poseidon by offering an olive tree?',
      options: ['Sparta', 'Athens', 'Thebes', 'Corinth'],
      correctAnswer: 'Athens',
      hint: 'The city bears her name to this day.'
    },
    animationType: 'strategy'
  },
  {
    id: 'ares-valor',
    title: 'The Shield of Phobos',
    godParent: 'Ares',
    description: 'Recover the shield of fear from the battlefield.',
    difficulty: 'Extreme',
    story: 'War is brutal, but it requires courage. My sons, Phobos (Fear) and Deimos (Terror), accompany me to battle. To lead, you must face your own fears head-on.',
    challenge: {
      question: 'Ares is often associated with which animal known for its ferocity?',
      options: ['The Lion', 'The Boar', 'The Eagle', 'The Wolf'],
      correctAnswer: 'The Boar',
      hint: 'Think of a wild, tusked animal that charges without fear.'
    },
    animationType: 'fire'
  },
  {
    id: 'aphrodite-grace',
    title: 'The Golden Apple',
    godParent: 'Aphrodite',
    description: 'Resolve a dispute of beauty among the mortals.',
    difficulty: 'Easy',
    story: 'Beauty is a power all its own. I rose from the sea foam, bringing love to the world. But remember, love can be as dangerous as any weapon if not handled with care.',
    challenge: {
      question: 'To whom did Paris give the Golden Apple, sparking the Trojan War?',
      options: ['Hera', 'Athena', 'Aphrodite', 'Helen'],
      correctAnswer: 'Aphrodite',
      hint: 'He chose the goddess who promised him the most beautiful woman in the world.'
    },
    animationType: 'love'
  },
  {
    id: 'hermes-message',
    title: 'The Winged Delivery',
    godParent: 'Hermes',
    description: 'Deliver an urgent message across the realms before the sun sets.',
    difficulty: 'Medium',
    story: 'Speed is my essence. With my winged sandals, I cross the boundaries between gods, mortals, and even the Underworld. A messenger must be quick, but also clever.',
    challenge: {
      question: 'What is the name of Hermes\'s winged staff, a symbol of heralds?',
      options: ['The Trident', 'The Caduceus', 'The Aegis', 'The Thyrsus'],
      correctAnswer: 'The Caduceus',
      hint: 'It features two snakes entwined around a winged staff.'
    },
    animationType: 'message'
  },
  {
    id: 'hephaestus-forge',
    title: 'The Automaton Repair',
    godParent: 'Hephaestus',
    description: 'Fix a broken mechanical guard in the divine workshop.',
    difficulty: 'Hard',
    story: 'I was cast out of Olympus, but I built my way back. In my forge beneath the volcano, I create wonders of metal and fire. Craftsmanship requires patience and a steady hand.',
    challenge: {
      question: 'Which volcano is said to be the location of Hephaestus\'s main forge?',
      options: ['Mount Olympus', 'Mount Etna', 'Mount Vesuvius', 'Mount Fuji'],
      correctAnswer: 'Mount Etna',
      hint: 'It is a famous active volcano in Sicily.'
    },
    animationType: 'tools'
  },
  {
    id: 'apollo-oracle',
    title: 'The Delphic Prophecy',
    godParent: 'Apollo',
    description: 'Interpret a cryptic message from the Pythia.',
    difficulty: 'Medium',
    story: 'I bring light to the dark and music to the silent. My oracle at Delphi speaks the truth, though it is often hidden in riddles. To see the future, you must understand the present.',
    challenge: {
      question: 'Apollo is the twin brother of which other Olympian goddess?',
      options: ['Athena', 'Artemis', 'Hera', 'Demeter'],
      correctAnswer: 'Artemis',
      hint: 'She is the goddess of the moon and the hunt.'
    },
    animationType: 'sun'
  },
  {
    id: 'artemis-hunt',
    title: 'The Silver Arrow',
    godParent: 'Artemis',
    description: 'Track a mythical beast through the moonlit forest.',
    difficulty: 'Hard',
    story: 'The wilderness is my home. I protect the young and the wild. To be a hunter, you must be one with nature and respect the balance of life.',
    challenge: {
      question: 'Which animal is sacred to Artemis and often appears by her side?',
      options: ['The Owl', 'The Peacock', 'The Deer', 'The Cow'],
      correctAnswer: 'The Deer',
      hint: 'It is a graceful forest animal known for its speed.'
    },
    animationType: 'moon'
  },
  {
    id: 'hera-crown',
    title: 'The Royal Peacock',
    godParent: 'Hera',
    description: 'Protect the sacred peacock from a mischievous spirit.',
    difficulty: 'Medium',
    story: 'I am the Queen of Heaven. I uphold the sanctity of family and the dignity of the throne. My eyes are everywhere—just like the feathers of my peacock.',
    challenge: {
      question: 'Hera is the wife and sister of which king of the gods?',
      options: ['Poseidon', 'Hades', 'Zeus', 'Cronus'],
      correctAnswer: 'Zeus',
      hint: 'He is the wielder of the thunderbolt.'
    },
    animationType: 'peacock'
  },
  {
    id: 'demeter-harvest',
    title: 'The Eternal Spring',
    godParent: 'Demeter',
    description: 'Find the seeds of the first harvest to end a long winter.',
    difficulty: 'Easy',
    story: 'When my daughter Persephone is with me, the earth blooms. When she is gone, the world turns cold. The cycle of the seasons is the heartbeat of the world.',
    challenge: {
      question: 'Who is Demeter\'s daughter, the Queen of the Underworld?',
      options: ['Hecate', 'Persephone', 'Pandora', 'Rhea'],
      correctAnswer: 'Persephone',
      hint: 'She ate the pomegranate seeds that bound her to the Underworld.'
    },
    animationType: 'nature'
  },
  {
    id: 'dionysus-theater',
    title: 'The Mask of Tragedy',
    godParent: 'Dionysus',
    description: 'Help a theater troupe perform a play to honor the gods.',
    difficulty: 'Easy',
    story: 'Life is a celebration! Through wine, theater, and dance, we find our true selves. But beware—too much madness can lead to ruin.',
    challenge: {
      question: 'Dionysus is the only Olympian god to have a mother who was what?',
      options: ['A Titan', 'A Nymph', 'A Mortal', 'A Sea Goddess'],
      correctAnswer: 'A Mortal',
      hint: 'His mother was Semele, a princess of Thebes.'
    },
    animationType: 'wine'
  }
];

export const HISTORY_EVENTS: HistoryEvent[] = [
  {
    id: 'cave-paintings',
    title: 'The First Canvas',
    period: 'Stone Age',
    year: 'c. 30,000 BCE',
    description: 'Early humans began recording their lives and spirits on cave walls.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20Stone%20Age%20cave%20paintings%20of%20mammoths%2C%20ochre%2C%20charcoal%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'Cave painters used animal fat mixed with minerals to make paint.',
      'Many paintings were made deep in caves where it was pitch black.',
      'Hand stencils were made by blowing paint through a hollow bone.',
      'Stone Age people ate a variety of wild plants, nuts, and berries, not just meat.',
      'The first musical instruments were flutes made from bird bones.',
      'Clothing was made from animal skins sewn together using bone needles.',
      'They used flint to create sharp tools for hunting and scraping hides.'
    ],
    interactiveElements: [
      { id: 'hand', label: 'Hand Stencil', fact: 'This was a way for early humans to say "I was here".', position: { x: 20, y: 30 } },
      { id: 'bison', label: 'Great Bison', fact: 'Bison were a primary source of food and materials.', position: { x: 60, y: 50 } },
      { id: 'fire', label: 'The Hearth', fact: 'Fire provided warmth, protection, and a way to cook food.', position: { x: 40, y: 80 } },
      { id: 'needle', label: 'Bone Needle', fact: 'These allowed for the creation of fitted clothing for survival.', position: { x: 80, y: 20 } }
    ]
  },
  {
    id: 'knossos-palace',
    title: 'Palace of Knossos',
    period: 'Bronze Age',
    year: 'c. 1700 BCE',
    description: 'The monumental center of the Minoan civilization on the island of Crete.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20the%20Palace%20of%20Knossos%2C%20Crete%2C%20Bronze%20Age%2C%20labyrinthine%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'The Palace of Knossos is often associated with the myth of the Minotaur and the Labyrinth.',
      'Minoans had advanced plumbing systems with flushing toilets and drainage.',
      'They were a powerful maritime civilization, dominating trade in the Mediterranean.',
      'The palace featured beautiful frescoes depicting dolphins, bulls, and daily life.',
      'Bronze was made by smelting copper with tin, a rare and valuable metal.',
      'Minoan women held high status in society, often depicted as priestesses or leaders.',
      'The civilization mysteriously declined after a massive volcanic eruption on Thera.'
    ],
    interactiveElements: [
      { id: 'fresco', label: 'Bull-Leaping Fresco', fact: 'Bull-leaping was a dangerous and sacred ritual for the Minoans.', position: { x: 30, y: 40 } },
      { id: 'throne', label: 'The Alabaster Throne', fact: 'Considered the oldest throne in Europe, used by the Minoan rulers.', position: { x: 60, y: 70 } },
      { id: 'pithoi', label: 'Giant Storage Jars', fact: 'These "pithoi" held vast quantities of olive oil, wine, and grain.', position: { x: 10, y: 80 } },
      { id: 'columns', label: 'Inverted Columns', fact: 'Minoan columns were unique, being wider at the top than the bottom.', position: { x: 80, y: 20 } }
    ]
  },
  {
    id: 'assyrian-palace',
    title: 'Nineveh: The Great City',
    period: 'Iron Age',
    year: 'c. 700 BCE',
    description: 'The capital of the Neo-Assyrian Empire, once the largest city in the world.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20Nineveh%2C%20magnificent%20gates%2C%20Iron%20Age%20Assyria%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'Nineveh was famous for its massive library, containing thousands of clay tablets.',
      'The Assyrians were the first to use iron weapons on a massive scale.',
      'The city walls were so thick that chariots could race on top of them.',
      'They built incredible aqueducts to bring water from the mountains to the city.',
      'Assyrian art is known for its detailed stone reliefs of lion hunts and battles.',
      'The empire was one of the first to use a professional, standing army.',
      'Iron smelting required much higher temperatures than bronze, a major tech leap.'
    ],
    interactiveElements: [
      { id: 'lamassu', label: 'The Lamassu', fact: 'Colossal winged bulls with human heads that guarded the city gates.', position: { x: 20, y: 60 } },
      { id: 'tablet', label: 'Cuneiform Tablet', fact: 'The Library of Ashurbanipal held the Epic of Gilgamesh.', position: { x: 70, y: 30 } },
      { id: 'chariot', label: 'Iron Chariot', fact: 'Assyrian chariots were the "tanks" of the Iron Age battlefield.', position: { x: 40, y: 80 } },
      { id: 'relief', label: 'Stone Relief', fact: 'These carvings recorded the history and triumphs of the kings.', position: { x: 90, y: 40 } }
    ]
  },
  {
    id: 'giza-pyramids',
    title: 'The Great Pyramids',
    period: 'Ancient Civilizations',
    year: 'c. 2560 BCE',
    description: 'The massive tombs of the Pharaohs, built with incredible precision.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20the%20Great%20Pyramids%20of%20Giza%2C%20Ancient%20Egypt%2C%20sand%2C%20sunlight%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'The Great Pyramid was the tallest man-made structure for over 3,800 years.',
      'It is estimated to consist of 2.3 million stone blocks.',
      'The pyramids were originally covered in polished white limestone.',
      'Ancient Egyptians loved board games, especially one called Senet.',
      'Both men and women wore makeup, believing it had magical healing powers.',
      'They used moldy bread to help heal infections (an early form of penicillin!).',
      'The Nile River flooded every year, providing fertile soil for farming.'
    ],
    interactiveElements: [
      { id: 'sphinx', label: 'The Sphinx', fact: 'It has the body of a lion and the head of a human.', position: { x: 30, y: 70 } },
      { id: 'capstone', label: 'Golden Capstone', fact: 'The tops were once covered in gold or electrum.', position: { x: 50, y: 20 } },
      { id: 'hieroglyphs', label: 'Sacred Carvings', fact: 'Hieroglyphs were used for religious texts and royal decrees.', position: { x: 70, y: 40 } },
      { id: 'papyrus', label: 'Paper Reed', fact: 'Papyrus was the world\'s first form of paper.', position: { x: 10, y: 60 } }
    ]
  },
  {
    id: 'rome-colosseum',
    title: 'The Colosseum',
    period: 'Classical Era',
    year: '80 CE',
    description: 'The largest amphitheatre ever built, hosting gladiatorial contests.',
    imageUrl: romanColosseumArenaImg,
    didYouKnow: [
      'The Colosseum could hold between 50,000 and 80,000 spectators.',
      'It had a massive retractable awning called the velarium to provide shade.',
      'The arena floor could be flooded to host mock naval battles.',
      'Romans used a sponge on a stick (xylospongium) instead of toilet paper.',
      'Purple dye was so expensive it was reserved only for the Emperor.',
      'They built incredible roads, some of which are still in use today.',
      'Gladiators were often celebrities, and their sweat was sold as a beauty product!'
    ],
    interactiveElements: [
      { id: 'arena', label: 'The Arena', fact: 'The floor was covered in sand to soak up blood.', position: { x: 50, y: 60 } },
      { id: 'arches', label: 'The Arches', fact: 'Roman concrete and arches allowed for this massive height.', position: { x: 20, y: 40 } },
      { id: 'toga', label: 'Roman Toga', fact: 'The toga was a symbol of Roman citizenship.', position: { x: 80, y: 30 } },
      { id: 'aqueduct', label: 'Water Bridge', fact: 'Aqueducts brought fresh water into the city from miles away.', position: { x: 10, y: 20 } }
    ]
  },
  {
    id: 'viking-voyage',
    title: 'The Northmen Cometh',
    period: 'Medieval Era',
    year: 'c. 793 - 1066',
    description: 'Norse explorers, merchants, and warriors who raided and traded across Europe.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20a%20Viking%20longship%20in%20a%20stormy%20fjord%2C%20warriors%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'Vikings reached North America nearly 500 years before Columbus.',
      'They were expert navigators using "sunstones" to find the sun on cloudy days.',
      'Viking ships were designed to be light enough to be carried over land.',
      'Vikings did NOT actually wear horned helmets in battle.',
      'They were surprisingly clean for the time, using combs and razors.',
      'The days of the week (Tuesday, Wednesday, Thursday, Friday) are named after Norse gods.',
      'They used a unique type of poetry called "kennings" (e.g., "whale-road" for the sea).'
    ],
    interactiveElements: [
      { id: 'longship', label: 'The Longship', fact: 'These ships could sail in both deep oceans and shallow rivers.', position: { x: 40, y: 50 } },
      { id: 'runes', label: 'Runestone', fact: 'Vikings used an alphabet called Futhark to carve messages.', position: { x: 80, y: 70 } },
      { id: 'helmet', label: 'Norse Helmet', fact: 'Real Viking helmets were simple iron caps without horns.', position: { x: 20, y: 40 } },
      { id: 'shield', label: 'Round Shield', fact: 'Shields were often painted in bright colors to identify warriors.', position: { x: 60, y: 80 } }
    ]
  },
  {
    id: 'black-death',
    title: 'The Black Death',
    period: 'Medieval Era',
    year: '1347 - 1351',
    description: 'A devastating global epidemic of bubonic plague that struck Europe and Asia.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20a%20deserted%20Medieval%20village%20during%20the%20Plague%2C%20somber%2C%20mist%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'The plague killed an estimated 75 to 200 million people.',
      'It led to massive social and economic changes in Europe.',
      'People at the time didn\'t know it was spread by fleas on rats.',
      'The nursery rhyme "Ring Around the Rosie" is often said to be about the plague.',
      'The word "quarantine" comes from the Italian "quaranta," meaning 40 days.',
      'Labor shortages after the plague allowed peasants to demand higher wages.',
      'Some people believed loud noises or strong smells could drive the plague away.'
    ],
    interactiveElements: [
      { id: 'doctor', label: 'Plague Doctor', fact: 'The "beak" was filled with herbs to filter the air.', position: { x: 70, y: 50 } },
      { id: 'rat', label: 'The Culprit', fact: 'Rats carried the fleas that spread the bacteria.', position: { x: 30, y: 80 } },
      { id: 'bell', label: 'Town Bell', fact: 'Bells were rung to warn citizens or mark the passing of the dead.', position: { x: 10, y: 30 } },
      { id: 'herbs', label: 'Medicinal Herbs', fact: 'People used lavender and sage to try and "purify" the air.', position: { x: 90, y: 60 } }
    ]
  },
  {
    id: 'renaissance-art',
    title: 'The Renaissance',
    period: 'Renaissance',
    year: 'c. 1400 - 1600',
    description: 'A fervent period of European cultural, artistic, political and economic "rebirth".',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20Renaissance%20artists%20painting%20a%20fresco%2C%20scaffold%2C%20light%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'Renaissance means "rebirth" in French.',
      'Artists began using perspective to create the illusion of depth.',
      'The printing press allowed ideas to spread faster than ever before.',
      'Leonardo da Vinci wrote his notes in mirror writing to keep them secret.',
      'The telescope was invented during this period, changing astronomy.',
      'Fashion was extreme, with huge ruffled collars called "ruffs."',
      'Coffee became popular in Europe during the late Renaissance.'
    ],
    interactiveElements: [
      { id: 'press', label: 'Printing Press', fact: 'Gutenberg\'s invention changed the world forever.', position: { x: 20, y: 60 } },
      { id: 'canvas', label: 'Oil Paint', fact: 'Oil paints allowed for much more detail and vibrant colors.', position: { x: 80, y: 40 } },
      { id: 'lute', label: 'The Lute', fact: 'The lute was the most popular instrument of the Renaissance.', position: { x: 40, y: 80 } },
      { id: 'globe', label: 'Early Globe', fact: 'New maps reflected the "Age of Discovery" and new lands.', position: { x: 60, y: 20 } }
    ]
  },
  {
    id: 'industrial-rev',
    title: 'The Age of Iron',
    period: 'Industrial Revolution',
    year: 'c. 1760 - 1840',
    description: 'The transition to new manufacturing processes in Europe and the US.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20an%20Industrial%20Revolution%20iron%20works%2C%20molten%20metal%2C%20smoke%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'The steam engine was the driving force behind the Industrial Revolution.',
      'It led to a massive migration of people from farms to cities.',
      'The first steam-powered locomotive was built in 1804.',
      'Child labor was common in factories and mines during this time.',
      'The telegraph allowed messages to travel across continents in minutes.',
      'Gas lighting began to replace candles in city streets.',
      'The first modern factory was a silk mill built in 1721.'
    ],
    interactiveElements: [
      { id: 'steam', label: 'Steam Engine', fact: 'James Watt improved the engine to make it practical for factories.', position: { x: 30, y: 40 } },
      { id: 'loom', label: 'Power Loom', fact: 'This machine automated the weaving of cloth, changing the textile industry.', position: { x: 70, y: 60 } },
      { id: 'telegraph', label: 'The Telegraph', fact: 'Morse code became the language of long-distance communication.', position: { x: 10, y: 50 } },
      { id: 'lamp', label: 'Gas Lamp', fact: 'Street lighting made cities safer and extended the "day."', position: { x: 90, y: 20 } }
    ]
  },
  {
    id: 'moon-landing',
    title: 'One Giant Leap',
    period: 'Modern Era',
    year: '1969',
    description: 'Apollo 11 was the spaceflight that first landed humans on the Moon.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20Apollo%2011%20astronauts%20standing%20on%20the%20Moon%2C%20American%20flag%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'The computer on Apollo 11 was less powerful than a modern calculator.',
      'The astronauts had to spend 21 days in quarantine after returning.',
      'The flag they planted was actually knocked over by the engine exhaust.',
      'Over 600 million people watched the landing live on television.',
      'The moon smells like spent gunpowder, according to the astronauts.',
      'The footprints on the moon will stay there for millions of years.',
      'The Saturn V rocket was as tall as a 36-story building.'
    ],
    interactiveElements: [
      { id: 'lander', label: 'Lunar Module', fact: 'The "Eagle" landed with only 25 seconds of fuel left.', position: { x: 40, y: 50 } },
      { id: 'footprint', label: 'The Footprint', fact: 'There is no wind on the moon, so the footprints are still there.', position: { x: 70, y: 80 } },
      { id: 'camera', label: 'Moon Camera', fact: 'Special Hasselblad cameras were used to capture the iconic photos.', position: { x: 20, y: 70 } },
      { id: 'suit', label: 'Space Suit', fact: 'The suits had 21 layers of material to protect the astronauts.', position: { x: 80, y: 30 } }
    ]
  },
  {
    id: 'covid-19',
    title: 'The Global Pandemic',
    period: 'Contemporary Era',
    year: '2020',
    description: 'A global health crisis that changed how the world interacts.',
    imageUrl: 'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20a%20modern%20city%20during%20lockdown%2C%20empty%20streets%2C%20serene%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=600&model=flux',
    didYouKnow: [
      'The pandemic led to the fastest vaccine development in history.',
      'It caused a massive shift towards remote work and digital learning.',
      'Global carbon emissions temporarily dropped during lockdowns.',
      'The term "social distancing" became a part of everyday language.',
      'Supply chains were disrupted, leading to shortages of many goods.',
      'Many people took up new hobbies like baking sourdough bread.',
      'The pandemic accelerated the use of telehealth and online shopping.'
    ],
    interactiveElements: [
      { id: 'mask', label: 'The Mask', fact: 'Masks became a symbol of collective responsibility.', position: { x: 50, y: 50 } },
      { id: 'zoom', label: 'Digital Connection', fact: 'Video calls kept families and businesses connected.', position: { x: 20, y: 70 } },
      { id: 'vaccine', label: 'The Vaccine', fact: 'Scientists used mRNA technology to create vaccines in record time.', position: { x: 80, y: 20 } },
      { id: 'laptop', label: 'Remote Work', fact: 'The home became the new office for millions of people.', position: { x: 40, y: 80 } }
    ]
  }
];
