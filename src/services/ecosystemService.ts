import {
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
const LOCAL_PROGRESS_KEY = 'chronos_local_progress';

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

    const resolvedEmail = user.email || (typeof existingData?.email === 'string' ? existingData.email : undefined);
    const resolvedDisplayName = user.displayName ?? (typeof existingData?.displayName === 'string' ? existingData.displayName : null);
    const resolvedPhotoURL = user.photoURL ?? (typeof existingData?.photoURL === 'string' ? existingData.photoURL : null);

    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName: resolvedDisplayName,
      photoURL: resolvedPhotoURL,
      lastLogin: serverTimestamp(),
      lastSyncApp: appName,
      appsUsed: arrayUnion(appName),
    };

    if (resolvedEmail) {
      payload.email = resolvedEmail;
    }

    if (!existingData) {
      payload.createdAt = serverTimestamp();
      payload.role = 'user';
    }

    await setDoc(docRef, payload, { merge: true });
  } catch (error) {
    console.error('Ecosystem Sync Failed:', error);
    handleFirestoreError(error, OperationType.WRITE, docPath);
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
    }
  } catch (error) {
    console.error('Chronos Progress Sync Failed:', error);
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
};
