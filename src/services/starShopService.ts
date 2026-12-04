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
  isSuperAccount,
} from './atlasService';
import { CHRONOS_APP_ID } from './ecosystemService';
import { CreditPlan, ShopPurchaseRecord, StarShopItem, StarWalletState } from '../types';

export const STAR_SHOP_CATALOG: StarShopItem[] = [
  {
    id: 'chronos_plus_pass',
    title: 'Chronos Plus Pass',
    subtitle: 'Pro Suite + 100 Studio Renders / Month',
    description:
      'Spend shared StarVortexAI Stars to unlock every Pro study tool across your Passport account.',
    starCost: 120,
    kind: 'plan',
    targetPlan: 'plus',
    badge: 'POPULAR',
    features: [
      'ChronoLab 3D Explorer (Colosseum, Aqueduct & Giza Cutaways)',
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

function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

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
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  );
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
  const userRef = doc(db, 'users', uid);
  const creditsRef = doc(db, 'users', uid, 'credits', 'monthly');
  const docPath = `users/${uid}`;

  try {
    const result = await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      const userData = (userSnap.exists() ? userSnap.data() : {}) as Record<string, unknown>;
      const resolvedEmail =
        email ||
        auth.currentUser?.email ||
        (typeof userData.email === 'string' ? userData.email : '') ||
        '';
      const isSuper = isSuperAccount(resolvedEmail);
      const currentStars = extractStarsBalance(userData);
      const effectiveCost = isSuper ? 0 : item.starCost;

      if (!isSuper && currentStars < effectiveCost) {
        throw new Error(
          `Not enough Stars. You have ${currentStars} Stars, and ${item.title} requires ${effectiveCost} Stars.`
        );
      }

      let updatedPlan: CreditPlan | undefined;
      if (item.kind === 'plan' && item.targetPlan) {
        const creditsSnap = await tx.get(creditsRef);
        const existingCredits = (creditsSnap.exists() ? creditsSnap.data() : {}) as Record<string, unknown>;
        const existingPlan = existingCredits.plan as CreditPlan | undefined;

        if (existingPlan === item.targetPlan) {
          throw new Error(`${item.title} is already active on your account.`);
        }
        if (existingPlan === 'classroom' && item.targetPlan === 'plus' && !isSuper) {
          throw new Error('Classroom Pass is already active and includes all Chronos Plus features.');
        }

        const monthKey = getCurrentMonthKey();
        const nextLimit = PLAN_LIMITS[item.targetPlan].monthlyLimit;
        const usedSoFar =
          existingCredits.monthKey === monthKey && typeof existingCredits.creditsUsed === 'number'
            ? Math.min(nextLimit, Math.max(0, existingCredits.creditsUsed))
            : 0;

        tx.set(creditsRef, {
          uid,
          monthKey,
          plan: item.targetPlan,
          monthlyLimit: nextLimit,
          creditsUsed: isSuper ? 0 : usedSoFar,
          updatedAt: serverTimestamp(),
        });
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
        email: resolvedEmail,
        appsUsed: arrayUnion(CHRONOS_APP_ID),
        lastSyncApp: CHRONOS_APP_ID,
        chronosPurchases: arrayUnion(purchaseRecord),
      };

      if (!isSuper) {
        if (typeof userData.stars === 'number') {
          userPayload.stars = nextStars;
        } else if (typeof userData.Stars === 'number') {
          userPayload.Stars = nextStars;
        } else {
          userPayload.stars = nextStars;
        }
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
        wallet: {
          stars: nextStars,
          bonusCredits: nextBonusCredits,
          xpBoostCharges: nextBoosts,
          purchases: [...existingPurchases, purchaseRecord],
        },
      };
    });

    return result;
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith('Not enough Stars') || error.message.includes('already active'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, docPath);
    throw error;
  }
}

export async function consumeBonusStudioCredit(
  uid: string,
  email: string | null | undefined,
  amount: number
): Promise<boolean> {
  if (amount <= 0) return true;
  if (isSuperAccount(email)) return true;

  const userRef = doc(db, 'users', uid);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    const data = (snap.exists() ? snap.data() : {}) as Record<string, unknown>;
    const currentBonus =
      typeof data.chronosBonusCredits === 'number' ? Math.max(0, data.chronosBonusCredits) : 0;
    if (currentBonus < amount) return false;

    const resolvedEmail =
      email ||
      auth.currentUser?.email ||
      (typeof data.email === 'string' ? data.email : '') ||
      '';

    tx.set(
      userRef,
      {
        uid,
        email: resolvedEmail,
        chronosBonusCredits: currentBonus - amount,
      },
      { merge: true }
    );
    return true;
  });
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

      tx.set(
        userRef,
        {
          uid,
          email: resolvedEmail,
          chronosXpBoosts: current - 1,
        },
        { merge: true }
      );
      return true;
    });
  } catch (err) {
    console.warn('Could not consume XP boost charge:', err);
    return false;
  }
}
