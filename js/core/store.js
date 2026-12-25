'use strict';

const BIG_CHUNKS = 800;
const DB_NAME = 'pebble-worlds', DB_LEGACY = 'kamni-worlds', DB_STORES = ['meta', 'data', 'plans'];
const Store = {
  db: null, mem: { meta: new Map(), data: new Map(), plans: new Map() }, persistent: false,

  init() {
    return new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, 2);
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const n of DB_STORES) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: 'id' });
        };
        req.onsuccess = () => { this.db = req.result; this.persistent = true; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(g => { this.durable = g; }).catch(() => { }); } catch (e) { } this.migrateLegacy().catch(() => {}).then(() => resolve(true)); };
        req.onerror = () => resolve(false);
        req.onblocked = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  },

  async migrateLegacy() {
    const old = await new Promise(res => {
      const r = indexedDB.open(DB_LEGACY);
      r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
    });
    if (!old) return;
    const names = DB_STORES.filter(n => old.objectStoreNames.contains(n));
    let ok = true;
    if (names.length) {
      const all = await new Promise((res, rej) => {
        const tx = old.transaction(names), out = {};
        names.forEach(n => { const r = tx.objectStore(n).getAll(); r.onsuccess = () => { out[n] = r.result; }; });
        tx.oncomplete = () => res(out); tx.onerror = tx.onabort = () => rej(tx.error);
      });
      const have = await new Promise(res => { const r = this.db.transaction('meta').objectStore('meta').getAllKeys(); r.onsuccess = () => res(new Set(r.result)); r.onerror = () => res(new Set()); });
      const skip = new Set((all.meta || []).filter(m => have.has(m.id)).map(m => m.id));
      try {
        await this._tx(names, 'readwrite', tx => {
          for (const n of names) for (const rec of all[n]) if (!skip.has(rec.id)) tx.objectStore(n).put(rec);
        });
      } catch (e) { ok = false; }
    }
    old.close();
    if (ok) indexedDB.deleteDatabase(DB_LEGACY);
  },
  _tx(stores, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(stores, mode);
      let out;
      tx.oncomplete = () => resolve(out);
      tx.onerror = tx.onabort = () => reject(tx.error);
      out = fn(tx);
    });
  },
  _get(store, id) {
    return new Promise((resolve, reject) => {
      const r = this.db.transaction(store).objectStore(store).get(id);
      r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
    });
  },
  async list() {
    let metas;
    if (this.db) {
      metas = await new Promise((resolve, reject) => {
        const r = this.db.transaction('meta').objectStore('meta').getAll();
        r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
      });
    } else metas = [...this.mem.meta.values()];
    return metas.sort((a, b) => b.modified - a.modified);
  },
  async load(id) {
    if (this.db) {
      const [meta, data] = await Promise.all([this._get('meta', id), this._get('data', id)]);
      return meta && data ? { meta, data: data.bin ? Object.assign(unpackWorld(data.bin).data, { rng: data.rng }) : data.data } : null;
    }
    const meta = this.mem.meta.get(id);
    return meta ? { meta, data: this.mem.data.get(id) } : null;
  },
  async save(meta, data) {
    if (this.db) {
      await this._tx(['meta', 'data'], 'readwrite', tx => {
        tx.objectStore('meta').put(meta);
        tx.objectStore('data').put(data.chunks.length > BIG_CHUNKS ? { id: meta.id, bin: packWorld(data, ''), rng: data.rng } : { id: meta.id, data });
      });
    } else { this.mem.meta.set(meta.id, meta); this.mem.data.set(meta.id, data); }
  },
  async remove(id) {
    if (this.db) {
      await this._tx(['meta', 'data'], 'readwrite', tx => {
        tx.objectStore('meta').delete(id); tx.objectStore('data').delete(id);
      });
    } else { this.mem.meta.delete(id); this.mem.data.delete(id); }
  },

  async plans() {
    let l;
    if (this.db) l = await new Promise((res, rej) => { const r = this.db.transaction('plans').objectStore('plans').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    else l = [...this.mem.plans.values()];
    return l.sort((a, b) => b.created - a.created);
  },
  async savePlan(p) {
    if (this.db) await this._tx(['plans'], 'readwrite', tx => { tx.objectStore('plans').put(p); });
    else this.mem.plans.set(p.id, p);
  },
  async removePlan(id) {
    if (this.db) await this._tx(['plans'], 'readwrite', tx => { tx.objectStore('plans').delete(id); });
    else this.mem.plans.delete(id);
  },
  newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
};
