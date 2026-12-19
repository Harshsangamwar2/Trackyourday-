const DB_NAME = "trackyourday-db";
const DB_VERSION = 1;
const STORE = "app";
const HABITS_KEY = "habits";

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("IndexedDB is unavailable"));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getHabits() {
  const db = await openDatabase();
  try {
    const stored = await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).get(HABITS_KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (Array.isArray(stored)) return stored;

    // One-time migration: preserve existing localStorage data before using the seed list.
    const legacy = localStorage.getItem("trackyourday-habits");
    const migrated = legacy ? JSON.parse(legacy) : null;
    const initial = Array.isArray(migrated) ? migrated : [
      { id: "seed-1", name: "Read for 20 minutes", completedDates: [] },
      { id: "seed-2", name: "Review lecture notes", completedDates: [] },
      { id: "seed-3", name: "No phone before bed", completedDates: [] },
    ];
    await saveHabits(initial);
    return initial;
  } finally {
    db.close();
  }
}

export async function saveHabits(habits) {
  const db = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(habits, HABITS_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
