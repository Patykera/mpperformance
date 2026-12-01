import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig } from './config.js';

/* ================= utilidades ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fmt = (n, d = 1) => n == null || !isFinite(n) ? '–' : n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const sg = n => n > 0 ? '+' : n < 0 ? '−' : '';
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => iso(new Date());
const dt = s => new Date(s + 'T12:00:00');
const fdate = s => s ? s.split('-').reverse().join('/') : '–';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ageAt = (b, d) => b && d ? (dt(d) - dt(b)) / (365.25 * 864e5) : null;
const daysAgo = s => Math.round((dt(today()) - dt(s)) / 864e5);
const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR');
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 3000); };
const note = m => { const n = $('#note'); n.textContent = m || ''; n.hidden = !m; };
const ROLE = { mod: 'Moderador', prof: 'Professor', atleta: 'Atleta', pai: 'Pais', inativo: 'Inativo' };

/* ================= testes e cálculos ================= */
const T = [
  { g: 'Antropometria', items: [{ k: 'peso', l: 'Massa corporal', u: 'kg', b: 0, d: 1 }, { k: 'est', l: 'Estatura', u: 'cm', b: 0, d: 1 }, { k: 'sent', l: 'Altura sentado', u: 'cm', b: 0, d: 1 }] },
  { g: 'Saltos', items: [{ k: 'cmj', l: 'CMJ', u: 'cm', b: 1, d: 1 }, { k: 'sj', l: 'SJ', u: 'cm', b: 1, d: 1 }, { k: 'cmjd', l: 'CMJ unip. D', u: 'cm', b: 1, d: 1 }, { k: 'cmje', l: 'CMJ unip. E', u: 'cm', b: 1, d: 1 }, { k: 'sh', l: 'Salto horizontal', u: 'cm', b: 1, d: 0 }] },
  { g: 'Velocidade e agilidade', items: [{ k: 's10', l: 'Sprint 10 m', u: 's', b: -1, d: 2 }, { k: 's20', l: 'Sprint 20 m', u: 's', b: -1, d: 2 }, { k: 'quad', l: 'Agilidade quadrado', u: 's', b: -1, d: 2 }] },
  { g: 'Mobilidade e flexibilidade', items: [{ k: 'wells', l: 'Wells', u: 'cm', b: 1, d: 0 }, { k: 'dfd', l: 'Dorsiflexão D', u: '°', b: 1, d: 0 }, { k: 'dfe', l: 'Dorsiflexão E', u: '°', b: 1, d: 0 }] },
  { g: 'Resistência', items: [{ k: 'leger', l: 'Leger estágio', u: 'est.', b: 1, d: 0 }, { k: 'vo2', l: 'VO2máx', u: 'ml/kg/min', b: 1, d: 1 }] },
  { g: 'Força', items: [{ k: 'prd', l: 'Preensão D', u: 'kg', b: 1, d: 1 }, { k: 'pre', l: 'Preensão E', u: 'kg', b: 1, d: 1 }] }
];
const ALL = T.flatMap(g => g.items), BYK = Object.fromEntries(ALL.map(t => [t.k, t]));
const PRESETS = { 'Bateria Safor': ['peso', 'est', 'sent', 'wells', 'sh', 'quad', 'vo2'], 'Antropometria': ['peso', 'est', 'sent'], 'Saltos e velocidade': ['cmj', 'cmjd', 'cmje', 's10', 's20'], 'Resistência': ['leger', 'vo2'] };

function derive(a, ev) {
  const v = ev.v || {}, r = {}, A = ageAt(a && a.birth, ev.date); r.age = A;
  if (v.peso && v.est) r.imc = v.peso / ((v.est / 100) ** 2);
  if (a && v.peso && v.est && v.sent && A != null && A >= 8 && A < 18) {
    const W = v.peso, H = v.est, SH = v.sent, LL = H - SH;
    r.mo = a.sex === 'F' ? -9.376 + 0.0001882 * LL * SH + 0.0022 * A * LL + 0.005841 * A * SH - 0.002658 * A * W + 0.07693 * (W / H * 100)
      : -9.236 + 0.0002708 * LL * SH - 0.001663 * A * LL + 0.007216 * A * SH + 0.02292 * (W / H * 100);
    r.apvc = A - r.mo; const m = a.sex === 'F' ? 12 : 14; r.mat = r.apvc < m - 1 ? 'Precoce' : r.apvc > m + 1 ? 'Atrasado' : 'Normal';
  }
  return r;
}
const legerVO2 = (stage, age) => { if (stage == null || age == null) return null; const A = Math.min(18, Math.max(6, Math.floor(age))), V = 8 + 0.5 * stage; return 31.025 + 3.238 * V - 3.248 * A + 0.1536 * A * V; };

/* ================= Firebase ================= */
const S = { cats: {}, ath: {}, evals: {}, ses: {}, users: {}, invites: {}, me: null, user: null, unsub: [], tab: ls.get('mp-tab') || 'inicio', cat: ls.get('mp-cat'), dirty: false, dr: null, tdr: null, detail: null, imp: null, signingUp: false };
const view = $('#view');
const configured = firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== 'COLE_AQUI';
let auth = null, db = null;
if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch (e) { db = initializeFirestore(app, {}); }
}

function apply(map) { return s => s.docChanges().forEach(ch => { if (ch.type === 'removed') delete map[ch.doc.id]; else map[ch.doc.id] = { id: ch.doc.id, ...ch.doc.data() }; }); }
function sub(q, fn) { S.unsub.push(onSnapshot(q, s => { fn(s); queue(); }, e => { console.error(e); note('Não foi possível carregar parte dos dados (' + (e.code || 'erro') + ').'); })); }
function stopSubs() { S.unsub.forEach(u => u()); S.unsub = []; S.cats = {}; S.ath = {}; S.evals = {}; S.ses = {}; S.users = {}; S.invites = {}; }
function startSubs() {
  stopSubs(); const me = S.me;
  sub(collection(db, 'cats'), apply(S.cats));
  if (me.role === 'mod') {
    sub(collection(db, 'athletes'), apply(S.ath)); sub(collection(db, 'evals'), apply(S.evals)); sub(collection(db, 'sessions'), apply(S.ses));
    sub(collection(db, 'users'), apply(S.users)); sub(collection(db, 'invites'), apply(S.invites));
  } else if (me.role === 'prof') {
    (me.cats || []).forEach(c => {
      sub(query(collection(db, 'athletes'), where('catId', '==', c)), apply(S.ath));
      sub(query(collection(db, 'evals'), where('catId', '==', c)), apply(S.evals));
      sub(query(collection(db, 'sessions'), where('catId', '==', c)), apply(S.ses));
    });
  }
}
let qd = 0;
function queue() { if (qd) return; qd = requestAnimationFrame(() => { qd = 0; if (S.dirty && (S.tab === 'chamada' || S.tab === 'testes')) { note('Há dados novos de outra pessoa. Salve o que está editando para ver.'); return; } render(); }); }

/* ================= autenticação ================= */
async function boot() {
  if (!configured) { view.innerHTML = `<section class="card auth"><h2>Configuração pendente</h2><p>Falta colar o firebaseConfig no arquivo config.js.</p></section>`; return; }
  onAuthStateChanged(auth, async u => {
    S.user = u; S.me = null;
    if (!u) { stopSubs(); $('#tabs').hidden = true; $('#who').innerHTML = ''; return authView(); }
    if (S.signingUp) return;
    await loadMe();
  });
}
async function loadMe() {
  try {
    const s = await getDoc(doc(db, 'users', S.user.uid));
    if (!s.exists()) { view.innerHTML = `<section class="card auth"><h2>Conta sem perfil</h2><p>Esta conta ainda não tem acesso liberado. Fale com o Marcio.</p><button data-act="logout">Sair</button></section>`; return; }
    S.me = { id: s.id, ...s.data() };
    if (S.me.role === 'inativo') { view.innerHTML = `<section class="card auth"><h2>Acesso desativado</h2><p>Fale com o Marcio para liberar de novo.</p><button data-act="logout">Sair</button></section>`; return; }
    if (S.me.role === 'atleta' || S.me.role === 'pai') { shell(); return portalView(); }
    startSubs(); shell(); render();
  } catch (e) { console.error(e); view.innerHTML = `<section class="card auth"><h2>Sem conexão</h2><p>Não consegui carregar seu perfil. Verifique a internet e recarregue.</p></section>`; }
}
async function authView(mode) {
  let setup = true;
  try { setup = (await getDoc(doc(db, 'meta', 'setup'))).exists(); } catch (e) { setup = true; }
  mode = mode || (setup ? 'login' : 'setup');
  const f = (n, l, t = 'text', x = '') => `<label>${l}<input name="${n}" type="${t}" required ${x}></label>`;
  view.innerHTML = `<section class="card auth">
   ${mode === 'setup' ? `<h2>Configuração inicial</h2><p class="muted">Crie a conta do moderador. Só a primeira conta criada vira moderador.</p><form id="fSetup" class="grid">${f('name', 'Seu nome')}${f('email', 'E-mail', 'email', 'autocomplete="email"')}${f('pass', 'Senha (mín. 6)', 'password', 'minlength="6" autocomplete="new-password"')}<button class="pri full">Criar moderador</button></form>` : ''}
   ${mode === 'login' ? `<h2>Entrar</h2><form id="fLogin" class="grid">${f('email', 'E-mail', 'email', 'autocomplete="email"')}${f('pass', 'Senha', 'password', 'autocomplete="current-password"')}<button class="pri full">Entrar</button></form>
     <div class="actions" style="margin-top:12px"><button data-act="auth" data-m="invite">Tenho um código de convite</button><button data-act="reset">Esqueci a senha</button></div>` : ''}
   ${mode === 'invite' ? `<h2>Criar conta com convite</h2><form id="fInvite" class="grid">${f('code', 'Código do convite', 'text', 'autocapitalize="characters"')}${f('name', 'Nome completo')}${f('email', 'E-mail', 'email', 'autocomplete="email"')}${f('pass', 'Crie uma senha (mín. 6)', 'password', 'minlength="6" autocomplete="new-password"')}
     <label class="full" style="display:flex;gap:8px;align-items:flex-start;color:var(--ink)"><input type="checkbox" name="lgpd" required style="width:auto;min-height:0;margin-top:4px">Autorizo o uso dos dados de treino e avaliação para acompanhamento esportivo, conforme a LGPD. Para atletas menores, o responsável autoriza.</label>
     <button class="pri full">Criar conta</button></form><div class="actions" style="margin-top:12px"><button data-act="auth" data-m="login">Já tenho conta</button></div>` : ''}
  </section>`;
}
async function doSetup(d) {
  S.signingUp = true;
  try {
    const c = await createUserWithEmailAndPassword(auth, d.email.trim(), d.pass);
    const b = writeBatch(db);
    b.set(doc(db, 'users', c.user.uid), { name: d.name.trim(), email: d.email.trim(), role: 'mod', cats: [], athletes: [], createdAt: Date.now() });
    b.set(doc(db, 'meta', 'setup'), { by: c.user.uid, at: Date.now() });
    await b.commit(); S.user = c.user; S.signingUp = false; await loadMe(); toast('Moderador criado. Bem-vindo!');
  } catch (e) { S.signingUp = false; toast(errMsg(e)); }
}
async function doInvite(d) {
  const code = d.code.trim().toUpperCase(); S.signingUp = true; let cred = null;
  try {
    cred = await createUserWithEmailAndPassword(auth, d.email.trim(), d.pass);
    const inv = await getDoc(doc(db, 'invites', code));
    if (!inv.exists() || inv.data().used) throw { code: 'invite/invalid' };
    const I = inv.data(), b = writeBatch(db);
    b.set(doc(db, 'users', cred.user.uid), { name: d.name.trim(), email: d.email.trim(), role: I.role, cats: I.cats || [], athletes: I.athletes || [], invite: code, consent: Date.now(), createdAt: Date.now() });
    b.update(doc(db, 'invites', code), { used: true, usedBy: cred.user.uid, usedAt: Date.now() });
    await b.commit(); S.user = cred.user; S.signingUp = false; await loadMe(); toast('Conta criada!');
  } catch (e) {
    S.signingUp = false;
    if (cred) { try { await cred.user.delete(); } catch (x) { await signOut(auth); } }
    toast(errMsg(e));
  }
}
function errMsg(e) {
  const c = e && e.code || '';
  return ({ 'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'E-mail ou senha incorretos.', 'auth/email-already-in-use': 'Este e-mail já tem conta. Use "Entrar".', 'auth/weak-password': 'Senha fraca: use pelo menos 6 caracteres.', 'auth/invalid-email': 'E-mail inválido.', 'invite/invalid': 'Código de convite inválido ou já usado.', 'permission-denied': 'Sem permissão para esta ação.', 'auth/network-request-failed': 'Sem internet.', 'auth/operation-not-allowed': 'Login por e-mail desativado no Firebase. Ative em Authentication › Método de login › E-mail/senha.', 'auth/unauthorized-domain': 'Domínio não liberado no Firebase. Adicione patykera.github.io em Authentication › Configurações › Domínios autorizados.' })[c] || 'Não foi possível concluir (' + (c || 'erro') + ').';
}

/* ================= estrutura ================= */
const myCats = () => {
  const all = Object.values(S.cats).filter(c => c.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0) || byName(a, b));
  return S.me && S.me.role === 'prof' ? all.filter(c => (S.me.cats || []).includes(c.id)) : all;
};
function shell() {
  const me = S.me, cats = myCats();
  if (!cats.find(c => c.id === S.cat)) S.cat = cats[0] ? cats[0].id : null;
  const staff = me.role === 'mod' || me.role === 'prof';
  $('#who').innerHTML = `${staff && cats.length ? `<select id="selCat" aria-label="Categoria">${cats.map(c => `<option value="${esc(c.id)}"${c.id === S.cat ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : ''}<span class="role">${ROLE[me.role]} · ${esc((me.name || '').split(' ')[0])}</span><button data-act="logout">Sair</button>`;
  const tabs = staff ? [['inicio', 'Painel'], ['chamada', 'Chamada e PSE'], ['testes', 'Testes'], ['atletas', 'Atletas']].concat(me.role === 'mod' ? [['admin', 'Administração']] : []) : [];
  const tb = $('#tabs'); tb.hidden = !tabs.length;
  if (!tabs.find(t => t[0] === S.tab)) S.tab = 'inicio';
  tb.innerHTML = tabs.map(([k, l]) => `<button data-act="tab" data-t="${k}" class="${k === S.tab ? 'on' : ''}">${l}</button>`).join('');
}
function render() {
  if (!S.me) return; note('');
  shell();
  if (S.me.role === 'atleta' || S.me.role === 'pai') return portalView();
  if (S.tab === 'admin' && S.me.role === 'mod') return rAdmin();
  if (!S.cat) { view.innerHTML = `<section class="card empty"><h2>Nenhuma categoria</h2><p>${S.me.role === 'mod' ? 'Crie a primeira categoria ou importe a planilha da Safor em Administração.' : 'O Marcio ainda não liberou nenhuma categoria para você.'}</p>${S.me.role === 'mod' ? '<button class="pri" data-act="tab" data-t="admin">Ir para Administração</button>' : ''}</section>`; return; }
  ({ inicio: rPainel, chamada: rChamada, testes: rTestes, atletas: rAtletas })[S.tab]();
}
const catAth = c => Object.values(S.ath).filter(a => a.catId === c && a.active !== false).sort(byName);
const catSes = c => Object.values(S.ses).filter(s => s.catId === c).sort((a, b) => a.date.localeCompare(b.date));
const athEvals = id => Object.values(S.evals).filter(e => e.athleteId === id).sort((a, b) => a.date.localeCompare(b.date));

/* ================= métricas ================= */
function metrics(a, sessions) {
  let P = 0, F = 0, J = 0, acute = 0, chronic = 0, lastPse = null, streak = 0;
  sessions.forEach(s => {
    const r = s.rows && s.rows[a.id]; if (!r) return; const ago = daysAgo(s.date);
    if (ago >= 0 && ago < 28) { if (r.p === 'P') P++; else if (r.p === 'F') F++; else if (r.p === 'J') J++; }
    if (r.p === 'P' && r.pse != null) { const L = r.pse * (r.min || s.min || 0); if (ago >= 0 && ago < 7) acute += L; if (ago >= 0 && ago < 28) chronic += L; lastPse = r.pse; }
    if (r.p === 'F') streak++; else if (r.p === 'P') streak = 0;
  });
  chronic /= 4;
  const ev = athEvals(a.id), last = ev[ev.length - 1], d = last ? derive(a, last) : {};
  return { freq: P + F ? P / (P + F) * 100 : null, P, F, J, acute, chronic, acwr: chronic > 0 ? acute / chronic : null, lastPse, streak, last, d };
}

/* ================= painel ================= */
function rPainel() {
  const cat = S.cats[S.cat], ath = catAth(S.cat), ses = catSes(S.cat);
  const M = ath.map(a => ({ a, m: metrics(a, ses) }));
  const s28 = ses.filter(s => daysAgo(s.date) >= 0 && daysAgo(s.date) < 28);
  const fr = M.map(x => x.m.freq).filter(x => x != null), avgFreq = fr.length ? fr.reduce((a, b) => a + b, 0) / fr.length : null;
  const alerts = [];
  M.forEach(({ a, m }) => {
    if (m.acwr != null && m.acwr > 1.5) alerts.push(`${a.name}: carga da semana ${fmt(m.acwr, 2)}× a habitual`);
    if (m.streak >= 3) alerts.push(`${a.name}: ${m.streak} faltas seguidas`);
    if (m.freq != null && m.freq < 70) alerts.push(`${a.name}: frequência ${fmt(m.freq, 0)}% em 28 dias`);
    if (m.lastPse != null && m.lastPse >= 9) alerts.push(`${a.name}: PSE ${m.lastPse} no último treino`);
  });
  const weeks = []; let mon = dt(today()); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  for (let i = 0; i < 8; i++) {
    const ms = iso(mon), end = new Date(mon); end.setDate(end.getDate() + 7); let tot = 0; const who = new Set();
    ses.forEach(s => { const d = dt(s.date); if (d >= mon && d < end) Object.entries(s.rows || {}).forEach(([id, r]) => { if (r.p === 'P' && r.pse != null) { tot += r.pse * (r.min || s.min || 0); who.add(id); } }); });
    weeks.push({ ms, avg: who.size ? tot / who.size : 0, n: who.size }); mon.setDate(mon.getDate() - 7);
  }
  const mx = Math.max(1, ...weeks.map(w => w.avg));
  const teamTests = ALL.map(t => { const vals = M.map(({ m }) => m.last && m.last.v[t.k]).filter(v => v != null); return { t, n: vals.length, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null }; }).filter(x => x.n >= 3);
  const mat = { Precoce: 0, Normal: 0, Atrasado: 0 }; M.forEach(({ m }) => { if (m.d.mat) mat[m.d.mat]++; });
  view.innerHTML = `<section class="card"><h2>${esc(cat.name)} · painel</h2>
   <div class="kpis"><div class="chip"><span>Atletas ativos</span><b>${ath.length}</b></div><div class="chip"><span>Frequência média (28 dias)</span><b>${avgFreq == null ? '–' : fmt(avgFreq, 0) + '%'}</b></div>
   <div class="chip"><span>Treinos registrados (28 dias)</span><b>${s28.length}</b></div><div class="chip"><span>Carga média/atleta (semana)</span><b>${fmt(weeks[0].avg, 0)} u.a.</b></div><div class="chip${alerts.length ? ' warn' : ''}"><span>Alertas</span><b>${alerts.length}</b></div></div>
   ${alerts.length ? `<h3>Alertas</h3><ul>${alerts.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
   <h3>Carga semanal média por atleta (PSE × min)</h3><div class="bars">${weeks.map(w => `<div class="bar"><span>${fdate(w.ms).slice(0, 5)}</span><i style="width:${(w.avg / mx * 100).toFixed(1)}%;${w.avg ? '' : 'background:var(--line);width:2px'}"></i><em>${fmt(w.avg, 0)} · ${w.n} atl.</em></div>`).join('')}</div>
   ${mat.Precoce + mat.Normal + mat.Atrasado ? `<h3>Maturação (Mirwald)</h3><div class="kpis"><div class="chip"><span>Precoce</span><b>${mat.Precoce}</b></div><div class="chip"><span>Normal</span><b>${mat.Normal}</b></div><div class="chip"><span>Atrasado</span><b>${mat.Atrasado}</b></div></div>` : ''}
  </section>
  <section class="card"><h2>Atletas</h2><div class="tbl"><table><thead><tr><th>Atleta</th><th>Freq. 28d</th><th>Carga 7d</th><th>Aguda:crônica</th><th>Última PSE</th><th>Maturação</th><th>Última avaliação</th></tr></thead><tbody>
   ${M.map(({ a, m }) => `<tr><td><button class="sm" data-act="det" data-id="${esc(a.id)}" style="border:0;padding:0;min-height:0;text-align:left;background:none;color:var(--skyd)">${esc(a.name)}</button></td><td>${m.freq == null ? '–' : fmt(m.freq, 0) + '%'}</td><td>${fmt(m.acute, 0)}</td><td>${m.acwr == null ? '–' : `<span class="v ${m.acwr > 1.5 ? 'r' : m.acwr >= 0.8 && m.acwr <= 1.3 ? 'g' : 'm'}">${fmt(m.acwr, 2)}</span>`}</td><td>${m.lastPse ?? '–'}</td><td>${m.d.mat || '–'}</td><td>${m.last ? fdate(m.last.date) : '–'}</td></tr>`).join('') || '<tr><td colspan="7">Nenhum atleta nesta categoria.</td></tr>'}
  </tbody></table></div><p class="hint">Aguda:crônica = carga dos últimos 7 dias ÷ média semanal dos últimos 28. Verde 0,8–1,3; vermelho acima de 1,5.</p></section>
  ${teamTests.length ? `<section class="card"><h2>Médias da turma (última avaliação de cada atleta)</h2><div class="kpis">${teamTests.map(x => `<div class="chip"><span>${x.t.l} (${x.t.u}) · n=${x.n}</span><b>${fmt(x.avg, x.t.d)}</b></div>`).join('')}</div></section>` : ''}
  ${S.detail && S.ath[S.detail] ? detailCard(S.ath[S.detail]) : ''}`;
}
function detailCard(a) {
  const ev = athEvals(a.id), m = metrics(a, catSes(a.catId)), keys = ALL.filter(t => ev.some(e => e.v[t.k] != null));
  return `<section class="card" id="det"><div class="actions" style="justify-content:space-between"><h2 style="margin:0">${esc(a.name)}</h2><button class="sm" data-act="det" data-id="">Fechar</button></div>
   <p class="muted">${esc([S.cats[a.catId] && S.cats[a.catId].name, a.birth ? fmt(ageAt(a.birth, today()), 1) + ' anos' : 'sem nascimento', a.pos, a.dom && 'perna ' + a.dom.toLowerCase()].filter(Boolean).join(' · '))}</p>
   <div class="kpis"><div class="chip"><span>Frequência 28d</span><b>${m.freq == null ? '–' : fmt(m.freq, 0) + '%'}</b></div><div class="chip"><span>Presenças / faltas / justif.</span><b>${m.P} / ${m.F} / ${m.J}</b></div><div class="chip"><span>Carga 7 dias</span><b>${fmt(m.acute, 0)}</b></div>${m.d.mo != null ? `<div class="chip"><span>Maturação</span><b>${m.d.mat} · PVC ${sg(m.d.mo)}${fmt(Math.abs(m.d.mo), 1)}</b></div>` : ''}</div>
   ${ev.length ? `<div class="tbl"><table><thead><tr><th>Teste</th>${ev.map((e, i) => `<th>AV${i + 1}<br>${fdate(e.date)}</th>`).join('')}</tr></thead><tbody>${keys.map(t => `<tr><td>${t.l} <small class="muted">${t.u}</small></td>${ev.map(e => `<td>${fmt(e.v[t.k], t.d)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">Sem avaliações.</p>'}
   ${a.obs ? `<p class="hint">${esc(a.obs)}</p>` : ''}</section>`;
}

/* ================= chamada e PSE ================= */
function sesKey(c, d, t) { return `${c}_${d}_${t}`; }
function ensureDraft() {
  const d = S.dr && S.dr.cat === S.cat ? S.dr : { cat: S.cat, date: today(), type: 'Treino' };
  const key = sesKey(d.cat, d.date, d.type);
  if (d.key !== key) {
    const s = S.ses[key], last = catSes(S.cat).filter(x => x.type === d.type).pop();
    S.dr = { cat: d.cat, date: d.date, type: d.type, key, min: s ? s.min : (last ? last.min : (d.type === 'Jogo' ? 70 : 90)), obs: s ? s.obs || '' : '', rows: JSON.parse(JSON.stringify(s ? s.rows || {} : {})), exists: !!s };
    S.dirty = false;
  }
  return S.dr;
}
function rChamada() {
  const d = ensureDraft(), ath = catAth(S.cat), jogo = d.type === 'Jogo';
  const seg = (id, p) => `<div class="seg" role="group" aria-label="Presença">${['P', 'F', 'J'].map(v => `<button type="button" data-act="pres" data-id="${esc(id)}" data-v="${v}" class="${p === v ? 'on' : ''}" title="${{ P: 'Presente', F: 'Falta', J: 'Justificada' }[v]}">${v}</button>`).join('')}</div>`;
  view.innerHTML = `<section class="card"><h2>${esc(S.cats[S.cat].name)} · chamada e PSE</h2>
   <div class="grid"><label>Data<input type="date" id="chD" value="${d.date}"></label><label>Tipo<select id="chT"><option${!jogo ? ' selected' : ''}>Treino</option><option${jogo ? ' selected' : ''}>Jogo</option></select></label>
   <label>Duração da sessão (min)<input id="chM" inputmode="numeric" value="${d.min ?? ''}"></label><label>${jogo ? 'Adversário / placar' : 'Observação da sessão'}<input id="chO" value="${esc(d.obs)}"></label></div>
   <p class="hint">${d.exists ? 'Editando a sessão já salva desta data.' : 'Nova sessão.'} P = presente · F = falta · J = justificada. PSE de 0 a 10, perguntada ~30 min após o treino.${jogo ? ' Em jogo, preencha os minutos jogados de cada atleta.' : ''}</p>
   <div class="actions" style="margin:10px 0"><button data-act="allP">Todos presentes</button><button class="pri" data-act="saveSes">Salvar chamada e PSE</button>${d.exists ? '<button class="danger" data-act="delSes">Excluir sessão</button>' : ''}</div>
   <div class="tbl"><table><thead><tr><th>Atleta (A–Z)</th><th>Presença</th><th>PSE</th>${jogo ? '<th>Min jogados</th>' : ''}<th>Carga</th><th>Obs.</th></tr></thead><tbody>
   ${ath.map(a => { const r = d.rows[a.id] || {}, off = r.p && r.p !== 'P'; const L = r.p === 'P' && r.pse != null ? r.pse * ((jogo ? r.min : null) || d.min || 0) : null;
      return `<tr data-id="${esc(a.id)}"><td>${esc(a.name)}</td><td>${seg(a.id, r.p)}</td><td><input data-f="pse" data-id="${esc(a.id)}" inputmode="numeric" value="${r.pse ?? ''}"${off ? ' disabled' : ''} aria-label="PSE de ${esc(a.name)}"></td>${jogo ? `<td><input data-f="min" data-id="${esc(a.id)}" inputmode="numeric" value="${r.min ?? ''}"${off ? ' disabled' : ''}></td>` : ''}<td id="L_${esc(a.id)}">${L == null ? '–' : fmt(L, 0)}</td><td><input class="w" data-f="obs" data-id="${esc(a.id)}" value="${esc(r.obs || '')}"></td></tr>`; }).join('') || '<tr><td colspan="6">Nenhum atleta nesta categoria.</td></tr>'}
   </tbody></table></div>
   <div class="actions" style="margin-top:12px"><button class="pri" data-act="saveSes">Salvar chamada e PSE</button><span class="muted" id="chSum"></span></div></section>
   <section class="card"><h2>Sessões anteriores</h2>${catSes(S.cat).slice(-12).reverse().map(s => { const rs = Object.values(s.rows || {}), p = rs.filter(r => r.p === 'P'), ps = p.map(r => r.pse).filter(x => x != null);
      return `<div class="row"><div><b>${fdate(s.date)} · ${esc(s.type)}</b><br><span>${s.min} min · ${p.length} presentes · PSE média ${ps.length ? fmt(ps.reduce((a, b) => a + b, 0) / ps.length, 1) : '–'}</span></div><button class="sm" data-act="openSes" data-date="${s.date}" data-type="${esc(s.type)}">Abrir</button></div>`; }).join('') || '<p class="muted">Nenhuma sessão registrada nesta categoria.</p>'}</section>`;
  sumCh();
}
function sumCh() {
  const d = S.dr, el = $('#chSum'); if (!d || !el) return;
  const rs = Object.values(d.rows), p = rs.filter(r => r.p === 'P'), ps = p.map(r => r.pse).filter(x => x != null);
  el.textContent = `${p.length} presentes · ${rs.filter(r => r.p === 'F').length} faltas · PSE média ${ps.length ? fmt(ps.reduce((a, b) => a + b, 0) / ps.length, 1) : '–'}`;
}
async function saveSes() {
  const d = S.dr; if (!d) return; const min = num(d.min);
  if (!min || min <= 0) return toast('Informe a duração da sessão.');
  const bad = Object.values(d.rows).find(r => r.pse != null && (r.pse < 0 || r.pse > 10)); if (bad) return toast('PSE deve ficar entre 0 e 10.');
  const rows = {}; Object.entries(d.rows).forEach(([id, r]) => { if (!r.p && r.pse == null) return; const o = { p: r.p || 'P' }; if (r.pse != null && o.p === 'P') o.pse = r.pse; if (r.min != null && o.p === 'P') o.min = r.min; if (r.obs) o.obs = r.obs; rows[id] = o; });
  if (!Object.keys(rows).length) return toast('Marque a presença de pelo menos um atleta.');
  try { await setDoc(doc(db, 'sessions', d.key), { catId: d.cat, date: d.date, type: d.type, min, obs: d.obs || '', rows, updatedBy: S.user.uid, updatedAt: Date.now() }); S.dirty = false; d.exists = true; toast('Chamada e PSE salvas.'); render(); }
  catch (e) { toast(errMsg(e)); }
}

/* ================= testes em lote ================= */
function ensureTDraft() {
  const keyCols = ls.get('mp-cols');
  if (!S.tdr || S.tdr.cat !== S.cat) S.tdr = { cat: S.cat, date: (S.tdr && S.tdr.date) || today(), cols: keyCols ? keyCols.split(',').filter(k => BYK[k]) : PRESETS['Bateria Safor'], rows: null };
  const t = S.tdr;
  if (!t.rows) { t.rows = {}; catAth(S.cat).forEach(a => { const e = S.evals[`${a.id}_${t.date}`]; t.rows[a.id] = e ? { ...e.v } : {}; }); S.dirty = false; }
  return t;
}
function rTestes() {
  const t = ensureTDraft(), ath = catAth(S.cat), cols = t.cols.map(k => BYK[k]);
  view.innerHTML = `<section class="card"><h2>${esc(S.cats[S.cat].name)} · testes</h2>
   <div class="grid"><label>Data da avaliação<input type="date" id="teD" value="${t.date}"></label><label>Conjunto pronto<select id="teP"><option value="">Escolher…</option>${Object.keys(PRESETS).map(p => `<option>${p}</option>`).join('')}</select></label></div>
   <h3>Testes desta avaliação</h3><div class="pills">${ALL.map(x => `<label><input type="checkbox" data-col="${x.k}"${t.cols.includes(x.k) ? ' checked' : ''}>${x.l}</label>`).join('')}</div>
   <p class="hint">Digite com vírgula ou ponto. Se o Leger estiver na tabela, o VO2máx é calculado pelo estágio (Léger, 6–18 anos). Campos em branco não apagam nada já salvo em outro teste.</p>
   <div class="actions" style="margin:10px 0"><button class="pri" data-act="saveTests">Salvar avaliações</button></div>
   <div class="tbl"><table><thead><tr><th>Atleta (A–Z)</th>${cols.map(c => `<th>${c.l}<br><small>${c.u}</small></th>`).join('')}</tr></thead><tbody>
   ${ath.map(a => `<tr><td>${esc(a.name)}</td>${cols.map(c => { const v = t.rows[a.id] && t.rows[a.id][c.k]; return `<td><input data-tk="${c.k}" data-id="${esc(a.id)}" inputmode="decimal" value="${v == null ? '' : String(v).replace('.', ',')}" aria-label="${c.l} de ${esc(a.name)}"></td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length + 1}">Nenhum atleta nesta categoria.</td></tr>`}
   </tbody></table></div>
   <div class="actions" style="margin-top:12px"><button class="pri" data-act="saveTests">Salvar avaliações</button></div></section>`;
}
async function saveTests() {
  const t = S.tdr; if (!t) return; let n = 0; const b = writeBatch(db);
  catAth(S.cat).forEach(a => {
    const id = `${a.id}_${t.date}`, old = S.evals[id], v = {};
    Object.entries({ ...(old ? old.v : {}), ...t.rows[a.id] }).forEach(([k, x]) => { if (x != null && BYK[k]) v[k] = x; });
    if (!Object.keys(v).length) { if (old) { b.delete(doc(db, 'evals', id)); n++; } return; }
    if (old && JSON.stringify(old.v) === JSON.stringify(v)) return;
    b.set(doc(db, 'evals', id), { athleteId: a.id, catId: a.catId, date: t.date, v, updatedBy: S.user.uid, updatedAt: Date.now() }); n++;
  });
  if (!n) return toast('Nada novo para salvar.');
  try { await b.commit(); S.dirty = false; t.rows = null; toast(`${n} avaliação(ões) salva(s).`); render(); } catch (e) { toast(errMsg(e)); }
}

/* ================= atletas ================= */
function rAtletas() {
  const mod = S.me.role === 'mod', ath = catAth(S.cat), ed = S.editAth && S.ath[S.editAth], a = ed || {}, ses = catSes(S.cat);
  const archived = mod ? Object.values(S.ath).filter(x => x.catId === S.cat && x.active === false).sort(byName) : [];
  view.innerHTML = `${mod ? `<section class="card"><h2>${ed ? 'Editar atleta' : 'Novo atleta'}</h2><form id="fAth" class="grid">
    <label class="full">Nome<input name="name" required value="${esc(a.name)}" autocomplete="off"></label>
    <label>Nascimento<input type="date" name="birth" value="${esc(a.birth || '')}"></label>
    <label>Sexo<select name="sex"><option value="M">Masculino</option><option value="F">Feminino</option></select></label>
    <label>Categoria<select name="catId">${Object.values(S.cats).sort((x, y) => (x.order || 0) - (y.order || 0)).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
    <label>Posição<input name="pos" value="${esc(a.pos)}"></label>
    <label>Perna dominante<select name="dom"><option>Direita</option><option>Esquerda</option><option>Ambas</option></select></label>
    <label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" name="personal" style="width:auto;min-height:0"${a.personal ? ' checked' : ''}>Também é aluno de personal</label>
    <label class="full">Observações<textarea name="obs" rows="2">${esc(a.obs)}</textarea></label>
    <div class="full actions"><button class="pri">${ed ? 'Salvar alterações' : 'Cadastrar atleta'}</button>${ed ? `<button type="button" data-act="cancelAth">Cancelar</button><button type="button" data-act="archAth" data-id="${esc(ed.id)}">Arquivar</button><button type="button" class="danger" data-act="delAth" data-id="${esc(ed.id)}">Excluir</button>` : ''}</div></form></section>` : ''}
   <section class="card"><h2>${esc(S.cats[S.cat].name)} · ${ath.length} atletas</h2>
   ${ath.map(x => { const m = metrics(x, ses); return `<div class="row"><div><b>${esc(x.name)}</b>${x.personal ? ' <span class="v m">Personal</span>' : ''}<br><span>${esc([x.birth ? fmt(ageAt(x.birth, today()), 0) + ' anos' : 'sem nascimento', x.pos, m.freq != null ? 'freq. ' + fmt(m.freq, 0) + '%' : null, m.last ? 'última AV ' + fdate(m.last.date) : 'sem AV'].filter(Boolean).join(' · '))}</span></div><div class="actions"><button class="sm" data-act="det" data-id="${esc(x.id)}">Ver ficha</button>${mod ? `<button class="sm" data-act="editAth" data-id="${esc(x.id)}">Editar</button>` : ''}</div></div>`; }).join('') || '<p class="muted">Nenhum atleta.</p>'}
   ${archived.length ? `<h3>Arquivados</h3>${archived.map(x => `<div class="row"><span>${esc(x.name)}</span><button class="sm" data-act="unarch" data-id="${esc(x.id)}">Reativar</button></div>`).join('')}` : ''}</section>
   ${S.detail && S.ath[S.detail] ? detailCard(S.ath[S.detail]) : ''}`;
  const f = $('#fAth'); if (f) { f.sex.value = a.sex || 'M'; f.dom.value = a.dom || 'Direita'; f.catId.value = a.catId || S.cat; }
}

/* ================= administração ================= */
const CODE = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
function rAdmin() {
  const cats = Object.values(S.cats).sort((a, b) => (a.order || 0) - (b.order || 0)), users = Object.values(S.users).sort(byName), inv = Object.values(S.invites).filter(i => !i.used).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const athAll = Object.values(S.ath).filter(a => a.active !== false).sort(byName);
  const ir = S.invRole || 'prof', link = location.origin + location.pathname;
  view.innerHTML = `<section class="card"><h2>Categorias</h2>
   ${cats.map((c, i) => `<div class="row"><div style="flex:1;min-width:180px"><input data-catname="${esc(c.id)}" value="${esc(c.name)}" aria-label="Nome da categoria"></div><div class="actions"><button class="sm" data-act="catUp" data-id="${esc(c.id)}"${i ? '' : ' disabled'}>Subir</button><button class="sm" data-act="catAct" data-id="${esc(c.id)}">${c.active === false ? 'Reativar' : 'Arquivar'}</button><span class="muted">${Object.values(S.ath).filter(a => a.catId === c.id && a.active !== false).length} atl.</span></div></div>`).join('') || '<p class="muted">Nenhuma categoria. Crie abaixo ou importe a planilha.</p>'}
   <form id="fCat" class="actions" style="margin-top:10px"><input name="name" placeholder="Nova categoria (ex.: SUB 12)" required style="flex:1;min-width:180px"><button class="pri">Criar categoria</button></form>
   <p class="hint">Mudou o nome? Ele salva ao sair do campo.</p></section>
  <section class="card"><h2>Convites de acesso</h2>
   <form id="fInv" class="grid"><label>Papel<select name="role" id="invRole">${['prof', 'atleta', 'pai'].map(r => `<option value="${r}"${r === ir ? ' selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label><label>Para quem (nome)<input name="label" required></label>
   ${ir === 'prof' ? `<div class="full"><span class="muted">Categorias liberadas</span><div class="pills">${cats.filter(c => c.active !== false).map(c => `<label><input type="checkbox" name="cats" value="${esc(c.id)}">${esc(c.name)}</label>`).join('')}</div></div>`
      : `<label class="full">Atleta vinculado<select name="ath" required><option value="">Escolher…</option>${athAll.map(a => `<option value="${esc(a.id)}">${esc(a.name)} · ${esc(S.cats[a.catId] ? S.cats[a.catId].name : '')}</option>`).join('')}</select></label>`}
   <div class="full actions"><button class="pri">Gerar convite</button></div></form>
   ${inv.length ? `<h3>Convites pendentes</h3>${inv.map(i => `<div class="row"><div><span class="code">${esc(i.id)}</span> <b>${esc(i.label)}</b><br><span>${ROLE[i.role]} · ${esc((i.role === 'prof' ? (i.cats || []).map(c => S.cats[c] && S.cats[c].name) : (i.athletes || []).map(a => S.ath[a] && S.ath[a].name)).filter(Boolean).join(', '))}</span></div><div class="actions"><button class="sm" data-act="copyInv" data-id="${esc(i.id)}">Copiar mensagem</button><button class="sm danger" data-act="delInv" data-id="${esc(i.id)}">Excluir</button></div></div>`).join('')}` : ''}
   <p class="hint">Link do app: ${esc(link)}</p></section>
  <section class="card"><h2>Usuários</h2>${users.map(u => `<div class="row"><div><b>${esc(u.name)}</b> <span class="v ${u.role === 'inativo' ? 'r' : 'n'}">${ROLE[u.role] || u.role}</span><br><span>${esc(u.email)}${u.role === 'prof' ? ' · ' + esc((u.cats || []).map(c => S.cats[c] && S.cats[c].name).filter(Boolean).join(', ')) : ''}${u.role === 'atleta' || u.role === 'pai' ? ' · ' + esc((u.athletes || []).map(a => S.ath[a] && S.ath[a].name).filter(Boolean).join(', ')) : ''}</span>
     ${u.role === 'prof' ? `<div class="pills" style="margin-top:6px">${cats.filter(c => c.active !== false).map(c => `<label><input type="checkbox" data-ucat="${esc(u.id)}" value="${esc(c.id)}"${(u.cats || []).includes(c.id) ? ' checked' : ''}>${esc(c.name)}</label>`).join('')}</div>` : ''}</div>
     ${u.id !== S.user.uid ? `<button class="sm${u.role === 'inativo' ? '' : ' danger'}" data-act="toggleUser" data-id="${esc(u.id)}">${u.role === 'inativo' ? 'Reativar' : 'Desativar'}</button>` : ''}</div>`).join('')}</section>
  <section class="card"><h2>Importar planilha da Safor</h2><p class="muted">Escolha o arquivo MP_Performance_Safor_import.json. Atletas já existentes são atualizados, sem duplicar.</p>
   <label class="btn" style="margin-top:8px">Escolher arquivo<input type="file" id="impF" accept=".json,application/json" hidden></label>${S.imp ? impBox() : ''}</section>
  <section class="card"><h2>Backup</h2><div class="actions"><button data-act="backup">Baixar backup completo (JSON)</button></div><p class="hint">Faça um backup por mês e guarde no Drive.</p></section>`;
}
function impBox() {
  const d = S.imp, avs = [...new Set(d.evals.map(e => e.av))].sort();
  return `<div style="margin-top:12px"><p><b>${d.categories.length}</b> categorias · <b>${d.athletes.length}</b> atletas · <b>${d.evals.length}</b> avaliações · <b>${d.sessions.length}</b> sessões de PSE</p>
   <div class="grid">${avs.map(n => `<label>Data da AV${n}<input type="date" data-av="${n}" value="${esc((d.avDatesSuggested || {})[n] || '')}" required></label>`).join('')}</div>
   <label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin-top:8px"><input type="checkbox" id="impS" checked style="width:auto;min-height:0">Importar também as sessões de PSE</label>
   <div class="actions" style="margin-top:10px"><button class="pri" data-act="doImp">Importar agora</button><span class="muted" id="impP"></span></div></div>`;
}
async function doImport() {
  const d = S.imp, dates = {}; document.querySelectorAll('[data-av]').forEach(i => dates[i.dataset.av] = i.value);
  if (Object.values(dates).some(x => !x)) return toast('Preencha a data de cada AV.');
  const ops = [];
  d.categories.forEach(c => ops.push(['cats', c.id, { name: c.name, order: c.order, active: c.active !== false }]));
  d.athletes.forEach(a => { const o = { ...a }; delete o.id; if (o.active == null) o.active = true; ops.push(['athletes', a.id, o, true]); });
  d.evals.forEach(e => ops.push(['evals', `${e.athleteId}_${dates[e.av]}`, { athleteId: e.athleteId, catId: e.catId, date: dates[e.av], v: e.v, updatedAt: Date.now() }]));
  if ($('#impS').checked) d.sessions.forEach(s => ops.push(['sessions', sesKey(s.catId, s.date, s.type || 'Treino'), { catId: s.catId, date: s.date, type: s.type || 'Treino', min: s.min, obs: '', rows: s.rows, updatedAt: Date.now() }]));
  const p = $('#impP');
  try {
    for (let i = 0; i < ops.length; i += 400) {
      const b = writeBatch(db); ops.slice(i, i + 400).forEach(([c, id, data, merge]) => b.set(doc(db, c, id), data, merge ? { merge: true } : undefined));
      await b.commit(); p.textContent = `${Math.min(i + 400, ops.length)} de ${ops.length} registros…`;
    }
    S.imp = null; toast('Importação concluída.'); render();
  } catch (e) { toast(errMsg(e)); }
}

/* ================= portal atleta/pais (fase 2) ================= */
function portalView() {
  view.innerHTML = `<section class="card"><h2>Olá, ${esc((S.me.name || '').split(' ')[0])}!</h2><p>Seu painel com presença, carga e evolução nos testes está sendo preparado e chega na próxima atualização do app.</p><p class="muted">Acesso: ${ROLE[S.me.role]}</p></section>`;
}

/* ================= eventos ================= */
function arm(b, fn) { if (b.dataset.arm) return fn(); b.dataset.arm = '1'; const o = b.textContent; b.textContent = 'Confirmar'; b.classList.add('armed'); setTimeout(() => { if (b.isConnected) { delete b.dataset.arm; b.textContent = o; b.classList.remove('armed'); } }, 3500); }
const leave = () => !S.dirty || confirmLeave();
function confirmLeave() { toast('Há alterações não salvas. Salve antes de trocar.'); return false; }
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, id = b.dataset.id;
  try {
    if (act === 'logout') { stopSubs(); await signOut(auth); }
    else if (act === 'auth') authView(b.dataset.m);
    else if (act === 'reset') { const e = (document.querySelector('#fLogin [name=email]') || {}).value; if (!e) return toast('Digite seu e-mail no campo acima.'); await sendPasswordResetEmail(auth, e.trim()); toast('Enviamos um link para redefinir a senha.'); }
    else if (act === 'tab') { if (!leave()) return; S.tab = b.dataset.t; ls.set('mp-tab', S.tab); S.detail = null; render(); scrollTo(0, 0); }
    else if (act === 'det') { S.detail = id || null; render(); if (id) $('#det') && $('#det').scrollIntoView({ behavior: 'smooth' }); }
    else if (act === 'pres') { const r = S.dr.rows[id] = S.dr.rows[id] || {}; r.p = r.p === b.dataset.v ? null : b.dataset.v; if (r.p && r.p !== 'P') { r.pse = null; r.min = null; } S.dirty = true; rChamada(); }
    else if (act === 'allP') { catAth(S.cat).forEach(a => { const r = S.dr.rows[a.id] = S.dr.rows[a.id] || {}; if (!r.p) r.p = 'P'; }); S.dirty = true; rChamada(); }
    else if (act === 'saveSes') await saveSes();
    else if (act === 'delSes') arm(b, async () => { await deleteDoc(doc(db, 'sessions', S.dr.key)); S.dr = null; S.dirty = false; toast('Sessão excluída.'); render(); });
    else if (act === 'openSes') { if (!leave()) return; S.dr = { cat: S.cat, date: b.dataset.date, type: b.dataset.type }; rChamada(); scrollTo(0, 0); }
    else if (act === 'saveTests') await saveTests();
    else if (act === 'editAth') { S.editAth = id; render(); scrollTo(0, 0); }
    else if (act === 'cancelAth') { S.editAth = null; render(); }
    else if (act === 'archAth') { await updateDoc(doc(db, 'athletes', id), { active: false }); S.editAth = null; toast('Atleta arquivado.'); }
    else if (act === 'unarch') { await updateDoc(doc(db, 'athletes', id), { active: true }); toast('Atleta reativado.'); }
    else if (act === 'delAth') arm(b, async () => { await deleteDoc(doc(db, 'athletes', id)); S.editAth = null; toast('Atleta excluído (avaliações e PSE antigas ficam no histórico).'); });
    else if (act === 'catUp') { const cs = Object.values(S.cats).sort((a, c) => (a.order || 0) - (c.order || 0)), i = cs.findIndex(c => c.id === id); if (i > 0) { const bb = writeBatch(db); cs.forEach((c, j) => bb.update(doc(db, 'cats', c.id), { order: j === i ? i : j === i - 1 ? i + 1 : j + 1 })); await bb.commit(); } }
    else if (act === 'catAct') { const c = S.cats[id]; await updateDoc(doc(db, 'cats', id), { active: c.active === false }); }
    else if (act === 'copyInv') { const i = S.invites[id], txt = `Olá, ${i.label}! Seu acesso ao MP Performance está liberado.\n\n1. Abra: ${location.origin + location.pathname}\n2. Toque em "Tenho um código de convite"\n3. Código: ${i.id}\n\nDica: no celular, use "Adicionar à Tela de Início" para abrir como app.\nMarcio Patyk · MP Performance`;
      try { await navigator.clipboard.writeText(txt); toast('Mensagem copiada. Cole no WhatsApp.'); } catch (e) { prompt('Copie a mensagem:', txt); } }
    else if (act === 'delInv') arm(b, async () => { await deleteDoc(doc(db, 'invites', id)); });
    else if (act === 'toggleUser') { const u = S.users[id]; await updateDoc(doc(db, 'users', id), { role: u.role === 'inativo' ? (u.prevRole || 'prof') : 'inativo', prevRole: u.role === 'inativo' ? null : u.role }); }
    else if (act === 'doImp') await doImport();
    else if (act === 'backup') { const data = { app: 'mp-performance', at: new Date().toISOString(), cats: Object.values(S.cats), athletes: Object.values(S.ath), evals: Object.values(S.evals), sessions: Object.values(S.ses), users: Object.values(S.users).map(u => ({ id: u.id, name: u.name, role: u.role, cats: u.cats, athletes: u.athletes })) };
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = `MP_Performance_backup_${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  } catch (e) { console.error(e); toast(errMsg(e)); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.f && S.dr) { const r = S.dr.rows[el.dataset.id] = S.dr.rows[el.dataset.id] || {}; r[el.dataset.f] = el.dataset.f === 'obs' ? el.value : num(el.value);
    if (el.dataset.f === 'pse' && r.pse != null && !r.p) { r.p = 'P'; const row = el.closest('tr'); row && row.querySelector('[data-v=P]').classList.add('on'); }
    S.dirty = true; const c = $('#L_' + CSS.escape(el.dataset.id)); if (c) { const L = r.p === 'P' && r.pse != null ? r.pse * ((S.dr.type === 'Jogo' ? r.min : null) || num(S.dr.min) || 0) : null; c.textContent = L == null ? '–' : fmt(L, 0); } sumCh(); }
  else if (el.dataset.tk && S.tdr) { const r = S.tdr.rows[el.dataset.id] = S.tdr.rows[el.dataset.id] || {}; r[el.dataset.tk] = num(el.value); el.classList.add('dirty'); S.dirty = true;
    if (el.dataset.tk === 'leger' && S.tdr.cols.includes('vo2')) { const a = S.ath[el.dataset.id], vo = legerVO2(r.leger, a && ageAt(a.birth, S.tdr.date)); if (vo != null) { r.vo2 = Math.round(vo * 10) / 10; const o = document.querySelector(`[data-tk=vo2][data-id="${CSS.escape(el.dataset.id)}"]`); if (o) { o.value = String(r.vo2).replace('.', ','); o.classList.add('dirty'); } } } }
  else if (el.id === 'chM' && S.dr) { S.dr.min = num(el.value); S.dirty = true; }
  else if (el.id === 'chO' && S.dr) { S.dr.obs = el.value; S.dirty = true; }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('td input')) { e.preventDefault(); const td = e.target.closest('td'), tr = td.closest('tr'), i = [...tr.children].indexOf(td), nx = tr.nextElementSibling; const n = nx && nx.children[i] && nx.children[i].querySelector('input'); if (n) { n.focus(); n.select(); } }
});
document.addEventListener('change', async e => {
  const el = e.target;
  try {
    if (el.id === 'selCat') { if (!leave()) { el.value = S.cat; return; } S.cat = el.value; ls.set('mp-cat', S.cat); S.detail = null; S.tdr = null; render(); }
    else if (el.id === 'chD' || el.id === 'chT') { if (!leave()) return render(); S.dr = { cat: S.cat, date: $('#chD').value || today(), type: $('#chT').value }; rChamada(); }
    else if (el.id === 'teD') { if (!leave()) return render(); S.tdr.date = el.value || today(); S.tdr.rows = null; rTestes(); }
    else if (el.id === 'teP' && el.value) { S.tdr.cols = PRESETS[el.value].slice(); ls.set('mp-cols', S.tdr.cols.join(',')); rTestes(); }
    else if (el.dataset.col) { const c = S.tdr.cols; if (el.checked) { if (!c.includes(el.dataset.col)) c.push(el.dataset.col); } else S.tdr.cols = c.filter(k => k !== el.dataset.col); S.tdr.cols.sort((a, b) => ALL.findIndex(t => t.k === a) - ALL.findIndex(t => t.k === b)); ls.set('mp-cols', S.tdr.cols.join(',')); rTestes(); }
    else if (el.dataset.catname) { const v = el.value.trim(); if (v && v !== S.cats[el.dataset.catname].name) { await updateDoc(doc(db, 'cats', el.dataset.catname), { name: v }); toast('Categoria renomeada.'); } }
    else if (el.id === 'invRole') { S.invRole = el.value; rAdmin(); }
    else if (el.dataset.ucat) { const u = S.users[el.dataset.ucat], cats = new Set(u.cats || []); el.checked ? cats.add(el.value) : cats.delete(el.value); await updateDoc(doc(db, 'users', u.id), { cats: [...cats] }); toast('Categorias do professor atualizadas.'); }
    else if (el.id === 'impF' && el.files[0]) { const d = JSON.parse(await el.files[0].text()); if (!d || d.kind !== 'safor-import') throw { code: 'arquivo inválido' }; S.imp = d; rAdmin(); }
  } catch (x) { console.error(x); toast(errMsg(x)); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
  try {
    if (f.id === 'fLogin') await signInWithEmailAndPassword(auth, d.email.trim(), d.pass);
    else if (f.id === 'fSetup') await doSetup(d);
    else if (f.id === 'fInvite') await doInvite(d);
    else if (f.id === 'fCat') { const id = d.name.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || uid(); if (S.cats[id]) return toast('Já existe uma categoria com esse nome.'); await setDoc(doc(db, 'cats', id), { name: d.name.trim(), order: Object.keys(S.cats).length + 1, active: true }); toast('Categoria criada.'); }
    else if (f.id === 'fAth') { const o = { name: d.name.trim(), birth: d.birth || null, sex: d.sex, catId: d.catId, pos: d.pos || '', dom: d.dom, obs: d.obs || '', personal: !!d.personal, active: true };
      if (S.editAth) await updateDoc(doc(db, 'athletes', S.editAth), o); else await setDoc(doc(db, 'athletes', uid()), o);
      toast(S.editAth ? 'Atleta atualizado.' : 'Atleta cadastrado.'); S.editAth = null; render(); }
    else if (f.id === 'fInv') { const role = d.role, cats = role === 'prof' ? [...f.querySelectorAll('[name=cats]:checked')].map(x => x.value) : [], athletes = role === 'prof' ? [] : [d.ath];
      if (role === 'prof' && !cats.length) return toast('Marque pelo menos uma categoria.');
      const catsFor = role === 'prof' ? cats : [S.ath[d.ath].catId];
      let code = CODE(); while (S.invites[code]) code = CODE();
      await setDoc(doc(db, 'invites', code), { role, label: d.label.trim(), cats: catsFor, athletes, used: false, createdAt: Date.now(), createdBy: S.user.uid }); toast('Convite gerado: ' + code); }
  } catch (x) { console.error(x); toast(errMsg(x)); }
});
boot();
