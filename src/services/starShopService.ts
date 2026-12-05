import {
  auth,
  db,
  doc,
  onSnapshot,
  arrayUnion,
  serverTimestamp,
  runTransaction,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  PLAN_LIMITS,
  getCurrentMonthKey,
  isSuperAccount,
  writeLocalCredits,
} from './atlasService';
import { CHRONOS_APP_ID } from './ecosystemService';
import { CreditPlan, ShopPurchaseRecord, StarShopItem, StarWalletState } from '../types';

export const STAR_SHOP_CATALOG: StarShopItem[] = [
  {
    id: 'chronos_plus_pass',
    title: 'Chronos Plus Pass',
    subtitle: 'Monthly Pro Suite + 100 Studio Renders',
    description:
      'Spend shared StarVortexAI Stars to unlock every Pro study tool across your Passport account for the month.',
    starCost: 250,
    kind: 'plan',
    targetPlan: 'plus',
    badge: 'POPULAR',
    features: [
      'ChronoLab 3D Explorer (Colosseum, Aqueduct & Taj Mahal 3D Tours)',
      'Playable Roman Siege & Testudo Formation Sandbox',
      'Historical Roundtable & Voice Read-Aloud Narration',
      'What-If Simulator, AI Study Decks & 100 Studio renders/mo',
    ],
  },
  {
    id: 'classroom_pass',
    title: 'Classroom Pass',
    subtitle: 'Full Pro Suite + 500 Studio Renders / Month',
    description:
      'Maximum temporal power for group study, presentations, AP prep, and classroom exploration.',
    starCost: 300,
    kind: 'plan',
    targetPlan: 'classroom',
    badge: 'BEST VALUE',
    features: [
      'Everything in Chronos Plus (3D Monuments, Tactics Sim, Roundtable, Voice)',
      '500 custom Scene Studio renders per month',
      'Pre-cache Time Atlas scenes for whole classes',
      'Full debate, study-pack & primary-source export suite',
    ],
  },
  {
    id: 'studio_render_boost_25',
    title: '+25 Studio Render Boost',
    subtitle: 'Instant Custom Visualizer Credit Pack',
    description:
      'Add 25 persistent bonus renders to your Time-Window Studio balance without upgrading plans.',
    starCost: 40,
    kind: 'credits',
    creditAmount: 25,
    features: [
      'Adds +25 bonus custom historical scene renders',
      'Bonus renders carry over across months',
      'Works on Free Explorer, Plus, or Classroom Pass',
    ],
  },
  {
    id: 'scholar_xp_surge_3',
    title: 'Scholar XP Surge (2×)',
    subtitle: '3 Double-XP Mission & GrindOS Charges',
    description:
      'Activate double Chronos XP & boosted GrindOS Bridge rewards on your next 3 completed missions.',
    starCost: 60,
    kind: 'xp_boost',
    boostCharges: 3,
    badge: 'BOOST',
    features: [
      '3 charges of 2× Mission XP multiplier',
      'Doubles synced GrindOS XP Bridge payout on missions',
      'Consumed automatically when finishing a mission',
    ],
  },
];

export const DEFAULT_STAR_WALLET: StarWalletState = {
  stars: 0,
  bonusCredits: 0,
  xpBoostCharges: 0,
  purchases: [],
};

export function extractStarsBalance(data: Record<string, unknown> | undefined | null): number {
  if (!data) return 0;
  if (typeof data.stars === 'number' && Number.isFinite(data.stars)) {
    return Math.max(0, Math.floor(data.stars));
  }
  if (typeof data.Stars === 'number' && Number.isFinite(data.Stars)) {
    return Math.max(0, Math.floor(data.Stars));
  }
  return 0;
}

export function parseStarWallet(data: Record<string, unknown> | undefined | null): StarWalletState {
  if (!data) return { ...DEFAULT_STAR_WALLET };
  const purchases = Array.isArray(data.chronosPurchases)
    ? (data.chronosPurchases as ShopPurchaseRecord[])
    : [];
  return {
    stars: extractStarsBalance(data),
    bonusCredits:
      typeof data.chronosBonusCredits === 'number' && Number.isFinite(data.chronosBonusCredits)
        ? Math.max(0, Math.floor(data.chronosBonusCredits))
        : 0,
    xpBoostCharges:
      typeof data.chronosXpBoosts === 'number' && Number.isFinite(data.chronosXpBoosts)
        ? Math.max(0, Math.floor(data.chronosXpBoosts))
        : 0,
    purchases,
  };
}

export function subscribeStarWallet(
  uid: string,
  onUpdate: (wallet: StarWalletState) => void
): () => void {
  const docPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  return onSnapshot(
    userRef,
    (snap) => {
      if (snap.exists()) {
        onUpdate(parseStarWallet(snap.data() as Record<string, unknown>));
      } else {
        onUpdate({ ...DEFAULT_STAR_WALLET });
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, docPath);
      } catch (formatted) {
        console.warn('Star wallet listener permission warning:', formatted);
      }
    }
  );
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  const msg = (err as { message?: unknown }).message;
  return (
    code === 'permission-denied' ||
    (typeof msg === 'string' && msg.toLowerCase().includes('missing or insufficient permissions'))
  );
}

async function runShopTransaction({
  uid,
  email,
  item,
  writeCreditsSubdoc,
}: {
  uid: string;
  email?: string | null;
  item: StarShopItem;
  writeCreditsSubdoc: boolean;
}): Promise<{ wallet: StarWalletState; starsSpent: number; updatedPlan?: CreditPlan }> {
  const userRef = doc(db, 'users', uid);
  const creditsRef = doc(db, 'users', uid, 'credits', 'monthly');
  const monthKey = getCurrentMonthKey();

  return runTransaction(db, async (tx) => {
    const userSnap = await tx.get(userRef);
    const userData = (userSnap.exists() ? userSnap.data() : {}) as Record<string, unknown>;
    const resolvedEmail =
      (email && email.trim()) ||
      auth.currentUser?.email ||
      (typeof userData.email === 'string' ? userData.email.trim() : '') ||
      '';
    const resolvedRole = typeof userData.role === 'string' ? userData.role.trim() : null;
    const isSuper = isSuperAccount(resolvedEmail, resolvedRole);
    const currentStars = extractStarsBalance(userData);
    const effectiveCost = isSuper ? 0 : item.starCost;

    if (!isSuper && currentStars < effectiveCost) {
      throw new Error(
        `Not enough Stars. You have ${currentStars} Stars, and ${item.title} requires ${effectiveCost} Stars.`
      );
    }

    let creditsSnapData: Record<string, unknown> = {};
    if (writeCreditsSubdoc && item.kind === 'plan' && item.targetPlan) {
      const creditsSnap = await tx.get(creditsRef);
      creditsSnapData = (creditsSnap.exists() ? creditsSnap.data() : {}) as Record<string, unknown>;
    }

    let updatedPlan: CreditPlan | undefined;
    let nextLimit = PLAN_LIMITS.free.monthlyLimit;
    let nextUsedSoFar = 0;

    if (item.kind === 'plan' && item.targetPlan) {
      const subdocPlan =
        creditsSnapData.monthKey === monthKey
          ? (creditsSnapData.plan as CreditPlan | undefined)
          : undefined;
      const profilePlan =
        userData.chronosPlanMonth === monthKey || !userData.chronosPlanMonth
          ? (userData.chronosPlan as CreditPlan | undefined)
          : undefined;
      const existingPlan = subdocPlan || profilePlan;

      if (existingPlan === item.targetPlan && !isSuper) {
        throw new Error(`${item.title} is already active on your account for this month.`);
      }
      if (existingPlan === 'classroom' && item.targetPlan === 'plus' && !isSuper) {
        throw new Error('Classroom Pass is already active and includes all Chronos Plus features.');
      }

      nextLimit = PLAN_LIMITS[item.targetPlan].monthlyLimit;
      nextUsedSoFar =
        creditsSnapData.monthKey === monthKey && typeof creditsSnapData.creditsUsed === 'number'
          ? Math.min(nextLimit, Math.max(0, creditsSnapData.creditsUsed))
          : 0;

      if (writeCreditsSubdoc) {
        tx.set(creditsRef, {
          uid,
          monthKey,
          plan: item.targetPlan,
          monthlyLimit: nextLimit,
          creditsUsed: isSuper ? 0 : nextUsedSoFar,
          updatedAt: serverTimestamp(),
        });
      }
      updatedPlan = item.targetPlan;
    }

    const nextStars = isSuper ? currentStars : Math.max(0, currentStars - effectiveCost);
    const currentBonusCredits =
      typeof userData.chronosBonusCredits === 'number' ? Math.max(0, userData.chronosBonusCredits) : 0;
    const currentBoosts =
      typeof userData.chronosXpBoosts === 'number' ? Math.max(0, userData.chronosXpBoosts) : 0;

    const nextBonusCredits =
      item.kind === 'credits'
        ? currentBonusCredits + (item.creditAmount || 0)
        : currentBonusCredits;
    const nextBoosts =
      item.kind === 'xp_boost'
        ? currentBoosts + (item.boostCharges || 0)
        : currentBoosts;

    const purchaseRecord: ShopPurchaseRecord = {
      id: `chronos_shop_${Date.now()}`,
      itemId: item.id,
      title: item.title,
      starsSpent: effectiveCost,
      purchasedAt: Date.now(),
    };

    const userPayload: Record<string, unknown> = {
      uid,
      appsUsed: arrayUnion(CHRONOS_APP_ID),
      lastSyncApp: CHRONOS_APP_ID,
      chronosPurchases: arrayUnion(purchaseRecord),
    };

    if (resolvedEmail || !userSnap.exists()) {
      userPayload.email = resolvedEmail;
    }

    if (!isSuper) {
      if (typeof userData.stars === 'number') {
        userPayload.stars = nextStars;
      } else if (typeof userData.Stars === 'number') {
        userPayload.Stars = nextStars;
      } else {
        userPayload.stars = nextStars;
      }
    }

    if (item.kind === 'plan' && item.targetPlan) {
      userPayload.chronosPlan = item.targetPlan;
      userPayload.chronosPlanMonth = monthKey;
      userPayload.chronosPlanLimit = nextLimit;
    }
    if (item.kind === 'credits') {
      userPayload.chronosBonusCredits = nextBonusCredits;
    }
    if (item.kind === 'xp_boost') {
      userPayload.chronosXpBoosts = nextBoosts;
    }
    if (!userSnap.exists()) {
      userPayload.createdAt = serverTimestamp();
      userPayload.role = 'user';
    }

    tx.set(userRef, userPayload, { merge: true });

    const existingPurchases = Array.isArray(userData.chronosPurchases)
      ? (userData.chronosPurchases as ShopPurchaseRecord[])
      : [];

    return {
      starsSpent: effectiveCost,
      updatedPlan,
      creditsUsed: isSuper ? 0 : nextUsedSoFar,
      wallet: {
        stars: nextStars,
        bonusCredits: nextBonusCredits,
        xpBoostCharges: nextBoosts,
        purchases: [...existingPurchases, purchaseRecord],
      },
    };
  }).then((outcome) => {
    if (outcome.updatedPlan) {
      writeLocalCredits({
        uid,
        monthKey,
        plan: outcome.updatedPlan,
        monthlyLimit: PLAN_LIMITS[outcome.updatedPlan].monthlyLimit,
        creditsUsed: outcome.creditsUsed,
      });
    }
    return {
      wallet: outcome.wallet,
      starsSpent: outcome.starsSpent,
      updatedPlan: outcome.updatedPlan,
    };
  });
}

export async function purchaseShopItemWithStars({
  uid,
  email,
  item,
}: {
  uid: string;
  email?: string | null;
  item: StarShopItem;
}): Promise<{ wallet: StarWalletState; starsSpent: number; updatedPlan?: CreditPlan }> {
  const docPath = `users/${uid}`;

  try {
    return await runShopTransaction({
      uid,
      email,
      item,
      writeCreditsSubdoc: item.kind === 'plan',
    });
  } catch (error) {
    // If /users/{uid}/credits/monthly is blocked by undeployed rules on the shared project,
    // retry persisting the Star deduction + chronosPlan directly on /users/{uid}.
    if (item.kind === 'plan' && isPermissionDeniedError(error)) {
      try {
        return await runShopTransaction({
          uid,
          email,
          item,
          writeCreditsSubdoc: false,
        });
      } catch (fallbackErr) {
        if (
          fallbackErr instanceof Error &&
          (fallbackErr.message.startsWith('Not enough Stars') ||
            fallbackErr.message.includes('already active'))
        ) {
          throw fallbackErr;
        }
        handleFirestoreError(fallbackErr, OperationType.WRITE, docPath);
        throw fallbackErr;
      }
    }

    if (
      error instanceof Error &&
      (error.message.startsWith('Not enough Stars') || error.message.includes('already active'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, docPath);
    throw error;
  }
}

export async function consumeBonusStudioCredit(
  uid: string,
  email: string | null | undefined,
  amount: number,
  role?: string | null
): Promise<boolean> {
  if (amount <= 0) return true;
  if (isSuperAccount(email, role)) return true;

  const docPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      const data = (snap.exists() ? snap.data() : {}) as Record<string, unknown>;
      const resolvedRole = role || (typeof data.role === 'string' ? data.role : null);
      const txEmail =
        email ||
        auth.currentUser?.email ||
        (typeof data.email === 'string' ? data.email : null);
      if (isSuperAccount(txEmail, resolvedRole)) return true;
      const currentBonus =
        typeof data.chronosBonusCredits === 'number' ? Math.max(0, data.chronosBonusCredits) : 0;
      if (currentBonus < amount) return false;

      const resolvedEmail =
        email ||
        auth.currentUser?.email ||
        (typeof data.email === 'string' ? data.email : '') ||
        '';

      const payload: Record<string, unknown> = {
        uid,
        chronosBonusCredits: currentBonus - amount,
      };
      if (resolvedEmail || !snap.exists()) {
        payload.email = resolvedEmail;
      }

      tx.set(userRef, payload, { merge: true });
      return true;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
    return false;
  }
}

export async function consumeXpBoostCharge(
  uid: string,
  email?: string | null
): Promise<boolean> {
  const userRef = doc(db, 'users', uid);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      const data = (snap.exists() ? snap.data() : {}) as Record<string, unknown>;
      const current =
        typeof data.chronosXpBoosts === 'number' ? Math.max(0, data.chronosXpBoosts) : 0;
      if (current <= 0) return false;

      const resolvedEmail =
        email ||
        auth.currentUser?.email ||
        (typeof data.email === 'string' ? data.email : '') ||
        '';

      const payload: Record<string, unknown> = {
        uid,
        chronosXpBoosts: current - 1,
      };
      if (resolvedEmail || !snap.exists()) {
        payload.email = resolvedEmail;
      }

      tx.set(userRef, payload, { merge: true });
      return true;
    });
  } catch (err) {
    console.warn('Could not consume XP boost charge:', err);
    return false;
  }
}
