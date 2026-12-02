import { VisualizerScene } from '../types';

const DB_NAME = 'chronos_time_journal';
const STORE_NAME = 'scenes';
const FALLBACK_KEY = 'chronos_saved_scenes_meta';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'storageKey' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
  });
}

function readFallbackList(ownerKey: string): VisualizerScene[] {
  try {
    const raw = localStorage.getItem(`${FALLBACK_KEY}_${ownerKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallbackList(ownerKey: string, scenes: VisualizerScene[]): void {
  try {
    // Avoid storing giant base64 strings in localStorage
    const compact = scenes.slice(0, 30).map((s) => ({
      ...s,
      imageUrl: s.imageUrl.startsWith('data:') ? '' : s.imageUrl,
    }));
    localStorage.setItem(`${FALLBACK_KEY}_${ownerKey}`, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveLocalScene(ownerKey: string, scene: VisualizerScene): Promise<void> {
  const record = {
    ...scene,
    storageKey: `${ownerKey}:${scene.id}`,
    ownerKey,
    createdAt: scene.createdAt || Date.now(),
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = readFallbackList(ownerKey).filter((s) => s.id !== scene.id);
    writeFallbackList(ownerKey, [record, ...existing]);
  }
}

export async function loadLocalScenes(ownerKey: string): Promise<VisualizerScene[]> {
  try {
    const db = await openDb();
    const all = await new Promise<Array<VisualizerScene & { ownerKey?: string }>>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    return all
      .filter((item) => item.ownerKey === ownerKey)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch {
    return readFallbackList(ownerKey);
  }
}

export async function getLocalSceneImage(ownerKey: string, sceneId: string): Promise<string | null> {
  try {
    const db = await openDb();
    const rec = await new Promise<{ imageUrl?: string } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(`${ownerKey}:${sceneId}`);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return rec?.imageUrl || null;
  } catch {
    return null;
  }
}

export async function deleteLocalScene(ownerKey: string, sceneId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(`${ownerKey}:${sceneId}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const remaining = readFallbackList(ownerKey).filter((s) => s.id !== sceneId);
    writeFallbackList(ownerKey, remaining);
  }
}
