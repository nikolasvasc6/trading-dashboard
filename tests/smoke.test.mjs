// Teste de fumaça do dashboard: abre o index.html num Chromium headless,
// com Firebase e Chart.js servidos localmente (nada vai para a rede nem
// para o banco real), e confere que a página carrega sem erros no
// celular (400px) e no desktop (1280px).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtures = path.join(root, 'tests', 'fixtures');
const BASE = 'https://dashboard.test/';

const SEED = {
  accountsRegistry: {
    default: { id: 'default', name: 'Conta Principal', color: '#5cb87a', createdAt: 0 },
  },
  settings: { initialBalance: 1000 },
  trades: {
    a1: { date: '2026-11-03', time: '10:00', market: 'Forex', asset: 'EURUSD', dir: 'Long', result: 120, strategy: [], gatilho: '', tf: [], notes: '' },
    a2: { date: '2026-11-04', time: '11:30', market: 'Crypto', asset: 'BTCUSDT', dir: 'Short', result: -50, strategy: [], gatilho: '', tf: [], notes: '' },
    a3: { date: '2026-11-05', time: '15:15', market: 'B3 Futuros', asset: 'WINZ26', dir: 'Long', result: 30, strategy: [], gatilho: '', tf: [], notes: '' },
  },
};

let browser;
let files;

before(async () => {
  files = {
    html: await readFile(path.join(root, 'index.html'), 'utf8'),
    app: await readFile(path.join(fixtures, 'fake-firebase-app.js'), 'utf8'),
    db: await readFile(path.join(fixtures, 'fake-firebase-database.js'), 'utf8'),
    auth: await readFile(path.join(fixtures, 'fake-firebase-auth.js'), 'utf8'),
    chart: await readFile(path.join(root, 'node_modules', 'chart.js', 'dist', 'chart.umd.js'), 'utf8'),
  };
  browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  );
});

after(async () => { await browser?.close(); });

const waitForData = (page) => page.waitForFunction(
  () => /\d+ ops/.test(document.getElementById('status-text')?.textContent || ''),
  null, { timeout: 15000 },
);

const OWNER = { uid: 'dono-teste', email: 'dono@example.com' };

// Abre a página com Firebase falso. Opções:
//   user: usuário já logado (padrão: o dono); null = deslogado.
//   deny: o banco recusa as leituras (conta que não é a do dono).
//   wait: espera os dados carregarem (padrão: true).
async function openDashboard(viewport, { user = OWNER, deny = false, wait = true } = {}) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  const blocked = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  await page.addInitScript(({ seed, user, deny }) => {
    window.__FAKE_DB__ = seed;
    window.__FAKE_AUTH__ = user;
    window.__FAKE_DB_DENY__ = deny;
  }, { seed: SEED, user, deny });
  await page.route('**/*', (route) => {
    const url = route.request().url();
    const js = (body) => route.fulfill({ contentType: 'text/javascript', body });
    if (url === BASE) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: files.html });
    if (url.endsWith('/firebasejs/10.12.0/firebase-app.js')) return js(files.app);
    if (url.endsWith('/firebasejs/10.12.0/firebase-database.js')) return js(files.db);
    if (url.endsWith('/firebasejs/10.12.0/firebase-auth.js')) return js(files.auth);
    if (url.endsWith('/Chart.js/4.4.1/chart.umd.js')) return js(files.chart);
    // Fontes e qualquer outra coisa externa: bloqueadas, o teste roda offline.
    blocked.push(url);
    return route.abort();
  });

  await page.goto(BASE, { waitUntil: 'load' });
  if (wait) await waitForData(page);
  // Recursos externos bloqueados de propósito geram "Failed to load resource";
  // isso não é erro do dashboard.
  const real = () => errors.filter((e) => !/Failed to load resource/.test(e));
  return { context, page, errors: real, blocked };
}

for (const [name, viewport] of [
  ['celular (400px)', { width: 400, height: 860 }],
  ['desktop (1280px)', { width: 1280, height: 800 }],
]) {
  test(`carrega sem erros no ${name}`, async () => {
    const { context, page, errors } = await openDashboard(viewport);
    try {
      assert.match(await page.textContent('#status-text'), /Conta Principal · 3 ops/);
      assert.equal(await page.isVisible('#auth-overlay'), false, 'a tela de login continua aberta');
      assert.equal((await page.textContent('#kpi-total')).trim(), '3');
      assert.match(await page.textContent('#kpi-winrate'), /^66\.7%$/);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      assert.ok(overflow <= 1, `a página rola na horizontal (${overflow}px a mais)`);

      assert.deepEqual(errors(), [], 'erros no console:\n' + errors().join('\n'));
    } finally {
      await context.close();
    }
  });
}

test('não escreve no banco só por abrir a página', async () => {
  const { context, page } = await openDashboard({ width: 1280, height: 800 });
  try {
    const writes = await page.evaluate(() => window.__fakeDb.writes);
    assert.deepEqual(writes, []);
  } finally {
    await context.close();
  }
});

for (const [name, viewport] of [
  ['celular (400px)', { width: 400, height: 860 }],
  ['desktop (1280px)', { width: 1280, height: 800 }],
]) {
  test(`sem login, mostra só a tela de entrada no ${name}`, async () => {
    const { context, page, errors } = await openDashboard(viewport, { user: null, wait: false });
    try {
      await page.waitForSelector('#auth-login-btn', { state: 'visible', timeout: 15000 });
      assert.equal(await page.isVisible('#auth-overlay'), true);
      // Nada é lido nem gravado no banco antes do login.
      assert.deepEqual(await page.evaluate(() => window.__fakeDb.reads), []);
      assert.deepEqual(await page.evaluate(() => window.__fakeDb.writes), []);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      assert.ok(overflow <= 1, `a página rola na horizontal (${overflow}px a mais)`);

      // Entrar com Google libera os dados.
      await page.click('#auth-login-btn');
      await waitForData(page);
      assert.equal(await page.isVisible('#auth-overlay'), false);
      assert.equal((await page.textContent('#kpi-total')).trim(), '3');
      assert.deepEqual(errors(), [], 'erros no console:\n' + errors().join('\n'));
    } finally {
      await context.close();
    }
  });
}

test('conta que não é a do dono vê acesso negado com o UID', async () => {
  const intruso = { uid: 'uid-de-outra-pessoa', email: 'outra@example.com' };
  const { context, page } = await openDashboard({ width: 400, height: 860 }, { user: intruso, deny: true, wait: false });
  try {
    await page.waitForSelector('#auth-logout-btn', { state: 'visible', timeout: 15000 });
    assert.equal(await page.textContent('#auth-title'), 'Acesso negado');
    assert.equal(await page.textContent('#auth-uid'), 'uid-de-outra-pessoa');
    assert.equal((await page.textContent('#kpi-total')).trim() === '3', false, 'mostrou dados sem permissão');
    assert.deepEqual(await page.evaluate(() => window.__fakeDb.writes), []);
  } finally {
    await context.close();
  }
});
