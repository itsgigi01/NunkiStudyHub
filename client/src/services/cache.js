// Caché SWR mínima: datos frescos por unos segundos, dedupe de pedidos en vuelo
// (StrictMode en dev) y revalidación en segundo plano cuando el dato ya venció.
const FRESH_MS = 5000;
const store = new Map();
const inflight = new Map();
let generation = 0;

export const cacheKey = (key, params) => {
  if (!params) return key;
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .sort(([a], [b]) => a.localeCompare(b));
  return entries.length ? `${key}?${JSON.stringify(entries)}` : key;
};

export const peekCache = (key) => store.get(key)?.data;

export const clearCache = (prefix = "") => {
  generation += 1;
  for (const key of [...store.keys()]) {
    if (!prefix || key.startsWith(prefix)) store.delete(key);
  }
  for (const key of [...inflight.keys()]) {
    if (!prefix || key.startsWith(prefix)) inflight.delete(key);
  }
};

export const cachedRequest = (key, request) => {
  const entry = store.get(key);
  if (entry && Date.now() - entry.at < FRESH_MS) return Promise.resolve(entry.data);
  if (inflight.has(key)) return inflight.get(key);
  const startedAt = generation;
  const promise = request()
    .then((data) => {
      if (startedAt === generation) store.set(key, { data, at: Date.now() });
      return data;
    })
    .finally(() => { if (inflight.get(key) === promise) inflight.delete(key); });
  inflight.set(key, promise);
  return promise;
};
