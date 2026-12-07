import type { CropCycle, PendingMilestone, Plot } from "@/types";

const DB_NAME = "agrocare";
const DB_VERSION = 2;
const PENDING_MILESTONES_STORE = "pending_milestones";
const CACHED_CYCLES_STORE = "cached_cycles";
const CACHED_PLOTS_STORE = "cached_plots";

export function openAgroCareDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is unavailable in this environment."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("syncQueue")) {
        db.createObjectStore("syncQueue", { keyPath: "id", autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(PENDING_MILESTONES_STORE)) {
        db.createObjectStore(PENDING_MILESTONES_STORE, { keyPath: "localId", autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(CACHED_CYCLES_STORE)) {
        db.createObjectStore(CACHED_CYCLES_STORE, { keyPath: "cycle_id" });
      }
      if (!db.objectStoreNames.contains(CACHED_PLOTS_STORE)) {
        db.createObjectStore(CACHED_PLOTS_STORE, { keyPath: "plot_id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open AgroCare database."));
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openAgroCareDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = action(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed."));
        tx.oncomplete = () => db.close();
      })
  );
}

export async function addPendingMilestone(
  item: Omit<PendingMilestone, "localId">
): Promise<number> {
  const key = await runTx<IDBValidKey>(PENDING_MILESTONES_STORE, "readwrite", (store) =>
    store.add(item)
  );
  return Number(key);
}

export async function getPendingMilestones(): Promise<PendingMilestone[]> {
  const items = await runTx<PendingMilestone[]>(PENDING_MILESTONES_STORE, "readonly", (store) =>
    store.getAll()
  );
  return items.filter((item) => item.isOfflineSynced === false);
}

export async function updatePendingMilestone(item: PendingMilestone): Promise<void> {
  await runTx(PENDING_MILESTONES_STORE, "readwrite", (store) => store.put(item));
}

export async function deletePendingMilestone(localId: number): Promise<void> {
  await runTx(PENDING_MILESTONES_STORE, "readwrite", (store) => store.delete(localId));
}

export async function saveCachedReferenceData(plots: Plot[], cycles: CropCycle[]): Promise<void> {
  const db = await openAgroCareDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([CACHED_PLOTS_STORE, CACHED_CYCLES_STORE], "readwrite");
    const plotStore = tx.objectStore(CACHED_PLOTS_STORE);
    const cycleStore = tx.objectStore(CACHED_CYCLES_STORE);
    plotStore.clear();
    cycleStore.clear();
    for (const p of plots) plotStore.put(p);
    for (const c of cycles) cycleStore.put(c);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to cache reference data."));
    };
  });
}

export async function getCachedReferenceData(): Promise<{ plots: Plot[]; cycles: CropCycle[] }> {
  const [plots, cycles] = await Promise.all([
    runTx<Plot[]>(CACHED_PLOTS_STORE, "readonly", (store) => store.getAll()),
    runTx<CropCycle[]>(CACHED_CYCLES_STORE, "readonly", (store) => store.getAll())
  ]);
  return { plots, cycles };
}
