// Browser-only: remembers a folder on the admin's computer (chosen once) and
// writes backup ZIPs straight into it. Uses the File System Access API, which
// Chrome and Edge support; other browsers fall back to a normal download.

const DB_NAME = "taib-compass";
const STORE = "handles";
const KEY = "backupDir";

export function isFolderBackupSupported() {
  return typeof window !== "undefined" && "showDirectoryPicker" in window;
}

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getBackupFolder() {
  if (!isFolderBackupSupported()) return null;
  try {
    return (await idb("readonly", (s) => s.get(KEY))) || null;
  } catch {
    return null;
  }
}

export async function chooseBackupFolder() {
  const handle = await window.showDirectoryPicker({ id: "taib-backup", mode: "readwrite", startIn: "desktop" });
  await idb("readwrite", (s) => s.put(handle, KEY));
  return handle;
}

export async function forgetBackupFolder() {
  await idb("readwrite", (s) => s.delete(KEY));
}

// Must be called directly from a click, before any await on the network,
// because the browser only shows the permission prompt during a user gesture.
export async function ensureWritable(handle) {
  const opts = { mode: "readwrite" };
  if ((await handle.queryPermission(opts)) === "granted") return true;
  return (await handle.requestPermission(opts)) === "granted";
}

export async function writeToFolder(handle, filename, blob) {
  const file = await handle.getFileHandle(filename, { create: true });
  const out = await file.createWritable();
  await out.write(blob);
  await out.close();
}
