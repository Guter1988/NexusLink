export class RedisMock {
  private store = new Map<string, { value: string; expiry: number }>();

  async get(key: string): Promise<string | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiry < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    const expiry = ttlSeconds ? Date.now() + ttlSeconds * 1000 : Infinity;
    this.store.set(key, { value, expiry });
  }

  async incr(key: string, ttlSeconds?: number): Promise<number> {
    const entry = this.store.get(key);
    let currentVal = 0;
    
    if (entry && entry.expiry > Date.now()) {
      currentVal = parseInt(entry.value, 10);
    }
    
    const newVal = currentVal + 1;
    const expiry = ttlSeconds ? Date.now() + ttlSeconds * 1000 : Infinity;
    this.store.set(key, { value: newVal.toString(), expiry });
    
    return newVal;
  }
}
