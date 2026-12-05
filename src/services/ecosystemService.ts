import {
  auth,
  db,
  doc,
  getDoc,
  setDoc,
  arrayUnion,
  increment,
  serverTimestamp,
  handleFirestoreError,
  OperationType,
  User
} from '../firebase';
import { getDocFromServer } from 'firebase/firestore';
import { UserProgress } from '../types';

export const CHRONOS_APP_ID = 'Chronos';
export const PASSPORT_BASE_URL = 'https://passport.starvortexai.com/starvortex-login';
export const STARVORTEX_MAINFRAME_URL = 'https://starvortexai.com';
export const GRINDOS_XP_EVENT = 'chronos:grindos-xp';
export const GRINDOS_XP_ERROR_EVENT = 'chronos:grindos-xp-error';
const LOCAL_PROGRESS_KEY = 'chronos_local_progress';

let cachedUserEmail: string | null = null;
let cachedUserUid: string | null = null;
let confirmedDocUid: string | null = null;
let lastXpTimestamp = 0;

export interface GrindOSXpInput {
  category: 'knowledge' | 'skill' | 'relationships' | 'creation' | 'discipline';
  baseXp: number;
  shards?: number;
  label: string;
}

export interface GrindOSXpEventDetail {
  id: string;
  sourceApp: string;
  category: string;
  baseXp: number;
  shards: number;
  label: string;
  createdAt: number;
}

export interface GrindOSXpErrorDetail {
  label: string;
  message: string;
}

export interface LocalChronosProgress {
  totalPoints?: number;
  accuracy_score?: number;
  active_simulations?: number;
  unlockedEras?: string[];
  completedMissions?: string[];
  collectedArtifacts?: string[];
  forecasts_generated?: number;
  timeline_events_tracked?: number;
}

export const DEFAULT_PROGRESS: Omit<UserProgress, 'uid'> = {
  unlockedEras: ['Stone Age'],
  completedMissions: [],
  collectedArtifacts: [],
  totalPoints: 0,
  forecasts_generated: 0,
  accuracy_score: 100,
  timeline_events_tracked: 0,
  active_simulations: 0,
};

export function readLocalProgress(): LocalChronosProgress | null {
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as LocalChronosProgress;
  } catch {
    return null;
  }
}

export function clearLocalProgress(): void {
  try {
    localStorage.removeItem(LOCAL_PROGRESS_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function buildPassportLoginUrl(): string {
  const redirectUri = `${window.location.origin}/passport-login-success`;
  const url = new URL(PASSPORT_BASE_URL);
  url.searchParams.set('client_id', CHRONOS_APP_ID);
  url.searchParams.set('redirect_uri', redirectUri);
  return url.toString();
}

export const syncEcosystemUser = async (user: User, appName: string = CHRONOS_APP_ID) => {
  if (!user) return;
  const docPath = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);

  try {
    const docSnap = await getDocFromServer(docRef).catch(() => getDoc(docRef));
    const existingData = docSnap.exists() ? docSnap.data() : null;

    const resolvedEmail =
      user.email || (typeof existingData?.email === 'string' ? existingData.email : '') || '';
    if (resolvedEmail) {
      cachedUserUid = user.uid;
      cachedUserEmail = resolvedEmail;
    }
    const resolvedDisplayName =
      user.displayName ?? (typeof existingData?.displayName === 'string' ? existingData.displayName : null);
    const resolvedPhotoURL =
      user.photoURL ?? (typeof existingData?.photoURL === 'string' ? existingData.photoURL : null);

    const payload: Record<string, unknown> = {
      uid: user.uid,
      lastLogin: serverTimestamp(),
      lastSyncApp: appName,
      appsUsed: arrayUnion(appName),
    };

    if (resolvedEmail || !existingData) {
      payload.email = resolvedEmail;
    }
    if (resolvedDisplayName !== null) {
      payload.displayName = resolvedDisplayName;
    }
    if (resolvedPhotoURL !== null) {
      payload.photoURL = resolvedPhotoURL;
    }

    if (!existingData) {
      payload.createdAt = serverTimestamp();
      payload.role = 'user';
    }

    await setDoc(docRef, payload, { merge: true });
    confirmedDocUid = user.uid;
  } catch (error) {
    console.error('Ecosystem Sync Failed:', error);
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
};

export const grantGrindOSXp = async ({
  category,
  baseXp,
  shards,
  label,
}: GrindOSXpInput): Promise<boolean> => {
  const user = auth.currentUser;
  if (!user) return false;

  const cleanXp = Math.max(1, Math.round(baseXp));
  const cleanShards =
    typeof shards === 'number' && Number.isFinite(shards)
      ? Math.max(0, Math.round(shards))
      : Math.max(1, Math.round(cleanXp / 6));
  const now = Math.max(Date.now(), lastXpTimestamp + 1);
  lastXpTimestamp = now;
  const entry: GrindOSXpEventDetail = {
    id: `chronos_${now}`,
    sourceApp: CHRONOS_APP_ID,
    category,
    baseXp: cleanXp,
    shards: cleanShards,
    label,
    createdAt: now,
  };

  const docPath = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  let resolvedEmail =
    user.email || (cachedUserUid === user.uid ? cachedUserEmail : null) || null;
  let docExists = confirmedDocUid === user.uid;

  if (!resolvedEmail || !docExists) {
    try {
      const existingSnap = await getDocFromServer(docRef).catch(() => getDoc(docRef));
      if (existingSnap.exists()) {
        docExists = true;
        confirmedDocUid = user.uid;
        const existingEmail = existingSnap.data()?.email;
        if (typeof existingEmail === 'string' && existingEmail.trim()) {
          resolvedEmail = existingEmail.trim();
          cachedUserUid = user.uid;
          cachedUserEmail = resolvedEmail;
        }
      }
    } catch {
      // ignore fallback read errors
    }
  }

  const payload: Record<string, unknown> = {
    uid: user.uid,
    appsUsed: arrayUnion(CHRONOS_APP_ID),
    lastSyncApp: CHRONOS_APP_ID,
    externalXpQueue: arrayUnion(entry),
  };

  if (resolvedEmail) {
    payload.email = resolvedEmail;
  } else if (!docExists) {
    payload.email = '';
  }

  if (!docExists) {
    payload.createdAt = serverTimestamp();
    payload.lastLogin = serverTimestamp();
    payload.role = 'user';
  }

  try {
    await setDoc(docRef, payload, { merge: true });
    confirmedDocUid = user.uid;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<GrindOSXpEventDetail>(GRINDOS_XP_EVENT, { detail: entry })
      );
    }
    return true;
  } catch (error) {
    console.error('GrindOS XP Bridge Sync Failed:', error);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<GrindOSXpErrorDetail>(GRINDOS_XP_ERROR_EVENT, {
          detail: {
            label,
            message:
              error instanceof Error
                ? error.message
                : 'Unable to sync XP to GrindOS right now.',
          },
        })
      );
    }
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
};

export const syncChronosProgressOnLogin = async (uid: string) => {
  if (!uid) return;
  const docPath = `users/${uid}/progress/data`;
  const progressRef = doc(db, 'users', uid, 'progress', 'data');

  try {
    const [docSnap, localProgress] = await Promise.all([
      getDocFromServer(progressRef).catch(() => getDoc(progressRef)),
      Promise.resolve(readLocalProgress()),
    ]);

    const exists = docSnap.exists();
    const existing = exists ? (docSnap.data() as Partial<UserProgress>) : null;
    const offlinePoints =
      localProgress?.totalPoints && localProgress.totalPoints > 0
        ? Math.round(localProgress.totalPoints)
        : 0;

    if (!exists) {
      const initialData: UserProgress = {
        uid,
        unlockedEras: Array.from(new Set([...DEFAULT_PROGRESS.unlockedEras, ...(localProgress?.unlockedEras || [])])),
        completedMissions: Array.from(new Set(localProgress?.completedMissions || [])),
        collectedArtifacts: Array.from(new Set(localProgress?.collectedArtifacts || [])),
        totalPoints: Math.max(0, Number(localProgress?.totalPoints || 0)),
        forecasts_generated: Math.max(0, Number(localProgress?.forecasts_generated || 0)),
        accuracy_score: typeof localProgress?.accuracy_score === 'number'
          ? Math.min(100, Math.max(0, Math.round(localProgress.accuracy_score)))
          : DEFAULT_PROGRESS.accuracy_score,
        timeline_events_tracked: Math.max(0, Number(localProgress?.timeline_events_tracked || 0)),
        active_simulations: Math.max(0, Number(localProgress?.active_simulations || 0)),
      };
      await setDoc(progressRef, initialData, { merge: true });
      if (localProgress) clearLocalProgress();
      if (offlinePoints > 0) {
        grantGrindOSXp({
          category: 'knowledge',
          baseXp: offlinePoints,
          label: 'Synced Pre-Login Chronos Progress',
        }).catch(() => {});
      }
      return;
    }

    if (localProgress) {
      const updatePayload: Record<string, unknown> = {
        uid,
      };
      if (localProgress.unlockedEras?.length) {
        updatePayload.unlockedEras = arrayUnion(...localProgress.unlockedEras);
      }
      if (localProgress.completedMissions?.length) {
        updatePayload.completedMissions = arrayUnion(...localProgress.completedMissions);
      }
      if (localProgress.collectedArtifacts?.length) {
        updatePayload.collectedArtifacts = arrayUnion(...localProgress.collectedArtifacts);
      }
      if (localProgress.totalPoints && localProgress.totalPoints > 0) {
        updatePayload.totalPoints = increment(localProgress.totalPoints);
      }
      if (localProgress.forecasts_generated && localProgress.forecasts_generated > 0) {
        updatePayload.forecasts_generated = increment(localProgress.forecasts_generated);
      }
      if (localProgress.timeline_events_tracked && localProgress.timeline_events_tracked > 0) {
        updatePayload.timeline_events_tracked = increment(localProgress.timeline_events_tracked);
      }
      if (localProgress.active_simulations && localProgress.active_simulations > 0) {
        updatePayload.active_simulations = increment(localProgress.active_simulations);
      }
      if (typeof localProgress.accuracy_score === 'number' && typeof existing?.accuracy_score === 'number') {
        updatePayload.accuracy_score = Math.round((existing.accuracy_score + localProgress.accuracy_score) / 2);
      }

      await setDoc(progressRef, updatePayload, { merge: true });
      clearLocalProgress();
      if (offlinePoints > 0) {
        grantGrindOSXp({
          category: 'knowledge',
          baseXp: offlinePoints,
          label: 'Synced Pre-Login Chronos Progress',
        }).catch(() => {});
      }
    }
  } catch (error) {
    console.error('Chronos Progress Sync Failed:', error);
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
};
