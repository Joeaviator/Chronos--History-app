/**
 * Simple persistent image cache using localStorage
 */
const CACHE_KEY = 'chronos_image_cache';
const MAX_CACHE_SIZE = 100;

interface CacheEntry {
  url: string;
  timestamp: number;
}

class ImageCache {
  private cache: Record<string, CacheEntry> = {};

  constructor() {
    this.load();
  }

  private load() {
    try {
      const stored = localStorage.getItem(CACHE_KEY);
      if (stored) {
        this.cache = JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to load image cache', e);
    }
  }

  private save() {
    try {
      // Keep only recent items if cache gets too large
      const entries = Object.entries(this.cache);
      if (entries.length > MAX_CACHE_SIZE) {
        const sorted = entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
        this.cache = Object.fromEntries(sorted.slice(0, MAX_CACHE_SIZE));
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(this.cache));
    } catch (e) {
      console.error('Failed to save image cache', e);
    }
  }

  get(prompt: string): string | null {
    const entry = this.cache[prompt];
    if (entry) {
      entry.timestamp = Date.now();
      return entry.url;
    }
    return null;
  }

  set(prompt: string, url: string) {
    this.cache[prompt] = { url, timestamp: Date.now() };
    this.save();
  }
}

export const imageCache = new ImageCache();
