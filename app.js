import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, sendEmailVerification, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, writeBatch, getDocs, deleteField, connectFirestoreEmulator, terminate, clearIndexedDbPersistence } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig } from './config.js';
import { WHO07 } from './who2007.js';
import { salto, famHTML, storySlides, openStory, sheetHTML, drawCarta, demoData, refOf, plausible, grave } from './familia.js?v=20261224b';

/* ================= utilidades ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fmt = (n, d = 1) => n == null || !isFinite(n) ? '–' : n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const sg = n => n > 0 ? '+' : n < 0 ? '−' : '';
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => iso(new Date());
const dt = s => new Date(s + 'T12:00:00');
const fdate = s => s ? esc(String(s).split('-').reverse().join('/')) : '–';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ageAt = (b, d) => { if (!b || !d) return null; let y = d.slice(0, 4) - b.slice(0, 4); if (d.slice(5) < b.slice(5)) y--; const a = +b.slice(0, 4) + y; let u = dt(a + b.slice(4)); if (isNaN(u)) u = dt(a + '-03-01'); return y + Math.min(0.9999, Math.max(0, (dt(d) - u) / (365.25 * 864e5))); };
const daysAgo = s => Math.round((dt(today()) - dt(s)) / 864e5);
const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR');
const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del(k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const toast = m => { const t = $('#toast'), v = $('#voz'); t.textContent = m; t.hidden = false; v.textContent = ''; setTimeout(() => v.textContent = m, 60); clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, Math.max(5000, m.length * 90)); };
const note = m => { const n = $('#note'); n.textContent = m || ''; n.hidden = !m; };
const ROLE = { mod: 'Moderador', prof: 'Professor', atleta: 'Atleta', pai: 'Pais', inativo: 'Inativo' };
const PCAT = '_personal';
function download(name, data, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

/* ================= testes e cálculos ================= */
const T = [
  { g: 'Antropometria', items: [{ k: 'peso', l: 'Massa corporal', u: 'kg', b: 0, d: 1 }, { k: 'est', l: 'Estatura', u: 'cm', b: 0, d: 1 }, { k: 'sent', l: 'Altura sentado', u: 'cm', b: 0, d: 1 }] },
  { g: 'Perimetria', items: [{ k: 'pbdr', l: 'Braço D relaxado', u: 'cm', b: 0, d: 1 }, { k: 'pbdc', l: 'Braço D contraído', u: 'cm', b: 0, d: 1 }, { k: 'pber', l: 'Braço E relaxado', u: 'cm', b: 0, d: 1 }, { k: 'pbec', l: 'Braço E contraído', u: 'cm', b: 0, d: 1 }, { k: 'ppei', l: 'Peitoral', u: 'cm', b: 0, d: 1 }, { k: 'ptor', l: 'Tórax / torso', u: 'cm', b: 0, d: 1 }, { k: 'pcin', l: 'Cintura', u: 'cm', b: 0, d: 1 }, { k: 'pqua', l: 'Quadril', u: 'cm', b: 0, d: 1 }, { k: 'pcxd', l: 'Coxa D', u: 'cm', b: 0, d: 1 }, { k: 'pcxe', l: 'Coxa E', u: 'cm', b: 0, d: 1 }, { k: 'ppad', l: 'Panturrilha D', u: 'cm', b: 0, d: 1 }, { k: 'ppae', l: 'Panturrilha E', u: 'cm', b: 0, d: 1 }] },
  { g: 'Dobras cutâneas', items: [{ k: 'dtr', l: 'Tríceps', u: 'mm', b: 0, d: 1 }, { k: 'dbi', l: 'Bíceps', u: 'mm', b: 0, d: 1 }, { k: 'dpe', l: 'Peitoral', u: 'mm', b: 0, d: 1 }, { k: 'dax', l: 'Axilar média', u: 'mm', b: 0, d: 1 }, { k: 'dse', l: 'Subescapular', u: 'mm', b: 0, d: 1 }, { k: 'dsi', l: 'Suprailíaca', u: 'mm', b: 0, d: 1 }, { k: 'dab', l: 'Abdominal', u: 'mm', b: 0, d: 1 }, { k: 'dcx', l: 'Coxa', u: 'mm', b: 0, d: 1 }, { k: 'dpa', l: 'Panturrilha', u: 'mm', b: 0, d: 1 }] },
  { g: 'Saltos', items: [{ k: 'cmj', l: 'CMJ', u: 'cm', b: 1, d: 1, tool: 'jump' }, { k: 'sj', l: 'SJ', u: 'cm', b: 1, d: 1, tool: 'jump' }, { k: 'cmjd', l: 'CMJ unip. D', u: 'cm', b: 1, d: 1, tool: 'jump' }, { k: 'cmje', l: 'CMJ unip. E', u: 'cm', b: 1, d: 1, tool: 'jump' }, { k: 'sh', l: 'Salto horizontal', u: 'cm', b: 1, d: 0 }] },
  { g: 'Velocidade e agilidade', items: [{ k: 's10', l: 'Sprint 10 m', u: 's', b: -1, d: 2, tool: 'time' }, { k: 's20', l: 'Sprint 20 m', u: 's', b: -1, d: 2, tool: 'time' }, { k: 'quad', l: 'Agilidade quadrado', u: 's', b: -1, d: 2, tool: 'time' }] },
  { g: 'Mobilidade e flexibilidade', items: [{ k: 'wells', l: 'Wells', u: 'cm', b: 1, d: 0 }, { k: 'dfd', l: 'Dorsiflexão D', u: '°', b: 1, d: 0, tool: 'angle' }, { k: 'dfe', l: 'Dorsiflexão E', u: '°', b: 1, d: 0, tool: 'angle' }, { k: 'rid', l: 'Rot. interna quadril D', u: '°', b: 1, d: 0, tool: 'angle' }, { k: 'rie', l: 'Rot. interna quadril E', u: '°', b: 1, d: 0, tool: 'angle' }, { k: 'red', l: 'Rot. externa quadril D', u: '°', b: 1, d: 0, tool: 'angle' }, { k: 'ree', l: 'Rot. externa quadril E', u: '°', b: 1, d: 0, tool: 'angle' }] },
  { g: 'Resistência', items: [{ k: 'leger', l: 'Leger estágio', u: 'est.', b: 1, d: 0 }, { k: 'vo2', l: 'VO2máx', u: 'ml/kg/min', b: 1, d: 1 }] },
  { g: 'Força', items: [{ k: 'prd', l: 'Preensão D', u: 'kg', b: 1, d: 1 }, { k: 'pre', l: 'Preensão E', u: 'kg', b: 1, d: 1 }] }
];
const DER = [{ k: 'imc', l: 'IMC', u: 'kg/m²', b: 0, d: 1 }, { k: 'mo', l: 'Distância do PVC', u: 'anos', b: 0, d: 1 }, { k: 'apvc', l: 'Idade no PVC', u: 'anos', b: 0, d: 1 }, { k: 'ascmj', l: 'Assimetria CMJ unipodal', u: '%', b: -1, d: 1 }, { k: 'asdf', l: 'Assimetria dorsiflexão', u: '%', b: -1, d: 1 }, { k: 'aspr', l: 'Assimetria preensão', u: '%', b: -1, d: 1 }, { k: 'sdob', l: 'Soma das dobras', u: 'mm', b: 0, d: 1 }, { k: 'pg', l: '% de gordura', u: '%G', b: 0, d: 1 }, { k: 'mg', l: 'Massa gorda', u: 'kg', b: 0, d: 1 }, { k: 'mm', l: 'Massa magra', u: 'kg', b: 0, d: 1 }, { k: 'rce', l: 'Cintura ÷ estatura', u: '', b: 0, d: 2 }, { k: 'rcq', l: 'Cintura ÷ quadril', u: '', b: 0, d: 2 }, { k: 'asbr', l: 'Assimetria braço contraído', u: '%', b: -1, d: 1 }, { k: 'ascx', l: 'Assimetria coxa', u: '%', b: -1, d: 1 }];
const ALL = T.flatMap(g => g.items), BYK = Object.fromEntries(ALL.map(t => [t.k, t]));
const PRESETS = { 'Bateria Safor': ['peso', 'est', 'sent', 'wells', 'sh', 'quad', 'vo2'], 'Antropometria': ['peso', 'est', 'sent'], 'Saltos e velocidade': ['cmj', 'cmjd', 'cmje', 's10', 's20'], 'Resistência': ['leger', 'vo2'], 'Composição corporal': ['peso', 'est', 'pcin', 'pqua', 'dtr', 'dse'] };
const PSE = ['0 · Repouso', '1 · Muito, muito fácil', '2 · Fácil', '3 · Moderado', '4 · Um pouco difícil', '5 · Difícil', '6', '7 · Muito difícil', '8', '9', '10 · Máximo'];

function derive(a, ev) {
  const v = ev.v || {}, r = {}, A = ageAt(a && a.birth, ev.date); r.age = A;
  if (v.peso && v.est) r.imc = v.peso / ((v.est / 100) ** 2);
  if (a && v.peso && v.est && v.sent && A != null && A >= 8 && A < 18) {
    const W = v.peso, H = v.est, SH = v.sent, LL = H - SH;
    r.mo = a.sex === 'F' ? -9.376 + 0.0001882 * LL * SH + 0.0022 * A * LL + 0.005841 * A * SH - 0.002658 * A * W + 0.07693 * (W / H * 100)
      : -9.236 + 0.0002708 * LL * SH - 0.001663 * A * LL + 0.007216 * A * SH + 0.02292 * (W / H * 100);
    r.apvc = A - r.mo; const m = a.sex === 'F' ? 12 : 14; r.mat = r.apvc < m - 1 ? 'Precoce' : r.apvc > m + 1 ? 'Atrasado' : 'Normal';
  }
  else if (a && a.sex === 'F' && v.est && A != null && A >= 8 && A < 18) { r.mo = -7.709133 + 0.0042232 * A * v.est; r.apvc = A - r.mo; r.mat = r.apvc < 11 ? 'Precoce' : r.apvc > 13 ? 'Atrasado' : 'Normal'; r.mom = 'Moore et al. (2015), idade × estatura'; }
  const as = (x, y) => x && y ? Math.abs(x - y) / Math.max(x, y) * 100 : null;
  r.ascmj = as(v.cmjd, v.cmje); r.asdf = as(v.dfd, v.dfe); r.aspr = as(v.prd, v.pre); r.asbr = as(v.pbdc, v.pbec); r.ascx = as(v.pcxd, v.pcxe);
  const comp = bodyComp(a, v, A, r.mo); Object.assign(r, comp);
  if (v.pcin && v.est) r.rce = v.pcin / v.est; if (v.pcin && v.pqua) r.rcq = v.pcin / v.pqua;
  return r;
}
/* Composição corporal: Slaughter et al. (1988) de 8 a 17 anos (tríceps + subescapular); Jackson & Pollock 7 dobras + Siri a partir dos 18. */
const SK = ['dtr', 'dbi', 'dpe', 'dax', 'dse', 'dsi', 'dab', 'dcx', 'dpa'];
function bodyComp(a, v, A, mo) {
  const r = {}, got = SK.filter(k => v[k] != null); if (got.length) r.sdob = got.reduce((t, k) => t + v[k], 0);
  if (!a || A == null) return r; let pg = null;
  if (A >= 8 && A < 18 && v.dtr != null && v.dse != null) {
    const x = v.dtr + v.dse; r.pgm = 'Slaughter (tríceps + subescapular)';
    if (a.sex === 'F') pg = x > 35 ? 0.546 * x + 9.7 : 1.33 * x - 0.013 * x * x - 2.5;
    else { const c = mo == null ? 3.4 : mo < -1 ? 1.7 : mo > 1 ? 5.5 : 3.4; pg = x > 35 ? 0.783 * x + 1.6 : 1.21 * x - 0.008 * x * x - c; }
  } else if (A >= 18 && ['dpe', 'dax', 'dtr', 'dse', 'dab', 'dsi', 'dcx'].every(k => v[k] != null)) {
    const S7 = v.dpe + v.dax + v.dtr + v.dse + v.dab + v.dsi + v.dcx; r.pgm = 'Jackson & Pollock 7 dobras + Siri';
    const D = a.sex === 'F' ? 1.097 - 0.00046971 * S7 + 0.00000056 * S7 * S7 - 0.00012828 * A : 1.112 - 0.00043499 * S7 + 0.00000055 * S7 * S7 - 0.00028826 * A;
    pg = 495 / D - 450;
  }
  if (pg != null) { r.pg = pg; if (v.peso) { r.mg = v.peso * pg / 100; r.mm = v.peso - r.mg; } }
  return r;
}
const legerVO2 = (stage, age) => { if (stage == null || age == null) return null; const A = Math.min(18, Math.max(6, Math.floor(age))), V = 8 + 0.5 * stage; return 31.025 + 3.238 * V - 3.248 * A + 0.1536 * A * V; };
function verdict(t, a, b, m) {
  if (a == null || b == null) return null; const diff = b - a, pct = t.u === '%' ? diff : (a ? diff / Math.abs(a) * 100 : null);
  if (t.b === 0 || pct == null) return { diff, pct, txt: '—', c: 'n' };
  if (Math.abs(pct) < m) return { diff, pct, txt: 'Manteve', c: 'm' };
  const good = (diff > 0) === (t.b > 0); return { diff, pct, txt: good ? 'Melhorou' : 'Piorou', c: good ? 'g' : 'r' };
}
const varTxt = (t, ver) => !ver || ver.pct == null ? '–' : t.u === '%' ? sg(ver.diff) + fmt(Math.abs(ver.diff), 1) + ' pp' : `${sg(ver.diff)}${fmt(Math.abs(ver.diff), t.d)} ${t.u} (${sg(ver.pct)}${fmt(Math.abs(ver.pct), 1)}%)`;

/* ================= retorno de lesão (critérios) ================= */
const PROT = {
  ankle: {
    name: 'Entorse lateral de tornozelo', ref: 'Critérios por fase, inspirados no modelo PAASS (Smith et al., BJSM 2021). Libere por critério, não por tempo.',
    phases: [
      { n: '1. Dor e edema', c: [{ k: 'dor', l: 'Dor em repouso e na marcha ≤ 2/10', t: 'num', max: 2 }, { k: 'edema', l: 'Edema controlado (perímetro em 8 até 1 cm do lado sadio)', t: 'chk' }, { k: 'marcha', l: 'Marcha normal, sem mancar', t: 'chk' }] },
      { n: '2. Mobilidade e força', c: [{ k: 'df', l: 'Dorsiflexão no afundo: lesionado ÷ sadio ≥ 90%', t: 'lsi', min: 90 }, { k: 'elev', l: 'Elevação de calcanhar unipodal (reps): lesionado ÷ sadio ≥ 90%', t: 'lsi', min: 90 }, { k: 'eq', l: 'Equilíbrio unipodal 30 s, olhos abertos, sem apoio', t: 'chk' }] },
      { n: '3. Controle e saltos', c: [{ k: 'ybal', l: 'Y-Balance anterior: diferença ≤ 4 cm entre os lados', t: 'chk' }, { k: 'hop', l: 'Salto unipodal à distância: lesionado ÷ sadio ≥ 90%', t: 'lsi', min: 90 }, { k: 'side', l: 'Side hop 30 s: lesionado ÷ sadio ≥ 90%', t: 'lsi', min: 90 }] },
      { n: '4. Corrida e mudança de direção', c: [{ k: 'corr', l: 'Corrida e sprint em linha reta sem dor', t: 'chk' }, { k: 'cod', l: 'Mudança de direção (5-0-5 ou T-test) sem dor, tempo ≥ 95% do normal', t: 'chk' }, { k: 'dor24', l: 'Sem piora de dor ou edema 24 h após a sessão', t: 'chk' }] },
      { n: '5. Retorno ao jogo', c: [{ k: 'bola', l: 'Treino completo com bola e contato, sem dor', t: 'chk' }, { k: 'conf', l: 'Confiança do atleta (0–10) ≥ 8', t: 'num', min: 8 }, { k: 'pronto', l: 'Atleta se sente pronto, sem medo de nova lesão', t: 'chk' }] }
    ]
  }
};
function critOk(c, x) {
  if (!x) return false;
  if (c.t === 'chk') return !!x.ok;
  if (c.t === 'num') { const v = num(x.v); if (v == null) return false; return c.max != null ? v <= c.max : v >= c.min; }
  if (c.t === 'lsi') { const a = num(x.a), b = num(x.b); return a != null && b ? a / b * 100 >= c.min : false; }
  return false;
}

/* ================= Firebase ================= */
const S = { cats: {}, ath: {}, evals: {}, ses: {}, users: {}, invites: {}, ps: {}, rehab: {}, notices: {}, well: {}, inj: {}, config: {}, me: null, user: null, unsub: [], tab: ls.get('mp-tab') || 'inicio', cat: ls.get('mp-cat'), dirty: false, dr: null, tdr: null, detail: null, imp: null, signingUp: false, margin: 3, pAth: ls.get('mp-path'), pSub: 'avaliar', pe: null, cmp: {}, preq: {}, chv: {}, g: '' };
const view = $('#view');
new MutationObserver(() => { if (document.activeElement !== document.body) return; const h = view.querySelector('.auth h2,.fdone'); if (!h) return; h.tabIndex = -1; h.focus({ preventScroll: true }); if (h.matches('h2')) scrollTo(0, 0); else h.scrollIntoView({ block: 'center' }); }).observe(view, { childList: true });
const configured = firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== 'COLE_AQUI';
let auth = null, db = null;
if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app); auth.languageCode = 'pt-BR'; // e-mails de senha em português
  try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch (e) { db = initializeFirestore(app, {}); }
  // Só para testes locais (localhost?emu): usa os emuladores do Firebase, nunca o banco real.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('emu')) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
}
function apply(map) { return s => s.docChanges().forEach(ch => { if (ch.type === 'removed') delete map[ch.doc.id]; else map[ch.doc.id] = { id: ch.doc.id, ...ch.doc.data() }; }); }
const docsDe = async (c, id) => (await getDocs(query(collection(db, c), where('athleteId', '==', id)))).docs;
function sub(q, fn) { S.unsub.push(onSnapshot(q, s => { fn(s); queue(); }, e => { console.error(e); note('Não foi possível carregar parte dos dados (' + (e.code || 'erro') + ').'); })); }
function stopSubs() { S.unsub.forEach(u => u()); S.unsub = [];['cats', 'ath', 'evals', 'ses', 'users', 'invites', 'ps', 'rehab', 'notices', 'well', 'inj', 'preq', 'chv'].forEach(k => S[k] = {}); S.config = {}; S.g = ''; S.cfgOk = false; }
function subConfig() { S.unsub.push(onSnapshot(doc(db, 'meta', 'config'), s => { S.config = s.exists() ? s.data() : {}; S.cfgOk = true; queue(); }, () => {})); }
function startSubs() {
  stopSubs(); const me = S.me;
  sub(collection(db, 'cats'), apply(S.cats)); subConfig();
  if (me.role === 'mod') {
    [['athletes', 'ath'], ['evals', 'evals'], ['sessions', 'ses'], ['users', 'users'], ['invites', 'invites'], ['psessions', 'ps'], ['rehab', 'rehab'], ['notices', 'notices'], ['injuries', 'inj'], ['preq', 'preq']].forEach(([c, k]) => sub(collection(db, c), apply(S[k])));
    sub(query(collection(db, 'wellness'), where('date', '>=', iso(new Date(Date.now() - 30 * 864e5)))), apply(S.well)); // só o que as telas usam: economiza leitura
    S.unsub.push(onSnapshot(collection(db, 'chaves'), s => { apply(S.chv)(s); queue(); }, () => {}), onSnapshot(doc(db, 'meta', 'acesso'), s => { S.g = s.exists() ? s.data().g || '' : ''; queue(); }, () => {}));
  } else if (me.role === 'prof') {
    (me.cats || []).forEach(c => [['athletes', 'ath'], ['evals', 'evals'], ['sessions', 'ses'], ['notices', 'notices'], ['wellness', 'well'], ['injuries', 'inj']].forEach(([col, k]) => sub(query(collection(db, col), where('catId', '==', c)), apply(S[k]))));
  }
}
let qd = 0;
function queue() { if (qd) return; qd = requestAnimationFrame(() => { qd = 0; if (S.dirty && ['chamada', 'testes', 'personal'].includes(S.tab)) { note('Há dados novos. Salve o que está editando para ver.'); return; } if (!$('#mod').hidden) return; if (S.tab === 'admin' && ocupado()) { clearTimeout(S.qt); S.qt = setTimeout(queue, 1500); return; } render(); }); }
const ocupado = () => { const e = document.activeElement; return !!view.querySelector('.armed') || (view.contains(e) && /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)); };
S.open = {}; document.addEventListener('toggle', e => { const d = e.target.dataset && e.target.dataset.d; if (d && S.open[d] !== e.target.open) { S.open[d] = e.target.open; if (d === 'ok' && e.target.isConnected) rAdmin(); } }, true);
const dOpen = k => ` data-d="${k}"${S.open[k] ? ' open' : ''}`;

addEventListener('submit', e => { const b = e.target.querySelector('button.pri,button:not([type=button])'); if (!b || b.disabled) return; const n = S.nsub = (S.nsub || 0) + 1; setTimeout(() => { if (!navigator.onLine && S.nsub === n) toast('Sem internet: ficou guardado neste aparelho e vai quando a conexão voltar. Não feche o app.'); }, 1500); });
/* ================= tema: MP Performance (equipe) ou Safor (família e atleta) ================= */
const ESCUDO = 'safor-escudo.webp', SAFOR_PAGE = document.documentElement.dataset.app === 'safor';
const BRAND0 = $('.brand').innerHTML, famLink = () => location.origin + location.pathname.replace(/(safor\/)?(index\.html)?$/, '') + 'safor/';
function theme(mode, sub, full) { // mode: null (MP), 'safor' ou 'mp' (aluno do Personal)
  document.body.classList.toggle('safor', !!mode); document.body.classList.toggle('mp', mode === 'mp'); view.classList.toggle('fmain', !!full);
  $('.brand').innerHTML = mode === 'safor' ? `<img src="${ESCUDO}" alt="" width="46" height="46"><div><b>Safor Academy Brasil</b><span>${esc(sub || '')}</span></div>` : BRAND0;
}
const famTheme = sub => theme(PAIS() || SAFOR_PAGE ? 'safor' : null, sub);

/* ================= autenticação ================= */
async function boot() {
  if (DEMO) return demoView();
  if (!configured) { view.innerHTML = `<section class="card auth"><h2>Configuração pendente</h2><p>Falta colar o firebaseConfig no arquivo config.js.</p></section>`; return; }
  onAuthStateChanged(auth, async u => {
    S.user = u; S.me = null;
    if (!u) { stopSubs(); reqStop(); S.pnames = null; $('#tabs').hidden = true; $('#who').innerHTML = ''; return authView(); }
    if (S.signingUp) return;
    await loadMe();
  });
}
async function loadMe() {
  S.portalNotes = null;
  try {
    const s = await getDoc(doc(db, 'users', S.user.uid));
    if (!s.exists()) { S.me = null; S.reqExtra = false; return reqView(false); }
    S.me = { id: s.id, ...s.data() };
    if (S.me.role === 'inativo') { view.innerHTML = `<section class="card auth"><h2>Acesso desativado</h2><p>Fale com o Marcio para liberar de novo.</p><button data-act="logout">Sair</button></section>`; return; }
    if (S.me.role === 'atleta' || S.me.role === 'pai') { reqStop(); stopSubs(); subConfig(); const chv = u => JSON.stringify([u.role, u.cats, u.athletes]), papel = chv(S.me); S.unsub.push(onSnapshot(doc(db, 'users', S.user.uid), x => { if (x.exists() && chv(x.data()) !== papel) loadMe(); }, () => {})); shell(); return portalView(); }
    startSubs(); shell(); render();
  } catch (e) { console.error(e); view.innerHTML = `<section class="card auth"><h2>Sem conexão</h2><p>Não consegui carregar seu perfil. Confira a internet.</p><button class="pri" data-act="denovo">Tentar de novo</button></section>`; }
}
async function authView(mode) {
  let setup = true;
  try { setup = (await getDoc(doc(db, 'meta', 'setup'))).exists(); } catch (e) { setup = true; }
  mode = mode || (!setup ? 'setup' : S.mailOk || INSTALADO ? 'login' : PAIS() || SAFOR_PAGE ? 'pais' : 'login'); scrollTo(0, 0);
  famTheme('Área da família e do atleta');
  const f = (n, l, t = 'text', x = '') => `<label>${l}<input name="${n}" type="${t}" required ${x}></label>`;
  view.innerHTML = `<section class="card auth">
   ${mode === 'setup' ? `<h2>Configuração inicial</h2><p class="muted">Crie a conta do moderador. Só a primeira conta criada vira moderador.</p><form id="fSetup" class="grid">${f('name', 'Seu nome')}${f('email', 'E-mail', 'email', 'autocomplete="email"')}${f('pass', 'Senha (mín. 8)', 'password', 'minlength="8" autocomplete="new-password"')}<button class="pri full">Criar moderador</button></form>` : ''}
   ${mode === 'pais' ? `<h2>Acompanhe a evolução do seu atleta</h2><p class="muted">Presença, testes físicos e recados da comissão, no celular. Crie seu acesso uma vez só.</p>${EMBUTIDO ? '' : gBtn(true) + '<details class="semg"><summary>Não uso Google</summary>'}<form id="fPais" class="grid">${f('name', 'Seu nome', 'text', 'autocomplete="name" maxlength="120"')}${f('email', 'Seu e-mail', 'email', 'autocomplete="email"')}${f('pass', 'Crie uma senha (mín. 8)', 'password', 'minlength="8" autocomplete="new-password"')}<button class="pri full">Criar acesso</button></form>${EMBUTIDO ? '' : '</details>'}
     <div class="actions" style="margin-top:12px"><button data-act="auth" data-m="login">Já tenho acesso</button></div>` : ''}
   ${mode === 'login' ? `<h2>${S.mailOk ? 'E-mail confirmado ✓' : 'Entrar'}</h2>${S.mailOk ? '<p>Volte para a tela onde você estava: o painel abre sozinho. Se fechou aquela tela, entre aqui com o mesmo e-mail e senha.</p>' : ''}${gBtn()}<form id="fLogin" class="grid">${f('email', 'E-mail', 'email', 'autocomplete="email"')}${f('pass', 'Senha', 'password', 'autocomplete="current-password"')}<button class="pri full">Entrar</button></form>
     <div class="actions" style="margin-top:12px"><button data-act="auth" data-m="pais">Sou pai/mãe: criar acesso</button><button data-act="auth" data-m="invite">Tenho um código de convite</button><button data-act="reset">Esqueci a senha</button></div>` : ''}
   ${mode === 'invite' ? `<h2>Criar conta com convite</h2><form id="fInvite" class="grid">${f('code', 'Código do convite', 'text', 'autocapitalize="characters"')}${f('name', 'Nome completo')}${auth.currentUser ? '' : f('email', 'E-mail', 'email', 'autocomplete="email"') + f('pass', 'Crie uma senha (mín. 8)', 'password', 'minlength="8" autocomplete="new-password"')}
     <label class="full" style="display:flex;gap:8px;align-items:flex-start;color:var(--ink)"><input type="checkbox" name="lgpd" required style="width:auto;min-height:0;margin-top:4px">Autorizo o uso dos dados de treino e avaliação para acompanhamento esportivo, conforme a LGPD. Para atletas menores, o responsável autoriza.</label>
     <button class="pri full">Criar conta</button></form><div class="actions" style="margin-top:12px">${auth.currentUser ? '<button data-act="reqBack">Voltar</button>' : '<button data-act="auth" data-m="login">Já tenho conta</button>'}</div>` : ''}
  </section>`;
}
// O Google bloqueia o login dele dentro de navegadores embutidos (Instagram, Facebook): ali fica só e-mail e senha.
const INSTALADO = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const EMBUTIDO = /FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)|musical_ly|BytedanceWebview/.test(navigator.userAgent) || (!INSTALADO && /\((iPhone|iPad|iPod)(?!.*Safari\/)/.test(navigator.userAgent));
const gBtn = so => EMBUTIDO ? '' : `<button type="button" class="full gbtn" data-act="google"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.45-.76-3-.76-4.6s.27-3.15.76-4.6l-8-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.500 42.600 14.600 48 24 48z"/></svg>Continuar com o Google</button>${so ? '' : '<p class="ou"><span>ou use e-mail e senha</span></p>'}`;
async function doGoogle() {
  const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' });
  try { await signInWithPopup(auth, g); }
  catch (e) { if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(e.code)) throw e; }
}
async function doSetup(d) {
  S.signingUp = true;
  try {
    const c = await createUserWithEmailAndPassword(auth, d.email.trim().toLowerCase(), d.pass);
    const b = writeBatch(db);
    b.set(doc(db, 'users', c.user.uid), { name: d.name.trim(), email: d.email.trim().toLowerCase(), role: 'mod', cats: [], athletes: [], createdAt: Date.now() });
    b.set(doc(db, 'meta', 'setup'), { by: c.user.uid, at: Date.now() });
    await b.commit(); S.user = c.user; S.signingUp = false; await loadMe(); toast('Moderador criado. Bem-vindo!');
  } catch (e) { S.signingUp = false; toast(errMsg(e)); }
}
async function doInvite(d) {
  const code = d.code.trim().toUpperCase(); S.signingUp = true; let cred = null;
  try {
    const ja = auth.currentUser; if (!ja) cred = await createUserWithEmailAndPassword(auth, d.email.trim().toLowerCase(), d.pass);
    const eu = ja || cred.user, inv = await getDoc(doc(db, 'invites', code));
    if (!inv.exists() || inv.data().used) throw { code: 'invite/invalid' };
    const I = inv.data(), b = writeBatch(db);
    b.set(doc(db, 'users', eu.uid), { name: d.name.trim(), email: eu.email, role: I.role, cats: I.cats || [], athletes: I.athletes || [], invite: code, consent: Date.now(), createdAt: Date.now() });
    b.update(doc(db, 'invites', code), { used: true, usedBy: eu.uid, usedAt: Date.now() });
    await b.commit(); reqStop(); S.user = eu; S.signingUp = false; await loadMe(); toast('Conta criada!');
  } catch (e) {
    S.signingUp = false;
    if (cred) { try { await cred.user.delete(); } catch (x) { await signOut(auth); } }
    toast(errMsg(e));
  }
}
function errMsg(e) {
  const c = e && e.code || '';
  return ({ 'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'E-mail ou senha incorretos.', 'auth/email-already-in-use': 'Este e-mail já tem conta. Toque em "Já tenho acesso".', 'auth/weak-password': 'Senha fraca: use pelo menos 8 caracteres.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.', 'auth/invalid-email': 'E-mail inválido.', 'invite/invalid': 'Código de convite inválido ou já usado.', 'permission-denied': 'Sem permissão para esta ação.', 'auth/network-request-failed': 'Sem internet.', 'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Toque de novo ou use e-mail e senha.', 'auth/web-storage-unsupported': 'Este navegador bloqueou o login com Google. Use e-mail e senha.', 'auth/operation-not-supported-in-this-environment': 'Este navegador não aceita o login com Google. Use e-mail e senha.', 'auth/account-exists-with-different-credential': 'Este e-mail já tem conta com senha. Entre com e-mail e senha.', unavailable: 'Sem internet. Tente de novo.', 'resource-exhausted': 'Muita gente usando agora. Tente de novo em alguns minutos.', 'auth/quota-exceeded': 'Muitos cadastros agora. Tente de novo em alguns minutos.', 'auth/operation-not-allowed': 'Este tipo de login está desligado. Avise o Marcio (Firebase › Authentication › Método de login).', 'auth/unauthorized-domain': 'Domínio não liberado no Firebase. Adicione patykera.github.io em Authentication › Configurações › Domínios autorizados.' })[c] || 'Não foi possível concluir (' + (c || 'erro') + ').';
}

/* ================= estrutura ================= */
const myCats = () => {
  const all = Object.values(S.cats).filter(c => c.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0) || byName(a, b));
  return S.me && S.me.role === 'prof' ? all.filter(c => (S.me.cats || []).includes(c.id)) : all;
};
const nAdm = () => preqList().length + acessosNovos().filter(u => acSinais(u).length).length;
function shell() {
  const me = S.me, cats = myCats();
  if (!cats.find(c => c.id === S.cat)) S.cat = cats[0] ? cats[0].id : null;
  const staff = me.role === 'mod' || me.role === 'prof', showCat = staff && cats.length && !['personal', 'admin'].includes(S.tab);
  $('#who').innerHTML = `${showCat ? `<select id="selCat" aria-label="Categoria">${cats.map(c => `<option value="${esc(c.id)}"${c.id === S.cat ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : ''}<span class="role">${ROLE[me.role]} · ${esc((me.name || '').split(' ')[0])}</span><button data-act="logout">Sair</button>`;
  const tabs = staff ? [['inicio', 'Painel'], ['chamada', 'Chamada e PSE'], ['testes', 'Testes'], ['atletas', 'Atletas']].concat(me.role === 'mod' ? [['personal', 'Personal'], ['admin', 'Administração' + (nAdm() ? ` (${nAdm()})` : '')]] : []) : [];
  const tb = $('#tabs'); tb.hidden = !tabs.length;
  if (staff && !tabs.find(t => t[0] === S.tab)) S.tab = 'inicio';
  tb.innerHTML = tabs.map(([k, l]) => `<button data-act="tab" data-t="${k}" class="${k === S.tab ? 'on' : ''}">${l}</button>`).join('');
}
/* O link do grupo leva um código (?g=) que fica guardado no aparelho: com ele e o e-mail confirmado, o acesso abre sozinho. */
try { const q = new URLSearchParams(location.search), g = (q.get('g') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 24); if (g) { ls.set('mp-g', g); S.gLink = g; q.delete('g'); const r = q.toString(); history.replaceState(null, '', location.pathname + (r ? '?' + r : '') + location.hash); } } catch (e) { }
try { const q = new URLSearchParams(location.search); if (q.get('ok')) { S.mailOk = true; q.delete('ok'); const r = q.toString(); history.replaceState(null, '', location.pathname + (r ? '?' + r : '') + location.hash); } } catch (e) { }
const codGrupo = () => S.gLink || ls.get('mp-g') || '';
/* Link único dos pais (#pais): cria o acesso e pede a ligação com o atleta. */
if (/^#pais/.test(location.hash)) { try { sessionStorage.setItem('mp-pais', '1'); } catch (e) { } history.replaceState(null, '', location.pathname); }
const PAIS = () => { try { return sessionStorage.getItem('mp-pais') === '1'; } catch (e) { return false; } };
/* Link pronto de avaliação (#pe=...): abre o Personal com a avaliação preenchida; o moderador só confere e salva. */
let PREF = null;
try { const h = location.hash.match(/^#pe=([A-Za-z0-9_-]+)/); if (h) { const b = atob(h[1].replace(/-/g, '+').replace(/_/g, '/')); PREF = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)))); sessionStorage.setItem('mp-pref', JSON.stringify(PREF)); history.replaceState(null, '', location.pathname); } else { const x = sessionStorage.getItem('mp-pref'); if (x) PREF = JSON.parse(x); } } catch (e) { PREF = null; }
async function applyPrefill() {
  const p = PREF; PREF = null; ss.del('mp-pref'); if (!p || !p.ath || !p.ath.name || !p.v) return render();
  if (!confirm(`Abrir a avaliação pronta de "${String(p.ath.name).slice(0, 60)}"? Só aceite se foi você quem gerou o link.`)) return render();
  const norm = x => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  let a = Object.values(S.ath).find(x => norm(x.name) === norm(p.ath.name));
  if (!a) { const id = uid(), o = { name: p.ath.name, birth: p.ath.birth || null, sex: p.ath.sex === 'M' ? 'M' : 'F', catId: PCAT, pos: p.ath.pos || '', dom: p.ath.dom || 'Direita', obs: p.ath.obs || '', personal: true, active: true }; await setDoc(doc(db, 'athletes', id), o); a = S.ath[id] = { id, ...o }; }
  else if (!a.personal) { await updateDoc(doc(db, 'athletes', a.id), { personal: true }); a.personal = true; }
  const v = {}; Object.entries(p.v).forEach(([k, x]) => { if (BYK[k] && typeof x === 'number' && isFinite(x)) v[k] = x; });
  S.tab = 'personal'; S.pAth = a.id; S.pSub = 'avaliar'; S.pe = { athId: a.id, evId: null, date: /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : today(), v, obs: p.obs || '' }; S.dirty = true;
  render(); toast('Avaliação de ' + a.name + ' preenchida. Confira e toque em Salvar avaliação.');
}
function render() {
  if (!S.me) return; note('');
  if (PREF && S.me.role === 'mod' && Object.keys(S.ath).length) { applyPrefill().catch(e => toast(errMsg(e))); return; }
  shell();
  if (S.me.role === 'atleta' || S.me.role === 'pai') return portalView();
  if (document.body.classList.contains('safor')) theme(null);
  if (S.tab === 'admin' && S.me.role === 'mod') return rAdmin();
  if (S.tab === 'personal' && S.me.role === 'mod') return rPersonal();
  if (!S.cat) { view.innerHTML = `<section class="card empty"><h2>Nenhuma categoria</h2><p>${S.me.role === 'mod' ? 'Crie a primeira categoria ou importe a planilha da Safor em Administração.' : 'O Marcio ainda não liberou nenhuma categoria para você.'}</p>${S.me.role === 'mod' ? '<button class="pri" data-act="tab" data-t="admin">Ir para Administração</button>' : ''}</section>`; return; }
  ({ inicio: rPainel, chamada: rChamada, testes: rTestes, atletas: rAtletas })[S.tab]();
}
const catAth = c => Object.values(S.ath).filter(a => a.catId === c && a.active !== false).sort(byName);
const catSes = c => Object.values(S.ses).filter(s => s.catId === c).sort((a, b) => a.date.localeCompare(b.date));
const athEvals = id => Object.values(S.evals).filter(e => e.athleteId === id).sort((a, b) => a.date.localeCompare(b.date));

/* ================= métricas ================= */
function loadsOf(a) {
  const out = [];
  Object.values(S.ses).forEach(s => { const r = s.rows && s.rows[a.id]; if (r) out.push({ date: s.date, p: r.p, pse: r.pse, min: r.min || s.min, src: 'Safor', type: s.type }); });
  Object.values(S.ps).forEach(s => { if (s.athleteId === a.id) out.push({ date: s.date, p: 'P', pse: s.pse, min: s.min, src: 'Personal', type: s.type, id: s.id }); });
  return out.sort((x, y) => x.date.localeCompare(y.date));
}
function metrics(a) {
  let P = 0, F = 0, J = 0, acute = 0, chronic = 0, lastPse = null, streak = 0;
  loadsOf(a).forEach(r => {
    const ago = daysAgo(r.date);
    if (r.src === 'Safor' && ago >= 0 && ago < 28) { if (r.p === 'P') P++; else if (r.p === 'F') F++; else if (r.p === 'J') J++; }
    if (r.p === 'P' && r.pse != null) { const L = r.pse * (r.min || 0); if (ago >= 0 && ago < 7) acute += L; if (ago >= 0 && ago < 28) chronic += L; lastPse = r.pse; }
    if (r.src === 'Safor') { if (r.p === 'F') streak++; else if (r.p === 'P') streak = 0; }
  });
  chronic /= 4;
  const ev = athEvals(a.id), last = ev[ev.length - 1], d = last ? derive(a, last) : {};
  return { freq: P + F ? P / (P + F) * 100 : null, P, F, J, acute, chronic, acwr: chronic > 0 ? acute / chronic : null, lastPse, streak, last, d };
}
function weeksOf(rows, n = 8) {
  const weeks = []; const mon = dt(today()); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  for (let i = 0; i < n; i++) {
    const ms = iso(mon), days = [0, 0, 0, 0, 0, 0, 0];
    rows.forEach(r => { const d = dt(r.date), diff = Math.round((d - mon) / 864e5); if (diff >= 0 && diff < 7 && r.p === 'P' && r.pse != null) days[diff] += r.pse * (r.min || 0); });
    const sum = days.reduce((x, y) => x + y, 0), mean = sum / 7, sd = Math.sqrt(days.reduce((x, y) => x + (y - mean) ** 2, 0) / 7), mono = sd > 0 ? mean / sd : null;
    weeks.push({ ms, sum, mono, strain: mono != null ? sum * mono : null }); mon.setDate(mon.getDate() - 7);
  }
  return weeks;
}
const barsHTML = (weeks, val, lab) => { const mx = Math.max(1, ...weeks.map(val)); return `<div class="bars">${weeks.map(w => `<div class="bar"><span>${fdate(w.ms).slice(0, 5)}</span><i style="width:${(val(w) / mx * 100).toFixed(1)}%;${val(w) ? '' : 'background:var(--line);width:2px'}"></i><em>${lab(w)}</em></div>`).join('')}</div>`; };

/* ================= painel ================= */
const avgOf = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
const WK = ['sono', 'fadiga', 'dor', 'estresse', 'humor'];
const deltaHTML = (d, unit, good, dec = 0) => d == null || !isFinite(d) ? '<em class="dl n">sem comparação</em>' : `<em class="dl ${Math.abs(d) < 0.5 ? 'n' : (d > 0) === good ? 'g' : 'r'}">${d > 0 ? '▲' : d < 0 ? '▼' : '•'} ${fmt(Math.abs(d), dec)}${unit}</em>`;
function vbars(items, val, top, sub, cls) { const mx = Math.max(1, ...items.map(val)); return `<div class="vbars">${items.map(it => `<div class="vb${cls ? ' ' + cls(it) : ''}"><b>${top(it)}</b><div class="vt"><i style="height:${Math.max(val(it) ? 4 : 1, val(it) / mx * 100).toFixed(1)}%"></i></div><span>${sub(it)}</span></div>`).join('')}</div>`; }
function ring(pct, label) { const p = pct == null ? 0 : Math.max(0, Math.min(100, pct)), C = 2 * Math.PI * 42; return `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${label}: ${pct == null ? 'sem dados' : fmt(pct, 0) + '%'}"><circle cx="50" cy="50" r="42" class="rt"/><circle cx="50" cy="50" r="42" class="rv${p < 70 ? ' low' : ''}" stroke-dasharray="${(C * p / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="52" class="rn">${pct == null ? '–' : fmt(pct, 0) + '%'}</text><text x="50" y="68" class="rl">${label}</text></svg>`; }
const acwrZone = r => r == null ? { c: 'n', t: 'Sem dados de carga ainda' } : r < 0.8 ? { c: 'm', t: 'Semana mais leve que o habitual' } : r <= 1.3 ? { c: 'g', t: 'Carga equilibrada' } : r <= 1.5 ? { c: 'm', t: 'Semana mais puxada que o habitual' } : { c: 'r', t: 'Carga bem acima do habitual' };
function freqWin(a, from, to) { let P = 0, F = 0; loadsOf(a).forEach(r => { if (r.src !== 'Safor') return; const ago = daysAgo(r.date); if (ago >= from && ago < to) { if (r.p === 'P') P++; else if (r.p === 'F') F++; } }); return P + F ? P / (P + F) * 100 : null; }
function teamWeeks(ses, n = 8) {
  const out = []; const mon = dt(today()); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  for (let i = 0; i < n; i++) {
    const end = new Date(mon); end.setDate(end.getDate() + 7); let tot = 0; const who = new Set(), pses = [];
    ses.forEach(s => { const d = dt(s.date); if (d >= mon && d < end) Object.entries(s.rows || {}).forEach(([id, r]) => { if (r.p === 'P' && r.pse != null) { tot += r.pse * (r.min || s.min || 0); who.add(id); pses.push(r.pse); } }); });
    out.push({ ms: iso(mon), avg: who.size ? tot / who.size : 0, n: who.size, pse: avgOf(pses) }); mon.setDate(mon.getDate() - 7);
  }
  return out.reverse();
}
/* ================= gráficos (SVG) ================= */
const niceMax = v => { if (!(v > 0)) return 1; const p = 10 ** Math.floor(Math.log10(v)), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
const nfmt = v => v >= 1000 ? fmt(v / 1000, 1) + 'k' : fmt(v, 0);
// barras (eixo esquerdo) + linha (eixo direito, 0–10 para PSE). marks: índices com ⚽
function comboChart({ labels, bars, barName, line, lineName, lineMax = 10, ref, refName, marks = [], cur = -1, h = 250 }) {
  const W = 420, H = Math.round(h * .82), L = 40, R = line ? 28 : 8, T = 24, B = 44, n = labels.length, pw = W - L - R, ph = H - T - B;
  const bmax = niceMax(Math.max(1, ...bars.filter(x => x != null), ref || 0)), bw = Math.min(40, pw / n * 0.66), x = i => L + pw / n * (i + .5);
  const yb = v => T + ph - v / bmax * ph, yl = v => T + ph - v / lineMax * ph, step = Math.ceil(n / 7), lbl = n <= 8;
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(barName)}">`;
  for (let g = 0; g <= 4; g++) { const v = bmax * g / 4, y = yb(v); s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="grid"/><text x="${L - 6}" y="${y + 4}" class="ax" text-anchor="end">${nfmt(v)}</text>${line ? `<text x="${W - R + 6}" y="${y + 4}" class="ax axr">${fmt(lineMax * g / 4, (lineMax * g / 4) % 1 ? 1 : 0)}</text>` : ''}`; }
  bars.forEach((v, i) => { if (v == null) return; const y = yb(v); s += `<rect x="${x(i) - bw / 2}" y="${y}" width="${bw}" height="${Math.max(0, T + ph - y)}" rx="5" class="${i === cur ? 'bc' : 'bb'}"/>`; if (v > 0 && lbl) s += line ? (T + ph - y > 22 ? `<text x="${x(i)}" y="${T + ph - 7}" class="vi" text-anchor="middle">${nfmt(v)}</text>` : '') : `<text x="${x(i)}" y="${y - 5}" class="vl" text-anchor="middle">${nfmt(v)}</text>`; });
  if (ref) { const y = yb(ref); s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="ref"/><text x="${W - R - 4}" y="${y - 5}" class="ax reft" text-anchor="end">${esc(refName || 'média')}: ${nfmt(ref)}</text>`; }
  if (line) { const pts = line.map((v, i) => v == null ? null : [x(i), yl(v)]); let d = ''; pts.forEach(p => { if (p) d += (d ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }); s += `<path d="${d}" class="ln"/>` + pts.map((p, i) => p ? `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" class="lp"/>${lbl ? `<text x="${p[0]}" y="${p[1] - 9}" class="vl lv" text-anchor="middle">${fmt(line[i], 1)}</text>` : ''}` : '').join(''); }
  labels.forEach((l, i) => { if (i % step && i !== n - 1) return; s += `<text x="${x(i)}" y="${H - B + 18}" class="ax" text-anchor="middle">${esc(l)}</text>`; if (marks[i]) s += `<text x="${x(i)}" y="${H - B + 36}" class="ax mk" text-anchor="middle">⚽</text>`; });
  s += '</svg>';
  return s + `<div class="lgd"><span><i class="bb"></i>${esc(barName)}</span>${line ? `<span><i class="ln"></i>${esc(lineName)}</span>` : ''}${ref ? `<span><i class="ref"></i>${esc(refName || 'média')}</span>` : ''}${marks.some(Boolean) ? '<span>⚽ jogo</span>' : ''}</div>`;
}
function radarChart(axes, a, b, aName, bName) {
  const W = 360, C = 180, Rr = 116, n = axes.length, mx = Math.max(150, ...a.filter(v => v != null)) , ang = i => -Math.PI / 2 + i * 2 * Math.PI / n, pt = (v, i) => [C + Math.cos(ang(i)) * Rr * v / mx, C + Math.sin(ang(i)) * Rr * v / mx];
  let s = `<svg class="chart radar" viewBox="-50 0 ${W + 100} ${W}" role="img" aria-label="${esc(aName)} comparado a ${esc(bName)}">`;
  [50, 100, 150].filter(r => r <= mx).forEach(r => { s += `<polygon class="grid" points="${axes.map((_, i) => pt(r, i).join(',')).join(' ')}"/>`; });
  axes.forEach((l, i) => { const [x, y] = pt(mx, i), [lx, ly] = [C + Math.cos(ang(i)) * (Rr + 26), C + Math.sin(ang(i)) * (Rr + 22)]; s += `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" class="grid"/><text x="${lx}" y="${ly + 4}" class="ax rl2" text-anchor="${Math.abs(lx - C) < 10 ? 'middle' : lx > C ? 'start' : 'end'}">${esc(l)}</text>`; });
  s += `<polygon class="rb" points="${b.map((v, i) => pt(v, i).join(',')).join(' ')}"/><polygon class="ra" points="${a.map((v, i) => pt(v ?? 0, i).join(',')).join(' ')}"/>` + a.map((v, i) => v == null ? '' : `<circle cx="${pt(v, i)[0]}" cy="${pt(v, i)[1]}" r="4" class="lp"/>`).join('') + '</svg>';
  return s + `<div class="lgd"><span><i class="ra"></i>${esc(aName)}</span><span><i class="rb"></i>${esc(bName)} (100)</span></div>`;
}
function divBars(rows) { // rows: {l, v (%), good}
  const mx = Math.max(10, ...rows.map(r => Math.abs(r.v || 0)));
  return `<div class="dbars">${rows.map(r => r.v == null ? `<div class="db"><span>${esc(r.l)}</span><div class="dbt"></div><em>–</em></div>` : `<div class="db"><span>${esc(r.l)}</span><div class="dbt"><i class="${r.good ? 'g' : r.v === 0 ? 'n' : 'r'} ${r.v < 0 ? 'neg' : 'pos'}" style="width:${(Math.abs(r.v) / mx * 50).toFixed(1)}%"></i></div><em class="${r.good ? 'tg' : r.v === 0 ? '' : 'tr'}">${sg(r.v)}${fmt(Math.abs(r.v), 1)}%</em></div>`).join('')}</div>`;
}
const IMC_CUT = [[12.5, [13.3, 19.6, 25.5]], [14.5, [14, 20.9, 26.9]], [15.5, [15, 22.3, 27.9]], [99, [16.1, 23.5, 28.7]]];
const imcClass = (imc, age) => { if (imc == null || age == null) return ''; const c = (IMC_CUT.find(x => age < x[0]) || IMC_CUT[3])[1]; return imc < c[0] ? 'Baixo peso' : imc < c[1] ? 'Eutrófico' : imc < c[2] ? 'Sobrepeso' : 'Obesidade'; };
const DOW = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const mondayOf = s => { const d = dt(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const addDays = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const isoWeek = s => { const d = dt(s); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const w1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7); };
const acwrStatus = r => r == null ? { t: '–', c: 'n' } : r === 0 ? { t: 'Sem treino 7d', c: 'n' } : r > 1.5 ? { t: 'Risco alto', c: 'r' } : r > 1.3 ? { t: 'Atenção', c: 'm' } : r < 0.8 ? { t: 'Destreino', c: 'm' } : { t: 'Ideal', c: 'g' };
const rowLoad = (s, r) => r && r.p === 'P' && r.pse != null ? r.pse * (r.min || s.min || 0) : null;
function catWeekTable(ses) { // semanas com dados da categoria (Safor)
  const map = {};
  ses.forEach(s => { const m = mondayOf(s.date), w = map[m] = map[m] || { ms: m, tot: 0, who: new Set(), pses: [], ntr: 0, game: false }; if (s.type === 'Jogo') w.game = true; else w.ntr++; Object.entries(s.rows || {}).forEach(([id, r]) => { const L = rowLoad(s, r); if (L != null) { w.tot += L; w.who.add(id); w.pses.push(r.pse); } }); });
  return Object.values(map).sort((a, b) => a.ms.localeCompare(b.ms)).map(w => ({ ...w, avg: w.who.size ? w.tot / w.who.size : 0, pse: avgOf(w.pses), pico: w.pses.length ? Math.max(...w.pses) : null }));
}
function rPainel() {
  if (S.me.role === 'mod' && preqList().length) note(`${preqList().length} pedido(s) de acesso dos pais esperando aprovação em Administração.`);
  const tabs = [['geral', 'Visão geral'], ['semana', 'Semana (PSE)'], ['carga', 'Carga e jogos'], ['boletim', 'Boletim'], ['avaliacao', 'Avaliação física']];
  S.ptab = tabs.find(t => t[0] === S.ptab) ? S.ptab : 'geral';
  const head = `<div class="subtabs ptabs">${tabs.map(([k, l]) => `<button class="${k === S.ptab ? 'on' : ''}" data-act="ptab" data-t="${k}">${l}</button>`).join('')}</div>`;
  const body = ({ geral: pGeral, semana: pSemana, carga: pCarga2, boletim: pBoletim, avaliacao: pAval })[S.ptab]();
  view.innerHTML = (S.me.role === 'mod' && S.ptab === 'geral' ? dueCard() : '') + head + body + (S.detail && S.ath[S.detail] && S.ptab === 'geral' ? detailCard(S.ath[S.detail]) : '');
}
/* ---------- visão geral ---------- */
function pGeral() {
  const cat = S.cats[S.cat], ath = catAth(S.cat), ses = catSes(S.cat);
  const M = ath.map(a => ({ a, m: metrics(a) }));
  const s28 = ses.filter(s => daysAgo(s.date) >= 0 && daysAgo(s.date) < 28), s56 = ses.filter(s => daysAgo(s.date) >= 28 && daysAgo(s.date) < 56);
  const avgFreq = avgOf(M.map(x => x.m.freq).filter(x => x != null)), prevFreq = avgOf(ath.map(a => freqWin(a, 28, 56)).filter(x => x != null));
  const weeks = teamWeeks(ses), cw = weeks[weeks.length - 1], prev4 = avgOf(weeks.slice(-5, -1).map(w => w.avg).filter(x => x > 0));
  const lastS = ses[ses.length - 1], lastPses = lastS ? Object.values(lastS.rows || {}).filter(r => r.p === 'P' && r.pse != null).map(r => r.pse) : [];
  const well7 = Object.values(S.well).filter(w => w.catId === S.cat && daysAgo(w.date) >= 0 && daysAgo(w.date) < 7), wellAvg = avgOf(well7.map(w => WK.reduce((x, k) => x + (w[k] || 0), 0)));
  const att = {}, add = (a, lvl, txt) => { const x = att[a.id] = att[a.id] || { a, lvl: 0, r: [] }; x.lvl = Math.max(x.lvl, lvl); x.r.push(txt); };
  M.forEach(({ a, m }) => { if (m.acwr != null && m.acwr > 1.5) add(a, 2, `carga ${fmt(m.acwr, 2)}× a habitual`); if (m.streak >= 3) add(a, 1, `${m.streak} faltas seguidas`); if (m.freq != null && m.freq < 70) add(a, 1, `frequência ${fmt(m.freq, 0)}%`); if (m.lastPse != null && m.lastPse >= 9) add(a, 1, `PSE ${m.lastPse} no último treino`); });
  Object.values(S.well).filter(w => w.catId === S.cat && daysAgo(w.date) <= 2).forEach(w => { const a = S.ath[w.athleteId]; if (!a) return; const t = WK.reduce((x, k) => x + (w[k] || 0), 0); if (t <= 12 || WK.some(k => w[k] === 1)) add(a, 2, `bem-estar ${t}/25 em ${fdate(w.date).slice(0, 5)}`); });
  Object.values(S.inj).filter(i => i.catId === S.cat && i.status !== 'resolvida').forEach(i => { const a = S.ath[i.athleteId]; if (a) add(a, 2, `${grave(i) ? 'URGENTE, ' : ''}dor: ${i.local} (${i.intensidade ?? '?'}/10)`); });
  const attL = Object.values(att).sort((x, y) => y.lvl - x.lvl || byName(x.a, y.a)), lvlOf = id => att[id] ? att[id].lvl : 0;
  const mat = { Precoce: [], Normal: [], Atrasado: [] }; M.forEach(({ a, m }) => { if (m.d.mat) mat[m.d.mat].push(a.name.split(' ')[0]); });
  const matN = mat.Precoce.length + mat.Normal.length + mat.Atrasado.length, evalN = M.filter(({ m }) => m.last).length;
  const nts = Object.values(S.notices).filter(n => n.catId === S.cat).sort((a, b) => (b.at || 0) - (a.at || 0));
  const rank = M.slice().sort((x, y) => lvlOf(y.a.id) - lvlOf(x.a.id) || byName(x.a, y.a));
  const nRed = attL.filter(x => x.lvl === 2).length, status = nRed ? `${nRed} atleta(s) pedem atenção hoje` : attL.length ? `${attL.length} atleta(s) para acompanhar de perto` : 'Turma sem alertas: tudo dentro do esperado';
  const wt = catWeekTable(ses).slice(-8);
  return `<section class="hero"><div class="hero-top"><div><span class="eyebrow">Painel da categoria · ${fdate(today())}</span><h1>${esc(cat.name)}</h1><p class="hstat ${nRed ? 'bad' : attL.length ? 'mid' : 'ok'}">${status}</p></div><button class="sm ghost" data-act="xlsx">Exportar Excel</button></div>
   <div class="tiles">
    <div class="tile"><span>Atletas ativos</span><b>${ath.length}</b><em class="dl n">${evalN} com avaliação</em></div>
    <div class="tile"><span>Frequência · 28 dias</span><b>${avgFreq == null ? '–' : fmt(avgFreq, 0) + '%'}</b>${deltaHTML(avgFreq != null && prevFreq != null ? avgFreq - prevFreq : null, ' pp vs. 28 dias antes', true)}</div>
    <div class="tile"><span>Treinos · 28 dias</span><b>${s28.length}</b>${deltaHTML(s28.length - s56.length, ' vs. 28 dias antes', true)}</div>
    <div class="tile"><span>Carga/atleta · semana</span><b>${fmt(cw.avg, 0)}<small> u.a.</small></b>${deltaHTML(prev4 ? (cw.avg - prev4) / prev4 * 100 : null, '% vs. média de 4 semanas', true)}</div>
    <div class="tile"><span>PSE média · último treino</span><b>${lastPses.length ? fmt(avgOf(lastPses), 1) : '–'}</b><em class="dl n">${lastS ? fdate(lastS.date) + ' · ' + lastPses.length + ' resp.' : 'sem treino'}</em></div>
    <div class="tile"><span>Bem-estar · 7 dias</span><b>${wellAvg == null ? '–' : fmt(wellAvg, 1) + '<small>/25</small>'}</b><em class="dl n">${well7.length} ${well7.length === 1 ? 'resposta' : 'respostas'}</em></div>
   </div></section>
  <section class="card"><div class="ch"><h2>Precisa de atenção</h2><span class="v ${attL.length ? 'r' : 'g'}">${attL.length}</span></div>
   ${attL.length ? `<div class="alerts">${attL.map(x => `<button class="alert l${x.lvl}" data-act="det" data-id="${esc(x.a.id)}"><i></i><b>${esc(x.a.name)}</b><span>${esc(x.r.join(' · '))}</span></button>`).join('')}</div>` : '<p class="okbox">Nenhum alerta de carga, faltas, bem-estar ou dor.</p>'}</section>
  <section class="card"><div class="ch"><h2>Carga da equipe nas últimas semanas</h2><button class="sm" data-act="ptab" data-t="carga">Ver tudo</button></div>
   ${wt.length ? comboChart({ labels: wt.map(w => 'S' + isoWeek(w.ms)), bars: wt.map(w => Math.round(w.avg)), barName: 'Carga média por atleta (u.a.)', line: wt.map(w => w.pse), lineName: 'PSE média', marks: wt.map(w => w.game), cur: wt.findIndex(w => w.ms === mondayOf(today())) }) : '<p class="muted">Sem treinos lançados ainda. Use a aba Chamada e PSE.</p>'}</section>
  <section class="card"><div class="ch"><h2>Semáforo da turma</h2><span class="muted">toque no nome para abrir a ficha</span></div><div class="tbl"><table><thead><tr><th>Atleta</th><th>Status</th><th>Freq. 28d</th><th>Carga 7d</th><th>ACWR</th><th>Última PSE</th><th>Maturação</th><th>Última AV</th></tr></thead><tbody>
   ${rank.map(({ a, m }) => { const l = lvlOf(a.id), st = acwrStatus(m.acwr); return `<tr><td><button class="lnk" data-act="det" data-id="${esc(a.id)}">${esc(a.name)}</button></td><td><span class="dot l${l}"></span>${['Ok', 'Acompanhar', 'Atenção'][l]}</td><td>${m.freq == null ? '–' : fmt(m.freq, 0) + '%'}</td><td>${fmt(m.acute, 0)}</td><td>${m.acwr == null ? '–' : `<span class="v ${st.c}">${fmt(m.acwr, 2)} · ${st.t}</span>`}</td><td>${m.lastPse ?? '–'}</td><td>${m.d.mat || '–'}</td><td>${m.last ? fdate(m.last.date) : '–'}</td></tr>`; }).join('') || '<tr><td colspan="8">Nenhum atleta nesta categoria.</td></tr>'}
  </tbody></table></div><p class="hint">ACWR (aguda:crônica) = carga dos últimos 7 dias ÷ média semanal dos últimos 28. Ideal 0,8–1,3 · atenção 1,3–1,5 · risco alto acima de 1,5 · destreino abaixo de 0,8.</p></section>
  ${matN ? `<section class="card"><div class="ch"><h2>Maturação (pico de crescimento)</h2><span class="muted">${matN} atletas · Mirwald</span></div>
    <div class="stackbar">${['Precoce', 'Normal', 'Atrasado'].map(k => mat[k].length ? `<i class="m-${k}" style="width:${(mat[k].length / matN * 100).toFixed(1)}%">${mat[k].length}</i>` : '').join('')}</div>
    <div class="legend"><span><i class="m-Precoce"></i>Precoce</span><span><i class="m-Normal"></i>Normal</span><span><i class="m-Atrasado"></i>Atrasado</span></div>
    ${mat.Precoce.length ? `<p class="hint"><b>Precoces:</b> ${esc(mat.Precoce.join(', '))}</p>` : ''}${mat.Atrasado.length ? `<p class="hint"><b>Atrasados:</b> ${esc(mat.Atrasado.join(', '))}. Compare pela maturação, não pela idade.</p>` : ''}</section>` : ''}
  <section class="card"><div class="ch"><h2>Avisos para a categoria</h2>${S.config.portal ? '<span class="v g">painel dos pais ligado</span>' : '<span class="v m">painel dos pais desligado</span>'}</div>
   <form id="fNotice" class="grid"><label class="full">Novo aviso<textarea name="text" rows="2" required placeholder="Ex.: Treino de sexta será às 16h."></textarea></label><div class="full actions"><button class="pri">Publicar aviso</button></div></form>
   ${nts.map(n => `<div class="row"><div><b>${fdate(n.date)}</b> <span>${esc(n.by || '')}</span><br>${esc(n.text)}</div><button class="sm danger" data-act="delNotice" data-id="${esc(n.id)}">Excluir</button></div>`).join('')}</section>`;
}
/* ---------- semana (Painel Semanal da planilha) ---------- */
function pSemana() {
  const ses = catSes(S.cat), cat = S.cats[S.cat];
  const weeksAvail = [...new Set(ses.map(s => mondayOf(s.date)))].sort();
  if (!S.wk || S.wkCat !== S.cat) { S.wk = weeksAvail.length ? weeksAvail[weeksAvail.length - 1] : mondayOf(today()); S.wkCat = S.cat; }
  const ms = S.wk, i = weeksAvail.indexOf(ms);
  const days = [0, 1, 2, 3, 4, 5, 6].map(k => { const d = addDays(ms, k), ss = ses.filter(s => s.date === d); const rows = []; ss.forEach(s => Object.entries(s.rows || {}).forEach(([id, r]) => { if (r.p === 'P' && r.pse != null) rows.push({ id, pse: r.pse, L: rowLoad(s, r) }); }));
    const pico = rows.length ? Math.max(...rows.map(r => r.pse)) : null; return { k, d, ss, n: rows.length, med: avgOf(rows.map(r => r.pse)), pico, carga: avgOf(rows.map(r => r.L)), quem: rows.filter(r => r.pse === pico).map(r => (S.ath[r.id] ? S.ath[r.id].name.split(' ')[0] : '?')), game: ss.some(s => s.type === 'Jogo'), pres: ss.length ? ss.reduce((x, s) => x + Object.values(s.rows || {}).filter(r => r.p === 'P').length, 0) : null, tot: ss.length ? ss.reduce((x, s) => x + Object.keys(s.rows || {}).length, 0) : null }; });
  const show = days.filter(d => d.k < 5 || d.ss.length), all = days.flatMap(d => d.ss), allP = [];
  all.forEach(s => Object.values(s.rows || {}).forEach(r => { if (r.p === 'P' && r.pse != null) allP.push(r.pse); }));
  const wkPico = allP.length ? Math.max(...allP) : null, game = days.slice(5).some(d => d.game) || all.some(s => s.type === 'Jogo');
  const sumCarga = avgOf(show.filter(d => d.carga != null).map(d => d.carga));
  return `<section class="card"><div class="ch"><h2>${esc(cat.name)} · semana ${isoWeek(ms)}</h2><div class="actions"><button class="sm" data-act="wk" data-n="-1"${i <= 0 && weeksAvail.length ? ' disabled' : ''}>‹ Anterior</button><button class="sm" data-act="wk" data-n="1"${i < 0 || i >= weeksAvail.length - 1 ? ' disabled' : ''}>Próxima ›</button></div></div>
   <p class="muted">${fdate(ms)} a ${fdate(addDays(ms, 6))} · fim de semana: ${game ? '<b>⚽ jogo</b>' : 'sem jogo registrado'}</p>
   <div class="kpis"><div class="chip"><span>Treinos na semana</span><b>${all.filter(s => s.type !== 'Jogo').length}</b></div><div class="chip"><span>PSE média da semana</span><b>${allP.length ? fmt(avgOf(allP), 1) : '–'}</b></div><div class="chip"><span>PSE pico</span><b>${wkPico ?? '–'}</b></div><div class="chip"><span>Carga média/atleta por treino</span><b>${sumCarga == null ? '–' : fmt(sumCarga, 0)}</b></div></div>
   ${allP.length ? comboChart({ labels: show.map(d => DOW[d.k].slice(0, 3) + ' ' + fdate(d.d).slice(0, 5)), bars: show.map(d => d.carga == null ? 0 : Math.round(d.carga)), barName: 'Carga média por atleta (u.a.)', line: show.map(d => d.med), lineName: 'PSE média (0–10)', marks: show.map(d => d.game) }) : '<p class="okbox mid">Nenhuma PSE lançada nesta semana.</p>'}
   <div class="tbl" style="margin-top:10px"><table><thead><tr><th>Dia</th><th>Respostas</th><th>PSE média</th><th>PSE pico</th><th>Carga média/atleta</th><th>Atleta(s) no pico</th></tr></thead><tbody>
   ${show.map(d => `<tr><td><b>${DOW[d.k]}</b> ${fdate(d.d).slice(0, 5)}${d.game ? ' ⚽' : ''}</td><td>${d.ss.length ? d.n + (d.tot ? ` <small class="muted">(${d.pres}/${d.tot} pres.)</small>` : '') : '–'}</td><td>${d.med == null ? '–' : `<span class="v ${d.med >= 7 ? 'r' : d.med >= 5 ? 'm' : 'g'}">${fmt(d.med, 1)}</span>`}</td><td>${d.pico ?? '–'}</td><td>${d.carga == null ? '–' : fmt(d.carga, 0)}</td><td style="white-space:normal">${esc(d.quem.join(', ')) || '–'}</td></tr>`).join('')}
   <tr class="tot"><td><b>Semana</b></td><td>${allP.length}</td><td>${allP.length ? fmt(avgOf(allP), 1) : '–'}</td><td>${wkPico ?? '–'}</td><td>${sumCarga == null ? '–' : fmt(sumCarga, 0)}</td><td></td></tr></tbody></table></div>
   <p class="hint">PSE: verde até 4 (leve), amarelo 5–6 (moderado), vermelho 7+ (intenso). Em semana de jogo, evite PSE alta na quinta e na sexta.</p></section>`;
}
/* ---------- carga e jogos (PSE Semanal, Mensal e Semanas e Jogos) ---------- */
function pCarga2() {
  const ses = catSes(S.cat), cat = S.cats[S.cat], wt = catWeekTable(ses), curMs = mondayOf(today());
  const full = wt.filter(w => w.ms !== curMs && w.avg > 0), ref = avgOf(full.map(w => w.avg));
  let streak = 0; for (let k = full.length - 1; k >= 0 && full[k].avg > ref; k--) streak++;
  const months = {}; wt.forEach(w => { const m = w.ms.slice(0, 7); (months[m] = months[m] || []).push(w); });
  const ml = Object.keys(months).sort(), mAvg = ml.map(m => { const per = {}; ses.filter(s => s.date.slice(0, 7) === m).forEach(s => Object.entries(s.rows || {}).forEach(([id, r]) => { const L = rowLoad(s, r); if (L != null) per[id] = (per[id] || 0) + L; })); return avgOf(Object.values(per)) || 0; });
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const nWeeks = Math.max(1, wt.length);
  const rows = catAth(S.cat).map(a => { const m = metrics(a), L = loadsOf(a).filter(r => r.src === 'Safor'), tot = L.reduce((x, r) => x + (r.p === 'P' && r.pse != null ? r.pse * (r.min || 0) : 0), 0), w = weeksOf(loadsOf(a))[0];
    const alerta = w.mono != null && w.mono > 2 ? 'Monotonia alta' : w.strain != null && w.strain > 6000 ? 'Strain alto' : w.sum ? 'OK' : '–';
    return { a, m, tot, med: tot / nWeeks, sem: w.sum, mono: w.mono, strain: w.strain, alerta, st: acwrStatus(m.acwr) }; }).sort((x, y) => (y.m.acwr || 0) - (x.m.acwr || 0));
  return `<section class="card"><div class="ch"><h2>${esc(cat.name)} · carga semanal da equipe</h2><span class="muted">${wt.length} semana(s) com treino</span></div>
   ${wt.length ? `${comboChart({ labels: wt.map(w => 'S' + isoWeek(w.ms)), bars: wt.map(w => Math.round(w.avg)), barName: 'Carga média por atleta (u.a.)', line: wt.map(w => w.pse), lineName: 'PSE média', ref, refName: 'média das semanas', marks: wt.map(w => w.game), cur: wt.findIndex(w => w.ms === curMs) })}
    <div class="kpis"><div class="chip"><span>Média das semanas completas</span><b>${ref ? fmt(ref, 0) : '–'} u.a.</b></div><div class="chip${streak >= 3 ? ' warn' : ''}"><span>Semanas seguidas acima da média</span><b>${streak}</b></div><div class="chip"><span>Semanas com jogo</span><b>${wt.filter(w => w.game).length}</b></div></div>
    <p class="hint">Barras = carga média por atleta na semana; linha = PSE média; tracejado = média das semanas completas. ⚽ = semana com jogo.${streak >= 3 ? ' <b>3 ou mais semanas seguidas acima da média: programe uma semana de descarga.</b>' : ''}</p>` : '<p class="muted">Sem treinos lançados ainda.</p>'}</section>
  ${ml.length ? `<section class="card"><div class="ch"><h2>Carga mensal média da equipe</h2><span class="muted">por atleta</span></div>${comboChart({ labels: ml.map(m => MES[+m.slice(5) - 1] + '/' + m.slice(2, 4)), bars: mAvg.map(Math.round), barName: 'Carga mensal média por atleta (u.a.)', h: 220 })}</section>` : ''}
  <section class="card"><div class="ch"><h2>Carga por atleta</h2><span class="muted">ordenado pelo ACWR</span></div><div class="tbl"><table><thead><tr><th>Atleta</th><th>Status ACWR</th><th>ACWR</th><th>Semana atual</th><th>Aguda 7d</th><th>Crônica 28d</th><th>Monotonia</th><th>Strain</th><th>Alerta</th><th>Total</th><th>Média/sem.</th></tr></thead><tbody>
   ${rows.map(r => `<tr><td><button class="lnk" data-act="bol" data-id="${esc(r.a.id)}">${esc(r.a.name)}</button></td><td><span class="v ${r.st.c}">${r.st.t}</span></td><td>${fmt(r.m.acwr, 2)}</td><td>${fmt(r.sem, 0)}</td><td>${fmt(r.m.acute, 0)}</td><td>${fmt(r.m.chronic, 0)}</td><td>${fmt(r.mono, 2)}</td><td>${fmt(r.strain, 0)}</td><td>${r.alerta === 'OK' || r.alerta === '–' ? r.alerta : `<span class="v r">${r.alerta}</span>`}</td><td>${fmt(r.tot, 0)}</td><td>${fmt(r.med, 0)}</td></tr>`).join('') || '<tr><td colspan="11">Nenhum atleta.</td></tr>'}
  </tbody></table></div><p class="hint">Monotonia = média diária ÷ desvio-padrão da semana (acima de 2 = semana pouco variada). Strain = carga da semana × monotonia (acima de 6.000 = alto). Toque no nome para abrir o boletim.</p></section>`;
}
/* ---------- boletim individual ---------- */
function bolData(a) {
  const ev = athEvals(a.id), m = metrics(a), team = catAth(a.catId), last = ev[ev.length - 1], first = ev[0];
  const anth = ev.slice().reverse().find(e => e.v.peso && e.v.est), d = anth ? derive(a, anth) : {}, age = ageAt(a.birth, today());
  const tests = ALL.filter(t => t.b !== 0 && ev.some(e => e.v[t.k] != null)).map(t => {
    const has = ev.filter(e => e.v[t.k] != null), v1 = has[0].v[t.k], vl = has[has.length - 1].v[t.k], evo = has.length > 1 && v1 ? (vl - v1) / Math.abs(v1) * 100 : null;
    const teamV = team.map(x => { const h = athEvals(x.id).filter(e => plausible(t.k, e.v[t.k])).pop(); return h ? h.v[t.k] : null; }).filter(v => v != null);
    const avg = avgOf(teamV), pos = teamV.filter(v => t.b < 0 ? v < vl : v > vl).length + 1;
    return { t, v1, vl, evo, good: evo != null && evo * t.b > 0, avg, rank: teamV.length >= 2 ? `${pos}º de ${teamV.length}` : '–', idx: avg ? (t.b < 0 ? avg / vl : vl / avg) * 100 : null };
  });
  const w = weeksOf(loadsOf(a))[0], tot = loadsOf(a).reduce((x, r) => x + (r.p === 'P' && r.pse != null ? r.pse * (r.min || 0) : 0), 0);
  return { ev, m, d, age, anth, tests, w, tot, imc: d.imc, imcC: imcClass(d.imc, anth ? ageAt(a.birth, anth.date) : age) };
}
function pBoletim() {
  const ath = catAth(S.cat); if (!ath.length) return '<section class="card empty">Nenhum atleta nesta categoria.</section>';
  if (!ath.find(a => a.id === S.bol)) S.bol = ath[0].id;
  const a = S.ath[S.bol], B = bolData(a), st = acwrStatus(B.m.acwr), rad = B.tests.filter(x => x.idx != null);
  return `<section class="card noprint"><div class="actions" style="justify-content:space-between"><label style="flex:1;min-width:220px">Atleta<select id="bolSel">${ath.map(x => `<option value="${esc(x.id)}"${x.id === a.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><div class="actions"><button class="sm" data-act="bolPrint">Imprimir / PDF</button><button class="sm" data-act="bolCopy">Copiar resumo</button></div></div></section>
  <section class="card boletim" id="boletim"><div class="bolhead"><div><span class="eyebrow2">Safor Academy · Boletim individual do atleta</span><h1>${esc(a.name)}</h1><p class="muted">${esc(S.cats[a.catId] ? S.cats[a.catId].name : '')}${a.pos ? ' · ' + esc(a.pos) : ''} · emitido em ${fdate(today())}</p></div></div>
   <div class="kpis"><div class="chip"><span>Presença 28 dias</span><b>${B.m.freq == null ? '–' : fmt(B.m.freq, 0) + '%'}</b></div>${a.assid ? `<div class="chip${a.assid.pct < 70 ? ' warn' : ''}"><span>Assiduidade ${esc(a.assid.period || '')}</span><b>${fmt(a.assid.pct, 1)}%</b><span>${esc(a.assid.cls || '')} · ${a.assid.P}P ${a.assid.F}F ${a.assid.FJ}FJ</span></div>` : ''}<div class="chip"><span>Nascimento</span><b>${a.birth ? fdate(a.birth) : '–'}</b></div><div class="chip"><span>Idade</span><b>${B.age != null ? Math.floor(B.age) + ' anos' : '–'}</b></div><div class="chip"><span>Peso / estatura</span><b>${B.anth ? fmt(B.anth.v.peso, 1) + ' kg · ' + fmt(B.anth.v.est, 0) + ' cm' : '–'}</b></div><div class="chip"><span>IMC</span><b>${B.imc ? fmt(B.imc, 1) : '–'}</b>${B.imcC ? `<span class="v ${B.imcC === 'Eutrófico' ? 'g' : 'm'}">${B.imcC}</span>` : ''}</div>${B.d.mat ? `<div class="chip"><span>Maturação</span><b>${B.d.mat}</b><span>pico ~${fmt(B.d.apvc, 1)} anos</span></div>` : ''}</div>
   <h3>Testes físicos — evolução entre avaliações</h3>
   ${B.tests.length ? `<div class="tbl"><table><thead><tr><th>Teste</th><th>AV1</th><th>Última</th><th>Evol.</th><th>Média equipe</th><th>Ranking</th></tr></thead><tbody>${B.tests.map(x => `<tr><td>${x.t.l} <small class="muted">${x.t.u}</small></td><td>${fmt(x.v1, x.t.d)}</td><td><b>${fmt(x.vl, x.t.d)}</b></td><td>${x.evo == null ? '–' : `<span class="v ${x.good ? 'g' : x.evo === 0 ? 'n' : 'r'}">${sg(x.evo)}${fmt(Math.abs(x.evo), 1)}%</span>`}</td><td>${fmt(x.avg, x.t.d)}</td><td>${x.rank}</td></tr>`).join('')}</tbody></table></div>
   <div class="two" style="margin-top:12px">${B.tests.some(x => x.evo != null) ? `<div><h3>Evolução % (última × 1ª avaliação)</h3>${divBars(B.tests.map(x => ({ l: x.t.l, v: x.evo == null ? null : x.evo, good: x.good })))}<p class="hint">Verde = melhorou (no tempo de sprint e agilidade, menor é melhor).</p></div>` : '<p class="hint">Evolução aparece a partir da 2ª avaliação.</p>'}
    ${rad.length >= 3 ? `<div><h3>Atleta × equipe (100 = média)</h3>${radarChart(rad.map(x => x.t.l.replace(' (melhor de 3)', '').replace('Salto horizontal', 'Salto horiz.').replace('Agilidade quadrado', 'Agilidade')), rad.map(x => Math.round(x.idx)), rad.map(() => 100), a.name.split(' ')[0], 'Equipe')}</div>` : ''}</div>` : '<p class="muted">Sem testes registrados.</p>'}
   <h3>Controle de carga — PSE</h3>
   <div class="kpis"><div class="chip"><span>Carga total (u.a.)</span><b>${fmt(B.tot, 0)}</b></div><div class="chip"><span>Carga da semana</span><b>${fmt(B.w.sum, 0)}</b></div><div class="chip"><span>Monotonia</span><b>${fmt(B.w.mono, 2)}</b></div><div class="chip"><span>Strain</span><b>${fmt(B.w.strain, 0)}</b></div><div class="chip"><span>ACWR</span><b>${fmt(B.m.acwr, 2)}</b><span class="v ${st.c}">${st.t}</span></div><div class="chip"><span>Presenças/faltas (28d)</span><b>${B.m.P} / ${B.m.F}</b></div></div>
   ${(() => { const wk = weeksOf(loadsOf(a)).reverse(); return wk.some(w => w.sum) ? comboChart({ labels: wk.map(w => fdate(w.ms).slice(0, 5)), bars: wk.map(w => Math.round(w.sum)), barName: 'Carga semanal do atleta (u.a.)', cur: wk.length - 1, h: 210 }) : ''; })()}
   <p class="hint">MP Performance · Marcio Patyk – Preparação física. Ranking: 1º = melhor resultado da equipe na última avaliação.</p></section>`;
}
function bolSummary(a) {
  const B = bolData(a), st = acwrStatus(B.m.acwr);
  let s = `*Boletim – ${a.name}* (${S.cats[a.catId] ? S.cats[a.catId].name : ''})\n`;
  if (B.anth) s += `Peso ${fmt(B.anth.v.peso, 1)} kg · ${fmt(B.anth.v.est, 0)} cm · IMC ${fmt(B.imc, 1)} (${B.imcC})\n`;
  s += '\n*Testes (última avaliação)*\n' + B.tests.map(x => `• ${x.t.l}: ${fmt(x.vl, x.t.d)} ${x.t.u}${x.evo != null ? ` (${sg(x.evo)}${fmt(Math.abs(x.evo), 1)}%)` : ''} · ${x.rank}`).join('\n');
  s += `\n\n*Carga:* semana ${fmt(B.w.sum, 0)} u.a. · ACWR ${fmt(B.m.acwr, 2)} (${st.t})\n*Frequência 28 dias:* ${B.m.freq == null ? '–' : fmt(B.m.freq, 0) + '%'}`;
  if (a.assid) s += `\n*Assiduidade ${a.assid.period || ''}:* ${fmt(a.assid.pct, 1)}% (${a.assid.cls}) · média da categoria ${fmt(a.assid.catAvg, 1)}%`;
  return s + '\n\nMarcio Patyk · MP Performance';
}
/* ---------- avaliação física da turma (abas A.F da planilha) ---------- */
function pAval() {
  const ath = catAth(S.cat), keys = ALL.filter(t => ath.some(a => athEvals(a.id).some(e => e.v[t.k] != null)));
  if (!keys.length) return '<section class="card empty">Nenhuma avaliação nesta categoria. Lance na aba Testes.</section>';
  if (!keys.find(t => t.k === S.avk)) S.avk = (keys.find(t => t.b !== 0) || keys[0]).k;
  const t = BYK[S.avk], data = ath.map(a => { const h = athEvals(a.id).filter(e => e.v[t.k] != null); const vals = h.map(e => e.v[t.k]); return { a, vals, dates: h.map(e => e.date), last: vals[vals.length - 1], evo: vals.length > 1 && vals[0] ? (vals[vals.length - 1] - vals[0]) / Math.abs(vals[0]) * 100 : null }; });
  const nAv = Math.max(1, ...data.map(x => x.vals.length)), withV = data.filter(x => x.last != null), avg = avgOf(withV.map(x => x.last));
  const sorted = withV.slice().sort((x, y) => t.b < 0 ? x.last - y.last : y.last - x.last), pos = id => sorted.findIndex(x => x.a.id === id) + 1;
  const top = sorted.slice(0, 10);
  const imcRows = t.k === 'peso' || t.k === 'est';
  return `<section class="card"><div class="ch"><h2>${esc(S.cats[S.cat].name)} · avaliação física</h2><label style="min-width:220px">Teste<select id="avSel">${keys.map(x => `<option value="${x.k}"${x.k === t.k ? ' selected' : ''}>${x.l} (${x.u})</option>`).join('')}</select></label></div>
   <div class="kpis"><div class="chip"><span>Avaliados</span><b>${withV.length}/${ath.length}</b></div><div class="chip"><span>Média da equipe</span><b>${fmt(avg, t.d)} ${t.u}</b></div>${t.b !== 0 && sorted.length ? `<div class="chip"><span>Melhor resultado</span><b>${fmt(sorted[0].last, t.d)}</b><span>${esc(sorted[0].a.name)}</span></div>` : ''}<div class="chip"><span>Evolução média</span><b>${(() => { const e = withV.map(x => x.evo).filter(v => v != null); return e.length ? sg(avgOf(e)) + fmt(Math.abs(avgOf(e)), 1) + '%' : '–'; })()}</b></div></div>
   ${t.b !== 0 && top.length ? `<h3>Ranking (última avaliação)</h3><div class="hbars">${top.map((x, i) => `<div class="hb"><span>${i + 1}º ${esc(x.a.name.split(' ').slice(0, 2).join(' '))}</span><div><i style="width:${(t.b < 0 ? (sorted[sorted.length - 1].last ? Math.min(...sorted.map(s => s.last)) / x.last : 1) : x.last / sorted[0].last) * 100}%"></i></div><em>${fmt(x.last, t.d)}</em></div>`).join('')}</div>` : ''}
   <h3>Todos os atletas</h3><div class="tbl"><table><thead><tr><th>Atleta</th>${Array.from({ length: nAv }, (_, i) => `<th>AV${i + 1}</th>`).join('')}<th>Evol.</th>${t.b !== 0 ? '<th>Ranking</th>' : ''}${imcRows ? '<th>IMC</th>' : ''}</tr></thead><tbody>
   ${data.map(x => { const ev = x.evo; const imcE = imcRows ? athEvals(x.a.id).slice().reverse().find(e => e.v.peso && e.v.est) : null, imc = imcE ? imcE.v.peso / (imcE.v.est / 100) ** 2 : null;
     return `<tr><td><button class="lnk" data-act="bol" data-id="${esc(x.a.id)}">${esc(x.a.name)}</button></td>${Array.from({ length: nAv }, (_, i) => `<td>${fmt(x.vals[i], t.d)}</td>`).join('')}<td>${ev == null ? '–' : `<span class="v ${t.b === 0 ? 'n' : ev * t.b > 0 ? 'g' : ev === 0 ? 'n' : 'r'}">${sg(ev)}${fmt(Math.abs(ev), 1)}%</span>`}</td>${t.b !== 0 ? `<td>${x.last != null ? pos(x.a.id) + 'º' : '–'}</td>` : ''}${imcRows ? `<td>${imc ? fmt(imc, 1) + ' · ' + imcClass(imc, ageAt(x.a.birth, imcE.date)) : '–'}</td>` : ''}</tr>`; }).join('')}
   <tr class="tot"><td><b>Média da equipe</b></td>${Array.from({ length: nAv }, (_, i) => `<td>${fmt(avgOf(data.map(x => x.vals[i]).filter(v => v != null)), t.d)}</td>`).join('')}<td></td>${t.b !== 0 ? '<td></td>' : ''}${imcRows ? '<td></td>' : ''}</tr></tbody></table></div>
   <p class="hint">Toque no nome para abrir o boletim do atleta.${t.b < 0 ? ' Neste teste, menor tempo = melhor.' : ''}</p></section>`;
}
function detailCard(a) {
  const ev = athEvals(a.id), m = metrics(a), keys = ALL.filter(t => ev.some(e => e.v[t.k] != null)), canEdit = S.me.role === 'mod' || (S.me.cats || []).includes(a.catId);
  const ee = S.evEdit && S.evals[S.evEdit] && S.evals[S.evEdit].athleteId === a.id ? S.evals[S.evEdit] : null;
  const inj = Object.values(S.inj).filter(i => i.athleteId === a.id).sort((x, y) => y.date.localeCompare(x.date));
  return `<section class="card" id="det"><div class="actions" style="justify-content:space-between"><h2 style="margin:0">${esc(a.name)}</h2><button class="sm" data-act="det" data-id="">Fechar</button></div>
   <p class="muted">${esc([S.cats[a.catId] ? S.cats[a.catId].name : a.catId === PCAT ? 'Personal' : '', a.birth ? fmt(ageAt(a.birth, today()), 1) + ' anos' : 'sem nascimento', a.pos, a.dom && 'perna ' + a.dom.toLowerCase()].filter(Boolean).join(' · '))}</p>
   <div class="kpis"><div class="chip"><span>Frequência 28d</span><b>${m.freq == null ? '–' : fmt(m.freq, 0) + '%'}</b></div><div class="chip"><span>Presenças / faltas / justif.</span><b>${m.P} / ${m.F} / ${m.J}</b></div><div class="chip"><span>Carga 7 dias</span><b>${fmt(m.acute, 0)}</b></div>${m.d.mo != null ? `<div class="chip"><span>Maturação</span><b>${m.d.mat} · PVC ${sg(m.d.mo)}${fmt(Math.abs(m.d.mo), 1)}</b></div>` : ''}</div>
   ${ee ? `<form id="fEvEdit" class="actions card" style="margin:10px 0"><b>Avaliação de ${fdate(ee.date)}</b><label>Nova data<input type="date" name="date" value="${ee.date}" required></label><button class="pri">Salvar data</button><button type="button" class="danger" data-act="evDel" data-id="${esc(ee.id)}">Excluir esta avaliação</button><button type="button" data-act="evEdit" data-id="">Cancelar</button></form>` : ''}
   ${ev.length ? `<div class="tbl"><table><thead><tr><th>Teste</th>${ev.map((e, i) => `<th>AV${i + 1}<br>${fdate(e.date)}${canEdit ? `<br><button class="lnk" data-act="evEdit" data-id="${esc(e.id)}">editar</button>` : ''}</th>`).join('')}</tr></thead><tbody>${keys.map(t => `<tr><td>${t.l} <small class="muted">${t.u}</small></td>${ev.map(e => `<td>${fmt(e.v[t.k], t.d)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">Sem avaliações.</p>'}
   ${inj.length ? `<h3>Dor e lesão relatadas</h3>${inj.map(i => `<div class="row"><div><b>${fdate(i.date)} · ${esc(i.local)} · ${i.intensidade}/10</b><br><span>${esc(i.obs || '')}</span></div>${i.status !== 'resolvida' ? `<button class="sm" data-act="injOk" data-id="${esc(i.id)}">Marcar resolvida</button>` : '<span class="v g">Resolvida</span>'}</div>`).join('')}` : ''}
   <h3>Carga semanal</h3>${vbars(weeksOf(loadsOf(a)).reverse(), w => w.sum, w => w.sum ? fmt(w.sum, 0) : '', w => fdate(w.ms).slice(0, 5), null)}
   <div id="healthBox"></div>
   ${a.obs ? `<p class="hint">${esc(a.obs)}</p>` : ''}</section>`;
}
async function loadHealth(id) {
  const box = $('#healthBox'); if (!box) return;
  try { const s = await getDoc(doc(db, 'health', id)); if (!s.exists()) return; const h = s.data(); box.innerHTML = `<h3>Ficha de saúde (preenchida pelos pais)</h3><p>${esc([h.lesoes && 'Lesões/cirurgias: ' + h.lesoes, h.condicoes && 'Condições/alergias: ' + h.condicoes, h.remedios && 'Remédios: ' + h.remedios, h.emerg && 'Emergência: ' + h.emerg].filter(Boolean).join(' · '))}</p><p class="hint">Atualizada em ${fdate(h.date)}.</p>`; } catch (e) { }
}

/* ================= chamada e PSE ================= */
const sesKey = (c, d, t) => `${c}_${d}_${t}`;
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
      return `<tr><td>${esc(a.name)}</td><td>${seg(a.id, r.p)}</td><td><input data-f="pse" data-id="${esc(a.id)}" inputmode="numeric" value="${r.pse ?? ''}"${off ? ' disabled' : ''} aria-label="PSE de ${esc(a.name)}"></td>${jogo ? `<td><input data-f="min" data-id="${esc(a.id)}" inputmode="numeric" value="${r.min ?? ''}"${off ? ' disabled' : ''}></td>` : ''}<td id="L_${esc(a.id)}">${L == null ? '–' : fmt(L, 0)}</td><td><input class="w" data-f="obs" data-id="${esc(a.id)}" value="${esc(r.obs || '')}"></td></tr>`; }).join('') || '<tr><td colspan="6">Nenhum atleta nesta categoria.</td></tr>'}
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
  await setDoc(doc(db, 'sessions', d.key), { catId: d.cat, date: d.date, type: d.type, min, obs: d.obs || '', rows, updatedBy: S.user.uid, updatedAt: Date.now() });
  S.dirty = false; d.exists = true; toast('Chamada e PSE salvas.'); syncQuiet(catAth(d.cat).map(a => a.id)); render();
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
  const dates = {}; Object.values(S.evals).filter(e => e.catId === S.cat).forEach(e => dates[e.date] = (dates[e.date] || 0) + 1);
  view.innerHTML = `<section class="card"><h2>${esc(S.cats[S.cat].name)} · testes</h2>
   <div class="grid"><label>Data da avaliação<input type="date" id="teD" value="${t.date}"></label><label>Conjunto pronto<select id="teP"><option value="">Escolher…</option>${Object.keys(PRESETS).map(p => `<option>${p}</option>`).join('')}</select></label></div>
   <h3>Testes desta avaliação</h3><div class="pills">${ALL.map(x => `<label><input type="checkbox" data-col="${x.k}"${t.cols.includes(x.k) ? ' checked' : ''}>${x.l}</label>`).join('')}</div>
   <p class="hint">Digite com vírgula ou ponto. Com Leger e VO2 na tabela, o VO2máx sai do estágio (Léger, 6–18 anos). Campo em branco não apaga outro teste já salvo.</p>
   <div class="actions" style="margin:10px 0"><button class="pri" data-act="saveTests">Salvar avaliações</button></div>
   <div class="tbl"><table><thead><tr><th>Atleta (A–Z)</th>${cols.map(c => `<th>${c.l}<br><small>${c.u}</small></th>`).join('')}</tr></thead><tbody>
   ${ath.map(a => `<tr><td>${esc(a.name)}</td>${cols.map(c => { const v = t.rows[a.id] && t.rows[a.id][c.k]; return `<td><input data-tk="${c.k}" data-id="${esc(a.id)}" inputmode="decimal" value="${v == null ? '' : String(v).replace('.', ',')}" aria-label="${c.l} de ${esc(a.name)}"></td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length + 1}">Nenhum atleta nesta categoria.</td></tr>`}
   </tbody></table></div>
   <div class="actions" style="margin-top:12px"><button class="pri" data-act="saveTests">Salvar avaliações</button></div></section>
   <section class="card"><h2>Datas de avaliação desta categoria</h2>${Object.keys(dates).sort().map(d => S.dateEdit === d ? `<form id="fDate" class="row" data-old="${d}"><b>${fdate(d)}</b><input type="date" name="date" value="${d}" required style="max-width:190px"><div class="actions"><button class="pri sm">Mudar para todos (${dates[d]})</button><button type="button" class="sm" data-act="dateEdit" data-d="">Cancelar</button></div></form>` : `<div class="row"><div><b>${fdate(d)}</b> <span>${dates[d]} atletas</span></div><div class="actions"><button class="sm" data-act="dateEdit" data-d="${d}">Mudar data</button><button class="sm" data-act="dateOpen" data-d="${d}">Abrir</button></div></div>`).join('') || '<p class="muted">Nenhuma avaliação ainda.</p>'}
   <p class="hint">Mudar a data aqui move a avaliação de todos os atletas desta categoria naquele dia.</p></section>`;
}
/* As regras leem o cadastro de cada atleta e o Firestore aceita no máximo 20 leituras por lote: professor grava um documento por vez. */
const lote = () => { if (S.me.role === 'mod') return writeBatch(db); const f = []; return { set: (r, d) => f.push(() => setDoc(r, d)), delete: r => f.push(() => deleteDoc(r)), commit: () => Promise.all(f.map(x => x())) }; };
async function saveTests() {
  const t = S.tdr; if (!t) return; let n = 0; const b = lote();
  catAth(S.cat).forEach(a => {
    const id = `${a.id}_${t.date}`, old = S.evals[id], v = {};
    Object.entries({ ...(old ? old.v : {}), ...t.rows[a.id] }).forEach(([k, x]) => { if (x != null && BYK[k]) v[k] = x; });
    if (!Object.keys(v).length) { if (old) { b.delete(doc(db, 'evals', id)); n++; } return; }
    if (old && JSON.stringify(old.v) === JSON.stringify(v)) return;
    b.set(doc(db, 'evals', id), { athleteId: a.id, catId: a.catId, date: t.date, v, obs: old && old.obs || '', updatedBy: S.user.uid, updatedAt: Date.now() }); n++;
  });
  if (!n) return toast('Nada novo para salvar.');
  await b.commit(); S.dirty = false; t.rows = null; toast(`${n} avaliação(ões) salva(s).`); syncQuiet(catAth(S.cat).map(a => a.id)); render();
}
async function moveEvals(list, newDate) {
  const b = lote(); let n = 0;
  list.forEach(e => { if (e.date === newDate) return; const nid = `${e.athleteId}_${newDate}`, tgt = S.evals[nid]; const v = { ...e.v, ...(tgt ? tgt.v : {}) };
    b.set(doc(db, 'evals', nid), { athleteId: e.athleteId, catId: e.catId, date: newDate, v, obs: (tgt && tgt.obs) || e.obs || '', updatedAt: Date.now() }); b.delete(doc(db, 'evals', e.id)); n++; });
  if (n) await b.commit(); return n;
}

/* ================= atletas ================= */
function rAtletas() {
  const mod = S.me.role === 'mod', ath = catAth(S.cat), ed = S.editAth && S.ath[S.editAth], a = ed || {};
  const archived = mod ? Object.values(S.ath).filter(x => x.catId === S.cat && x.active === false).sort(byName) : [];
  const others = ed ? Object.values(S.ath).filter(x => x.id !== ed.id).sort(byName) : [];
  view.innerHTML = `${mod ? `<section class="card"><h2>${ed ? 'Editar atleta' : 'Novo atleta'}</h2><form id="fAth" class="grid">
    <label class="full">Nome<input name="name" required value="${esc(a.name)}" autocomplete="off"></label>
    <label>Nascimento<input type="date" name="birth" value="${esc(a.birth || '')}"></label>
    <label>Sexo<select name="sex"><option value="M">Masculino</option><option value="F">Feminino</option></select></label>
    <label>Categoria<select name="catId">${Object.values(S.cats).sort((x, y) => (x.order || 0) - (y.order || 0)).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}<option value="${PCAT}">Só personal</option></select></label>
    <label>Posição / esporte<input name="pos" value="${esc(a.pos)}"></label>
    <label>Perna dominante<select name="dom"><option>Direita</option><option>Esquerda</option><option>Ambas</option></select></label>
    <label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" name="personal" style="width:auto;min-height:0"${a.personal ? ' checked' : ''}>Também é aluno de personal</label>
    <label class="full">Observações<textarea name="obs" rows="2">${esc(a.obs)}</textarea></label>
    <div class="full actions"><button class="pri">${ed ? 'Salvar alterações' : 'Cadastrar atleta'}</button>${ed ? `<button type="button" data-act="cancelAth">Cancelar</button><button type="button" data-act="archAth" data-id="${esc(ed.id)}">Arquivar</button><button type="button" class="danger" data-act="delAth" data-id="${esc(ed.id)}">Excluir</button>` : ''}</div></form>
    ${ed ? `<h3>Juntar cadastro duplicado</h3><div class="actions"><select id="mergeSel" style="flex:1;min-width:200px"><option value="">Escolha o cadastro duplicado…</option>${others.map(x => `<option value="${esc(x.id)}">${esc(x.name)} · ${esc(S.cats[x.catId] ? S.cats[x.catId].name : x.catId === PCAT ? 'Personal' : '')}</option>`).join('')}</select><button class="danger" data-act="merge" data-id="${esc(ed.id)}">Juntar neste</button></div><p class="hint">O cadastro escolhido é apagado; avaliações, presenças, PSE e acessos passam para ${esc(ed.name)}.</p>` : ''}</section>` : ''}
   <section class="card"><h2>${esc(S.cats[S.cat].name)} · ${ath.length} atletas</h2>
   ${ath.map(x => { const m = metrics(x); return `<div class="row"><div><b>${esc(x.name)}</b>${x.personal ? ' <span class="v m">Personal</span>' : ''}<br><span>${esc([x.birth ? Math.floor(ageAt(x.birth, today())) + ' anos' : 'sem nascimento', x.pos, m.freq != null ? 'freq. ' + fmt(m.freq, 0) + '%' : null, m.last ? 'última AV ' + fdate(m.last.date) : 'sem AV'].filter(Boolean).join(' · '))}</span></div><div class="actions"><button class="sm" data-act="det" data-id="${esc(x.id)}">Ver ficha</button>${mod ? `<button class="sm" data-act="editAth" data-id="${esc(x.id)}">Editar</button>` : ''}</div></div>`; }).join('') || '<p class="muted">Nenhum atleta.</p>'}
   ${archived.length ? `<h3>Arquivados</h3>${archived.map(x => `<div class="row"><span>${esc(x.name)}</span><button class="sm" data-act="unarch" data-id="${esc(x.id)}">Reativar</button></div>`).join('')}` : ''}</section>
   ${S.detail && S.ath[S.detail] ? detailCard(S.ath[S.detail]) : ''}`;
  const f = $('#fAth'); if (f) { f.sex.value = a.sex || 'M'; f.dom.value = a.dom || 'Direita'; f.catId.value = a.catId || S.cat; }
}
async function mergeAth(keepId, dropId) {
  const keep = S.ath[keepId], drop = S.ath[dropId]; if (!keep || !drop) return;
  const ops = [];
  athEvals(dropId).forEach(e => { const nid = `${keepId}_${e.date}`, tgt = S.evals[nid]; ops.push(b => b.set(doc(db, 'evals', nid), { athleteId: keepId, catId: keep.catId, date: e.date, v: { ...e.v, ...(tgt ? tgt.v : {}) }, obs: (tgt && tgt.obs) || e.obs || '', updatedAt: Date.now() })); ops.push(b => b.delete(doc(db, 'evals', e.id))); });
  Object.values(S.ses).forEach(s => { if (s.rows && s.rows[dropId]) { const rows = { ...s.rows }; if (!rows[keepId]) rows[keepId] = rows[dropId]; delete rows[dropId]; ops.push(b => b.update(doc(db, 'sessions', s.id), { rows })); } });
  (await docsDe('wellness', dropId)).forEach(x => ops.push(b => b.update(x.ref, { athleteId: keepId })));
  [['psessions', S.ps], ['rehab', S.rehab], ['injuries', S.inj]].forEach(([c, m]) => Object.values(m).forEach(x => { if (x.athleteId === dropId) ops.push(b => b.update(doc(db, c, x.id), { athleteId: keepId, catId: keep.catId })); }));
  Object.values(S.users).forEach(u => { if ((u.athletes || []).includes(dropId)) ops.push(b => b.update(doc(db, 'users', u.id), { athletes: [...new Set(u.athletes.map(x => x === dropId ? keepId : x))] })); });
  const [hd, hk] = (await Promise.all([dropId, keepId].map(i => getDoc(doc(db, 'health', i))))).map(x => x.exists() ? x.data() : null);
  if (hd) { const h = hk ? { ...hk } : hd; if (hk) ['lesoes', 'condicoes', 'remedios', 'emerg'].forEach(f => h[f] = [...new Set([hk[f], hd[f]].filter(Boolean))].join(' | ')); ops.push(b => b.set(doc(db, 'health', keepId), h)); ops.push(b => b.delete(doc(db, 'health', dropId))); }
  const upd = { obs: [keep.obs, `Juntado com o cadastro "${drop.name}".`].filter(Boolean).join(' ') }; if (!keep.birth && drop.birth) upd.birth = drop.birth; if (drop.personal) upd.personal = true;
  ops.push(b => b.update(doc(db, 'athletes', keepId), upd)); ops.push(b => b.delete(doc(db, 'athletes', dropId))); ops.push(b => b.delete(doc(db, 'portal', dropId)));
  for (let i = 0; i < ops.length; i += 100) { const b = writeBatch(db); ops.slice(i, i + 100).forEach(f => f(b)); await b.commit(); }
  resync(keep.catId); toast(`${drop.name} foi juntado em ${keep.name}.`);
}

/* ================= exportar Excel ================= */
async function exportXlsx(catId) {
  toast('Gerando planilha…');
  const XLSX = await import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs');
  const cat = S.cats[catId], ath = catAth(catId), evs = Object.values(S.evals).filter(e => e.catId === catId);
  const dates = [...new Set(evs.map(e => e.date))].sort(), used = ALL.filter(t => evs.some(e => e.v[t.k] != null && !['peso', 'est', 'sent'].includes(t.k)));
  const h1 = ['Nº', 'Atleta', 'Nascimento', 'Idade', 'Peso (kg)', 'Estatura (cm)', 'IMC', 'Altura sentado (cm)', 'Distância PVC (anos)', 'Maturação'];
  used.forEach(t => dates.forEach((d, i) => h1.push(`${t.l} (${t.u}) AV${i + 1} ${fdate(d)}`)));
  const rows = [h1];
  ath.forEach((a, n) => { const ev = athEvals(a.id), anth = [...ev].reverse().find(e => e.v.peso || e.v.est) || {}, last = ev[ev.length - 1], d = last ? derive(a, { ...last, v: { ...last.v, ...(anth.v || {}) } }) : {};
    const r = [n + 1, a.name, fdate(a.birth), a.birth ? Math.floor(ageAt(a.birth, today())) : '', anth.v && anth.v.peso || '', anth.v && anth.v.est || '', d.imc ? +d.imc.toFixed(1) : '', anth.v && anth.v.sent || '', d.mo != null ? +d.mo.toFixed(2) : '', d.mat || ''];
    used.forEach(t => dates.forEach(dd => { const e = S.evals[`${a.id}_${dd}`]; r.push(e && e.v[t.k] != null ? e.v[t.k] : ''); })); rows.push(r); });
  const ses = catSes(catId), p1 = ['Atleta', ...ses.map(s => `${fdate(s.date)} ${s.type} (${s.min} min)`), 'Presenças', 'Faltas', 'Frequência %'];
  const prow = [p1]; ath.forEach(a => { let P = 0, F = 0; const r = [a.name]; ses.forEach(s => { const x = s.rows && s.rows[a.id]; if (x && x.p === 'P') P++; if (x && x.p === 'F') F++; r.push(!x ? '' : x.p === 'P' ? (x.pse ?? 'P') : x.p); }); r.push(P, F, P + F ? Math.round(P / (P + F) * 100) : ''); prow.push(r); });
  const res = [['Atleta', 'Freq. 28d %', 'Carga 7d', 'Crônica (média semanal 28d)', 'Aguda:crônica', 'Última PSE', 'Maturação', 'Última avaliação']];
  ath.forEach(a => { const m = metrics(a); res.push([a.name, m.freq != null ? Math.round(m.freq) : '', Math.round(m.acute), Math.round(m.chronic), m.acwr != null ? +m.acwr.toFixed(2) : '', m.lastPse ?? '', m.d.mat || '', m.last ? fdate(m.last.date) : '']); });
  const wb = XLSX.utils.book_new(), put = (aoa, name, w) => { const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = aoa[0].map((_, i) => ({ wch: i === 0 || (w && i === 1) ? 28 : 14 })); ws['!freeze'] = { xSplit: 2, ySplit: 1 }; XLSX.utils.book_append_sheet(wb, ws, name); };
  put(rows, 'Avaliação', true); put(prow, 'Chamada e PSE'); put(res, 'Painel');
  XLSX.writeFile(wb, `MP_Performance_${slug(cat.name)}_${today()}.xlsx`);
}

/* ================= personal ================= */
const personalList = () => Object.values(S.ath).filter(a => a.personal && a.active !== false).sort(byName);
function rPersonal() {
  const list = personalList(); if (!list.find(a => a.id === S.pAth)) S.pAth = list[0] ? list[0].id : null;
  const a = S.ath[S.pAth];
  view.innerHTML = `<section class="card"><div class="actions" style="justify-content:space-between"><h2 style="margin:0">Personal</h2><button class="sm" data-act="pNew">${S.pNew ? 'Fechar cadastro' : 'Novo aluno'}</button></div>
   <div class="pills" style="margin-top:12px">${list.map(x => `<button class="sm${x.id === S.pAth ? ' pri' : ''}" data-act="pSel" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('') || '<p class="muted">Nenhum aluno de personal. Cadastre um, ou marque "Também é aluno de personal" na ficha de um atleta da Safor.</p>'}</div>
   ${S.pNew ? `<form id="fPNew" class="grid" style="margin-top:14px"><label class="full">Nome<input name="name" required></label><label>Nascimento<input type="date" name="birth"></label><label>Sexo<select name="sex"><option value="M">Masculino</option><option value="F">Feminino</option></select></label><label>Esporte / objetivo<input name="pos" placeholder="Jiu-jitsu, futebol…"></label><label>Lado dominante<select name="dom"><option>Direita</option><option>Esquerda</option><option>Ambas</option></select></label><label class="full">Observações (lesões, objetivos)<textarea name="obs" rows="2"></textarea></label><div class="full actions"><button class="pri">Cadastrar aluno</button></div></form>` : ''}</section>
  ${dueCard()}
  ${a ? `<section class="card"><h2 style="margin-bottom:4px">${esc(a.name)}</h2><p class="muted">${esc([S.cats[a.catId] ? S.cats[a.catId].name + ' (Safor)' : 'Só personal', a.birth ? fmt(ageAt(a.birth, today()), 1) + ' anos' : 'sem nascimento', a.pos].filter(Boolean).join(' · '))}</p>
   <nav class="subtabs">${[['avaliar', 'Avaliar'], ['comparar', 'Comparar e relatório'], ['carga', 'Carga PSE'], ['retorno', 'Retorno de lesão']].map(([k, l]) => `<button data-act="pSub" data-s="${k}" class="${S.pSub === k ? 'on' : ''}">${l}</button>`).join('')}</nav></section>
   ${({ avaliar: pAvaliar, comparar: pComparar, carga: pCarga, retorno: pRetorno })[S.pSub](a)}` : ''}`;
  if (a && S.pSub === 'avaliar') calcP();
}
function newPE(a) { return { athId: a.id, evId: null, date: today(), v: {}, obs: '' }; }
function pAvaliar(a) {
  if (!S.pe || S.pe.athId !== a.id) S.pe = newPE(a);
  const e = S.pe, v = e.v, list = athEvals(a.id);
  return `<section class="card"><div class="evhead"><span class="tag">${e.evId ? 'Editando avaliação de ' + fdate(S.evals[e.evId] ? S.evals[e.evId].date : e.date) : 'Nova avaliação'}</span><label>Data<input type="date" id="peD" value="${e.date}"></label></div>
   <div class="kpis" id="calcP"></div>
   ${T.map(g => `<fieldset><legend>${g.g}</legend>${g.items.map(t => `<div class="fr"><label for="p_${t.k}">${t.l} <small>${t.u}</small></label><div class="fi"><input id="p_${t.k}" data-pk="${t.k}" inputmode="decimal" autocomplete="off" value="${v[t.k] != null ? String(v[t.k]).replace('.', ',') : ''}">${t.tool ? `<button type="button" class="tool" data-act="tool" data-k="${t.k}">${t.tool === 'angle' ? 'Foto' : 'Vídeo'}</button>` : ''}</div></div>`).join('')}</fieldset>`).join('')}
   <p class="hint">Vídeo: salto pelo tempo de voo (g × t² ÷ 8) ou sprint, quadro a quadro. Foto: ângulo da tíbia com a vertical (dorsiflexão no afundo; rotação de quadril de bruços, joelho a 90°).</p>
   <label style="margin-top:12px">Observações<textarea id="peO" rows="2">${esc(e.obs)}</textarea></label>
   <div class="actions" style="margin-top:12px"><button class="pri" data-act="peSave">${e.evId ? 'Salvar alterações' : 'Salvar avaliação'}</button><button data-act="peClear">${e.evId ? 'Cancelar edição' : 'Limpar'}</button></div></section>
   <section class="card"><h2>Avaliações salvas</h2>${list.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => `<div class="row"><div><b>AV${i + 1}</b> · ${fdate(x.date)} · ${Object.keys(x.v || {}).length} testes</div><div class="actions"><button class="sm" data-act="peEdit" data-id="${esc(x.id)}">Editar</button><button class="sm danger" data-act="evDel" data-id="${esc(x.id)}">Excluir</button></div></div>`).join('') || '<p class="muted">Nenhuma avaliação ainda.</p>'}</section>`;
}
function calcP() {
  const a = S.ath[S.pAth], el = $('#calcP'); if (!a || !el || !S.pe) return; const r = derive(a, S.pe), c = [];
  c.push(['Idade', r.age != null ? fmt(r.age, 1) + ' anos' : 'sem nascimento']); if (r.imc) c.push(['IMC', fmt(r.imc, 1)]);
  if (r.mo != null) { c.push(['Maturação', r.mat]); c.push(['Distância do PVC', sg(r.mo) + fmt(Math.abs(r.mo), 1) + ' ano']); }
  if (r.pg != null) { c.push(['% de gordura', fmt(r.pg, 1) + '%']); if (r.mm != null) c.push(['Massa magra', fmt(r.mm, 1) + ' kg']); }
  if (r.rce != null) c.push(['Cintura ÷ estatura', fmt(r.rce, 2), r.rce >= 0.5]);
  [['ascmj', 'Assim. CMJ'], ['asdf', 'Assim. dorsiflexão'], ['aspr', 'Assim. preensão'], ['asbr', 'Assim. braço'], ['ascx', 'Assim. coxa']].forEach(([k, l]) => { if (r[k] != null) c.push([l, fmt(r[k], 1) + '%', r[k] > 10]); });
  el.innerHTML = c.map(([l, v, w]) => `<div class="chip${w ? ' warn' : ''}"><span>${l}</span><b>${esc(v)}</b></div>`).join('');
}
function pickAB(a) { const e = athEvals(a.id); if (!e.length) return null; const c = S.cmp[a.id] || {}; if (!e.find(x => x.id === c.A)) c.A = e[0].id; if (!e.find(x => x.id === c.B)) c.B = e[e.length - 1].id; S.cmp[a.id] = c; const iA = e.findIndex(x => x.id === c.A), iB = e.findIndex(x => x.id === c.B); return { e, A: e[iA], B: e[iB], iA, iB }; }
function cmpData(a, A, B) {
  const dA = derive(a, A), dB = derive(a, B), out = [];
  T.forEach(g => { const rows = g.items.filter(t => A.v[t.k] != null || B.v[t.k] != null).map(t => ({ t, va: A.v[t.k], vb: B.v[t.k], ver: verdict(t, A.v[t.k], B.v[t.k], S.margin) })); if (rows.length) out.push({ g: g.g, rows }); });
  const dr = DER.filter(t => dA[t.k] != null || dB[t.k] != null).map(t => ({ t, va: dA[t.k], vb: dB[t.k], ver: verdict(t, dA[t.k], dB[t.k], S.margin) })); if (dr.length) out.push({ g: 'Calculados', rows: dr });
  const all = out.flatMap(g => g.rows).filter(r => r.ver);
  const up = all.filter(r => r.ver.c === 'g' && r.t.u !== '%').sort((x, y) => Math.abs(y.ver.pct) - Math.abs(x.ver.pct)).slice(0, 4).map(r => `${r.t.l}: ${fmt(r.va, r.t.d)} → ${fmt(r.vb, r.t.d)} ${r.t.u} (${sg(r.ver.pct)}${fmt(Math.abs(r.ver.pct), 1)}%)`);
  const att = all.filter(r => r.ver.c === 'r').map(r => `${r.t.l}: ${fmt(r.va, r.t.d)} → ${fmt(r.vb, r.t.d)} ${r.t.u}`);
  DER.filter(t => t.u === '%' && dB[t.k] > 10).forEach(t => { if (!att.some(x => x.startsWith(t.l))) att.push(`${t.l} em ${fmt(dB[t.k], 1)}% (acima de 10%)`); });
  return { out, dB, up, att };
}
function pComparar(a) {
  const p = pickAB(a); if (!p) return `<section class="card empty"><p>Nenhuma avaliação ainda. Faça a primeira em Avaliar.</p></section>`;
  const { e, A, B, iA, iB } = p, { out, dB, up, att } = cmpData(a, A, B);
  const opt = sel => e.map((x, i) => `<option value="${esc(x.id)}"${x.id === sel ? ' selected' : ''}>AV${i + 1} · ${fdate(x.date)}</option>`).join('');
  return `<section class="card"><div class="grid"><label>Antes<select id="cA">${opt(A.id)}</select></label><label>Depois<select id="cB">${opt(B.id)}</select></label><label>Margem para "Manteve" (%)<input id="cM" inputmode="decimal" value="${fmt(S.margin, 0)}"></label></div>
   ${dB.mo != null ? `<div class="kpis" style="margin-top:12px"><div class="chip"><span>Maturação</span><b>${dB.mat}</b></div><div class="chip"><span>Distância do PVC</span><b>${sg(dB.mo)}${fmt(Math.abs(dB.mo), 1)} ano</b></div><div class="chip"><span>Idade no PVC</span><b>${fmt(dB.apvc, 1)} anos</b></div></div>` : ''}
   <div class="hl"><div><h3>Principais evoluções</h3>${up.length ? '<ul>' + up.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '<p class="muted">Nada acima da margem.</p>'}</div><div><h3>Pontos de atenção</h3>${att.length ? '<ul>' + att.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '<p class="muted">Nenhum.</p>'}</div></div>
   <div class="tbl"><table><thead><tr><th>Teste</th><th>AV${iA + 1} ${fdate(A.date)}</th><th>AV${iB + 1} ${fdate(B.date)}</th><th>Variação</th><th>Resultado</th></tr></thead><tbody>
   ${out.map(g => `<tr class="gh"><td colspan="5">${g.g}</td></tr>` + g.rows.map(r => `<tr><td>${r.t.l} <small class="muted">${r.t.u}</small></td><td>${fmt(r.va, r.t.d)}</td><td>${fmt(r.vb, r.t.d)}</td><td>${varTxt(r.t, r.ver)}</td><td>${r.ver ? `<span class="v ${r.ver.c}">${r.ver.txt}</span>` : ''}</td></tr>`).join('')).join('')}
   </tbody></table></div>
   <div class="actions" style="margin-top:14px"><button class="pri" data-act="pReport">Baixar relatório (abre e vira PDF)</button><button data-act="pSum">Copiar resumo para WhatsApp</button></div></section>`;
}


/* OMS 2007 (5–19 anos): z-score, valor por z e gráfico de percentis */
const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
const zPct = z => 50 * (1 + erf(z / Math.SQRT2));
const w07 = (ind, sex, mo) => { const t = WHO07[`${ind}_${sex === 'M' ? 'male' : 'female'}`], i = Math.floor(mo) - t.x0; return i < 0 || i >= t.M.length ? null : { L: t.L[i], M: t.M[i], S: t.S[i] }; };
const z07 = (ind, sex, ageY, x) => { if (ageY == null || x == null) return null; const r = w07(ind, sex, ageY * 12); if (!r) return null; return r.L ? (Math.pow(x / r.M, r.L) - 1) / (r.L * r.S) : Math.log(x / r.M) / r.S; };
const v07 = (ind, sex, mo, z) => { const r = w07(ind, sex, mo); return !r ? null : r.L ? r.M * Math.pow(1 + r.L * r.S * z, 1 / r.L) : r.M * Math.exp(r.S * z); };
function whoChart(a, evs, ind, title, unit, key) {
  const pts = evs.map(e => { const A = ageAt(a.birth, e.date), x = key === 'imc' ? (e.v.peso && e.v.est ? e.v.peso / (e.v.est / 100) ** 2 : null) : e.v.est; return { A, x, d: e.date }; }).filter(p => p.A != null && p.x != null && p.A >= 61 / 12 && p.A < 229 / 12);
  if (!pts.length) return '';
  const lo = Math.max(61, Math.floor(Math.min(...pts.map(p => p.A)) * 12) - 24), hi = Math.min(228, Math.ceil(Math.max(...pts.map(p => p.A)) * 12) + 24);
  const Z = [[-1.881, 'P3'], [-1.036, 'P15'], [0, 'P50'], [1.036, 'P85'], [1.881, 'P97']], ms = []; for (let m = lo; m <= hi; m++) ms.push(m);
  const line = z => ms.map(m => [m, v07(ind, a.sex, m, z)]);
  const all = Z.flatMap(([z]) => line(z).map(p => p[1])).concat(pts.map(p => p.x)), y0 = Math.min(...all) * 0.97, y1 = Math.max(...all) * 1.02;
  const W = 760, H = 300, l = 54, r = 50, t = 16, b = 40, X = m => l + (m - lo) / (hi - lo) * (W - l - r), Y = v => t + (1 - (v - y0) / (y1 - y0)) * (H - t - b);
  const path = z => line(z).map(([m, v], i) => `${i ? 'L' : 'M'}${X(m).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  const band = (z0, z1, c) => `<path d="${path(z1)}${line(z0).reverse().map(([m, v]) => `L${X(m).toFixed(1)},${Y(v).toFixed(1)}`).join('')}Z" fill="${c}"/>`;
  const ticksX = []; for (let y = Math.ceil(lo / 12); y <= Math.floor(hi / 12); y++) ticksX.push(`<line x1="${X(y * 12)}" y1="${t}" x2="${X(y * 12)}" y2="${H - b}" stroke="#eef3f8"/><text x="${X(y * 12)}" y="${H - b + 18}" font-size="12" text-anchor="middle" fill="#5a6b80">${y}</text>`);
  const last = pts[pts.length - 1], zl = z07(ind, a.sex, last.A, last.x);
  return `<div style="flex:1;min-width:300px"><h3 style="margin:10px 0 2px;font-size:15px">${title}</h3><p style="margin:0 0 4px;font-size:13px;color:#5a6b80">Última: <b style="color:#10223a">${fmt(last.x, 1)} ${unit}</b> · percentil ${fmt(zPct(zl), 0)} (z ${sg(zl)}${fmt(Math.abs(zl), 1)})</p>
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="${title}: curvas de percentis da OMS">${ticksX.join('')}${band(-1.881, 1.881, '#eaf3fb')}${band(-1.036, 1.036, '#cfe4f5')}
  ${Z.map(([z, n]) => `<path d="${path(z)}" fill="none" stroke="${z ? '#9cbfdc' : '#2e8bc9'}" stroke-width="${z ? 1.2 : 2}"/><text x="${W - r + 4}" y="${Y(v07(ind, a.sex, hi, z)) + 4}" font-size="11" fill="#5a6b80">${n}</text>`).join('')}
  ${pts.length > 1 ? `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.A * 12)},${Y(p.x)}`).join('')}" fill="none" stroke="#14213d" stroke-width="2"/>` : ''}
  ${pts.map(p => `<circle cx="${X(p.A * 12)}" cy="${Y(p.x)}" r="6" fill="#14213d" stroke="#fff" stroke-width="2"/>`).join('')}
  <text x="${l - 8}" y="${t + 10}" font-size="12" text-anchor="end" fill="#5a6b80">${fmt(y1, 0)}</text><text x="${l - 8}" y="${H - b}" font-size="12" text-anchor="end" fill="#5a6b80">${fmt(y0, 0)}</text><text x="${(W - r + l) / 2}" y="${H - 4}" font-size="12" text-anchor="middle" fill="#5a6b80">idade (anos)</text></svg></div>`;
}
function whoBlock(a, evs) {
  if (!a.birth || !a.sex) return '';
  const h = whoChart(a, evs, 'lhfa', 'Estatura para a idade (OMS)', 'cm', 'est'), i = whoChart(a, evs, 'bfa', 'IMC para a idade (OMS)', 'kg/m²', 'imc');
  return h || i ? `<h2>Crescimento – curvas da OMS</h2><div style="display:flex;gap:18px;flex-wrap:wrap">${h}${i}</div><p style="font-size:12px;color:#5a6b80;margin:2px 0 0">Faixa escura: P15–P85 · faixa clara: P3–P97 · linha azul: mediana. OMS, Growth Reference 5–19 anos (2007).</p>` : '';
}
function evoBlock(a, evs) {
  const rows = evs.map(e => ({ e, d: derive(a, e) })).filter(r => r.d.pg != null || r.d.sdob != null);
  if (rows.length < 2) return '';
  const mini = (t, u, f, dd) => { const p = rows.map(r => ({ x: r.e.date, y: f(r) })).filter(q => q.y != null); if (p.length < 2) return ''; const W = 240, H = 120, ys = p.map(q => q.y), y0 = Math.min(...ys), y1 = Math.max(...ys), sp = y1 - y0 || 1, X = i => 20 + i / (p.length - 1) * (W - 40), Y = v => 22 + (1 - (v - y0) / sp) * (H - 50), dv = p[p.length - 1].y - p[0].y;
    return `<div style="flex:1;min-width:200px;border:1px solid #dde5ee;border-radius:10px;padding:8px 10px"><div style="font-size:13px;color:#5a6b80">${t}</div><div style="font-weight:700;font-size:18px">${fmt(p[p.length - 1].y, dd)} ${u} <span style="font-size:13px;color:#5a6b80">(${sg(dv)}${fmt(Math.abs(dv), dd)} desde a AV1)</span></div><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto"><path d="${p.map((q, i) => `${i ? 'L' : 'M'}${X(i)},${Y(q.y)}`).join('')}" fill="none" stroke="#2e8bc9" stroke-width="3"/>${p.map((q, i) => `<circle cx="${X(i)}" cy="${Y(q.y)}" r="5" fill="#14213d"/><text x="${X(i)}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#5a6b80">${fdate(q.x).slice(0, 5)}</text>`).join('')}</svg></div>`; };
  const m = [mini('% de gordura', '%', r => r.d.pg, 1), mini('Massa magra', 'kg', r => r.d.mm, 1), mini('Tríceps + subescapular', 'mm', r => r.e.v.dtr != null && r.e.v.dse != null ? r.e.v.dtr + r.e.v.dse : null, 1)].join('');
  return m ? `<h2>Evolução da composição corporal</h2><div style="display:flex;gap:12px;flex-wrap:wrap">${m}</div>` : '';
}
const dueList = () => personalList().map(x => { const e = athEvals(x.id), last = e.length ? e[e.length - 1].date : null, days = last ? Math.round((dt(today()) - dt(last)) / 864e5) : null; return { x, last, days }; }).filter(r => r.days == null || r.days >= 56).sort((p, q) => (q.days ?? 9999) - (p.days ?? 9999));
const dueCard = () => { const l = dueList(); return l.length ? `<section class="card"><h2 style="margin-bottom:6px">Reavaliação do Personal</h2>${l.map(r => `<div class="row"><div><b>${esc(r.x.name)}</b><br><span>${r.last ? 'última AV ' + fdate(r.last) + ' · há ' + Math.floor(r.days / 7) + ' semanas' : 'sem avaliação'}</span></div><div class="actions"><button class="sm" data-act="goPAval" data-id="${esc(r.x.id)}">Avaliar</button></div></div>`).join('')}<p class="hint">Aparece quando passa de 8 semanas desde a última avaliação.</p></section>` : ''; };
/* Mapa corporal (perímetros e dobras) para o relatório */
function bodyMap(v, pv, d) {
  const has = k => v[k] != null, pk = ['ppei', 'ptor', 'pbdr', 'pbdc', 'pber', 'pbec', 'pcin', 'pqua', 'pcxd', 'pcxe', 'ppad', 'ppae'], sk = SK;
  if (!pk.some(has) && !sk.some(has)) return '';
  const CX = 832, TY = 28, K = 0.8, P = (x, y) => [CX + x * K, TY + y * K], pt = (x, y) => P(x, y).map(n => n.toFixed(1)).join(','), g = x => (x * K).toFixed(1);
  const FILL = '#CADCEE', NAVY = '#14213D', SKY = '#2E8BC9', COR = '#E07A5F', SOFT = '#4A5568', o = [];
  [-1, 1].forEach(s => {
    o.push(`<polyline points="${pt(112 * s, 168)} ${pt(140 * s, 305)}" stroke="${FILL}" stroke-width="${g(44)}" stroke-linecap="round" fill="none"/><polyline points="${pt(140 * s, 305)} ${pt(158 * s, 430)}" stroke="${FILL}" stroke-width="${g(36)}" stroke-linecap="round" fill="none"/>`);
    const [hx, hy] = P(162 * s, 455); o.push(`<circle cx="${hx}" cy="${hy}" r="${g(22)}" fill="${FILL}"/>`);
    o.push(`<polyline points="${pt(52 * s, 440)} ${pt(58 * s, 600)}" stroke="${FILL}" stroke-width="${g(84)}" stroke-linecap="round" fill="none"/><polyline points="${pt(58 * s, 600)} ${pt(56 * s, 735)}" stroke="${FILL}" stroke-width="${g(56)}" stroke-linecap="round" fill="none"/>`);
    const [fx, fy] = P(64 * s, 752); o.push(`<ellipse cx="${fx}" cy="${fy}" rx="${g(34)}" ry="${g(13)}" fill="${FILL}"/>`);
  });
  const Q = (a, b) => pt(a, b).replace(',', ' ');
  o.push(`<path d="M ${Q(-30, 138)} L ${Q(-100, 152)} Q ${Q(-126, 160)} ${Q(-118, 200)} L ${Q(-100, 240)} Q ${Q(-78, 300)} ${Q(-76, 330)} Q ${Q(-80, 370)} ${Q(-108, 410)} Q ${Q(-112, 450)} ${Q(-60, 462)} L ${Q(60, 462)} Q ${Q(112, 450)} ${Q(108, 410)} Q ${Q(80, 370)} ${Q(76, 330)} Q ${Q(78, 300)} ${Q(100, 240)} L ${Q(118, 200)} Q ${Q(126, 160)} ${Q(100, 152)} L ${Q(30, 138)} Z" fill="${FILL}"/>`);
  { const [nx, ny] = P(-18, 100), [hx, hy] = P(0, 60); o.push(`<rect x="${nx}" y="${ny}" width="${g(36)}" height="${g(48)}" fill="${FILL}"/><ellipse cx="${hx}" cy="${hy}" rx="${g(38)}" ry="${g(46)}" fill="${FILL}"/>`); }
  const tape = (x0, x1, y) => { const [a, b] = P(x0, y), [c] = P(x1, y); o.push(`<line x1="${a}" y1="${b}" x2="${c}" y2="${b}" stroke="${SKY}" stroke-width="5" stroke-dasharray="10 6" stroke-linecap="round"/>`); };
  const val = (ks, u, dd) => ks.map(k => v[k] != null ? fmt(v[k], dd) + (pv && pv[k] != null && pv[k] !== v[k] ? ` (${sg(v[k] - pv[k])}${fmt(Math.abs(v[k] - pv[k]), dd)})` : '') : '–').join(' | ') + ' ' + u;
  const lab = (x, y, an, t, vv) => `<text x="${x}" y="${y - 8}" font-size="26" text-anchor="${an}" fill="${SOFT}" font-family="Arial,sans-serif">${esc(t)}</text><text x="${x}" y="${y + 30}" font-size="34" font-weight="700" text-anchor="${an}" fill="${NAVY}" font-family="Arial,sans-serif">${esc(vv)}</text>`;
  const L = [[['ppei', 'ptor'], 'Peitoral | tórax', [-104, 205], [[-104, 104, 205]], 110], [['pbdr', 'pber'], 'Braço relaxado (D | E)', [-148.5, 240], [[-148.5, -104.5, 240], [104.5, 148.5, 240]], 205], [['pbdc', 'pbec'], 'Braço contraído (D | E)', [-148.5, 250], [], 300], [['pcin'], 'Cintura', [-77, 330], [[-77, 77, 330]], 395], [['pqua'], 'Quadril', [-109, 410], [[-109, 109, 410]], 495], [['pcxd', 'pcxe'], 'Coxa (D | E)', [-97, 520], [[-97, -13, 520], [13, 97, 520]], 590], [['ppad', 'ppae'], 'Panturrilha (D | E)', [-85, 660], [[-85, -29, 660], [29, 85, 660]], 680]];
  const R = [['dse', 'Subescapular · costas', [70, 190], 0, 110], ['dbi', 'Bíceps', [124, 236], 1, 200], ['dtr', 'Tríceps · costas', [134, 262], 0, 290], ['dpe', 'Peitoral', [52, 210], 1, 380], ['dab', 'Abdominal', [28, 345], 1, 470], ['dsi', 'Suprailíaca', [92, 378], 1, 560], ['dcx', 'Coxa', [60, 515], 1, 650]].filter(r => has(r[0]));
  L.filter(r => r[0].some(has)).forEach(([ks, t, [px, py], tp, ly]) => { tp.forEach(x => tape(...x)); const [a, b] = P(px, py); o.push(`<polyline points="${560 + 14},${ly} ${560 + 44},${ly} ${(a - 6).toFixed(1)},${b.toFixed(1)}" fill="none" stroke="${SKY}" stroke-width="2"/>` + lab(560, ly, 'end', t, val(ks, 'cm', 1))); });
  R.forEach(([k, t, [px, py], f, ly]) => { const [a, b] = P(px, py); o.push(`<polyline points="${1104 - 14},${ly} ${1104 - 44},${ly} ${(a + 8).toFixed(1)},${b.toFixed(1)}" fill="none" stroke="${COR}" stroke-width="2"/>` + (f ? `<circle cx="${a}" cy="${b}" r="9" fill="${COR}" stroke="#fff" stroke-width="3"/>` : `<circle cx="${a}" cy="${b}" r="8" fill="#fff" stroke="${COR}" stroke-width="4"/>`) + lab(1104, ly, 'start', t, val([k], 'mm', 1))); });
  const bar = (t, parts) => `<div style="flex:1;min-width:240px"><div style="font-size:13px;color:#5a6b80;margin-bottom:4px">${t}</div><div style="display:flex;height:26px;border-radius:7px;overflow:hidden">${parts.map(([w, c, tx, tc]) => `<span style="width:${w}%;background:${c};color:${tc || '#fff'};font-size:12px;font-weight:700;display:flex;align-items:center;padding:0 8px;white-space:nowrap;overflow:hidden">${tx}</span>`).join('')}</div></div>`;
  const tr = ['dse', 'dsi', 'dab'].reduce((t, k) => t + (v[k] || 0), 0), lm = ['dtr', 'dbi', 'dcx'].reduce((t, k) => t + (v[k] || 0), 0), bars = [];
  if (d.pg != null && d.mm != null) bars.push(bar(`Composição: ${fmt(v.peso, 1)} kg`, [[100 - d.pg, '#2E8BC9', `Magra ${fmt(d.mm, 1)} kg · ${fmt(100 - d.pg, 0)}%`], [d.pg, '#E07A5F', `${fmt(d.mg, 1)} kg`]]));
  if (tr && lm) bars.push(bar(`Gordura sob a pele: tronco × membros (${fmt(tr + lm, 1)} mm)`, [[tr / (tr + lm) * 100, '#14213D', `Tronco ${fmt(tr, 1)} mm · ${fmt(tr / (tr + lm) * 100, 0)}%`], [lm / (tr + lm) * 100, '#9CCBEB', `Membros ${fmt(lm, 1)} mm · ${fmt(lm / (tr + lm) * 100, 0)}%`, '#14213D']]));
  return `<h2>Mapa corporal</h2><p style="font-size:13px;color:#5a6b80;margin:0">Fita tracejada = perímetro · ponto cheio = dobra na frente · ponto vazado = dobra nas costas${pv ? ' · entre parênteses, a diferença para a avaliação anterior' : ''}.</p>
<svg viewBox="0 0 1664 730" style="width:100%;height:auto" role="img" aria-label="Mapa corporal com perímetros e dobras">${o.join('')}</svg>
${bars.length ? `<div style="display:flex;gap:18px;flex-wrap:wrap;margin:6px 0 4px">${bars.join('')}</div>` : ''}`;
}
function reportHTML(a, p) {
  const { A, B, iA, iB } = p, { out, dB, up, att } = cmpData(a, A, B), age = ageAt(a.birth, B.date);
  const col = { g: ['#e3f5e8', '#17643a'], r: ['#fde6e4', '#a3261c'], m: ['#fff4d6', '#7a5a00'], n: ['transparent', '#5a6b80'] };
  const rows = out.map(g => `<tr><td colspan="5" style="background:#eef3f8;font-weight:600">${g.g}</td></tr>` + g.rows.map(r => `<tr><td>${r.t.l} <span style="color:#5a6b80">${r.t.u}</span></td><td>${fmt(r.va, r.t.d)}</td><td>${fmt(r.vb, r.t.d)}</td><td>${varTxt(r.t, r.ver)}</td><td>${r.ver ? `<span style="background:${col[r.ver.c][0]};color:${col[r.ver.c][1]};padding:2px 9px;border-radius:99px;font-weight:600;font-size:12px">${r.ver.txt}</span>` : ''}</td></tr>`).join('')).join('');
  const li = x => x.length ? '<ul>' + x.map(y => `<li>${esc(y)}</li>`).join('') + '</ul>' : '<p style="color:#5a6b80">Nenhum.</p>';
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Avaliação – ${esc(a.name)}</title>
<style>body{font:15px/1.5 Inter,Arial,sans-serif;color:#10223a;margin:0;background:#fff}.top{background:#4fb3e8;padding:22px 20px}.top h1{margin:0;font:700 26px Arial,sans-serif}.w{max-width:820px;margin:0 auto;padding:18px 20px}.chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.chips div{background:#f1f5f9;border-radius:10px;padding:8px 12px}.chips span{display:block;font-size:11px;color:#5a6b80}table{width:100%;border-collapse:collapse;font-size:14px;margin-top:10px}td,th{padding:7px 6px;border-bottom:1px solid #dde5ee;text-align:right}td:first-child,th:first-child{text-align:left}th{font-size:12px;color:#5a6b80}.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.two div{background:#f6f8fb;border-radius:12px;padding:10px 14px}h2{font-size:17px;margin:14px 0 4px}.f{color:#5a6b80;font-size:12px;margin-top:20px}.pb{margin-top:16px;padding:10px 16px;border:0;border-radius:10px;background:#ff7a1a;color:#fff;font-weight:600}@media print{.pb{display:none}.top{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>
<div class="top"><div class="w" style="padding:0"><div style="font-size:13px">MP Performance · Relatório de avaliação física</div><h1>${esc(a.name)}</h1><div style="font-size:14px">${esc(a.pos || '')}</div></div></div>
<div class="w"><div class="chips"><div><span>Avaliações</span><b>AV${iA + 1} ${fdate(A.date)} → AV${iB + 1} ${fdate(B.date)}</b></div>${age != null ? `<div><span>Idade</span><b>${fmt(age, 1)} anos</b></div>` : ''}${dB.mo != null ? `<div><span>Maturação</span><b>${dB.mat}</b></div><div><span>Idade no pico de crescimento</span><b>${fmt(dB.apvc, 1)} anos</b></div>` : ''}</div>
${bodyMap(B.v, A.id !== B.id ? A.v : null, dB)}
${whoBlock(a, athEvals(a.id).filter(e => e.date <= B.date))}
${evoBlock(a, athEvals(a.id).filter(e => e.date <= B.date))}
<div class="two"><div><h2>Principais evoluções</h2>${li(up)}</div><div><h2>Pontos de atenção</h2>${li(att)}</div></div>
<table><thead><tr><th>Teste</th><th>AV${iA + 1}</th><th>AV${iB + 1}</th><th>Variação</th><th>Resultado</th></tr></thead><tbody>${rows}</tbody></table>
${B.obs ? `<h2>Observações</h2><p>${esc(B.obs)}</p>` : ''}
<button class="pb" onclick="print()">Salvar em PDF / imprimir</button>
<p class="f">Margem considerada para "Manteve": ${fmt(S.margin, 0)}%. Maturação estimada pela equação de Mirwald (2002).${dB.pgm ? ' % de gordura: ' + dB.pgm + '.' : ''} Avaliador: Marcio Patyk · MP Performance.</p></div></body></html>`;
}
function summaryText(a, p) {
  const { A, B, iA, iB } = p, { dB, up, att } = cmpData(a, A, B);
  let s = `*Avaliação física – ${a.name}*\nAV${iA + 1} ${fdate(A.date)} → AV${iB + 1} ${fdate(B.date)}\n`;
  if (up.length) s += '\n*Evoluções*\n' + up.map(x => '• ' + x).join('\n') + '\n';
  if (att.length) s += '\n*Pontos de atenção*\n' + att.map(x => '• ' + x).join('\n') + '\n';
  if (dB.mo != null) s += `\n*Maturação:* ${dB.mat} (pico de crescimento aos ${fmt(dB.apvc, 1)} anos)\n`;
  return s + '\nMarcio Patyk · MP Performance';
}
function pCarga(a) {
  const rows = loadsOf(a), m = metrics(a), w = weeksOf(rows), cw = w[0];
  const zone = m.acwr == null ? '' : m.acwr < 0.8 ? 'abaixo do habitual' : m.acwr <= 1.3 ? 'zona ideal' : m.acwr <= 1.5 ? 'atenção' : 'risco';
  return `<section class="card"><h2>Registrar sessão</h2><form id="fPS" class="grid"><label>Data<input type="date" name="date" value="${today()}" required></label><label>Duração (min)<input name="min" inputmode="numeric" required placeholder="60"></label>
   <label>PSE (CR-10)<select name="pse">${PSE.map((l, i) => `<option value="${i}"${i === 5 ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label>Tipo<select name="type"><option>Personal</option><option>Jogo</option><option>Treino no clube</option><option>Avaliação</option></select></label>
   <div class="full actions"><button class="pri">Registrar</button></div></form>
   <div class="kpis"><div class="chip"><span>Carga aguda (7 dias)</span><b>${fmt(m.acute, 0)} u.a.</b></div><div class="chip"><span>Crônica (média semanal 28 d)</span><b>${fmt(m.chronic, 0)} u.a.</b></div><div class="chip${m.acwr > 1.5 ? ' warn' : ''}"><span>Aguda:crônica${zone ? ' · ' + zone : ''}</span><b>${m.acwr == null ? '–' : fmt(m.acwr, 2)}</b></div><div class="chip${cw.mono > 2 ? ' warn' : ''}"><span>Monotonia (semana)</span><b>${fmt(cw.mono, 2)}</b></div><div class="chip"><span>Strain (semana)</span><b>${fmt(cw.strain, 0)}</b></div></div>
   <h3>Carga semanal (personal + Safor)</h3>${barsHTML(w, x => x.sum, x => `${fmt(x.sum, 0)}${x.mono != null ? ' · M ' + fmt(x.mono, 1) : ''}`)}
   <p class="hint">Soma o personal e os treinos da Safor. M = monotonia (média diária ÷ desvio-padrão; acima de 2 é semana pouco variada). Aguda:crônica de referência: 0,8–1,3.</p></section>
   <section class="card"><h2>Sessões</h2>${rows.length ? `<div class="tbl"><table><thead><tr><th>Data</th><th>Origem</th><th>Min</th><th>PSE</th><th>Carga</th><th></th></tr></thead><tbody>${[...rows].reverse().slice(0, 40).map(r => `<tr><td>${fdate(r.date)}</td><td>${esc(r.src === 'Safor' ? 'Safor · ' + (r.p === 'P' ? r.type : r.p === 'F' ? 'falta' : 'justificada') : r.type)}</td><td>${r.min ?? '–'}</td><td>${r.pse ?? '–'}</td><td>${r.p === 'P' && r.pse != null ? fmt(r.pse * (r.min || 0), 0) : '–'}</td><td>${r.id ? `<button class="sm danger" data-act="psDel" data-id="${esc(r.id)}">Excluir</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Nenhuma sessão.</p>'}</section>`;
}
function pRetorno(a) {
  const cases = Object.values(S.rehab).filter(r => r.athleteId === a.id).sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  const cur = cases.find(r => r.id === S.rhId) || cases.find(r => r.status !== 'liberado') || cases[0];
  let html = `<section class="card"><h2>Retorno de lesão</h2><form id="fRh" class="grid"><label>Lesão<select name="prot">${Object.entries(PROT).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('')}</select></label><label>Lado<select name="side"><option>Direito</option><option>Esquerdo</option></select></label><label>Data da lesão<input type="date" name="date" value="${today()}" required></label><div class="full actions"><button class="pri">Abrir acompanhamento</button></div></form>
   ${cases.length > 1 ? `<div class="pills" style="margin-top:10px">${cases.map(c => `<button class="sm${cur && c.id === cur.id ? ' pri' : ''}" data-act="rhSel" data-id="${esc(c.id)}">${fdate(c.date)} · ${c.status === 'liberado' ? 'liberado' : 'em andamento'}</button>`).join('')}</div>` : ''}</section>`;
  if (!cur) return html;
  const P = PROT[cur.prot], ck = cur.checks || {};
  const ph = P.phases.map(f => ({ f, ok: f.c.filter(c => critOk(c, ck[c.k])).length })), atual = ph.findIndex(x => x.ok < x.f.c.length);
  html += `<section class="card"><div class="actions" style="justify-content:space-between"><h2 style="margin:0">${P.name} · ${esc(cur.side)}</h2>${cur.status === 'liberado' ? `<span class="v g">Liberado em ${fdate(cur.released)}</span>` : `<span class="v m">${atual < 0 ? 'Todos os critérios atingidos' : 'Fase atual: ' + P.phases[atual].n}</span>`}</div>
   <p class="hint">Lesão em ${fdate(cur.date)} · ${daysAgo(cur.date)} dias. ${P.ref}</p>
   ${ph.map(({ f, ok }, i) => `<fieldset${atual >= 0 && i > atual ? ' class="lock"' : ''}><legend>${f.n} · ${ok}/${f.c.length}</legend>${f.c.map(c => { const x = ck[c.k] || {}, okc = critOk(c, x);
      const inp = c.t === 'chk' ? `<label class="ck"><input type="checkbox" data-rc="${c.k}" data-rid="${esc(cur.id)}"${x.ok ? ' checked' : ''}>Atingido</label>`
        : c.t === 'num' ? `<input data-rn="${c.k}" data-rid="${esc(cur.id)}" inputmode="decimal" value="${x.v ?? ''}" placeholder="valor" style="width:90px">`
        : `<input data-ra="${c.k}" data-rid="${esc(cur.id)}" inputmode="decimal" value="${x.a ?? ''}" placeholder="lesion." style="width:84px"><input data-rb="${c.k}" data-rid="${esc(cur.id)}" inputmode="decimal" value="${x.b ?? ''}" placeholder="sadio" style="width:84px"><b>${num(x.a) != null && num(x.b) ? fmt(num(x.a) / num(x.b) * 100, 0) + '%' : ''}</b>`;
      return `<div class="fr"><label>${okc ? '<span class="v g">OK</span> ' : ''}${c.l}${x.date ? ` <small class="muted">${fdate(x.date)}</small>` : ''}</label><div class="fi" style="flex-wrap:wrap;justify-content:flex-end">${inp}</div></div>`; }).join('')}</fieldset>`).join('')}
   <div class="actions" style="margin-top:14px">${cur.status !== 'liberado' ? `<button class="pri" data-act="rhRelease" data-id="${esc(cur.id)}"${atual < 0 ? '' : ' disabled'}>Liberar para jogo</button>` : ''}<button class="danger sm" data-act="rhDel" data-id="${esc(cur.id)}">Excluir acompanhamento</button></div>
   <p class="hint">Fases seguintes ficam apagadas até a fase atual fechar todos os critérios. LSI = lado lesionado ÷ sadio × 100.</p></section>`;
  return html;
}

/* ================= ferramentas: vídeo e foto ================= */
let M = null; const mod = $('#mod');
const MODES = { slow8: { s: 1 / 30, f: 8, l: 'Câmera lenta 240 fps (toca 8× mais devagar)' }, slow4: { s: 1 / 30, f: 4, l: 'Câmera lenta 120 fps (toca 4× mais devagar)' }, n240: { s: 1 / 240, f: 1, l: 'Arquivo 240 fps em tempo real' }, n120: { s: 1 / 120, f: 1, l: 'Arquivo 120 fps em tempo real' }, n60: { s: 1 / 60, f: 1, l: 'Vídeo normal 60 fps' }, n30: { s: 1 / 30, f: 1, l: 'Vídeo normal 30 fps' } };
function closeMod() { if (M && M.url) URL.revokeObjectURL(M.url); M = null; mod.hidden = true; mod.innerHTML = ''; }
function attList() { const t = BYK[M.k]; const best = M.att.length ? (t.tool === 'time' ? Math.min(...M.att) : Math.max(...M.att)) : null;
  $('#attl').innerHTML = M.att.map(x => `<li>${fmt(x, t.d)} ${t.u}${x === best ? ' <b>(melhor)</b>' : ''}</li>`).join('');
  const u = $('#useA'); u.disabled = best == null; u.textContent = best == null ? 'Usar melhor tentativa' : `Usar ${fmt(best, t.d)} ${t.u}`; M.best = best; }
function openVideo(k) {
  const t = BYK[k], J = t.tool === 'jump', md = ls.get('mp-vm') || 'slow8'; M = { k, a: null, b: null, att: [], cur: null };
  mod.innerHTML = `<div class="mbox" role="dialog" aria-label="Medir pelo vídeo"><div class="mh"><h3 style="margin:0">${J ? 'Salto pelo vídeo' : 'Tempo pelo vídeo'} · ${t.l}</h3><button data-act="close">Fechar</button></div>
  <p class="hint" style="margin:0">${J ? 'Celular parado no chão, de lado, filmando os pés em câmera lenta. Marque o último quadro com o pé no chão (decolagem) e o primeiro em que toca de novo (aterrissagem). Pernas estendidas no ar.' : 'Celular parado, de lado, enquadrando largada e chegada. Marque o primeiro movimento e o quadro em que cruza a chegada.'}</p>
  <label class="btn">Escolher vídeo<input type="file" accept="video/*" id="vf" hidden></label>
  <div class="vwrap"><video id="vv" playsinline muted preload="auto"></video></div>
  <input type="range" id="vr" min="0" max="1000" value="0" aria-label="Posição no vídeo">
  <div class="steps"><button data-act="step" data-n="-10">−10</button><button data-act="step" data-n="-1">−1 quadro</button><button data-act="step" data-n="1">+1 quadro</button><button data-act="step" data-n="10">+10</button></div>
  <div class="mh"><span class="muted" id="vt">Quadro –</span><label style="flex:1;max-width:330px">Tipo de vídeo<select id="vm">${Object.entries(MODES).map(([v, o]) => `<option value="${v}"${v === md ? ' selected' : ''}>${o.l}</option>`).join('')}</select></label></div>
  <div class="marks"><button id="ma" data-act="mark" data-w="a">${J ? 'Marcar decolagem' : 'Marcar largada'}</button><button id="mb" data-act="mark" data-w="b">${J ? 'Marcar aterrissagem' : 'Marcar chegada'}</button></div>
  <div class="res"><div><span>${J ? 'Tempo de voo' : 'Tempo'}</span><b id="rt">–</b></div>${J ? '<div><span>Altura do salto</span><b id="rh">–</b></div>' : ''}</div>
  <div class="actions"><button data-act="addA" id="addA" disabled>Salvar tentativa</button></div><ol class="att" id="attl"></ol>
  <button class="pri" data-act="useA" id="useA" disabled>Usar melhor tentativa</button>
  <p class="hint" style="margin:0">Se o vídeo toca devagar aqui, escolha câmera lenta.</p></div>`;
  mod.hidden = false;
  const vv = $('#vv'), vr = $('#vr');
  const upd = () => { const o = MODES[$('#vm').value]; if (vv.duration) vr.value = Math.round(vv.currentTime / vv.duration * 1000); $('#vt').textContent = `Quadro ${Math.round(vv.currentTime / o.s)} · ${fmt(vv.currentTime / o.f, 3)} s real`; };
  vv.addEventListener('seeked', upd); vv.addEventListener('timeupdate', upd); vv.addEventListener('loadedmetadata', () => { vv.currentTime = 0.001; upd(); });
  vr.addEventListener('input', () => { if (vv.duration) { vv.pause(); vv.currentTime = vr.value / 1000 * vv.duration; } });
  $('#vm').addEventListener('change', e => { ls.set('mp-vm', e.target.value); calcV(); });
  $('#vf').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; if (M.url) URL.revokeObjectURL(M.url); M.url = URL.createObjectURL(f); vv.src = M.url; M.a = M.b = null; $('#ma').classList.remove('set'); $('#mb').classList.remove('set'); calcV(); });
}
function calcV() { if (!M) return; const t = BYK[M.k], o = MODES[$('#vm').value], J = t.tool === 'jump'; let val = null;
  if (M.a != null && M.b != null && M.b > M.a) { const real = (M.b - M.a) / o.f; val = J ? 9.81 * real * real / 8 * 100 : real; $('#rt').textContent = J ? fmt(real * 1000, 0) + ' ms' : fmt(real, 2) + ' s'; if (J) $('#rh').textContent = fmt(val, 1) + ' cm'; }
  else { $('#rt').textContent = M.a != null && M.b != null ? 'marque na ordem' : '–'; if (J) $('#rh').textContent = '–'; }
  M.cur = val; $('#addA').disabled = val == null; }
function openAngle(k) {
  const t = BYK[k]; M = { k, att: [], pts: [], img: null, cur: null };
  mod.innerHTML = `<div class="mbox" role="dialog" aria-label="Medir ângulo pela foto"><div class="mh"><h3 style="margin:0">Ângulo pela foto · ${t.l}</h3><button data-act="close">Fechar</button></div>
  <p class="hint" style="margin:0">Foto com o celular reto, de lado para a perna. Toque primeiro no tornozelo e depois logo abaixo do joelho, seguindo a tíbia. O ângulo é da tíbia com a vertical.</p>
  <label class="btn">Escolher foto<input type="file" accept="image/*" id="af" hidden></label>
  <div class="cwrap"><canvas id="ac" width="600" height="400"></canvas></div>
  <div class="res"><div><span>Ângulo da tíbia com a vertical</span><b id="ra">–</b></div></div>
  <div class="actions"><button data-act="aClear">Limpar pontos</button><button data-act="addA" id="addA" disabled>Salvar tentativa</button></div><ol class="att" id="attl"></ol>
  <button class="pri" data-act="useA" id="useA" disabled>Usar melhor tentativa</button></div>`;
  mod.hidden = false; const c = $('#ac');
  $('#af').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); if (M.url) URL.revokeObjectURL(M.url); M.url = URL.createObjectURL(f);
    im.onload = () => { const sc = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.round(im.naturalWidth * sc); c.height = Math.round(im.naturalHeight * sc); M.img = im; M.pts = []; drawA(); }; im.src = M.url; });
  c.addEventListener('pointerdown', e => { if (!M || !M.img) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) * c.width / r.width, y = (e.clientY - r.top) * c.height / r.height; if (M.pts.length >= 2) M.pts = []; M.pts.push({ x, y }); drawA(); });
}
function drawA() { const c = $('#ac'); if (!c || !M) return; const g = c.getContext('2d'), u = Math.max(c.width, c.height) / 250;
  g.clearRect(0, 0, c.width, c.height); if (M.img) g.drawImage(M.img, 0, 0, c.width, c.height);
  const p = M.pts; let ang = null;
  if (p.length === 2) { const dx = p[1].x - p[0].x, dy = p[1].y - p[0].y, L = Math.hypot(dx, dy); ang = Math.atan2(Math.abs(dx), Math.abs(dy)) * 180 / Math.PI;
    g.setLineDash([4 * u, 3 * u]); g.strokeStyle = '#fff'; g.lineWidth = u; g.beginPath(); g.moveTo(p[0].x, p[0].y); g.lineTo(p[0].x, p[0].y + (dy < 0 ? -L : L)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#ff7a1a'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(p[0].x, p[0].y); g.lineTo(p[1].x, p[1].y); g.stroke(); }
  p.forEach(q => { g.fillStyle = '#4fb3e8'; g.strokeStyle = '#fff'; g.lineWidth = u; g.beginPath(); g.arc(q.x, q.y, 4 * u, 0, 7); g.fill(); g.stroke(); });
  M.cur = ang; $('#ra').textContent = ang == null ? (M.img ? (p.length ? 'toque no 2º ponto' : 'toque no tornozelo') : '–') : fmt(ang, 1) + '°'; $('#addA').disabled = ang == null; }

/* ================= painel de atletas e pais (fase 2, ligado em Administração) ================= */
function teamStats(catId) {
  const st = {}; if (!catId || catId === PCAT) return st;
  ALL.forEach(t => { const vals = catAth(catId).map(a => { const e = athEvals(a.id).filter(x => plausible(t.k, x.v[t.k])).pop(); return e ? e.v[t.k] : null; }).filter(v => v != null); if (vals.length >= 6) st[t.k] = vals; });
  return st;
}
async function syncPortal(ids) {
  if (!S.config.portal || !ids || !ids.length) return;
  const stats = {}; const b = lote(); let n = 0;
  ids.forEach(id => { const a = S.ath[id]; if (!a) return; stats[a.catId] = stats[a.catId] || teamStats(a.catId);
    const m = metrics(a), ev = athEvals(id);
    const L = loadsOf(a).filter(r => r.p === 'P' && r.pse != null), wk = {}; L.forEach(r => { const k = mondayOf(r.date), x = wk[k] = wk[k] || { ms: k, sum: 0, n: 0 }; x.sum += r.pse * (r.min || 0); x.n++; });
    // Família e atleta não recebem peso, dobras, perímetros nem rótulo de maturação (exceto medidas do Personal).
    const tests = ALL.filter(t => t.b !== 0 || t.k === 'est' || a.catId === PCAT).map(t => { const all = ev.filter(e => e.v[t.k] != null); if (!all.length) return null;
      const last = all[all.length - 1], chk = !plausible(t.k, last.v[t.k]); if (chk) return { k: t.k, l: t.l, u: t.u, d: t.d, b: t.b, chk: true, date: last.date };
      const has = all.filter(e => plausible(t.k, e.v[t.k])), prev = has.length > 1 ? has[has.length - 2] : null, val = last.v[t.k], vals = stats[a.catId][t.k];
      let pct = null, avg = null, lo = null, hi = null; if (vals) { avg = avgOf(vals); lo = Math.min(...vals); hi = Math.max(...vals); const below = vals.filter(v => t.b < 0 ? v > val : v < val).length; pct = Math.round(below / vals.length * 100); }
      return { k: t.k, l: t.l, u: t.u, d: t.d, b: t.b, val, date: last.date, prev: prev ? prev.v[t.k] : null, prevDate: prev ? prev.date : null, avg, pct, lo, hi, ref: refOf(t.k, val, ageAt(a.birth, last.date), a.sex) }; }).filter(Boolean);
    const age = a.birth ? Math.floor(ageAt(a.birth, today())) : null;
    b.set(doc(db, 'portal', id), { v: 2, catId: a.catId, name: a.name, catName: S.cats[a.catId] ? S.cats[a.catId].name : '', pos: a.pos || '', age: age != null && age >= 7 && age <= 60 ? age : null, assid: a.assid || null, catAssid: catAth(a.catId).some(x => x.assid), coach: a.coach || null, updatedAt: Date.now(), P: m.P, F: m.F, ult: catAth(a.catId).flatMap(x => athEvals(x.id).map(e => e.date)).sort().pop() || null, season: L.length ? { n: L.length, pse: avgOf(L.map(r => r.pse)), weeks: Object.values(wk).sort((x, y) => x.ms.localeCompare(y.ms)).slice(-20) } : null, tests }); n++; });
  if (n) await b.commit();
}
const syncQuiet = ids => syncPortal(ids).catch(e => { console.error(e); toast('Salvo, mas o painel das famílias não atualizou. Toque em "Atualizar painéis agora" em Administração.'); });
const resync = c => { syncChavesQ(); if (c) setTimeout(() => syncQuiet(catAth(c).map(a => a.id)), 900); };
/* ================= painel da família e do atleta (telas em familia.js) ================= */
async function portalView() {
  const me = S.me, ids = me.athletes || [], first = esc((me.name || '').split(' ')[0]), pai = me.role === 'pai', sub = pai ? 'Área da família' : 'Área do atleta', mk = (me.cats || []).length && (me.cats || []).every(c => c === PCAT) ? 'mp' : 'safor';
  if (!S.cfgOk) { theme(mk, sub); view.innerHTML = '<section class="card empty">Carregando…</section>'; return; }
  if (!S.config.portal) { theme(mk, sub); view.innerHTML = `<section class="card auth"><h2>Olá, ${first}!</h2><p>Seu acesso está liberado. O painel com os resultados abre assim que a comissão publicar.</p></section>`; return; }
  S.pv = ids.includes(S.pv) ? S.pv : ids[0];
  if (!S.pv) { theme(mk, sub); view.innerHTML = `<section class="card auth"><h2>Falta ligar o atleta</h2><p>Nenhum atleta está ligado a esta conta. Fale com o Marcio.</p></section>`; return; }
  let falhou = false; S.pnames = S.pnames || {}; const pv = S.pv, get = async (c, i) => { try { const s = await getDoc(doc(db, c, i)); return s.exists() ? s.data() : null; } catch (e) { return c === 'wellness' ? null : c === 'health' && e.code === 'permission-denied' ? { lock: true } : undefined; } };
  const [H, W, K] = await Promise.all([pai ? get('health', pv) : null, get('wellness', `${pv}_${today()}`), pai && me.k && pv === ids[0] ? get('chaves', me.k) : null, ...ids.filter(i => !S.pnames[i] || i === pv).map(async i => { const d = await get('portal', i); if (d) S.pnames[i] = d; else if (d === undefined && i === pv && !S.pnames[i]) falhou = true; })]);
  const L = await getDocs(query(collection(db, 'injuries'), where('athleteId', '==', pv), ...(me.via === 'auto' && !me.ok ? [where('by', '==', S.user.uid)] : []))).then(s => s.docs.map(d => d.data()).filter(i => i.status !== 'resolvida' && daysAgo(i.date) <= 14), () => []);
  if (S.pv !== pv) return;
  if (!S.portalNotes) { S.portalNotes = {}; (me.cats || []).forEach(c => S.unsub.push(onSnapshot(query(collection(db, 'notices'), where('catId', '==', c)), s => { s.docChanges().forEach(ch => { if (ch.type === 'removed') delete S.portalNotes[ch.doc.id]; else S.portalNotes[ch.doc.id] = ch.doc.data(); }); const nb = $('#pNotes'); if (nb) nb.innerHTML = notesHTML(); }, () => {}))); }
  const P = S.pnames[pv] || null;
  if (!P && falhou) { theme(mk, sub); view.innerHTML = '<section class="card auth"><h2>Sem conexão</h2><p>Não consegui carregar os resultados agora. Confira a internet e tente de novo.</p><button class="pri" data-act="freload">Tentar de novo</button></section>'; return; }
  if (!P) { theme(mk, sub); view.innerHTML = `<section class="card auth"><h2>Quase lá</h2><p>Ainda não há resultados publicados para este atleta. Eles aparecem aqui depois da primeira avaliação.</p>${pai ? '<button data-act="addKid">Adicionar outro filho</button>' : ''}</section>`; return; }
  const same = S.fam && S.fam.pv === pv && !S.fam.demo ? S.fam : {};
  S.fam = { P, H, W, L, I: same.I || (L.some(i => i.date === today() && grave(i)) ? 'grave' : null), redo: false, uid: S.user.uid, role: me.role, ids, names: S.pnames, pv, quem: K && K.u ? Object.values(K.u) : null }; drawFam();
  const key = `mp-hist-${S.user.uid}-${pv}`; if (!ls.get(key)) { ls.set(key, '1'); famStory(); }
}
const famCrest = P => P.catId === PCAT ? 'icon-192.png' : ESCUDO;
function drawFam(focus) {
  const f = S.fam; if (!f) return; theme(f.P.catId === PCAT ? 'mp' : 'safor', f.role === 'pai' ? 'Área da família' : 'Área do atleta', true);
  view.innerHTML = famHTML({ ...f, tab: S.ftab || 'inicio', crest: famCrest(f.P), notes: Object.keys(S.portalNotes || {}).length ? notesHTML() : '' });
  if (focus) { scrollTo(0, 0); const b = view.querySelector('.ftabs [aria-current]'); b && b.focus({ preventScroll: true }); }
}
function famStory() { const f = S.fam, s = storySlides(f.P, f.role, famCrest(f.P), !!f.I || !!(f.L && f.L.length) || (f.role === 'atleta' && !!f.W && f.W.dor <= 2)); if (s.length > 2 && !document.querySelector('.fstory')) openStory(s); }
const TITULO = document.title;
function famSheet() {
  let b = $('#famSheet'); if (!b) { b = document.createElement('div'); b.id = 'famSheet'; document.body.appendChild(b); }
  b.innerHTML = sheetHTML(S.fam.P, famCrest(S.fam.P)); document.title = 'Boletim ' + slug(S.fam.P.name); document.body.classList.add('fprint');
  const done = () => { document.body.classList.remove('fprint'); document.title = TITULO; removeEventListener('afterprint', done); removeEventListener('pointerdown', done); }; addEventListener('afterprint', done);
  const im = b.querySelector('img'), go = () => setTimeout(() => { window.print(); addEventListener('pointerdown', done, { once: true }); }, 60); im && !im.complete ? (im.onload = im.onerror = go) : go();
}
async function famCarta() {
  const im = new Image(); im.src = ESCUDO; await im.decode(); try { await Promise.all([document.fonts.load('800 100px "Saira Semi Condensed"'), document.fonts.load('600 40px "Saira Semi Condensed"')]); } catch (e) { }
  const blob = await new Promise(r => drawCarta(S.fam.P, im).toBlob(r, 'image/png')), name = `Carta_${slug(S.fam.P.name.split(' ')[0])}_Safor_2026.png`, file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  download(name, blob, 'image/png'); toast('Carta salva nos downloads.');
}
/* Demonstração pública (?demo=pai ou ?demo=atleta): atleta fictício, sem login e sem banco. */
const DEMO = new URLSearchParams(location.search).get('demo');
function demoView() {
  const role = DEMO === 'atleta' ? 'atleta' : 'pai', P = demoData(); S.demo = true; S.me = { role, name: 'Visitante', athletes: ['demo'] };
  S.portalNotes = { a: { date: '2026-12-14', at: 2, text: 'Exemplo de aviso: reapresentação em janeiro, com data confirmada no grupo.' } };
  S.fam = { P, H: null, W: null, role, ids: ['demo'], names: { demo: P }, pv: 'demo', uid: 'demo', demo: true }; $('#tabs').hidden = true;
  $('#who').innerHTML = `<a class="btn sm fdl" href="safor/?demo=${role === 'pai' ? 'atleta' : 'pai'}">Ver como ${role === 'pai' ? 'atleta' : 'família'}</a>`; drawFam(); famStory();
}

/* ================= pedido de acesso dos pais (link único #pais) ================= */
let reqUnsub = [];
function reqStop() { reqUnsub.forEach(u => u()); reqUnsub = []; }
async function reqView(extra) {
  reqStop(); scrollTo(0, 0); $('#tabs').hidden = true; theme('safor', 'Área da família e do atleta');
  $('#who').innerHTML = `<span class="role">${esc(S.user.email || '')}</span><button data-act="logout">Sair</button>`;
  let R = null; try { const s = await getDoc(doc(db, 'preq', S.user.uid)); R = s.exists() ? s.data() : null; } catch (e) { }
  if (!extra) reqUnsub.push(onSnapshot(doc(db, 'users', S.user.uid), { includeMetadataChanges: true }, s => { if (s.exists() && !s.metadata.hasPendingWrites) { reqStop(); ss.del('mp-pais'); loadMe(); toast('Acesso liberado!'); } }, () => {}));
  if (R && R.status === 'pendente' && !S.reqEdit) {
    if (!extra && S.user.emailVerified) { let m = R.mot; try { m = await autoLiberar(R); } catch (e) { m = 'rede'; } if (m === 'ok') return; if (m === 'rede') R.mot = m; else if (m !== R.mot) { R.mot = m; updateDoc(doc(db, 'preq', S.user.uid), { ...R, mot: m }).catch(() => {}); } }
    reqUnsub.push(onSnapshot(doc(db, 'preq', S.user.uid), s => { if (s.exists() && s.data().status === 'recusado') reqView(extra); else if (!s.exists() && extra) loadMe(); }, () => {}));
    if (!extra && !S.user.emailVerified) return emailView(R);
    const T = { dados: ['Não achei o atleta com estes dados', `<p>Você informou <b>${esc(R.ath)}</b>, nascido em <b>${new Date(R.birth + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</b>.</p><p>Confira o dia, o mês e o primeiro nome, sem apelido. Corrigiu, o painel abre na hora. Veja também se abriu o link mais novo do grupo.</p><p class="muted">Se estiver tudo certo, não precisa fazer nada: o Marcio confere o cadastro e libera. Esta tela abre sozinha.</p>`],
      link: ['Abra pelo link do grupo', '<p>Seu e-mail está confirmado. Falta abrir pelo link que o Marcio mandou no grupo dos pais: toque nele e o painel abre na hora.</p><p class="muted">Se não estiver no grupo, não precisa fazer nada: o Marcio confere e libera.</p>'],
      rede: ['Sem conexão', '<p>Seu pedido está salvo, mas não consegui conferir agora.</p><button class="pri" data-act="emOk">Tentar de novo</button>'],
      cheio: ['Pedido em conferência', `<p><b>${esc(R.ath)}</b> já tem 4 acessos. O Marcio confere o seu e libera.</p>`] }[extra ? '' : R.mot] || ['Pedido enviado ✓', `<p>Recebemos seu pedido de acesso aos resultados de <b>${esc(R.ath)}</b>.</p><p class="muted">O Marcio confere e libera em breve. Esta tela abre o painel sozinha quando for liberado; pode fechar e voltar depois pelo mesmo link.</p>`];
    view.innerHTML = `<section class="card auth"><h2>${T[0]}</h2>${T[1]}<div class="actions" style="margin-top:12px"><button${R.mot === 'dados' ? ' class="pri"' : ''} data-act="reqEdit">Corrigir dados</button>${extra ? '<button data-act="reqBack">Voltar ao painel</button>' : ''}</div></section>`; return;
  }
  let cats = []; try { cats = (await getDocs(collection(db, 'cats'))).docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0)); } catch (e) { }
  let g0 = null; try { g0 = !extra && JSON.parse(ss.get('mp-req')); } catch (e) { }
  const v = R || g0 || {}, pn = v.pname || ss.get('mp-pname') || (S.me && S.me.name) || S.user.displayName || '';
  view.innerHTML = `<section class="card auth"><h2>${extra ? 'Adicionar outro filho' : 'Quem é o atleta?'}</h2>
   ${R && R.status === 'recusado' ? `<p class="note" style="display:block">Não conseguimos confirmar o pedido anterior${R.msg ? ': ' + esc(R.msg) : ''}. Confira os dados e envie de novo.</p>` : ''}
   <p class="muted">${extra ? 'O Marcio confere com o cadastro e libera.' : 'Escreva como está no documento do atleta. É só uma vez.'}</p>
   <form id="fReq" class="grid">
    <label class="full">Seu nome<input name="pname" required maxlength="120" value="${esc(pn)}" autocomplete="name"></label>
    <label>Você é<select name="rel" id="reqRel" required><option value="">Escolher…</option>${['Mãe', 'Pai', 'Responsável', 'O próprio atleta'].map(o => `<option${v.rel === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
    <label><span id="reqTel">${reqTel(v.rel)}</span><input name="phone" type="tel" inputmode="tel" required maxlength="30" autocomplete="tel" value="${esc(v.phone || (S.me && S.me.phone) || '')}" placeholder="(41) 9…"></label>
    <label class="full">Nome completo do atleta<input name="ath" required maxlength="120" value="${esc(v.ath || '')}"></label>
    <label>Nascimento do atleta<input type="date" name="birth" required value="${esc(v.birth || '')}" min="2005-01-01" max="${today()}"></label>
    <label class="full" style="display:flex;gap:8px;align-items:flex-start;color:var(--ink)"><input type="checkbox" name="lgpd" required${v.consent ? ' checked' : ''} style="width:auto;min-height:0;margin-top:4px"><span id="reqLgpd">${LGPD(v.rel)}</span></label>
    <button class="pri full">${extra ? 'Enviar pedido' : 'Ver os resultados'}</button></form>
   <div class="actions" style="margin-top:12px">${extra ? '<button data-act="reqBack">Voltar ao painel</button>' : SAFOR_PAGE ? '' : '<button data-act="auth" data-m="invite">Sou professor / tenho código</button>'}</div></section>`;
}
const reqTel = rel => rel === 'O próprio atleta' ? 'WhatsApp do seu responsável' : 'Seu WhatsApp (o do grupo dos pais)';
const telNum = t => { const n = String(t || '').replace(/\D/g, '').replace(/^0+/, ''); return n.length === 10 || n.length === 11 ? '55' + n : /^55\d{10,11}$/.test(n) ? n : ''; };
const LGPD = rel => rel === 'O próprio atleta' ? 'Meu responsável sabe deste acesso e autoriza o uso dos meus dados de treino, avaliação e saúde para acompanhamento esportivo (LGPD). Quem usa: Marcio Patyk e a comissão da Safor. Para ver, corrigir ou apagar, fale com o Marcio.' : 'Sou responsável por este atleta e autorizo o uso dos dados de treino, avaliação e saúde para acompanhamento esportivo (LGPD). Quem usa: Marcio Patyk e a comissão da Safor. Para ver, corrigir ou apagar, fale com o Marcio.';
async function sendReq(d) {
  if (!d.birth || !/^\d{4}-\d{2}-\d{2}$/.test(d.birth)) return toast('Informe a data de nascimento do atleta.');
  if (d.rel === 'O próprio atleta' && ageAt(d.birth, today()) < 12) return toast('Até 11 anos, quem cria o acesso é o responsável. Chama ele aqui.');
  if (!telNum(d.phone)) { const c = $('#fReq [name=phone]'); c.setCustomValidity('Faltou o DDD. Ex.: 41 99999-1234'); c.oninput = () => c.setCustomValidity(''); c.scrollIntoView({ block: 'center' }); c.reportValidity(); return; }
  const r = { pname: d.pname.trim().slice(0, 120), email: S.user.email, rel: d.rel, phone: (d.phone || '').trim().slice(0, 30), ath: d.ath.trim().slice(0, 120), catId: d.catId || 'nao-sei', birth: d.birth, status: 'pendente', at: Date.now(), consent: true };
  S.reqEdit = false;
  if (!S.reqExtra) { r.mot = await autoLiberar(r); if (r.mot === 'ok') return; }
  try { await setDoc(doc(db, 'preq', S.user.uid), r); } catch (e) { if (e.code !== 'permission-denied' || !r.mot) throw e; delete r.mot; await setDoc(doc(db, 'preq', S.user.uid), r); } // regras antigas não conhecem "mot"
  reqView(S.reqExtra);
}
/* Libera sozinho quando o e-mail está confirmado e o código do grupo + nascimento + primeiro nome batem com o cadastro.
   Quem decide é a regra do Firestore (chaves/{k}); aqui só se monta o pedido. */
const fon = s => (ntok(s)[0] || '').replace(/ph/g, 'f').replace(/h/g, '').replace(/y/g, 'i').replace(/w/g, 'v').replace(/[kc]/g, 'q').replace(/qt/g, 't').replace(/z/g, 's').replace(/j/g, 'g').replace(/e/g, 'i').replace(/o/g, 'u').replace(/(.)\1+/g, '$1').replace(/[nmd]$/, '');
async function chaveDe(g, birth, nome) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode([g, birth, fon(nome)].join('|'))); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 40); }
async function autoLiberar(r) {
  if (!S.user.emailVerified) return 'email';
  const g = codGrupo(), id = S.user.uid; if (!g) return 'link';
  try {
    await S.user.getIdToken(true); const k = await chaveDe(g, r.birth, r.ath), tr = doc(db, 'tent', id), t = await getDoc(tr), n = t.exists() ? t.data().n : 0;
    if (!t.exists() || t.data().k !== k) { if (n >= 10) return 'manual'; await setDoc(tr, { n: n + 1, k }); }
    const c = await getDoc(doc(db, 'chaves', k));
    if (!c.exists()) return 'dados';
    const C = c.data(); if (Object.keys(C.u || {}).length >= 4) return 'cheio';
    const b = writeBatch(db);
    b.set(doc(db, 'users', id), { name: r.pname, email: r.email, role: r.rel === 'O próprio atleta' ? 'atleta' : 'pai', cats: [C.c], athletes: [C.a], consent: r.at, createdAt: Date.now(), via: 'auto', rel: r.rel, phone: r.phone, k });
    b.update(doc(db, 'chaves', k), { ['u.' + id]: `${r.pname} (${r.rel})`.slice(0, 150) });
    await b.commit(); ss.del('mp-req'); deleteDoc(doc(db, 'preq', id)).catch(() => {}); return 'ok';
  } catch (e) { if (e.code === 'permission-denied') return 'manual'; throw e; }
}
/* Tela "confirme seu e-mail": confere sozinha enquanto a pessoa abre o link. */
const mandaEmail = async u => { try { await sendEmailVerification(u, { url: famLink() + '?ok=1' + (codGrupo() ? '&g=' + codGrupo() : '') }); } catch (e) { if (/continue-uri/.test(e.code || '')) await sendEmailVerification(u); else throw e; } };
function emailView(R) {
  const g = /@(gmail|googlemail)\./i.test(S.user.email || '');
  view.innerHTML = `<section class="card auth"><h2>Confirme seu e-mail</h2><p>Mandamos um link para <b>${esc(S.user.email)}</b>. Abra o e-mail, toque no link e volte aqui: o painel de <b>${esc(R.ath)}</b> abre sozinho.</p>
   <p class="note" style="display:block">Não chegou? Olhe em <b>Spam</b> e <b>Promoções</b>. Remetente: MP Performance.</p>
   <div class="actions" style="margin-top:12px">${g ? '<a class="btn pri" href="https://mail.google.com/" target="_blank" rel="noopener noreferrer">Abrir o Gmail</a>' : ''}<button data-act="emOk">Já confirmei</button><button data-act="emSend">Enviar de novo</button></div>
   <p class="hint">E-mail errado? <button class="lk" data-act="emTroca">Usar outro e-mail</button></p></section>`;
  let on = true; const ver = async () => { if (!on || document.hidden) return; try { if (await emailOk()) on = false; } catch (e) { } };
  const h = setInterval(ver, 5000); document.addEventListener('visibilitychange', ver);
  reqUnsub.push(() => { on = false; clearInterval(h); document.removeEventListener('visibilitychange', ver); });
}
async function emailOk() { const u = auth.currentUser; if (!u) return false; await u.reload(); if (!u.emailVerified) return false; S.user = u; await reqView(false); return true; }
const DOMS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.br', 'icloud.com', 'live.com', 'uol.com.br', 'bol.com.br', 'terra.com.br'];
const emailCerto = e => { const [u, h = ''] = e.split('@'), x = DOMS.includes(h) ? '' : h === 'gmail.com.br' ? 'gmail.com' : DOMS.find(k => lev(h, k) <= 2); return x ? u + '@' + x : ''; };
async function doPaisSignup(d) {
  d.email = d.email.trim().toLowerCase(); const ec = emailCerto(d.email); if (ec && confirm(`Você digitou ${d.email}.\nO certo é ${ec}?`)) { d.email = ec; const i = $('#fPais [name=email]'); if (i) i.value = ec; }
  S.signingUp = true;
  try { ss.set('mp-pname', d.name.trim()); const c = await createUserWithEmailAndPassword(auth, d.email.trim().toLowerCase(), d.pass); S.user = c.user; S.signingUp = false; S.emAt = Date.now(); mandaEmail(c.user).catch(e => { console.error(e); S.emAt = 0; toast('O e-mail não saiu. Toque em "Enviar de novo".'); }); await loadMe(); }
  catch (e) {
    S.signingUp = false; if (e.code !== 'auth/email-already-in-use') return toast(errMsg(e));
    try { await signInWithEmailAndPassword(auth, d.email, d.pass); } // já tinha acesso e acertou a senha: entra direto
    catch (x) { await authView('login'); $('#fLogin [name=email]').value = d.email; $('#fLogin').insertAdjacentHTML('beforebegin', '<p class="note" style="display:block">Você já tem acesso com este e-mail. Entrou pelo Google antes? Toque em <b>Continuar com o Google</b>. Criou senha? Digite aqui ou toque em <b>Esqueci a senha</b>.</p>'); }
  }
}

/* correspondência de nomes (pedidos dos pais e importação) */
const NSTOP = new Set(['de', 'da', 'do', 'dos', 'das', 'e', 'neto', 'junior', 'jr', 'filho']);
const ntok = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !NSTOP.has(w));
function lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; const m = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length]; }
const tokEq = (x, y) => x === y || (x.length >= 4 && y.length >= 4 && lev(x, y) <= (Math.min(x.length, y.length) >= 6 ? 2 : 1)) || (x.length >= 3 && y.length >= 3 && x.replace(/h|y/g, 'i').replace(/k|c/g, 'q').replace(/ss|ç/g, 's') === y.replace(/h|y/g, 'i').replace(/k|c/g, 'q').replace(/ss|ç/g, 's'));
function nameScore(q, name) { const A = ntok(q), B = ntok(name); if (!A.length || !B.length) return 0; let s = 0; const used = new Set(); A.forEach((x, i) => { const j = B.findIndex((y, k) => !used.has(k) && tokEq(x, y)); if (j >= 0) { used.add(j); s += (i === 0 && j === 0) ? 3 : 2; } }); return s / (2 * Math.min(A.length, B.length) + 1); }
function matchAth(names, pool, birth) {
  return pool.map(a => { let s = Math.max(...names.map(n => nameScore(n, a.name))); if (birth && a.birth === birth) s += 0.6; return { a, s }; }).sort((x, y) => y.s - x.s);
}
const catNums = s => (String(s || '').match(/\d+/g) || []).map(Number);
const poolFor = cat => { const n = catNums(cat), all = Object.values(S.ath).filter(a => a.active !== false && a.catId !== PCAT); const p = n.length ? all.filter(a => S.cats[a.catId] && catNums(S.cats[a.catId].name).some(x => n.includes(x))) : []; return p.length ? p : all; };

/* moderador: pedidos dos pais */
function preqList() { return Object.values(S.preq || {}).filter(r => r.status === 'pendente' && r.mot !== 'email').sort((a, b) => (a.at || 0) - (b.at || 0)); }
const preqEmail = () => Object.values(S.preq || {}).filter(r => r.status === 'pendente' && r.mot === 'email');
/* chaves do acesso automático: uma por atleta ativo com nascimento. Só o moderador grava. */
const novoCodigo = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(14))].map(x => A[x % A.length]).join(''); };
const comChave = a => a.active !== false && a.birth && a.catId !== PCAT && !NASC_SUSP(a);
const menor = a => ageAt(a.birth, today()) < 12;
const NASC_SUSP = a => { const x = ageAt(a.birth, today()); return x < 6 || x > 20; };
const gemeo = a => Object.values(S.ath).some(b => b.id !== a.id && comChave(b) && b.birth === a.birth && fon(b.name) === fon(a.name));
async function syncChaves() {
  if (!S.me || S.me.role !== 'mod') return; await syncCats(); if (!S.g) return;
  const gente = a => Object.fromEntries(Object.values(S.users).filter(u => FAMP(u) && (u.athletes || [])[0] === a.id).map(u => [u.id, acNome(u)]));
  const want = {}, dup = new Set(), old = {}; Object.values(S.chv).forEach(c => old[c.a] = c);
  for (const a of Object.values(S.ath).filter(comChave)) { const k = await chaveDe(S.g, a.birth, a.name); if (want[k]) dup.add(k); else want[k] = a; }
  dup.forEach(k => delete want[k]);
  const ops = []; Object.values(S.chv).forEach(c => { if (!want[c.id] || want[c.id].id !== c.a) ops.push(b => b.delete(doc(db, 'chaves', c.id))); });
  Object.entries(want).forEach(([k, a]) => { const c = S.chv[k], o = old[a.id], G = gente(a);
    if (c && c.a === a.id) { const d = c.c !== a.catId || !!c.m !== menor(a) ? { c: a.catId, m: menor(a) } : {}; Object.keys(G).forEach(i => { if (!(c.u || {})[i]) d['u.' + i] = G[i]; }); if (Object.keys(d).length) ops.push(b => b.update(doc(db, 'chaves', k), d)); }
    else ops.push(b => b.set(doc(db, 'chaves', k), { a: a.id, c: a.catId, u: { ...(o && o.u || {}), ...G }, m: menor(a), ...(o && o.b ? { b: true } : {}) }));
    Object.values(S.users).filter(u => u.k !== k && (G[u.id] || (o && u.k === o.id))).forEach(u => ops.push(b => b.update(doc(db, 'users', u.id), { k }))); });
  for (let i = 0; i < ops.length; i += 100) { const b = writeBatch(db); ops.slice(i, i + 100).forEach(f => f(b)); await b.commit(); }
}
async function syncCats() { // a família acompanha a categoria do atleta (avisos da turma)
  const b = writeBatch(db); let n = 0;
  Object.values(S.users).filter(FAMP).forEach(u => { const c = [...new Set((u.athletes || []).map(i => S.ath[i] && S.ath[i].catId).filter(Boolean))].sort(); if (c.length && c.join() !== [...(u.cats || [])].sort().join()) { b.update(doc(db, 'users', u.id), { cats: c }); n++; } });
  if (n) await b.commit();
}
async function ligaChave(id, a, r) { const k = await chaveDe(S.g, a.birth, a.name); if (!S.g || !(await getDoc(doc(db, 'chaves', k))).exists()) return; const b = writeBatch(db); b.update(doc(db, 'users', id), { k }); b.update(doc(db, 'chaves', k), { ['u.' + id]: `${r.pname} (${r.rel})`.slice(0, 150) }); await b.commit(); }
let chvT = 0; const syncChavesQ = () => { clearTimeout(chvT); chvT = setTimeout(() => syncChaves().catch(e => { console.error(e); toast('Salvo, mas o acesso automático não atualizou. Toque em "Atualizar painéis agora" em Administração.'); }), 1500); };
/* moderador: acessos liberados sozinhos, para conferir depois */
const FAMP = u => u.role === 'pai' || u.role === 'atleta', acNome = u => `${u.name} (${u.rel || ROLE[u.role] || 'Responsável'})`.slice(0, 150);
const acessosNovos = () => Object.values(S.users).filter(u => FAMP(u) && u.via === 'auto' && !u.ok).map(u => [u, acSinais(u).length]).sort((a, b) => b[1] - a[1] || (b[0].createdAt || 0) - (a[0].createdAt || 0)).map(x => x[0]);
const DESCART = /@(mailinator|yopmail|guerrillamail|sharklasers|10minutemail|tempmail|temp-mail|trashmail|getnada|dispostable|maildrop|throwaway|fakeinbox|moakt|emailondeck)\./i;
const acBase = u => { const a = S.ath[(u.athletes || [])[0]], loc = ntok(String(u.email || '').split('@')[0].replace(/[._\-+0-9]+/g, ' ')).join(''), nu = ntok(u.name), na = ntok(a ? a.name : ''); return { loc, nu, na, tem: L => L.some(x => x.length >= 3 && loc.includes(x)) }; };
let telC = null; const telAtl = () => { if (!telC) { telC = {}; Object.values(S.users).filter(FAMP).forEach(u => { const t = telNum(u.phone); if (t) (telC[t] = telC[t] || new Set()).add((u.athletes || [])[0]); }); setTimeout(() => telC = null, 0); } return telC; }; // monta uma vez por desenho
const INVENT = /fulan|beltran|asdf|qwer|teste|xxx|kkk|aaaa/i;
function acSinais(u) { // alerta: vale parar e olhar
  const o = [], { loc, nu, na } = acBase(u), tel = telNum(u.phone);
  if (DESCART.test(u.email || '')) o.push('E-mail descartável.');
  if (INVENT.test(loc) || INVENT.test(nu.join('')) || (nu[0] || '').length < 2) o.push('Nome ou e-mail parece inventado.');
  if (u.role === 'pai') {
    if (nu.length && nu.every(x => na.includes(x))) o.push('Nome igual ao do atleta: pode ser ele se passando por responsável.');
    else if (na[0] && na[0].length >= 4 && nu[0] !== na[0] && loc.includes(na[0]) && !loc.includes(nu[0]) && !/^(mae|pai|familia|vo|ti[ao])/.test(loc)) o.push('E-mail com o nome do atleta, não do responsável.');
  } else if (na[0] && !nu.some(x => na.includes(x))) o.push('Entrou como o atleta, mas com outro nome.');
  if (tel && telAtl()[tel] && telAtl()[tel].size > 2) o.push('Mesmo WhatsApp em 3 ou mais atletas.');
  return o;
}
function acObs(u) { // observação: comum em gente normal, não conta como alerta
  const o = [], { loc, nu, na, tem } = acBase(u);
  if (nu.length < 2) o.push('Só um nome.'); if (!telNum(u.phone)) o.push('Sem WhatsApp válido.');
  if (u.role === 'pai' && !tem(nu) && !tem(na) && !iniciais(loc, nu)) o.push('E-mail não lembra o nome.');
  return o;
}
const iniciais = (loc, n) => n.length > 1 && (loc.startsWith(n.map(x => x[0]).join('')) || n.some(x => x.length >= 5 && loc.includes(x.slice(0, 4))));
const semAcesso = () => { const tem = new Set(Object.values(S.users).filter(FAMP).flatMap(u => u.athletes || [])); return Object.values(S.cats).filter(c => c.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0)).map(c => [c.name, catAth(c.id).filter(a => !tem.has(a.id))]).filter(x => x[1].length); };
function acessoCard() {
  const L = acessosNovos(), ok = L.filter(u => !acSinais(u).length).length, F = semAcesso(), falta = F.reduce((n, x) => n + x[1].length, 0), tot = Object.values(S.ath).filter(a => a.active !== false && a.catId !== PCAT).length;
  const fora = Object.values(S.ath).filter(a => a.active !== false && a.catId !== PCAT && (!comChave(a) || gemeo(a))).sort(byName), on = !!S.config.auto;
  return `<section class="card" id="acessoCard"><div class="ch"><h2>Acesso das famílias</h2><span class="v ${on ? 'g">automático' : 'm">você aprova'}</span></div>
   <p>${on ? 'Entra sozinho quem abre pelo link do grupo, confirma o e-mail e acerta o nome e o nascimento do atleta. Você só confere a lista abaixo.' : 'Hoje cada pedido espera a sua aprovação. Ligue o automático para liberar sozinho quem abre pelo link do grupo, confirma o e-mail e acerta o nome e o nascimento do atleta.'}</p>
   <div class="actions" style="margin-top:10px"><button class="${on ? '' : 'pri'}" data-act="autoOn">${on ? 'Desligar automático' : 'Ligar acesso automático'}</button><button${on ? ' class="pri"' : ''} data-act="copyGroup">Copiar mensagem para o grupo</button>${on ? '<button data-act="autoNovo">Trocar o link</button>' : ''}</div>
   ${on ? '<p class="hint">Vazou o link para fora do grupo? "Trocar o link" cancela o antigo. Quem já entrou continua.</p>' : ''}
   <h3>Para conferir ${L.length ? `<span class="v m">${L.length}</span>` : ''}</h3>
   ${L.length ? `${ok ? `<div class="actions"><button class="pri" data-act="acOkAll">Marcar os ${ok} sem alerta como conferidos</button></div>` : ''}${((LI) => (L.length > ok ? LI(L.filter(u => acSinais(u).length)) : '') + (ok ? `<details${dOpen('ok')}><summary>Ver os ${ok} sem alerta</summary>${S.open.ok ? LI(L.filter(u => !acSinais(u).length).slice(0, 40)) + (ok > 40 ? '<p class="muted">Mostrando os 40 mais novos.</p>' : '') : ''}</details>` : ''))(Q => Q.map(u => { const a = S.ath[(u.athletes || [])[0]], z = zapLink(u.phone, `Olá! Aqui é o Marcio, preparador físico da Safor Academy. Vi um acesso novo aos resultados de ${a ? a.name : 'um atleta'}, em nome de ${u.name} (${u.rel}). Foi você quem criou?`);
     return `<div class="row preq"><div style="flex:1;min-width:220px"><b>${esc(u.name)}</b> <span class="v n">${esc(u.rel || ROLE[u.role])}</span><br><span>${esc(u.email)}${u.phone ? ' · ' + esc(u.phone) : ''}</span><br><span>Atleta: <b>${esc(a ? a.name : '–')}</b>${a && S.cats[a.catId] ? ' · ' + esc(S.cats[a.catId].name) : ''}${u.createdAt ? ' · ' + new Date(u.createdAt).toLocaleDateString('pt-BR') : ''}</span>${acObs(u).length ? `<br><span>${esc(acObs(u).join(' '))}</span>` : ''}${acSinais(u).map(x => `<p class="note" style="display:block;margin:8px 0 0">${esc(x)}</p>`).join('')}</div>
      <div class="actions">${z ? `<a class="btn sm" target="_blank" rel="noopener noreferrer" href="${z}">WhatsApp</a>` : ''}<button class="sm pri" data-act="acOk" data-id="${esc(u.id)}">Conferido</button><button class="sm danger" data-act="toggleUser" data-id="${esc(u.id)}">Desativar</button></div></div>`; }).join(''))}` : '<p class="muted">Nenhum acesso novo.</p>'}
   <h3>Quem já entrou</h3><p><b>${tot - falta}</b> de ${tot} atletas têm alguém com acesso.</p>
   ${falta && falta < tot ? `<details${dOpen('falta')}><summary>Ver os ${falta} que faltam</summary>${F.map(([c, x]) => `<p><b>${esc(c)}:</b> ${x.map(a => esc(a.name)).join(', ')}</p>`).join('')}<button class="sm" data-act="copyFalta">Copiar lista</button></details>` : ''}
   ${fora.length ? `<details${dOpen('fora')}><summary>${fora.length} sem liberação automática</summary><p class="muted">Sem nascimento, com data suspeita ou com mesmo primeiro nome e nascimento de outro atleta (cadastro duplicado?). A família destes cai em "Pedidos" para você aprovar. Corrija em Atletas › Editar.</p><p>${fora.map(a => esc(a.name)).join(', ')}</p></details>` : ''}</section>`;
}
const zapLink = (tel, txt) => { const n = telNum(tel); return n ? `https://wa.me/${n}?text=${encodeURIComponent(txt)}` : ''; };
function preqSinais(r, A) {
  const o = [], self = r.rel === 'O próprio atleta', tel = telNum(r.phone), us = Object.values(S.users || {}).filter(u => A && u.id !== r.id && u.role !== 'inativo' && (u.athletes || []).includes(A.id));
  if (self) o.push('É o atleta: confirme com o responsável antes de aprovar.');
  else {
    const n1 = ntok(r.pname), n2 = ntok(A ? A.name : r.ath);
    if (n1[0] && n1[0] === n2[0]) o.push('Nome igual ao do atleta: pode ser o próprio atleta se passando por responsável.');
  }
  if (!tel) o.push('Sem WhatsApp válido: não dá para confirmar quem é.');
  const pais = us.filter(u => u.role === 'pai'); if (pais.length) o.push(`Já tem acesso de responsável: ${pais.map(u => u.name + (u.rel ? ' (' + u.rel + ')' : '')).join(', ')}.`);
  return o;
}
function preqZap(r) {
  const tel = telNum(r.phone); if (!tel) return '';
  const self = r.rel === 'O próprio atleta', txt = self ? `Olá! Aqui é o Marcio, preparador físico da Safor Academy. ${r.pname} pediu acesso ao próprio painel de resultados e informou este número como o do responsável. Você é o responsável e autoriza? Se sim, me responda com o seu nome completo.` : `Olá! Aqui é o Marcio, preparador físico da Safor Academy. Recebi um pedido de acesso aos resultados de ${r.ath}, em nome de ${r.pname} (${r.rel}). Foi você quem pediu? Se sim, me responda SIM que eu libero.`;
  return `<a class="btn sm" target="_blank" rel="noopener noreferrer" href="https://wa.me/${tel}?text=${encodeURIComponent(txt)}">Confirmar no WhatsApp</a>`;
}
function preqCard() {
  const L = preqList(), E = preqEmail(), MOT = { dados: 'nome ou nascimento não bateu', link: 'não abriu pelo link do grupo', cheio: 'atleta já tem 4 acessos' };
  return `<section class="card" id="preqCard"><div class="ch"><h2>Pedidos para você aprovar</h2>${L.length ? `<span class="v m">${L.length} pendente(s)</span>` : '<span class="v g">nenhum pendente</span>'}</div>
   ${S.config.portal ? '' : '<p class="note" style="display:block">O painel dos pais está <b>desligado</b>: quem você aprovar verá só "em breve". Ligue em "Painel de atletas e pais" abaixo.</p>'}
   ${L.map(r => { const pool = r.catId && S.cats[r.catId] ? Object.values(S.ath).filter(a => a.catId === r.catId && a.active !== false) : poolFor(r.catId), M = matchAth([r.ath], pool, r.birth), best = M[0], sel = S.preqSel && S.preqSel[r.id] || (best && best.s >= 0.45 ? best.a.id : ''), A = S.ath[sel], bOk = A && A.birth === r.birth;
     return `<div class="row preq"><div style="flex:1;min-width:220px"><b>${esc(r.pname)}</b> <span class="v n">${esc(r.rel)}</span><br><span>${esc(r.email)}${r.phone ? ' · ' + esc(r.phone) : ''}</span><br>
      <span>Pediu: <b>${esc(r.ath)}</b> · ${esc(S.cats[r.catId] ? S.cats[r.catId].name : r.catId === 'nao-sei' ? 'não sabe a categoria' : r.catId)} · nasc. ${fdate(r.birth)}</span>${MOT[r.mot] ? `<br><span class="v m">${MOT[r.mot]}</span>` : ''}
      <label style="margin-top:6px">Atleta no cadastro<select data-preq="${esc(r.id)}"><option value="">Escolher…</option>${M.map(x => `<option value="${esc(x.a.id)}"${x.a.id === sel ? ' selected' : ''}>${esc(x.a.name)}${x.a.birth ? ' · ' + fdate(x.a.birth) : ''}</option>`).join('')}</select></label>
      ${A ? (bOk ? '<span class="v g">nascimento confere</span>' : `<span class="v m">nascimento diferente: cadastro ${A.birth ? fdate(A.birth) : 'vazio'}</span>`) : '<span class="v r">sem correspondência automática</span>'}${preqSinais(r, A).map(x => `<p class="note" style="display:block;margin:8px 0 0">${esc(x)}</p>`).join('')}</div>
      <div class="actions">${preqZap(r)}<button class="sm pri" data-act="preqOk" data-id="${esc(r.id)}"${sel ? '' : ' disabled'}>Aprovar</button>${A && !bOk ? `<button class="sm" data-act="preqOkB" data-id="${esc(r.id)}">Aprovar e corrigir nascimento</button>` : ''}<button class="sm danger" data-act="preqNo" data-id="${esc(r.id)}">Recusar</button></div></div>`; }).join('')}
   ${E.length ? `<p class="muted" style="margin-top:10px">${E.length} pessoa(s) ainda não confirmaram o e-mail: ${E.map(r => `${esc(r.pname)} (${esc(r.email)})`).join(', ')}.</p>` : ''}</section>`;
}
async function approveReq(id, fixBirth) {
  const r = S.preq[id], athId = (S.preqSel && S.preqSel[id]) || ($(`[data-preq="${CSS.escape(id)}"]`) || {}).value, a = S.ath[athId];
  if (!r || !a) return toast('Escolha o atleta do cadastro.');
  const b = writeBatch(db), u = S.users[id];
  if (u) b.update(doc(db, 'users', id), { role: u.role === 'inativo' ? 'pai' : u.role, athletes: [...new Set([...(u.athletes || []), a.id])], cats: [...new Set([...(u.cats || []), a.catId])] });
  else b.set(doc(db, 'users', id), { name: r.pname, email: r.email, role: r.rel === 'O próprio atleta' ? 'atleta' : 'pai', cats: [a.catId], athletes: [a.id], consent: r.at || Date.now(), createdAt: Date.now(), via: 'pedido', rel: r.rel || '', phone: r.phone || '' });
  if (fixBirth) b.update(doc(db, 'athletes', a.id), { birth: r.birth });
  b.delete(doc(db, 'preq', id));
  try { await b.commit(); } catch (e) { // regras antigas só criam 'pai': cria e troca o papel em seguida
    if (u || r.rel !== 'O próprio atleta' || e.code !== 'permission-denied') throw e;
    const c = writeBatch(db); c.set(doc(db, 'users', id), { name: r.pname, email: r.email, role: 'pai', cats: [a.catId], athletes: [a.id], consent: r.at || Date.now(), createdAt: Date.now(), via: 'pedido', rel: r.rel, phone: r.phone || '' }); if (fixBirth) c.update(doc(db, 'athletes', a.id), { birth: r.birth }); await c.commit();
    await updateDoc(doc(db, 'users', id), { role: 'atleta' }); await deleteDoc(doc(db, 'preq', id)); }
  if (S.preqSel) delete S.preqSel[id];
  if (fixBirth) S.ath[a.id] = { ...a, birth: r.birth };
  await syncChaves().catch(e => console.error(e)); if (!u) await ligaChave(id, S.ath[a.id], r).catch(e => console.error(e));
  if (S.config.portal) await syncPortal([a.id]);
  toast(`Liberado: ${r.pname} → ${a.name}`);
}

/* moderador: valores que parecem erro de digitação ou cadastro incompleto */
function dataIssues() {
  const out = [], all = Object.values(S.ath).filter(a => a.active !== false && a.catId !== PCAT), nb = {}; all.forEach(a => { if (a.birth) (nb[a.birth] = nb[a.birth] || []).push(a); });
  all.sort(byName).forEach(a => {
    athEvals(a.id).forEach(e => ALL.forEach(t => { const v = e.v[t.k]; if (v != null && !plausible(t.k, v)) out.push({ a, s: 2, m: `${t.l}: ${fmt(v, t.d)} ${t.u} em ${fdate(e.date)}. A família não vê este valor.` }); }));
    const y = a.birth ? ageAt(a.birth, today()) : null; if (y != null && (y < 8 || y > 20)) out.push({ a, s: 2, m: `Nascimento ${fdate(a.birth)} (${Math.floor(y)} anos).` });
    else if (a.birth && nb[a.birth].length > 2) out.push({ a, s: 1, m: `Nascimento ${fdate(a.birth)} repetido em ${nb[a.birth].length} atletas.` });
    else if (!a.birth && athEvals(a.id).length) out.push({ a, s: 1, m: 'Sem data de nascimento: a família não vê a comparação por idade.' });
  });
  return out.sort((x, y) => y.s - x.s);
}
function issuesCard() {
  const L = dataIssues(), Q = Object.values(S.ath).filter(a => a.active !== false && a.catId !== PCAT).filter(a => { const q = athEvals(a.id).filter(e => plausible('quad', e.v.quad)), n = q[q.length - 1], p = q[q.length - 2]; return n && p && salto({ k: 'quad', val: n.v.quad, prev: p.v.quad }); }).sort(byName); if (!L.length && !Q.length) return '';
  return `<details class="card" id="issues"${L.some(x => x.s === 2) ? ' open' : ''}><summary><b>Conferir antes de entregar</b> <span class="v m">${L.length + (Q.length ? 1 : 0)}</span></summary><p class="muted">Valores impossíveis ficam escondidos dos pais e fora da média da turma até você corrigir.</p>${Q.length ? `<div class="row"><div><b>Agilidade: tempo caiu 0,6 s ou mais em ${Q.length} atletas</b><br><span>Mudou o piso, o cronômetro ou o avaliador entre as avaliações? Até você confirmar, a família vê o tempo atual, mas a mudança aparece "em conferência". ${Q.map(a => esc(a.name)).join(', ')}.</span></div></div>` : ''}${L.map(x => `<div class="row"><div style="flex:1;min-width:200px"><b>${esc(x.a.name)}</b> <span>${esc(S.cats[x.a.catId] ? S.cats[x.a.catId].name : '')}</span><br><span>${esc(x.m)}</span></div><button class="sm" data-act="goAth" data-id="${esc(x.a.id)}">Abrir</button></div>`).join('')}</details>`;
}

/* moderador: importar assiduidade e dados do técnico */
function xtraCard() {
  const X = S.xtra;
  return `<section class="card"><h2>Assiduidade e dados do técnico</h2><p class="muted">Arquivo .json gerado pelo Claude (relatório de assiduidade, avaliação da comissão). Os nomes são ligados ao cadastro automaticamente; confira antes de salvar.</p>
   <div class="actions" style="margin-top:8px"><label class="btn">Escolher arquivo<input type="file" id="xtraF" accept=".json,application/json" hidden></label><button class="sm" data-act="xtraPaste">Colar conteúdo</button></div>
   ${S.xtraPaste ? '<textarea id="xtraT" rows="4" placeholder="Cole aqui o conteúdo do arquivo" style="margin-top:8px"></textarea><div class="actions" style="margin-top:6px"><button class="sm pri" data-act="xtraLoad">Ler</button></div>' : ''}
   ${X ? `<h3>${X.rows.length} atletas no arquivo · ${X.rows.filter(r => r.athId).length} ligados</h3><div class="tw"><table class="tb"><thead><tr><th>No arquivo</th><th>No cadastro</th><th>Dados</th></tr></thead><tbody>${X.rows.map((r, i) => `<tr><td>${esc(r.name)}<br><small class="muted">${esc(r.cat || '')}</small></td><td><select data-xrow="${i}"><option value="">— não importar —</option>${r.cands.map(c => `<option value="${esc(c.a.id)}"${c.a.id === r.athId ? ' selected' : ''}>${esc(c.a.name)}</option>`).join('')}</select>${r.athId && r.score < 0.6 ? '<br><span class="v m">confira</span>' : ''}${r.dup ? '<br><span class="v r">repetido</span>' : ''}</td><td>${r.assid ? fmt(r.assid.pct, 1) + '%' : ''}${r.coach ? (r.assid ? ' · ' : '') + 'técnico' : ''}</td></tr>`).join('')}</tbody></table></div>
    <div class="actions" style="margin-top:10px"><button class="pri" data-act="xtraSave">Salvar ${X.rows.filter(r => r.athId).length} atletas</button><button data-act="xtraCancel">Cancelar</button></div>` : ''}</section>`;
}
function xtraLoad(d) {
  if (!d || d.kind !== 'safor-extra' || !Array.isArray(d.rows)) throw { code: 'arquivo inválido' };
  const rows = d.rows.map(r => { const C = matchAth([r.name, ...(r.aliases || [])], poolFor(r.cat), r.birth || null).slice(0, 12), b = C[0]; return { ...r, cands: C, athId: b && b.s >= 0.45 ? b.a.id : '', score: b ? b.s : 0 }; });
  S.xtra = { d, rows }; xtraDup();
}
function xtraDup() { const c = {}; S.xtra.rows.forEach(r => { if (r.athId) c[r.athId] = (c[r.athId] || 0) + 1; }); S.xtra.rows.forEach(r => r.dup = r.athId && c[r.athId] > 1); }
async function xtraSave() {
  const X = S.xtra, M = X.d.assid || {}, rows = X.rows.filter(r => r.athId); if (X.rows.some(r => r.dup)) return toast('Há atleta repetido. Corrija antes de salvar.');
  const b = writeBatch(db);
  rows.forEach(r => { const u = {}; if (r.assid) { const ca = M.cats && M.cats[r.cat]; u.assid = { ...r.assid, period: M.period || '', source: M.source || '', goal: M.goal || 80, catAvg: ca ? ca.avg : null, at: Date.now() }; } if (r.coach) u.coach = { ...r.coach, por: (X.d.coach && X.d.coach.por) || r.coach.por || '', at: Date.now() }; if (Object.keys(u).length) { b.update(doc(db, 'athletes', r.athId), u); r.upd = u; } });
  await b.commit(); rows.forEach(r => { if (r.upd && S.ath[r.athId]) Object.assign(S.ath[r.athId], r.upd); });
  S.xtra = null; S.xtraPaste = false; toast(`${rows.length} atletas atualizados.`);
  if (S.config.portal) await syncPortal(rows.map(r => r.athId));
}

function notesHTML() { const n = Object.values(S.portalNotes || {}).sort((a, b) => (b.at || 0) - (a.at || 0)); return n.length ? n.map(x => `<div class="notice"><b>${fdate(x.date)}</b><p>${esc(x.text)}</p></div>`).join('') : '<p class="muted">Nenhum aviso.</p>'; }

/* ================= administração ================= */
const CODE = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
function rAdmin() {
  const cats = Object.values(S.cats).sort((a, b) => (a.order || 0) - (b.order || 0)), users = Object.values(S.users).sort(byName), inv = Object.values(S.invites).filter(i => !i.used).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const athAll = Object.values(S.ath).filter(a => a.active !== false).sort(byName);
  const ir = S.invRole || 'prof', link = location.origin + location.pathname;
  const ln = [...view.querySelectorAll('.preq')].find(x => x.getBoundingClientRect().bottom > 0), lid = ln && scrollY > 200 && (ln.querySelector('[data-id]') || { dataset: {} }).dataset.id, ly = ln && ln.getBoundingClientRect().top;
  if (lid) requestAnimationFrame(() => { const x = view.querySelector(`.preq [data-id="${CSS.escape(lid)}"]`); if (x) scrollBy(0, x.closest('.preq').getBoundingClientRect().top - ly); });
  view.innerHTML = `${preqList().length ? preqCard() + acessoCard() : acessoCard() + preqCard()}${issuesCard()}${xtraCard()}<section class="card"><h2>Categorias</h2>
   ${cats.map((c, i) => `<div class="row"><div style="flex:1;min-width:180px"><input data-catname="${esc(c.id)}" value="${esc(c.name)}" aria-label="Nome da categoria"></div><div class="actions"><button class="sm" data-act="catUp" data-id="${esc(c.id)}"${i ? '' : ' disabled'}>Subir</button><button class="sm" data-act="catAct" data-id="${esc(c.id)}">${c.active === false ? 'Reativar' : 'Arquivar'}</button><span class="muted">${Object.values(S.ath).filter(a => a.catId === c.id && a.active !== false).length} atl.</span></div></div>`).join('') || '<p class="muted">Nenhuma categoria. Crie abaixo ou importe a planilha.</p>'}
   <form id="fCat" class="actions" style="margin-top:10px"><input name="name" placeholder="Nova categoria (ex.: SUB 12)" required style="flex:1;min-width:180px"><button class="pri">Criar categoria</button></form>
   <p class="hint">Mudou o nome? Ele salva ao sair do campo.</p></section>
  <section class="card"><h2>Painel de atletas e pais</h2><p>${S.config.portal ? '<span class="v g">Ligado</span> Famílias e atletas veem presença, testes (contra a idade e a turma), altura, recados e avisos, e enviam check-in, dor e ficha de saúde. Peso, IMC e maturação ficam só para a comissão.' : '<span class="v m">Desligado</span> Pronto para usar. Enquanto estiver desligado, atletas e pais veem só uma mensagem de "em breve".'}</p>
   <div class="actions" style="margin-top:10px"><button class="${S.config.portal ? '' : 'pri'}" data-act="portalToggle">${S.config.portal ? 'Desligar' : 'Ligar painel'}</button>${S.config.portal ? `<button data-act="portalSync">Atualizar painéis agora (${athAll.length})</button>` : ''}</div></section>
  <section class="card"><h2>Convites de acesso</h2>
   <form id="fInv" class="grid"><label>Papel<select name="role" id="invRole">${['prof', 'atleta', 'pai'].map(r => `<option value="${r}"${r === ir ? ' selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label><label>Para quem (nome)<input name="label" required></label>
   ${ir === 'prof' ? `<div class="full"><span class="muted">Categorias liberadas</span><div class="pills">${cats.filter(c => c.active !== false).map(c => `<label><input type="checkbox" name="cats" value="${esc(c.id)}">${esc(c.name)}</label>`).join('')}</div></div>`
      : `<label class="full">Atleta vinculado<select name="ath" required><option value="">Escolher…</option>${athAll.map(a => `<option value="${esc(a.id)}">${esc(a.name)} · ${esc(S.cats[a.catId] ? S.cats[a.catId].name : 'Personal')}</option>`).join('')}</select></label>`}
   <div class="full actions"><button class="pri">Gerar convite</button></div></form>
   ${inv.length ? `<h3>Convites pendentes</h3>${inv.map(i => `<div class="row"><div><span class="code">${esc(i.id)}</span> <b>${esc(i.label)}</b><br><span>${ROLE[i.role]} · ${esc((i.role === 'prof' ? (i.cats || []).map(c => S.cats[c] && S.cats[c].name) : (i.athletes || []).map(a => S.ath[a] && S.ath[a].name)).filter(Boolean).join(', '))}</span></div><div class="actions"><button class="sm" data-act="copyInv" data-id="${esc(i.id)}">Copiar mensagem</button><button class="sm danger" data-act="delInv" data-id="${esc(i.id)}">Excluir</button></div></div>`).join('')}` : ''}
   <p class="hint">Link do app: ${esc(link)}</p></section>
  <section class="card"><h2>Usuários</h2>${users.map(u => `<div class="row"><div><b>${esc(u.name)}</b> <span class="v ${u.role === 'inativo' ? 'r' : 'n'}">${ROLE[u.role] || u.role}</span><br><span>${esc(u.email)}${u.role === 'prof' ? ' · ' + esc((u.cats || []).map(c => S.cats[c] && S.cats[c].name).filter(Boolean).join(', ')) : ''}${u.role === 'atleta' || u.role === 'pai' ? ' · ' + esc((u.athletes || []).map(a => S.ath[a] && S.ath[a].name).filter(Boolean).join(', ')) : ''}</span>
     ${u.role === 'prof' ? `<div class="pills" style="margin-top:6px">${cats.filter(c => c.active !== false).map(c => `<label><input type="checkbox" data-ucat="${esc(u.id)}" value="${esc(c.id)}"${(u.cats || []).includes(c.id) ? ' checked' : ''}>${esc(c.name)}</label>`).join('')}</div>` : ''}</div>
     ${u.id !== S.user.uid ? `<button class="sm${u.role === 'inativo' ? '' : ' danger'}" data-act="toggleUser" data-id="${esc(u.id)}">${u.role === 'inativo' ? 'Reativar' : 'Desativar'}</button>${u.role === 'inativo' ? `<button class="sm danger" data-act="delUser" data-id="${esc(u.id)}">Excluir dados</button>` : ''}` : ''}</div>`).join('')}</section>
  <section class="card"><h2>Importar planilha da Safor</h2><p class="muted">Arquivo MP_Performance_Safor_import.json. Atletas já existentes são atualizados, sem duplicar.</p>
   <label class="btn" style="margin-top:8px">Escolher arquivo<input type="file" id="impF" accept=".json,application/json" hidden></label>${S.imp ? impBox() : ''}</section>
  <section class="card"><h2>Backup</h2><div class="actions"><button data-act="backup">Baixar backup completo (JSON)</button></div><p class="hint">Faça um backup por mês e guarde no Drive.</p></section>`;
}
function impBox() {
  const d = S.imp, cats = [...new Set(d.evals.map(e => e.catId))], avs = [...new Set(d.evals.map(e => e.av))].sort();
  return `<div style="margin-top:12px"><p><b>${d.categories.length}</b> categorias · <b>${d.athletes.length}</b> atletas · <b>${d.evals.length}</b> avaliações · <b>${d.sessions.length}</b> sessões de PSE</p>
   <div class="tbl"><table><thead><tr><th>Categoria</th>${avs.map(n => `<th>Data da AV${n}</th>`).join('')}</tr></thead><tbody>${cats.map(c => `<tr><td>${esc((d.categories.find(x => x.id === c) || {}).name || c)}</td>${avs.map(n => d.evals.some(e => e.catId === c && e.av === n) ? `<td><input type="date" data-av="${n}" data-cat="${esc(c)}" value="${esc((d.avDatesSuggested || {})[n] || '')}" required style="width:160px"></td>` : '<td>–</td>').join('')}</tr>`).join('')}</tbody></table></div>
   <label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin-top:8px"><input type="checkbox" id="impS" checked style="width:auto;min-height:0">Importar também as sessões de PSE</label>
   <div class="actions" style="margin-top:10px"><button class="pri" data-act="doImp">Importar agora</button><span class="muted" id="impP"></span></div></div>`;
}
async function doImport() {
  const d = S.imp, dates = {}; let miss = false; document.querySelectorAll('[data-av]').forEach(i => { if (!i.value) miss = true; dates[i.dataset.cat + '|' + i.dataset.av] = i.value; });
  if (miss) return toast('Preencha a data de cada AV.');
  const ops = [];
  d.categories.forEach(c => ops.push(['cats', c.id, { name: c.name, order: c.order, active: c.active !== false }]));
  d.athletes.forEach(a => { const o = { ...a }; delete o.id; if (o.active == null) o.active = true; ops.push(['athletes', a.id, o, true]); });
  d.evals.forEach(e => { const dd = dates[e.catId + '|' + e.av]; ops.push(['evals', `${e.athleteId}_${dd}`, { athleteId: e.athleteId, catId: e.catId, date: dd, v: e.v, updatedAt: Date.now() }]); });
  if ($('#impS').checked) d.sessions.forEach(s => ops.push(['sessions', sesKey(s.catId, s.date, s.type || 'Treino'), { catId: s.catId, date: s.date, type: s.type || 'Treino', min: s.min, obs: '', rows: s.rows, updatedAt: Date.now() }]));
  const p = $('#impP');
  for (let i = 0; i < ops.length; i += 400) {
    const b = writeBatch(db); ops.slice(i, i + 400).forEach(([c, id, data, merge]) => b.set(doc(db, c, id), data, merge ? { merge: true } : undefined));
    await b.commit(); p.textContent = `${Math.min(i + 400, ops.length)} de ${ops.length} registros…`;
  }
  S.imp = null; syncChavesQ(); setTimeout(() => syncQuiet(Object.keys(S.ath)), 2500); toast('Importação concluída.'); render();
}

/* ================= eventos ================= */
function arm(b, fn) { if (b.dataset.arm) return fn(); b.dataset.arm = '1'; const o = b.textContent; b.textContent = 'Confirmar'; b.classList.add('armed'); setTimeout(() => { if (b.isConnected) { delete b.dataset.arm; b.textContent = o; b.classList.remove('armed'); } }, 3500); }
const leave = () => { if (!S.dirty) return true; toast('Há alterações não salvas. Salve antes de trocar.'); return false; };
function setPE(k, v) { if (!S.pe) return; S.pe.v[k] = v; const i = $('#p_' + k); if (i) i.value = v == null ? '' : String(v).replace('.', ','); }
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, id = b.dataset.id;
  try {
    if (act === 'logout') { stopSubs(); reqStop(); S.portalNotes = null; S.pnames = null; S.fam = null; S.ftab = 'inicio'; const fam = !S.me || !['mod', 'prof'].includes(S.me.role); ['mp-pais', 'mp-pname', 'mp-pref', 'mp-req'].forEach(ss.del); try { localStorage.removeItem('mp-g'); } catch (e) { } await signOut(auth); if (fam) { try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e) { } } location.reload(); }
    else if (act === 'auth') authView(b.dataset.m);
    else if (act === 'reset') { const e = ((document.querySelector('#fLogin [name=email]') || {}).value || '').trim().toLowerCase(); if (!e) return toast('Digite seu e-mail no campo E-mail e toque de novo em "Esqueci a senha".'); await sendPasswordResetEmail(auth, e); note(`Se ${e} tiver conta, o link chega em até 5 minutos. Remetente: MP Performance (noreply@mp-performance-5adce.firebaseapp.com). Confira também Spam e Promoções.`); }
    else if (act === 'tab') { if (!leave()) return; S.tab = b.dataset.t; ls.set('mp-tab', S.tab); S.detail = null; render(); scrollTo(0, 0); }
    else if (act === 'det') { S.detail = id || null; S.evEdit = null; render(); if (id) { const d = $('#det'); d && d.scrollIntoView({ behavior: 'smooth' }); loadHealth(id); } }
    else if (act === 'evEdit') { S.evEdit = id || null; render(); const d = $('#det'); d && d.scrollIntoView(); }
    else if (act === 'evDel') arm(b, async () => { const c = S.evals[id] && S.evals[id].catId; await deleteDoc(doc(db, 'evals', id)); resync(c); S.evEdit = null; if (S.pe && S.pe.evId === id) S.pe = null; toast('Avaliação excluída.'); });
    else if (act === 'pres') { const r = S.dr.rows[id] = S.dr.rows[id] || {}; r.p = r.p === b.dataset.v ? null : b.dataset.v; if (r.p && r.p !== 'P') { r.pse = null; r.min = null; } S.dirty = true; rChamada(); }
    else if (act === 'allP') { catAth(S.cat).forEach(a => { const r = S.dr.rows[a.id] = S.dr.rows[a.id] || {}; if (!r.p) r.p = 'P'; }); S.dirty = true; rChamada(); }
    else if (act === 'saveSes') await saveSes();
    else if (act === 'delSes') arm(b, async () => { await deleteDoc(doc(db, 'sessions', S.dr.key)); S.dr = null; S.dirty = false; toast('Sessão excluída.'); render(); });
    else if (act === 'openSes') { if (!leave()) return; S.dr = { cat: S.cat, date: b.dataset.date, type: b.dataset.type }; rChamada(); scrollTo(0, 0); }
    else if (act === 'saveTests') await saveTests();
    else if (act === 'dateEdit') { S.dateEdit = b.dataset.d || null; rTestes(); }
    else if (act === 'dateOpen') { if (!leave()) return; S.tdr.date = b.dataset.d; S.tdr.rows = null; rTestes(); scrollTo(0, 0); }
    else if (act === 'editAth') { S.editAth = id; render(); scrollTo(0, 0); }
    else if (act === 'cancelAth') { S.editAth = null; render(); }
    else if (act === 'archAth') { await updateDoc(doc(db, 'athletes', id), { active: false }); S.editAth = null; syncChavesQ(); toast('Atleta arquivado.'); }
    else if (act === 'unarch') { await updateDoc(doc(db, 'athletes', id), { active: true }); syncChavesQ(); toast('Atleta reativado.'); }
    else if (act === 'delAth') { const x = S.ath[id]; if (!confirm(`Excluir ${x ? x.name : 'o atleta'} apaga o cadastro, as avaliações, a PSE, a ficha de saúde e o acesso da família. Não dá para desfazer.\n\nSe ele só saiu do clube, use "Arquivar".`)) return; const w = writeBatch(db); ['athletes', 'portal', 'health'].forEach(c => w.delete(doc(db, c, id)));
      (await docsDe('wellness', id)).forEach(x => w.delete(x.ref));
      [['evals', S.evals], ['injuries', S.inj], ['psessions', S.ps], ['rehab', S.rehab]].forEach(([c, m]) => Object.values(m).filter(x => x.athleteId === id).forEach(x => w.delete(doc(db, c, x.id))));
      Object.values(S.ses).filter(x => x.rows && x.rows[id]).forEach(x => w.update(doc(db, 'sessions', x.id), { ['rows.' + id]: deleteField() }));
      Object.values(S.users).filter(u => (u.athletes || []).includes(id)).forEach(u => w.update(doc(db, 'users', u.id), { athletes: u.athletes.filter(x => x !== id) }));
      await w.commit(); S.editAth = null; syncChavesQ(); toast('Atleta e todos os dados dele excluídos.'); }
    else if (act === 'merge') { const drop = $('#mergeSel').value; if (!drop) return toast('Escolha o cadastro duplicado.'); arm(b, async () => { await mergeAth(id, drop); }); }
    else if (act === 'xlsx') await exportXlsx(S.cat);
    else if (act === 'ptab') { S.ptab = b.dataset.t; S.detail = null; render(); scrollTo(0, 0); }
    else if (act === 'wk') { const ws = [...new Set(catSes(S.cat).map(x => mondayOf(x.date)))].sort(), i = ws.indexOf(S.wk), j = i + (+b.dataset.n); if (ws[j]) { S.wk = ws[j]; render(); } }
    else if (act === 'bol') { S.bol = id; S.ptab = 'boletim'; if (S.tab !== 'inicio') { S.tab = 'inicio'; } render(); scrollTo(0, 0); }
    else if (act === 'bolPrint') { window.print(); }
    else if (act === 'ftab') { S.ftab = b.dataset.t; S.fam.redo = false; S.fam.I = S.fam.I === 'grave' ? 'grave' : null; drawFam(true); }
    else if (act === 'fkid') { S.pv = id; S.ftab = 'inicio'; await portalView(); scrollTo(0, 0); }
    else if (act === 'freload') await portalView();
    else if (act === 'fstory') famStory();
    else if (act === 'fpdf') famSheet();
    else if (act === 'fcarta') await famCarta();
    else if (act === 'fwredo') { S.fam.redo = true; drawFam(); }
    else if (act === 'goAth') { const a = S.ath[id]; if (a) { S.cat = a.catId; S.tab = 'atletas'; S.detail = id; S.evEdit = null; render(); const d = $('#det'); d && d.scrollIntoView(); } }
    else if (act === 'bolCopy') { const t = bolSummary(S.ath[S.bol]); try { await navigator.clipboard.writeText(t); toast('Resumo copiado. Cole no WhatsApp.'); } catch (e) { prompt('Copie o resumo:', t); } }
    else if (act === 'delNotice') arm(b, async () => { await deleteDoc(doc(db, 'notices', id)); });
    else if (act === 'injOk') { await updateDoc(doc(db, 'injuries', id), { status: 'resolvida' }); toast('Marcada como resolvida.'); }
    else if (act === 'catUp') { const cs = Object.values(S.cats).sort((a, c) => (a.order || 0) - (c.order || 0)), i = cs.findIndex(c => c.id === id); if (i > 0) { const bb = writeBatch(db); cs.forEach((c, j) => bb.update(doc(db, 'cats', c.id), { order: j === i ? i : j === i - 1 ? i + 1 : j + 1 })); await bb.commit(); } }
    else if (act === 'catAct') { const c = S.cats[id]; await updateDoc(doc(db, 'cats', id), { active: c.active === false }); }
    else if (act === 'copyInv') { const i = S.invites[id], txt = `Olá, ${i.label}! Seu acesso ao MP Performance está liberado.\n\n1. Abra: ${location.origin + location.pathname}\n2. Toque em "Tenho um código de convite"\n3. Código: ${i.id}\n\nPara instalar como aplicativo:\n• iPhone: abra o link no Safari › Compartilhar (quadrado com seta) › Adicionar à Tela de Início\n• Android: abra o link no Chrome › menu ⋮ › Instalar app (ou Adicionar à tela inicial)\n\nMarcio Patyk · MP Performance`;
      try { await navigator.clipboard.writeText(txt); toast('Mensagem copiada. Cole no WhatsApp.'); } catch (e) { prompt('Copie a mensagem:', txt); } }
    else if (act === 'delInv') arm(b, async () => { await deleteDoc(doc(db, 'invites', id)); });
    else if (act === 'toggleUser') { const u = S.users[id], off = u.role !== 'inativo'; if (off && !b.dataset.arm) return arm(b, () => {}); const w = writeBatch(db); w.update(doc(db, 'users', id), { role: off ? 'inativo' : (u.prevRole || 'pai'), prevRole: off ? u.role : null }); if (u.k && S.chv[u.k]) w.update(doc(db, 'chaves', u.k), off ? { ['u.' + id]: deleteField(), b: true } : { ['u.' + id]: acNome(u), b: false }); await w.commit();
      if (off && u.via === 'auto' && !u.ok) for (const x of u.athletes || []) { const h = await getDoc(doc(db, 'health', x)); if (h.exists() && h.data().by === id) await deleteDoc(doc(db, 'health', x)); } }
    else if (act === 'portalToggle') { const on = !S.config.portal; await setDoc(doc(db, 'meta', 'config'), { portal: on }, { merge: true }); S.config.portal = on; if (on) { await syncPortal(Object.keys(S.ath)); toast('Painel ligado e atualizado.'); } else toast('Painel desligado.'); }
    else if (act === 'portalSync') { await syncPortal(Object.keys(S.ath)); await syncChaves(); toast('Painéis atualizados.'); }
    else if (act === 'doImp') await doImport();
    else if (act === 'preqOkB' && !b.dataset.arm && (S.ath[($(`[data-preq="${CSS.escape(id)}"]`) || {}).value] || {}).birth) arm(b, () => {});
    else if (act === 'preqOk' || act === 'preqOkB') await approveReq(id, act === 'preqOkB');
    else if (act === 'preqNo') arm(b, async () => { await updateDoc(doc(db, 'preq', id), { status: 'recusado', msg: 'confira o nome, a categoria e a data de nascimento' }); toast('Pedido recusado.'); });
    else if (act === 'copyGroup') { if (!S.config.portal) return toast('Antes ligue "Painel de atletas e pais", mais abaixo. Desligado, a família só vê "em breve".'); const on = S.config.auto && S.g, L = famLink() + (on ? '?g=' + S.g : ''), txt = `Olá, famílias da Safor! 👋\n\nOs resultados das avaliações físicas e da presença de cada atleta já estão no ar.\n\n1. Abra: ${L}\n2. Toque em "Continuar com o Google"\n3. Preencha seu WhatsApp, o nome do atleta (sem apelido) e a data de nascimento, e marque a autorização\n\nNão usa Google? Crie com e-mail e senha e toque no link que chega no seu e-mail. Olhe também o Spam.\n\n${on ? 'O painel abre na hora.' : 'Eu confiro e libero; o painel abre sozinho na mesma tela.'} Cada família vê só o próprio filho. O atleta também pode ter o acesso dele: é só escolher "O próprio atleta".\n\nDois filhos no clube? Entre com um e toque em "Adicionar outro filho", no fim da tela. Esse segundo eu confiro e libero.\n${on ? '\nEste link é só para este grupo, por favor não repassem.\n' : ''}\nPara deixar na tela do celular:\n• iPhone: Safari › Compartilhar › Adicionar à Tela de Início\n• Android: Chrome › ⋮ › Instalar app\n\nDúvidas, me chamem. Marcio – preparação física`;
      try { await navigator.clipboard.writeText(txt); toast('Mensagem copiada. Cole no grupo.'); } catch (e) { prompt('Copie a mensagem:', txt); } }
    else if (act === 'google') { b.disabled = true; try { await doGoogle(); } finally { b.disabled = false; } }
    else if (act === 'emOk') { if (!await emailOk()) toast('Ainda não confirmado. Abra o e-mail e toque no link.'); }
    else if (act === 'emSend') { const w = 60 - Math.round((Date.now() - (S.emAt || 0)) / 1000); if (w > 0) return toast(`Espere ${w} s para enviar de novo.`); await mandaEmail(auth.currentUser); S.emAt = Date.now(); toast('E-mail enviado. Olhe também o Spam.'); }
    else if (act === 'emTroca') { const u = auth.currentUser; reqStop(); try { const s = await getDoc(doc(db, 'preq', u.uid)); if (s.exists()) ss.set('mp-req', JSON.stringify(s.data())); await deleteDoc(doc(db, 'preq', u.uid)); await u.delete(); } catch (e) { await signOut(auth); } }
    else if (act === 'delUser') arm(b, async () => { const u = S.users[id], w = writeBatch(db); w.delete(doc(db, 'users', id)); w.delete(doc(db, 'preq', id)); if (u.k && S.chv[u.k]) w.update(doc(db, 'chaves', u.k), { ['u.' + id]: deleteField() }); await w.commit(); toast('Dados da pessoa excluídos. O login se apaga em Firebase › Authentication.'); })
    else if (act === 'acOk') await updateDoc(doc(db, 'users', id), { ok: true });
    else if (act === 'acOkAll') { const L = acessosNovos().filter(u => !acSinais(u).length); for (let i = 0; i < L.length; i += 400) { const w = writeBatch(db); L.slice(i, i + 400).forEach(u => w.update(doc(db, 'users', u.id), { ok: true })); await w.commit(); } toast(`${L.length} acesso(s) conferido(s).`); }
    else if (act === 'autoOn') { const on = !S.config.auto; if (!on && !b.dataset.arm) return arm(b, () => {}); if (on) { if (!S.g) { S.g = novoCodigo(); await setDoc(doc(db, 'meta', 'acesso'), { g: S.g, at: Date.now() }); } await syncChaves(); } await setDoc(doc(db, 'meta', 'config'), { auto: on }, { merge: true }); toast(on ? 'Acesso automático ligado.' : 'Acesso automático desligado: os pedidos voltam para você aprovar.'); }
    else if (act === 'autoNovo') arm(b, async () => { S.g = novoCodigo(); await setDoc(doc(db, 'meta', 'acesso'), { g: S.g, at: Date.now() }); await syncChaves(); toast('Link novo gerado. O anterior não libera mais ninguém; quem já entrou continua.'); })
    else if (act === 'copyFalta') { const t = semAcesso().map(([c, L]) => `${c}: ${L.map(a => a.name).join(', ')}`).join('\n\n'); await navigator.clipboard.writeText(t); toast('Lista copiada.'); }
    else if (act === 'reqEdit') { S.reqEdit = true; await reqView(S.reqExtra); S.reqEdit = false; }
    else if (act === 'denovo') location.reload();
    else if (act === 'reqBack') { reqStop(); S.reqExtra = false; await loadMe(); }
    else if (act === 'addKid') { S.reqExtra = true; await reqView(true); }
    else if (act === 'xtraPaste') { S.xtraPaste = !S.xtraPaste; rAdmin(); }
    else if (act === 'xtraLoad') { xtraLoad(JSON.parse($('#xtraT').value)); S.xtraPaste = false; rAdmin(); }
    else if (act === 'xtraCancel') { S.xtra = null; rAdmin(); }
    else if (act === 'xtraSave') await xtraSave();
    else if (act === 'backup') { const extra = Object.fromEntries(await Promise.all(['health', 'injuries', 'wellness', 'notices'].map(async c => [c, (await getDocs(collection(db, c)).catch(() => ({ docs: [] }))).docs.map(x => ({ id: x.id, ...x.data() }))]))); download(`MP_Performance_backup_${today()}.json`, JSON.stringify({ app: 'mp-performance', at: new Date().toISOString(), cats: Object.values(S.cats), athletes: Object.values(S.ath), evals: Object.values(S.evals), sessions: Object.values(S.ses), psessions: Object.values(S.ps), rehab: Object.values(S.rehab), users: Object.values(S.users).map(u => ({ id: u.id, name: u.name, role: u.role, cats: u.cats, athletes: u.athletes, rel: u.rel, email: u.email, phone: u.phone })), ...extra }), 'application/json'); toast('Backup baixado. Tem dados de saúde: guarde só no seu Drive.'); }
    // personal
    else if (act === 'pNew') { S.pNew = !S.pNew; rPersonal(); }
    else if (act === 'goPAval') { if (!leave()) return; S.tab = 'personal'; ls.set('mp-tab', 'personal'); S.pAth = id; S.pSub = 'avaliar'; S.pe = null; render(); scrollTo(0, 0); }
    else if (act === 'pSel') { if (!leave()) return; S.pAth = id; ls.set('mp-path', id); S.pe = null; S.rhId = null; rPersonal(); }
    else if (act === 'pSub') { if (!leave()) return; S.pSub = b.dataset.s; rPersonal(); }
    else if (act === 'tool') { const t = BYK[b.dataset.k]; t.tool === 'angle' ? openAngle(t.k) : openVideo(t.k); }
    else if (act === 'close') closeMod();
    else if (act === 'step' && M) { const vv = $('#vv'); if (!vv.duration) return; vv.pause(); const o = MODES[$('#vm').value]; vv.currentTime = Math.max(0, Math.min(vv.duration, vv.currentTime + (+b.dataset.n) * o.s)); }
    else if (act === 'mark' && M) { const vv = $('#vv'); if (!vv.duration) return toast('Escolha um vídeo primeiro.'); M[b.dataset.w] = vv.currentTime; b.classList.add('set'); calcV(); }
    else if (act === 'addA' && M && M.cur != null) { M.att.push(Math.round(M.cur * 100) / 100); attList(); toast('Tentativa salva.'); }
    else if (act === 'aClear' && M) { M.pts = []; drawA(); }
    else if (act === 'useA' && M && M.best != null) { const t = BYK[M.k], v = Math.round(M.best * 10 ** t.d) / 10 ** t.d; setPE(t.k, v); S.dirty = true; closeMod(); calcP(); toast(`${t.l}: ${fmt(v, t.d)} ${t.u}`); }
    else if (act === 'peSave') { const a = S.ath[S.pAth], e = S.pe, v = {}; Object.entries(e.v).forEach(([k, x]) => { if (x != null) v[k] = x; });
      if (!Object.keys(v).length) return toast('Preencha pelo menos um teste.');
      const nid = `${a.id}_${e.date}`, bb = writeBatch(db); bb.set(doc(db, 'evals', nid), { athleteId: a.id, catId: a.catId, date: e.date, v, obs: e.obs || '', updatedBy: S.user.uid, updatedAt: Date.now() }); if (e.evId && e.evId !== nid) bb.delete(doc(db, 'evals', e.evId));
      await bb.commit(); S.pe = null; S.dirty = false; toast('Avaliação salva.'); syncQuiet([a.id]); rPersonal(); scrollTo(0, 0); }
    else if (act === 'peClear') { S.pe = null; S.dirty = false; rPersonal(); }
    else if (act === 'peEdit') { const x = S.evals[id]; if (x) { S.pe = { athId: x.athleteId, evId: x.id, date: x.date, v: { ...x.v }, obs: x.obs || '' }; rPersonal(); scrollTo(0, 0); } }
    else if (act === 'pReport') { const a = S.ath[S.pAth], p = pickAB(a); if (p) download(`Avaliacao_${slug(a.name)}_${p.B.date}.html`, reportHTML(a, p), 'text/html'); }
    else if (act === 'pSum') { const a = S.ath[S.pAth], p = pickAB(a); if (!p) return; const txt = summaryText(a, p); try { await navigator.clipboard.writeText(txt); toast('Resumo copiado. Cole no WhatsApp.'); } catch (e) { prompt('Copie o resumo:', txt); } }
    else if (act === 'psDel') arm(b, async () => { await deleteDoc(doc(db, 'psessions', id)); });
    else if (act === 'rhSel') { S.rhId = id; rPersonal(); }
    else if (act === 'rhRelease') { await updateDoc(doc(db, 'rehab', id), { status: 'liberado', released: today() }); toast('Atleta liberado para jogo.'); }
    else if (act === 'rhDel') arm(b, async () => { await deleteDoc(doc(db, 'rehab', id)); S.rhId = null; });
  } catch (e) { console.error(e); toast(errMsg(e)); }
});
mod.addEventListener('click', e => { if (e.target === mod) closeMod(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !mod.hidden) closeMod();
  if (e.key === 'Enter' && e.target.matches('td input')) { e.preventDefault(); const td = e.target.closest('td'), tr = td.closest('tr'), i = [...tr.children].indexOf(td), nx = tr.nextElementSibling; const n = nx && nx.children[i] && nx.children[i].querySelector('input'); if (n) { n.focus(); n.select(); } }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.f && S.dr) { const r = S.dr.rows[el.dataset.id] = S.dr.rows[el.dataset.id] || {}; r[el.dataset.f] = el.dataset.f === 'obs' ? el.value : num(el.value);
    if (el.dataset.f === 'pse' && r.pse != null && !r.p) { r.p = 'P'; const row = el.closest('tr'); row && row.querySelector('[data-v=P]').classList.add('on'); }
    S.dirty = true; const c = $('#L_' + CSS.escape(el.dataset.id)); if (c) { const L = r.p === 'P' && r.pse != null ? r.pse * ((S.dr.type === 'Jogo' ? r.min : null) || num(S.dr.min) || 0) : null; c.textContent = L == null ? '–' : fmt(L, 0); } sumCh(); }
  else if (el.dataset.tk && S.tdr) { const r = S.tdr.rows[el.dataset.id] = S.tdr.rows[el.dataset.id] || {}; r[el.dataset.tk] = num(el.value); el.classList.add('dirty'); S.dirty = true;
    if (el.dataset.tk === 'leger' && S.tdr.cols.includes('vo2')) { const a = S.ath[el.dataset.id], vo = legerVO2(r.leger, a && ageAt(a.birth, S.tdr.date)); if (vo != null) { r.vo2 = Math.round(vo * 10) / 10; const o = document.querySelector(`[data-tk=vo2][data-id="${CSS.escape(el.dataset.id)}"]`); if (o) { o.value = String(r.vo2).replace('.', ','); o.classList.add('dirty'); } } } }
  else if (el.dataset.pk && S.pe) { S.pe.v[el.dataset.pk] = num(el.value); S.dirty = true;
    if (el.dataset.pk === 'leger') { const a = S.ath[S.pAth], vo = legerVO2(S.pe.v.leger, a && ageAt(a.birth, S.pe.date)); if (vo != null) setPE('vo2', Math.round(vo * 10) / 10); } calcP(); }
  else if (el.id === 'peO' && S.pe) { S.pe.obs = el.value; S.dirty = true; }
  else if (el.id === 'chM' && S.dr) { S.dr.min = num(el.value); S.dirty = true; }
  else if (el.id === 'chO' && S.dr) { S.dr.obs = el.value; S.dirty = true; }
  else if (el.id === 'cM') { const m = num(el.value); if (m != null && m >= 0) { S.margin = m; clearTimeout(S.mt); S.mt = setTimeout(() => { rPersonal(); const i = $('#cM'); if (i) { i.focus(); i.setSelectionRange(99, 99); } }, 600); } }
});
document.addEventListener('change', async e => {
  const el = e.target;
  try {
    if (el.id === 'bolSel') { S.bol = el.value; render(); }
    else if (el.id === 'avSel') { S.avk = el.value; render(); }
    else if (el.id === 'selCat') { if (!leave()) { el.value = S.cat; return; } S.cat = el.value; ls.set('mp-cat', S.cat); S.detail = null; S.tdr = null; S.dateEdit = null; render(); }
    else if (el.id === 'chD' || el.id === 'chT') { if (!leave()) return render(); S.dr = { cat: S.cat, date: $('#chD').value || today(), type: $('#chT').value }; rChamada(); }
    else if (el.id === 'teD') { if (!leave()) return render(); S.tdr.date = el.value || today(); S.tdr.rows = null; rTestes(); }
    else if (el.id === 'teP' && el.value) { S.tdr.cols = PRESETS[el.value].slice(); ls.set('mp-cols', S.tdr.cols.join(',')); rTestes(); }
    else if (el.dataset.col) { const c = S.tdr.cols; if (el.checked) { if (!c.includes(el.dataset.col)) c.push(el.dataset.col); } else S.tdr.cols = c.filter(k => k !== el.dataset.col); S.tdr.cols.sort((a, b) => ALL.findIndex(t => t.k === a) - ALL.findIndex(t => t.k === b)); ls.set('mp-cols', S.tdr.cols.join(',')); rTestes(); }
    else if (el.dataset.catname) { const v = el.value.trim(); if (v && v !== S.cats[el.dataset.catname].name) { await updateDoc(doc(db, 'cats', el.dataset.catname), { name: v }); toast('Categoria renomeada.'); } }
    else if (el.id === 'invRole') { S.invRole = el.value; rAdmin(); }
    else if (el.dataset.ucat) { const u = S.users[el.dataset.ucat], cats = new Set(u.cats || []); el.checked ? cats.add(el.value) : cats.delete(el.value); await updateDoc(doc(db, 'users', u.id), { cats: [...cats] }); toast('Categorias do professor atualizadas.'); }
    else if (el.id === 'impF' && el.files[0]) { const d = JSON.parse(await el.files[0].text()); if (!d || d.kind !== 'safor-import') throw { code: 'arquivo inválido' }; S.imp = d; rAdmin(); }
    else if (el.id === 'peD' && S.pe) { S.pe.date = el.value || today(); calcP(); }
    else if ((el.id === 'cA' || el.id === 'cB') && S.pAth) { S.cmp[S.pAth] = { ...S.cmp[S.pAth], [el.id === 'cA' ? 'A' : 'B']: el.value }; rPersonal(); }
    else if (el.id === 'reqRel') { const l = $('#reqLgpd'); if (l) l.textContent = LGPD(el.value); const t = $('#reqTel'); if (t) t.textContent = reqTel(el.value); }
    else if (el.dataset.preq) { S.preqSel = S.preqSel || {}; S.preqSel[el.dataset.preq] = el.value; rAdmin(); }
    else if (el.dataset.xrow && S.xtra) { const r = S.xtra.rows[+el.dataset.xrow]; r.athId = el.value; r.score = 1; xtraDup(); rAdmin(); }
    else if (el.id === 'xtraF' && el.files[0]) { xtraLoad(JSON.parse(await el.files[0].text())); rAdmin(); }
    else if (el.dataset.rid) { const r = S.rehab[el.dataset.rid]; if (!r) return; const k = el.dataset.rc || el.dataset.rn || el.dataset.ra || el.dataset.rb, x = { ...((r.checks || {})[k] || {}) };
      if (el.dataset.rc) x.ok = el.checked; else if (el.dataset.rn) x.v = el.value; else if (el.dataset.ra) x.a = el.value; else x.b = el.value;
      x.date = today(); await updateDoc(doc(db, 'rehab', r.id), { ['checks.' + k]: x }); }
  } catch (x) { console.error(x); toast(errMsg(x)); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)); if (f.dataset.on) return; f.dataset.on = '1';
  const bt = f.querySelector('button.pri'), bl = bt && bt.textContent; if (bt) { bt.disabled = true; bt.textContent = 'Aguarde…'; }
  try {
    if (f.id === 'fLogin') await signInWithEmailAndPassword(auth, d.email.trim().toLowerCase(), d.pass);
    else if (f.id === 'fSetup') await doSetup(d);
    else if (f.id === 'fInvite') await doInvite(d);
    else if (f.id === 'fPais') await doPaisSignup(d);
    else if (f.id === 'fReq') await sendReq(d);
    else if (f.id === 'fCat') { const id = d.name.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || uid(); if (S.cats[id]) return toast('Já existe uma categoria com esse nome.'); await setDoc(doc(db, 'cats', id), { name: d.name.trim(), order: Object.keys(S.cats).length + 1, active: true }); toast('Categoria criada.'); }
    else if (f.id === 'fAth') { const o = { name: d.name.trim(), birth: d.birth || null, sex: d.sex, catId: d.catId, pos: d.pos || '', dom: d.dom, obs: d.obs || '', personal: !!d.personal || d.catId === PCAT, active: true };
      const c0 = S.editAth && S.ath[S.editAth] ? S.ath[S.editAth].catId : null; if (S.editAth) await updateDoc(doc(db, 'athletes', S.editAth), o); else await setDoc(doc(db, 'athletes', uid()), o); resync(o.catId); if (c0 && c0 !== o.catId) resync(c0);
      toast(S.editAth ? 'Atleta atualizado.' : 'Atleta cadastrado.'); S.editAth = null; render(); }
    else if (f.id === 'fPNew') { const id = uid(); await setDoc(doc(db, 'athletes', id), { name: d.name.trim(), birth: d.birth || null, sex: d.sex, catId: PCAT, pos: d.pos || '', dom: d.dom, obs: d.obs || '', personal: true, active: true }); S.pAth = id; S.pNew = false; S.pSub = 'avaliar'; toast('Aluno cadastrado.'); }
    else if (f.id === 'fInv') { const role = d.role, cats = role === 'prof' ? [...f.querySelectorAll('[name=cats]:checked')].map(x => x.value) : [], athletes = role === 'prof' ? [] : [d.ath];
      if (role === 'prof' && !cats.length) return toast('Marque pelo menos uma categoria.');
      const catsFor = role === 'prof' ? cats : [S.ath[d.ath].catId];
      let code = CODE(); while (S.invites[code]) code = CODE();
      await setDoc(doc(db, 'invites', code), { role, label: d.label.trim(), cats: catsFor, athletes, used: false, createdAt: Date.now(), createdBy: S.user.uid }); toast('Convite gerado: ' + code); }
    else if (f.id === 'fEvEdit') { const c = S.evals[S.evEdit].catId, n = await moveEvals([S.evals[S.evEdit]], d.date); resync(c); S.evEdit = null; toast(n ? 'Data alterada.' : 'A data é a mesma.'); }
    else if (f.id === 'fDate') { const old = f.dataset.old, list = Object.values(S.evals).filter(x => x.catId === S.cat && x.date === old); const n = await moveEvals(list, d.date); resync(S.cat); S.dateEdit = null; if (S.tdr) S.tdr.rows = null; toast(`${n} avaliações movidas para ${fdate(d.date)}.`); }
    else if (f.id === 'fNotice') { await setDoc(doc(db, 'notices', uid()), { catId: S.cat, text: d.text.trim(), date: today(), at: Date.now(), by: S.me.name || '' }); f.reset(); toast('Aviso publicado.'); }
    else if (f.id === 'fPS') { const a = S.ath[S.pAth], min = num(d.min); if (!min || min <= 0) return toast('Informe a duração em minutos.');
      await setDoc(doc(db, 'psessions', uid()), { athleteId: a.id, catId: a.catId, date: d.date, min, pse: +d.pse, type: d.type, at: Date.now() }); toast(`Sessão registrada: ${fmt(min * d.pse, 0)} u.a.`); syncQuiet([a.id]); }
    else if (f.id === 'fRh') { const a = S.ath[S.pAth], id = uid(); await setDoc(doc(db, 'rehab', id), { athleteId: a.id, catId: a.catId, prot: d.prot, side: d.side, date: d.date, status: 'ativo', checks: {}, at: Date.now() }); S.rhId = id; toast('Acompanhamento aberto.'); }
    else if (S.demo) { toast('Demonstração: nada é enviado.'); if (f.id === 'fInj') { S.fam.I = grave(d) ? 'grave' : 'ok'; drawFam(); } else if (f.id === 'fWell') { S.fam.W = { sono: +d.sono, fadiga: +d.fadiga, dor: +d.dor, estresse: +d.estresse, humor: +d.humor, by: 'demo' }; S.fam.redo = false; drawFam(); } }
    else if (f.id === 'fWell') { const a = S.pv, s = await getDoc(doc(db, 'portal', a)); const catId = s.exists() ? s.data().catId : (S.me.cats || [])[0];
      await setDoc(doc(db, 'wellness', `${a}_${today()}`), { athleteId: a, catId, date: today(), sono: +d.sono, fadiga: +d.fadiga, dor: +d.dor, estresse: +d.estresse, humor: +d.humor, by: S.user.uid, at: Date.now() }); if (S.fam) { S.fam.W = { sono: +d.sono, fadiga: +d.fadiga, dor: +d.dor, estresse: +d.estresse, humor: +d.humor, by: S.user.uid }; S.fam.redo = false; drawFam(); } toast('Enviado para a comissão.'); }
    else if (f.id === 'fInj') { const a = S.pv, s = await getDoc(doc(db, 'portal', a)); const catId = s.exists() ? s.data().catId : (S.me.cats || [])[0];
      await setDoc(doc(db, 'injuries', uid()), { athleteId: a, catId, date: today(), local: d.local.trim() || 'não informado', intensidade: num(d.intensidade), obs: ((d.alerta ? 'SINAL DE ALERTA marcado. ' : '') + (d.obs || '')).slice(0, 1000), status: 'aberta', by: S.user.uid, at: Date.now() }); if (S.fam) { S.fam.L = [...(S.fam.L || []), { date: today(), local: d.local.trim() || 'não informado', intensidade: num(d.intensidade), obs: d.obs || '' }]; S.fam.I = S.fam.I === 'grave' || grave(d) ? 'grave' : 'ok'; drawFam(); const x = view.querySelector('.fdone[role=alert]'); x && x.scrollIntoView({ block: 'center' }); } }
    else if (f.id === 'fHealth') { if (!S.fam || S.fam.H === undefined || (S.fam.H && S.fam.H.lock)) return toast('Não consegui ler a ficha já salva. Recarregue a página antes de salvar.'); await setDoc(doc(db, 'health', S.pv), { lesoes: d.lesoes || '', condicoes: d.condicoes || '', remedios: d.remedios || '', emerg: d.emerg || '', date: today(), by: S.user.uid }); if (S.fam) { S.fam.H = { ...d, date: today() }; drawFam(); } toast('Ficha de saúde salva.'); }
  } catch (x) { console.error(x); toast(errMsg(x)); }
  finally { delete f.dataset.on; if (bt) { bt.disabled = false; bt.textContent = bl; } }
});
boot();
