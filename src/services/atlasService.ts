import {
  db,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  User,
} from '../firebase';
import { CreditPlan, UserCreditsState, VisualizerScene } from '../types';
import {
  deleteLocalScene,
  getLocalSceneImage,
  loadLocalScenes,
  saveLocalScene,
} from '../lib/localSceneStore';
import romanColosseumArenaImg from '../assets/images/roman_colosseum_arena_1796372821142.jpg';

export const PLAN_LIMITS: Record<CreditPlan, { label: string; monthlyLimit: number; priceLabel: string; starCost: number }> = {
  free: { label: 'Free Explorer', monthlyLimit: 5, priceLabel: '0 Stars', starCost: 0 },
  plus: { label: 'Chronos Plus', monthlyLimit: 100, priceLabel: '250 Stars', starCost: 250 },
  classroom: { label: 'Classroom Pass', monthlyLimit: 500, priceLabel: '300 Stars', starCost: 300 },
};

const GUEST_USAGE_KEY = 'chronos_guest_usage_v1';
const LOCAL_CREDITS_KEY = 'chronos_local_credits_v1';
export const GUEST_CHAT_LIMIT = 3;
export const GUEST_VISUALIZER_LIMIT = 2;

export interface GuestUsageState {
  chatCount: number;
  visualizerCount: number;
}

export const CURATED_ATLAS_SCENES: VisualizerScene[] = [
  {
    id: 'curated_egypt_giza',
    title: 'Dawn Over the Giza Plateau',
    era: 'Ancient Egypt',
    eraId: 'ancient_egypt',
    momentType: 'Royal Ceremony',
    location: 'Royal Palace',
    description:
      'Builders, scribes, and Nile barge crews coordinate white Tura limestone deliveries along the Giza causeway as the Great Pyramid gleams in polished limestone.',
    context:
      'Unlike later myths of slave labor, archaeological excavations of the nearby workers’ village reveal skilled seasonal crews well-fed with bread, beef, and beer.',
    imageUrl:
      'https://image.pollinations.ai/prompt/Ancient%20Egyptian%20Pyramids%20at%20Giza%20polished%20white%20limestone%20Nile%20barges%20golden%20hour%20historically%20accurate%208k?width=1280&height=720&model=flux',
    imagePrompt:
      'Ancient Egyptian Giza plateau during pyramid construction, white Tura limestone casing, Nile supply canal barges, wooden sledges, golden hour.',
    provider: 'curated',
    isCurated: true,
    authorName: 'Chronos Archive',
    hotspots: [
      {
        id: 'eg-1',
        label: 'White Limestone Casing',
        info: 'Originally the Great Pyramid was clad in smooth white Tura limestone that reflected sunlight like a mirror.',
        x: 52,
        y: 34,
      },
      {
        id: 'eg-2',
        label: 'Wet-Sand Sledge Crew',
        info: 'Pouring water ahead of heavy wooden sledges halved friction so teams could haul 2.5-ton blocks.',
        x: 34,
        y: 68,
      },
      {
        id: 'eg-3',
        label: 'Nile Causeway Harbor',
        info: 'High flood waters allowed stone-laden barges to dock just meters from the construction ramps.',
        x: 74,
        y: 62,
      },
    ],
  },
  {
    id: 'curated_rome_colosseum',
    title: 'Triumph in the Roman Forum & Arena',
    era: 'Ancient Rome',
    eraId: 'ancient_rome',
    momentType: 'Daily Life',
    location: 'Bustling City',
    description:
      'Sunlight filters past linen awnings onto travertine arches while citizens, senators, and vendors gather beneath the shadow of Rome’s monumental amphitheater.',
    context:
      'Public spectacles in the Flavian Amphitheater were free to Roman citizens and acted as political theater tying the Emperor’s generosity to daily urban life.',
    imageUrl: romanColosseumArenaImg,
    imagePrompt:
      'Classical Rome Flavian Amphitheater exterior with velarium awning masts, citizens in togas and tunics, travertine stone arches, warm Mediterranean sunlight.',
    provider: 'curated',
    isCurated: true,
    authorName: 'Chronos Archive',
    hotspots: [
      {
        id: 'rm-1',
        label: 'Velarium Sun Awning',
        info: 'Roman naval sailors operated massive retractable canvas sails from wooden masts to shade 50,000 spectators.',
        x: 48,
        y: 24,
      },
      {
        id: 'rm-2',
        label: 'Numbered Entry Arches',
        info: 'Carved Roman numerals above 76 public arches guided crowds to exact seating tiers in minutes.',
        x: 30,
        y: 54,
      },
      {
        id: 'rm-3',
        label: 'Roman Concrete & Travertine',
        info: 'Poetic pozzolana volcanic concrete let Roman engineers vault multi-story arcades that still stand today.',
        x: 68,
        y: 56,
      },
    ],
  },
  {
    id: 'curated_renaissance_davinci',
    title: "Leonardo da Vinci's Florentine Workshop",
    era: 'Renaissance',
    eraId: 'renaissance',
    momentType: 'Invention & Science',
    location: 'Workshop/Lab',
    description:
      'Inside a sunlit stone bottega in Florence, wooden ornithopter wing frames hang above copper gears, anatomical notebooks, and freshly ground lapis lazuli pigments.',
    context:
      'Renaissance workshops merged art and engineering: apprentices learned geometry, metallurgy, anatomy, and oil glazing side by side.',
    imageUrl:
      'https://image.pollinations.ai/prompt/Cinematic%20wide%20view%20of%20Leonardo%20da%20Vinci%27s%20workshop%20in%20Florence%20wooden%20flying%20machine%20sketches%20paintings%20warm%20window%20light%208k?width=1280&height=720&model=flux',
    imagePrompt:
      'Renaissance Florence workshop of Leonardo da Vinci, wooden flying wing prototype, mirror-script notebooks, oil pigments, sunlit arched windows.',
    provider: 'curated',
    isCurated: true,
    authorName: 'Chronos Archive',
    hotspots: [
      {
        id: 'rn-1',
        label: 'Ornithopter Wing Frame',
        info: 'Da Vinci studied bat and bird wing musculature to design flapping-wing gliders centuries before aviation.',
        x: 42,
        y: 30,
      },
      {
        id: 'rn-2',
        label: 'Mirror-Script Codices',
        info: 'Left-handed Leonardo wrote backward from right to left to avoid smudging wet ink across his notebooks.',
        x: 62,
        y: 66,
      },
      {
        id: 'rn-3',
        label: 'Ground Mineral Pigments',
        info: 'Apprentices ground lapis lazuli and lead-tin yellow on stone slabs to mix luminous oil paints.',
        x: 24,
        y: 64,
      },
    ],
  },
  {
    id: 'curated_medieval_castle',
    title: 'Medieval Guild Market & Keep',
    era: 'Medieval Europe',
    eraId: 'medieval',
    momentType: 'Daily Life',
    location: 'Quiet Village',
    description:
      'Blacksmiths, wool merchants, and guild apprentices trade beneath timber-framed gables while a stone keep watches over the river crossing.',
    context:
      'By the High Middle Ages, chartered market towns and craft guilds sparked Europe’s commercial revival, mechanical clocks, and first universities.',
    imageUrl:
      'https://image.pollinations.ai/prompt/Cinematic%20view%20of%20a%20Medieval%20town%20market%20square%20stone%20castle%20keep%20timber%20framed%20houses%20merchants%208k?width=1280&height=720&model=flux',
    imagePrompt:
      'High Medieval European market square beside stone castle keep, timber-framed guild stalls, blacksmith forge, cobblestone street.',
    provider: 'curated',
    isCurated: true,
    authorName: 'Chronos Archive',
    hotspots: [
      {
        id: 'md-1',
        label: 'Craft Guild Stalls',
        info: 'Guilds regulated apprenticeship standards, fair weights, and tool quality across towns.',
        x: 34,
        y: 64,
      },
      {
        id: 'md-2',
        label: 'Curtain Wall & Keep',
        info: 'Arrow slits and crenellations allowed a small garrison to defend trade routes and river tolls.',
        x: 64,
        y: 32,
      },
      {
        id: 'md-3',
        label: 'Watermill & Granary',
        info: 'Waterwheels powered grain milling and iron trip-hammers, multiplying human productivity.',
        x: 78,
        y: 58,
      },
    ],
  },
  {
    id: 'curated_industrial_rail',
    title: 'First Steam Express at Victoria Terminus',
    era: 'Industrial Revolution',
    eraId: 'industrial',
    momentType: 'Invention & Science',
    location: 'Bustling City',
    description:
      'Cast-iron arches frame billowing coal steam as a brass-trimmed locomotive pulls into a bustling 19th-century railway terminal.',
    context:
      'Railways compressed travel from days to hours and forced nations to invent standardized time zones so timetables would not collide.',
    imageUrl:
      'https://image.pollinations.ai/prompt/Cinematic%20Victorian%20railway%20station%20early%20steam%20locomotive%20iron%20glass%20roof%20passengers%20steam%201860s%208k?width=1280&height=720&model=flux',
    imagePrompt:
      '1860s Victorian iron-and-glass railway station, steam locomotive with brass boiler fittings, passengers with trunks, dramatic sunlight beams through steam.',
    provider: 'curated',
    isCurated: true,
    authorName: 'Chronos Archive',
    hotspots: [
      {
        id: 'in-1',
        label: 'High-Pressure Boiler',
        info: 'Coal-fired boilers converted heat into piston motion, replacing horse-drawn coaches across continents.',
        x: 38,
        y: 58,
      },
      {
        id: 'in-2',
        label: 'Standard Railway Clock',
        info: 'Because noon differed by town longitude, rail companies adopted synchronized "Railway Time."',
        x: 66,
        y: 28,
      },
      {
        id: 'in-3',
        label: 'Cast-Iron Span Roof',
        info: 'Mass-produced wrought iron and plate glass let Victorian engineers enclose vast train sheds.',
        x: 50,
        y: 18,
      },
    ],
  },
  {
    id: 'curated_space_apollo',
    title: 'Tranquility Base: Apollo 11 Descent',
    era: 'Space Age',
    eraId: 'space_age',
    momentType: 'Exploration',
    location: 'Remote Outpost',
    description:
      'Against the stark lunar horizon and distant blue Earth, the gold-foiled Lunar Module rests in fine regolith dust during humanity’s first footsteps on another world.',
    context:
      'Over 400,000 engineers, mathematicians, and seamstresses contributed to Apollo—and its guidance computer had less memory than a modern wristwatch.',
    imageUrl:
      'https://image.pollinations.ai/prompt/Apollo%2011%20lunar%20module%20astronaut%20on%20the%20Moon%20surface%20blue%20Earth%20rising%20in%20black%20sky%20gold%20kapton%20foil%208k?width=1280&height=720&model=flux',
    imagePrompt:
      '1969 Apollo 11 Tranquility Base, astronaut in A7L spacesuit beside gold Kapton-wrapped Lunar Module Eagle, crisp shadows, Earth visible in black sky.',
    provider: 'curated',
    isCurated: true,
    authorName: 'Chronos Archive',
    hotspots: [
      {
        id: 'sp-1',
        label: 'Kapton Thermal Foil',
        info: 'Thin gold-colored polyamide blankets shielded the lander from 250°F lunar sunlight and deep-space cold.',
        x: 56,
        y: 46,
      },
      {
        id: 'sp-2',
        label: 'A7L Pressure Suit',
        info: 'Hand-sewn from 21 layers of nylon, aluminized Mylar, and fiberglass to stop micrometeoroids.',
        x: 34,
        y: 62,
      },
      {
        id: 'sp-3',
        label: 'Lunar Laser Retroreflector',
        info: 'Mirrors left on the Moon still bounce Earth-based laser pulses today to measure lunar drift.',
        x: 72,
        y: 72,
      },
    ],
  },
];

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function readGuestUsage(): GuestUsageState {
  try {
    const raw = localStorage.getItem(GUEST_USAGE_KEY);
    if (!raw) return { chatCount: 0, visualizerCount: 0 };
    const parsed = JSON.parse(raw);
    return {
      chatCount: Math.max(0, Number(parsed?.chatCount || 0)),
      visualizerCount: Math.max(0, Number(parsed?.visualizerCount || 0)),
    };
  } catch {
    return { chatCount: 0, visualizerCount: 0 };
  }
}

export function incrementGuestUsage(field: 'chatCount' | 'visualizerCount'): GuestUsageState {
  const current = readGuestUsage();
  const next: GuestUsageState = {
    ...current,
    [field]: current[field] + 1,
  };
  try {
    localStorage.setItem(GUEST_USAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export const TESTER_EMAILS = [
  'incognitoa350900ulr@gmail.com',
  'jayvenkatesanmeenakshi@gmail.com',
  'jayjayvenkatesanmeenakshi@gmail.com',
  'joshuakar.aviator@gmail.com',
] as const;

export const SUPER_EMAILS = [
  'incognitoa350900ulr@gmail.com',
  'jayjayvenkatesanmeenakshi@gmail.com',
  'joshuakar.aviator@gmail.com',
] as const;

export function isSuperAccount(email?: string | null, role?: string | null): boolean {
  if (role && role.trim().toLowerCase() === 'admin') return true;
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (SUPER_EMAILS as readonly string[]).includes(normalized);
}

export function isTesterAccount(email?: string | null, role?: string | null): boolean {
  if (isSuperAccount(email, role)) return true;
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (TESTER_EMAILS as readonly string[]).includes(normalized);
}

export function isProPlan(plan?: CreditPlan | null): boolean {
  return plan === 'plus' || plan === 'classroom';
}

function getManualPlanOverrideKey(uid: string): string {
  return `chronos_manual_plan_${uid}`;
}

function hasSessionManualOverride(uid: string): boolean {
  try {
    return Boolean(sessionStorage.getItem(getManualPlanOverrideKey(uid)));
  } catch {
    return false;
  }
}

function readLocalCredits(uid: string, allowTesterOverride = false, isSuper = false): UserCreditsState {
  const monthKey = getCurrentMonthKey();
  const defaultPlan: CreditPlan = isSuper ? 'classroom' : 'free';
  try {
    const raw = localStorage.getItem(`${LOCAL_CREDITS_KEY}_${uid}`);
    if (raw) {
      const parsed = JSON.parse(raw) as UserCreditsState;
      if (parsed && parsed.monthKey === monthKey) {
        if (!allowTesterOverride && parsed.plan !== 'free') {
          return {
            uid,
            monthKey,
            plan: 'free',
            monthlyLimit: PLAN_LIMITS.free.monthlyLimit,
            creditsUsed: Math.min(PLAN_LIMITS.free.monthlyLimit, Math.max(0, Number(parsed.creditsUsed || 0))),
          };
        }
        let safePlan: CreditPlan =
          parsed.plan === 'plus' || parsed.plan === 'classroom' ? parsed.plan : 'free';
        if (isSuper && safePlan === 'free' && !hasSessionManualOverride(uid)) {
          safePlan = 'classroom';
        }
        return {
          uid,
          monthKey,
          plan: safePlan,
          monthlyLimit: PLAN_LIMITS[safePlan].monthlyLimit,
          creditsUsed: isSuper ? 0 : Math.max(0, Number(parsed.creditsUsed || 0)),
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    uid,
    monthKey,
    plan: defaultPlan,
    monthlyLimit: PLAN_LIMITS[defaultPlan].monthlyLimit,
    creditsUsed: 0,
  };
}

export function writeLocalCredits(state: UserCreditsState): void {
  try {
    localStorage.setItem(`${LOCAL_CREDITS_KEY}_${state.uid}`, JSON.stringify(state));
  } catch {
    // ignore
  }
}

const PLAN_RANK: Record<CreditPlan, number> = {
  free: 0,
  plus: 1,
  classroom: 2,
};

export async function fetchUserCredits(
  uid: string,
  email?: string | null,
  role?: string | null
): Promise<UserCreditsState> {
  const monthKey = getCurrentMonthKey();
  let resolvedRole: string | null = role ?? null;
  let resolvedEmail: string | null = email ?? null;

  let profilePlan: CreditPlan | null = null;
  let profilePlanMonth: string | null = null;
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      const uData = userSnap.data() as Record<string, unknown>;
      if (!resolvedEmail && typeof uData.email === 'string' && uData.email.trim()) {
        resolvedEmail = uData.email.trim();
      }
      if (!resolvedRole && typeof uData.role === 'string' && uData.role.trim()) {
        resolvedRole = uData.role.trim();
      }
      if (uData.chronosPlan === 'plus' || uData.chronosPlan === 'classroom') {
        profilePlan = uData.chronosPlan;
        profilePlanMonth =
          typeof uData.chronosPlanMonth === 'string' ? uData.chronosPlanMonth : null;
      }
    }
  } catch {
    // ignore user doc plan fallback read errors
  }

  const isTester = isTesterAccount(resolvedEmail, resolvedRole);
  const isSuper = isSuperAccount(resolvedEmail, resolvedRole);
  const localFallback = readLocalCredits(uid, isTester, isSuper);

  const activeProfilePlan: CreditPlan | null =
    profilePlan && (!profilePlanMonth || profilePlanMonth === monthKey) ? profilePlan : null;

  const hasManualSwitch = hasSessionManualOverride(uid);

  if (isSuper && !hasManualSwitch) {
    const adminState: UserCreditsState = {
      uid,
      monthKey,
      plan: 'classroom',
      monthlyLimit: PLAN_LIMITS.classroom.monthlyLimit,
      creditsUsed: 0,
    };
    writeLocalCredits(adminState);
    setDoc(doc(db, 'users', uid, 'credits', 'monthly'), {
      ...adminState,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    return adminState;
  }

  try {
    const creditsRef = doc(db, 'users', uid, 'credits', 'monthly');
    const snap = await getDoc(creditsRef);
    if (snap.exists()) {
      const data = snap.data() as Partial<UserCreditsState>;
      const docPlan: CreditPlan =
        data.plan === 'plus' || data.plan === 'classroom' ? data.plan : 'free';
      const plan: CreditPlan =
        activeProfilePlan && PLAN_RANK[activeProfilePlan] > PLAN_RANK[docPlan]
          ? activeProfilePlan
          : docPlan;

      const monthlyLimit = PLAN_LIMITS[plan].monthlyLimit;
      const isSameMonth = data.monthKey === monthKey;
      const state: UserCreditsState = {
        uid,
        monthKey,
        plan,
        monthlyLimit,
        creditsUsed: isSuper
          ? 0
          : isSameMonth
            ? Math.min(monthlyLimit, Math.max(0, Number(data.creditsUsed || 0)))
            : 0,
      };
      writeLocalCredits(state);
      return state;
    }

    const initialPlan: CreditPlan =
      activeProfilePlan && PLAN_RANK[activeProfilePlan] > PLAN_RANK[localFallback.plan]
        ? activeProfilePlan
        : localFallback.plan;
    const initialState: UserCreditsState = {
      ...localFallback,
      plan: initialPlan,
      monthlyLimit: PLAN_LIMITS[initialPlan].monthlyLimit,
    };

    writeLocalCredits(initialState);
    await setDoc(creditsRef, {
      ...initialState,
      updatedAt: serverTimestamp(),
    });
    return initialState;
  } catch {
    if (activeProfilePlan && PLAN_RANK[activeProfilePlan] > PLAN_RANK[localFallback.plan]) {
      const synced: UserCreditsState = {
        uid,
        monthKey,
        plan: activeProfilePlan,
        monthlyLimit: PLAN_LIMITS[activeProfilePlan].monthlyLimit,
        creditsUsed: Math.min(
          PLAN_LIMITS[activeProfilePlan].monthlyLimit,
          Math.max(0, localFallback.creditsUsed)
        ),
      };
      writeLocalCredits(synced);
      return synced;
    }
    return localFallback;
  }
}

export async function setTesterPlan(
  uid: string,
  email: string | null | undefined,
  targetPlan: CreditPlan,
  role?: string | null
): Promise<UserCreditsState> {
  if (!isTesterAccount(email, role)) {
    throw new Error('Plan switching is restricted to authorized admin/tester accounts.');
  }

  try {
    sessionStorage.setItem(getManualPlanOverrideKey(uid), targetPlan);
  } catch {
    // ignore
  }

  const isSuper = isSuperAccount(email, role);
  const current = await fetchUserCredits(uid, email, role);
  const nextLimit = PLAN_LIMITS[targetPlan].monthlyLimit;
  const next: UserCreditsState = {
    uid,
    monthKey: getCurrentMonthKey(),
    plan: targetPlan,
    monthlyLimit: nextLimit,
    creditsUsed: isSuper ? 0 : Math.min(nextLimit, Math.max(0, current.creditsUsed)),
  };

  writeLocalCredits(next);

  try {
    const creditsRef = doc(db, 'users', uid, 'credits', 'monthly');
    await setDoc(creditsRef, {
      ...next,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Firestore tester plan sync deferred:', err);
  }

  return next;
}

export async function recordCreditUsage(
  uid: string,
  amount: number,
  email?: string | null,
  role?: string | null
): Promise<UserCreditsState> {
  const current = await fetchUserCredits(uid, email, role);
  if (isSuperAccount(email, role)) {
    return current;
  }
  const next: UserCreditsState = {
    ...current,
    creditsUsed: Math.min(current.monthlyLimit, current.creditsUsed + Math.max(0, amount)),
  };
  writeLocalCredits(next);

  try {
    const creditsRef = doc(db, 'users', uid, 'credits', 'monthly');
    await setDoc(
      creditsRef,
      {
        ...next,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Local credit ledger stays accurate if Firestore rules aren't deployed yet
  }
  return next;
}

export async function fetchSharedAtlasScenes(): Promise<VisualizerScene[]> {
  try {
    const q = query(
      collection(db, 'atlas_scenes'),
      orderBy('createdAt', 'desc'),
      limit(24)
    );
    const snap = await getDocs(q);
    const community: VisualizerScene[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, any>;
      return {
        id: String(data.id || d.id),
        title: String(data.title || 'Historical Scene'),
        era: String(data.era || 'Historical Era'),
        momentType: String(data.momentType || 'Daily Life'),
        location: String(data.location || 'Historic Site'),
        description: String(data.description || ''),
        context: String(data.context || ''),
        imageUrl: String(data.imageUrl || ''),
        imagePrompt: typeof data.imagePrompt === 'string' ? data.imagePrompt : '',
        provider: 'pollinations',
        authorName: typeof data.authorName === 'string' ? data.authorName : 'Explorer',
        hotspots: Array.isArray(data.hotspots) ? data.hotspots : [],
        createdAt:
          typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : Date.now(),
      };
    });

    const seen = new Set(community.map((c) => c.id));
    return [...community, ...CURATED_ATLAS_SCENES.filter((c) => !seen.has(c.id))];
  } catch {
    return CURATED_ATLAS_SCENES;
  }
}

function sanitizeSceneId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `scene_${Date.now()}`;
}

export async function publishSceneToAtlas(
  user: User,
  scene: VisualizerScene
): Promise<{ publishedToCloud: boolean; scene: VisualizerScene }> {
  if (!scene.imageUrl.startsWith('https://')) {
    throw new Error(
      'Direct studio images stay in your personal Time-Journal; URL-hosted scenes can be published to the Shared Atlas.'
    );
  }

  const sceneId = sanitizeSceneId(scene.id || `atlas_${Date.now()}`);
  const cleanHotspots = (scene.hotspots || []).slice(0, 8).map((h, i) => ({
    id: String(h.id || `h${i + 1}`).slice(0, 40),
    label: String(h.label || 'Historical Detail').slice(0, 120),
    info: String(h.info || '').slice(0, 400),
    x: Number.isFinite(h.x) ? Math.max(5, Math.min(95, Math.round(h.x))) : 50,
    y: Number.isFinite(h.y) ? Math.max(5, Math.min(95, Math.round(h.y))) : 50,
  }));

  const payload = {
    id: sceneId,
    title: scene.title.slice(0, 160),
    era: scene.era.slice(0, 80),
    momentType: (scene.momentType || 'Daily Life').slice(0, 80),
    location: (scene.location || 'Historic Site').slice(0, 80),
    description: scene.description.slice(0, 2000),
    context: scene.context.slice(0, 2000),
    imageUrl: scene.imageUrl.slice(0, 1000),
    imagePrompt: (scene.imagePrompt || '').slice(0, 1000),
    hotspots: cleanHotspots,
    createdBy: user.uid,
    authorName: (user.displayName || 'Time Traveler').slice(0, 100),
    createdAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'atlas_scenes', sceneId), payload);
  return {
    publishedToCloud: true,
    scene: {
      ...scene,
      id: sceneId,
      authorName: payload.authorName,
      createdAt: Date.now(),
    },
  };
}

export async function saveSceneToJournal(
  user: User | null,
  scene: VisualizerScene
): Promise<VisualizerScene> {
  const ownerKey = user?.uid || 'guest';
  const sceneId = sanitizeSceneId(scene.id || `journal_${Date.now()}`);
  const enriched: VisualizerScene = {
    ...scene,
    id: sceneId,
    createdAt: scene.createdAt || Date.now(),
  };

  // Always save full scene (including OpenAI base64 data URL) locally in IndexedDB
  await saveLocalScene(ownerKey, enriched);

  if (user) {
    try {
      const imageRef = enriched.imageUrl.startsWith('https://')
        ? enriched.imageUrl.slice(0, 1000)
        : 'local://indexeddb';

      const cleanHotspots = (enriched.hotspots || []).slice(0, 8).map((h, i) => ({
        id: String(h.id || `h${i + 1}`).slice(0, 40),
        label: String(h.label || 'Historical Detail').slice(0, 120),
        info: String(h.info || '').slice(0, 400),
        x: Number.isFinite(h.x) ? Math.max(5, Math.min(95, Math.round(h.x))) : 50,
        y: Number.isFinite(h.y) ? Math.max(5, Math.min(95, Math.round(h.y))) : 50,
      }));

      await setDoc(doc(db, 'users', user.uid, 'saved_scenes', sceneId), {
        id: sceneId,
        uid: user.uid,
        title: enriched.title.slice(0, 160),
        era: enriched.era.slice(0, 80),
        momentType: (enriched.momentType || 'Daily Life').slice(0, 80),
        location: (enriched.location || 'Historic Site').slice(0, 80),
        description: enriched.description.slice(0, 2000),
        context: enriched.context.slice(0, 2000),
        imageRef,
        imagePrompt: (enriched.imagePrompt || '').slice(0, 1000),
        provider: enriched.provider || 'pollinations',
        hotspots: cleanHotspots,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Local IndexedDB copy preserves full scene even if rules aren't deployed yet
    }
  }

  return enriched;
}

export async function loadSavedJournal(user: User | null): Promise<VisualizerScene[]> {
  const ownerKey = user?.uid || 'guest';
  const localScenes = await loadLocalScenes(ownerKey);

  if (!user) return localScenes;

  try {
    const q = query(
      collection(db, 'users', user.uid, 'saved_scenes'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    const cloudScenes: VisualizerScene[] = [];

    for (const d of snap.docs) {
      const data = d.data() as Record<string, any>;
      const id = String(data.id || d.id);
      let imageUrl = typeof data.imageRef === 'string' ? data.imageRef : '';
      if (imageUrl === 'local://indexeddb') {
        imageUrl = (await getLocalSceneImage(ownerKey, id)) || '';
      }
      if (!imageUrl) continue;

      cloudScenes.push({
        id,
        title: String(data.title || 'Saved Scene'),
        era: String(data.era || 'Historical Era'),
        momentType: String(data.momentType || 'Daily Life'),
        location: String(data.location || 'Historic Site'),
        description: String(data.description || ''),
        context: String(data.context || ''),
        imageUrl,
        imagePrompt: typeof data.imagePrompt === 'string' ? data.imagePrompt : '',
        provider: data.provider || 'pollinations',
        hotspots: Array.isArray(data.hotspots) ? data.hotspots : [],
        createdAt:
          typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : Date.now(),
      });
    }

    const seen = new Set(localScenes.map((s) => s.id));
    return [...localScenes, ...cloudScenes.filter((c) => !seen.has(c.id))].sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
  } catch {
    return localScenes;
  }
}

export async function removeSceneFromJournal(user: User | null, sceneId: string): Promise<void> {
  const ownerKey = user?.uid || 'guest';
  await deleteLocalScene(ownerKey, sceneId);
  if (user) {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'saved_scenes', sceneId));
    } catch {
      // ignore
    }
  }
}
