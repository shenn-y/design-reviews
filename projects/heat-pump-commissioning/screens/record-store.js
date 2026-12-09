(() => {
  'use strict';
  const files = new Map();
  const rows = new Map();
  let db;
  let loaded = false;
  let storageWarning = false;
  function warn() {
    if (storageWarning) return;
    storageWarning = true;
    document.dispatchEvent(new Event('heat:storage-unavailable'));
  }
  function mapImages(images, convert) {
    return new Map([...images].map(([key, list]) => [key, list.map(convert)]));
  }
  function photoURL(file) {
    const url = URL.createObjectURL(file);
    files.set(url, file);
    return url;
  }
  function releasePhoto(url) {
    if (files.delete(url)) URL.revokeObjectURL(url);
  }
  // These two editable examples reproduce the initial Pixso list. Saved records
  // use the same keys when edited or submitted, so an example never reappears.
  for (const [i, sn] of ['7019Q2C30E3202','7019Q2C30E3203'].entries()) {
    const key = 'example-' + i;
    rows.set(key, {key, sn, status:'draft', updated:-i, name:'Heat Pump-A02', plant:'Schonefeld Power Plant',
      fields:{sn, model:'STU1-C16R290', outSN:sn}, completed:new Set(), checks:new Map(), images:new Map()});
  }
  const ready = new Promise(resolve => {
    let request;
    try { request = indexedDB.open('heat-pump-commissioning-records', 1); }
    catch { resolve(); return; }
    request.onupgradeneeded = () => request.result.createObjectStore('records', {keyPath:'key'});
    request.onerror = () => resolve();
    request.onsuccess = () => {
      db = request.result;
      const read = db.transaction('records').objectStore('records').getAll();
      read.onsuccess = () => {
        for (const record of read.result) {
          record.images = mapImages(record.images, item => item instanceof Blob ? photoURL(item) : item);
          rows.set(record.key, record);
        }
        resolve();
      };
      read.onerror = () => { db.close(); db = null; resolve(); };
    };
  }).then(() => { loaded = true; });
  function save(record) {
    rows.set(record.key, record);
    if (!db) { warn(); return; }
    const images = mapImages(record.images, src => files.get(src) || src);
    try {
      const tx = db.transaction('records', 'readwrite');
      tx.objectStore('records').put({...record, images});
      tx.onabort = warn;
    } catch { warn(); }
  }
  function list(status) {
    return [...rows.values()].filter(row => row.status === status).sort((a,b) => b.updated - a.updated);
  }
  window.heatRecords = {ready, get loaded(){return loaded;}, list, save, photoURL, releasePhoto};
})();
