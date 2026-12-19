// Substituto do firebase-auth.js usado só nos testes. Nada vai para o Google.
// O usuário inicial vem de window.__FAKE_AUTH__ (null = deslogado).
// signInWithPopup entra com window.__FAKE_AUTH_LOGIN__ (ou um dono de exemplo).
let current = window.__FAKE_AUTH__ ?? null;
const listeners = new Set();
const notify = () => { for (const cb of [...listeners]) cb(current); };

window.__fakeAuth = { signIns: 0, signOuts: 0 };

export function getAuth() {
  return { get currentUser() { return current; } };
}
export class GoogleAuthProvider {}
export function onAuthStateChanged(_auth, cb) {
  listeners.add(cb);
  queueMicrotask(() => cb(current));
  return () => listeners.delete(cb);
}
export async function signInWithPopup() {
  window.__fakeAuth.signIns++;
  current = window.__FAKE_AUTH_LOGIN__ || { uid: 'dono-teste', email: 'dono@example.com' };
  notify();
  return { user: current };
}
export async function signOut() {
  window.__fakeAuth.signOuts++;
  current = null;
  notify();
}
