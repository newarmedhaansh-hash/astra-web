// Optional palm photo storage in IndexedDB (this device only).
const open = () => new Promise<IDBDatabase>((ok, fail) => { const r = indexedDB.open('astra-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error) })
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((ok, fail) => { const t = db.transaction('p', mode); const r = fn(t.objectStore('p')); t.oncomplete = () => { db.close(); ok(r.result) }; t.onerror = () => { db.close(); fail(t.error) } })
}
export const putPhoto = (id: string, dataUrl: string) => run('readwrite', s => s.put(dataUrl, id))
export const getPhoto = (id: string) => run<string | undefined>('readonly', s => s.get(id))
export const deletePhoto = (id: string) => run('readwrite', s => s.delete(id))
export const clearPhotos = () => run('readwrite', s => s.clear())
