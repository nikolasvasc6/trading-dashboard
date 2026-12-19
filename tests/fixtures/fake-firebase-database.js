// Substituto em memória do firebase-database.js, usado só nos testes.
// Implementa o pedaço da API que o index.html usa: getDatabase, ref, onValue,
// push, set, update, remove. O estado inicial vem de window.__FAKE_DB__.
const tree = structuredClone(window.__FAKE_DB__ || {});
const listeners = new Set();
let counter = 0;

const parts = (path) => String(path || '').split('/').filter(Boolean);
function getAt(path) {
  let node = tree;
  for (const p of parts(path)) {
    if (node == null || typeof node !== 'object') return null;
    node = node[p];
  }
  return node === undefined ? null : node;
}
function setAt(path, value) {
  const ps = parts(path);
  let node = tree;
  ps.slice(0, -1).forEach((p) => {
    if (node[p] == null || typeof node[p] !== 'object') node[p] = {};
    node = node[p];
  });
  const last = ps[ps.length - 1];
  if (value === null || value === undefined) delete node[last];
  else node[last] = structuredClone(value);
}
function snapshot(path) {
  const v = getAt(path);
  return { val: () => (v == null ? null : structuredClone(v)), exists: () => v != null };
}
function notify() {
  for (const l of [...listeners]) l.cb(snapshot(l.path));
}

window.__fakeDb = { tree, writes: [], reads: [] };

export function getDatabase() { return {}; }
export function ref(_db, path = '') { return { path: parts(path).join('/') }; }
// Imita as regras do banco: se window.__FAKE_DB_DENY__ for true, toda leitura
// falha com PERMISSION_DENIED, como acontece com uma conta que não é a do dono.
export function onValue(r, cb, errOrOpts, maybeOpts) {
  const opts = typeof errOrOpts === 'object' ? errOrOpts : maybeOpts || {};
  const onErr = typeof errOrOpts === 'function' ? errOrOpts : null;
  window.__fakeDb.reads.push(r.path);
  if (window.__FAKE_DB_DENY__) {
    const err = Object.assign(new Error('permission_denied at /' + r.path), { code: 'PERMISSION_DENIED' });
    queueMicrotask(() => onErr && onErr(err));
    return () => {};
  }
  const entry = { path: r.path, cb };
  queueMicrotask(() => cb(snapshot(r.path)));
  if (opts.onlyOnce) return () => {};
  listeners.add(entry);
  return () => listeners.delete(entry);
}
export async function set(r, value) {
  window.__fakeDb.writes.push(['set', r.path]);
  setAt(r.path, value); notify();
}
export async function update(r, values) {
  window.__fakeDb.writes.push(['update', r.path]);
  for (const [k, v] of Object.entries(values)) setAt(r.path + '/' + k, v);
  notify();
}
export async function remove(r) {
  window.__fakeDb.writes.push(['remove', r.path]);
  setAt(r.path, null); notify();
}
export async function push(r, value) {
  const key = 'test' + String(++counter).padStart(4, '0');
  window.__fakeDb.writes.push(['push', r.path]);
  setAt(r.path + '/' + key, value); notify();
  return { key };
}
