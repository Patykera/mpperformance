/* Experiência da família e do atleta (Safor Academy Brasil).
   Só desenha: recebe o documento "portal" do atleta e devolve HTML. Nada aqui lê ou grava no banco. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 1) => n == null || !isFinite(n) ? '–' : n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const fdate = s => s ? esc(String(s).split('-').reverse().join('/')) : '–';
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesAno = s => s ? MES[+s.slice(5, 7) - 1] + '/' + s.slice(0, 4) : '';
const pl = (n, um, varios) => n === 1 ? um : varios;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ================= referências e validação ================= */
/* PROESP-BR, masculino, por idade (tabelas usadas na planilha de avaliação da Safor).
   sh: valor mínimo para entrar em Razoável, Bom, Muito bom, Excelência (cm).
   quad: tempo máximo para entrar em Razoável, Bom, Muito bom, Excelência (s). */
const REF = {
  sh: { 6: [105, 115, 128, 152], 7: [111, 122, 134, 160], 8: [118, 128, 140, 166], 9: [129, 140, 152, 179], 10: [135, 147, 158, 188], 11: [140, 152, 165, 192], 12: [149, 160, 174, 204], 13: [159, 170, 185, 217], 14: [170, 184, 200, 231], 15: [180, 194, 210, 243], 16: [186, 200, 215, 249], 17: [188, 204, 220, 251] },
  quad: { 6: [8.19, 7.79, 7.3, 6.4], 7: [7.76, 7.43, 7, 6.07], 8: [7.59, 7.2, 6.78, 5.97], 9: [7.19, 6.89, 6.5, 5.81], 10: [7, 6.66, 6.25, 5.58], 11: [6.87, 6.5, 6.1, 5.39], 12: [6.7, 6.34, 6, 5.17], 13: [6.53, 6.16, 5.86, 5], 14: [6.37, 6, 5.69, 5], 15: [6.26, 5.99, 5.59, 4.91], 16: [6.1, 5.75, 5.42, 4.9], 17: [6.03, 5.73, 5.4, 4.84] }
};
export function refOf(k, v, age, sex) {
  const a = age == null || age < 8 ? null : Math.floor(age), c = sex === 'M' && REF[k] && a != null ? REF[k][a] : null; if (!c || v == null) return null;
  const inv = k === 'quad'; let i = 0; c.forEach(x => { if (inv ? v <= x + 1e-9 : v >= x) i++; });
  return { i, cuts: c, age: a, next: i < 4 ? Math.abs(c[i] - v) : null };
}
/* Faixas plausíveis: fora delas o valor é tratado como provável erro de digitação ou de medida. */
const PLAUS = { peso: [15, 130], est: [100, 215], sent: [50, 115], wells: [0, 70], sh: [70, 330], quad: [4.2, 9.5], vo2: [18, 75], leger: [1, 20], cmj: [8, 80], sj: [8, 75], cmjd: [4, 50], cmje: [4, 50], s10: [1.4, 3.5], s20: [2.5, 5.5], prd: [5, 80], pre: [5, 80], dfd: [10, 70], dfe: [10, 70] };
export const plausible = (k, v) => { const p = PLAUS[k]; return v != null && isFinite(v) && (!p || (v >= p[0] && v <= p[1])); };
/* Diferença mínima para chamar de melhora ou queda (limiar prático; abaixo disso é variação normal do teste).
   Base: reprodutibilidade em jovens (FUPRECOL, PMC4608730). Agilidade cronometrada à mão: estimativa. */
const MDC = { sh: 15, quad: 0.3, wells: 4, vo2: 3, leger: 1, cmj: 2.5, sj: 2.5, cmjd: 2, cmje: 2, s10: 0.08, s20: 0.1, prd: 3, pre: 3, dfd: 4, dfe: 4 };
const change = t => { if (t.prev == null || t.val == null || t.b === 0) return null; const d = (t.val - t.prev) * t.b, m = MDC[t.k] ?? Math.abs(t.prev) * 0.05; return d >= m - 1e-9 ? 'up' : d <= -m + 1e-9 ? 'down' : 'same'; };

const TI = {
  sh: { a: 'o', n: 'Salto', cap: 'Potência', d: 'Força e explosão das pernas. No jogo: arrancada, impulsão e dividida.', at: 'Explosão nas pernas: arrancada, impulsão e dividida.', q: 'Como você fez para saltar mais longe?' },
  quad: { a: 'a', n: 'Agilidade', cap: 'Agilidade', d: 'Mudar de direção em velocidade. No jogo: drible e marcação.', at: 'Mudar de direção em velocidade: drible e marcação.', q: 'O que mudou no seu jeito de virar e arrancar?' },
  vo2: { a: 'o', n: 'Fôlego', cap: 'Fôlego', d: 'Manter a intensidade até o fim do jogo (VO2máx estimado).', at: 'Correr forte até o apito final (VO2máx estimado).', q: 'Como você se sente no fim dos jogos?' },
  leger: { a: 'o', n: 'Fôlego (vai e vem)', cap: 'Fôlego', d: 'Estágio alcançado no vai e vem de 20 m.', at: 'Estágio que você alcançou no vai e vem.', q: 'Como você se sente no fim dos jogos?' },
  wells: { a: 'a', n: 'Flexibilidade', cap: 'Flexibilidade', d: 'Alcance de coxa posterior e lombar. No jogo: amplitude da passada e do chute.', at: 'Alcance da posterior da coxa: passada e chute mais soltos.', q: 'Qual alongamento você faz antes de dormir?' },
  cmj: { a: 'o', n: 'Salto vertical', cap: 'Potência', d: 'Impulsão para cima: cabeceio e disputa aérea.', at: 'Impulsão: cabeceio e bola aérea.', q: 'Como você fez para saltar mais alto?' },
  s10: { a: 'o', n: 'Arranque 10 m', cap: 'Velocidade', d: 'Velocidade nos primeiros 10 metros.', at: 'Os primeiros 10 metros.', q: 'O que mudou na sua arrancada?' },
  s20: { a: 'a', n: 'Velocidade 20 m', cap: 'Velocidade', d: 'Velocidade em 20 metros.', at: 'Velocidade em 20 metros.', q: 'O que mudou na sua corrida?' }
};
const TORD = ['sh', 'quad', 'vo2', 'leger', 'wells', 'cmj', 's10', 's20'];
const ti = t => TI[t.k] || { a: 'o', n: t.l, cap: t.l, d: '', at: '', q: 'O que você mais gostou de evoluir?' };
const FX = { pai: ['Em desenvolvimento', 'Razoável', 'Bom', 'Muito bom', 'Excelência'], atleta: ['Em construção', 'Razoável', 'Bom', 'Muito bom', 'Excelência'] };
/* Dicas para casa (AAP: descanso semanal e progressão; exercícios simples, sem dor e longe do jogo). */
const CASA = {
  sh: { pai: '3 séries de 5 saltos à frente na grama, caindo macio, 1 minuto de pausa, 2 vezes por semana. Se doer, pare.', atleta: '3 séries de 5 saltos à frente na grama, caindo macio, 1 min de pausa, 2x por semana. Doeu, parou.' },
  quad: { pai: '5 idas e voltas de 5 metros entre dois chinelos, 1 minuto de pausa, 2 vezes por semana, em piso seco.', atleta: '5 idas e voltas de 5 m entre dois chinelos, 1 min de pausa, 2x por semana. Corpo baixo na virada. Doeu, parou.' },
  vo2: { pai: '20 minutos de bike ou corrida leve, conseguindo conversar, 1 vez por semana, longe do jogo.', atleta: '20 min de bike ou corrida leve, dando para conversar, 1x por semana, longe do jogo.' },
  wells: { pai: 'Alongar posterior da coxa e panturrilha: 2 vezes de 30 segundos por perna, com o corpo quente e sem dor.', atleta: 'Posterior da coxa e panturrilha: 2x de 30 s por perna, corpo quente, sem dor.' },
  _: { pai: 'Sono, comida de verdade e presença nos treinos são o que mais ajuda nesta fase.', atleta: 'Sono, comida de verdade e presença no treino: é isso que mais soma agora.' }
};
CASA.leger = CASA.vo2;
const SONO = i => i != null && i <= 12 ? '9 a 12 horas' : '8 a 10 horas';
const CRESCE = { pai: 'Nesta idade, cada corpo estica em um momento diferente. O que mais importa é a evolução de cada um, não o tamanho dos colegas.', atleta: 'Cada um estica em um momento diferente. Não se compara com o tamanho dos outros: se compara com você de antes.' };
const ASS = {
  Excelente: { n: 'Excelente', c: 'ok', pai: 'Compromisso exemplar com os treinos.', atleta: 'Presença de quem quer jogar. Segue assim!' },
  Boa: { n: 'Boa', c: 'ok', pai: 'Já está na meta do clube. Dá para mirar os 90%.', atleta: 'Já tá na meta do clube. Bora buscar os 90%?' },
  Regular: { n: 'Perto da meta', c: 'mid', pai: 'Falta pouco para a meta do clube.', atleta: 'Tá perto da meta. Cada treino conta.' },
  Preocupante: { n: 'Precisa de atenção', c: 'low', pai: 'Vale combinar com a comissão como aumentar a presença.', atleta: 'Bora aparecer mais? Combina com o preparador.' }
};
const JUST = { n: 'Ausências justificadas', c: 'neu', pai: 'A maior parte das ausências foi justificada. A comissão sabe o motivo.', atleta: 'A maior parte das suas ausências foi justificada. A comissão sabe o motivo. Agora é somar treino.' };
const assInfo = D => !D.A ? null : D.just ? JUST : ASS[D.A.cls] || ASS.Regular;
const NOTAS = [['tecnica', 'Técnica'], ['tatica', 'Tática'], ['fisico', 'Físico'], ['mental', 'Foco'], ['comportamento', 'Comportamento'], ['compromisso', 'Compromisso']];
const PERS = '_personal', clube = P => P.catId !== PERS;
const DNA = ['Comprometimento', 'Espírito de equipe', 'Criatividade', 'Meritocracia'];

/* ================= ícones ================= */
const I = {
  casa: '<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>', evo: '<path d="M4 18 10 11l4 4 6-8"/><path d="M15 7h5v5"/>', pres: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/>', cuid: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.2 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>', hoje: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', seta: '<path d="m9 5 7 7-7 7"/>', play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>', pdf: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 13h5M10 16.5h5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', img: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>'
};
const ic = (k, c = '') => `<svg class="fic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
const pitch = `<svg class="fpitch" viewBox="0 0 400 260" preserveAspectRatio="xMaxYMid slice" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="330" cy="130" r="78"/><circle cx="330" cy="130" r="3" fill="currentColor"/><path d="M330-10v280"/><path d="M-20 40h64v180h-64M44 98a42 42 0 0 1 0 64"/></svg>`;

/* ================= leitura dos dados ================= */
export const salto = t => t.k === 'quad' && t.prev != null && t.val != null && t.prev - t.val >= 0.6 - 1e-9; // mudança improvável em poucos meses: confere protocolo antes de comemorar
export function analyze(P, aud) {
  const at = aud === 'atleta', all = (P.tests || []), bad = all.filter(t => t.chk), T = all.filter(t => !t.chk).map(t => salto(t) ? { ...t, prev: null, prevDate: null, sus: true } : t);
  const ord = t => { const i = TORD.indexOf(t.k); return i < 0 ? 99 : i; };
  const perf = T.filter(t => t.b !== 0).map(t => ({ ...t, ch: change(t), lv: t.ref ? t.ref.i : t.pct != null ? clamp(Math.floor(t.pct / 20), 0, 4) : null })).sort((a, b) => ord(a) - ord(b));
  const cmp = perf.filter(t => t.ch), up = cmp.filter(t => t.ch === 'up').sort((a, b) => gain(b) - gain(a)), down = cmp.filter(t => t.ch === 'down'), refs = perf.filter(t => t.ref);
  const A = P.assid || null, goal = A ? A.goal || 80 : null, just = !!A && A.pct < goal && (A.FJ || 0) > (A.F || 0), med = !!A && (A.DM || 0) >= 5, need = A && !just && A.pct < goal ? Math.max(1, Math.ceil(goal / 100 * A.ses - A.P - 1e-9)) : 0;
  const low = perf.filter(t => t.lv != null && t.lv <= 2).sort((a, b) => (a.lv - b.lv) || (ord(a) - ord(b)));
  const strong = perf.filter(t => (t.ref && t.ref.i >= 2) || (!t.ref && t.pct >= 60)).sort((a, b) => b.lv - a.lv);
  // meta alcançável: uma faixa acima, perto o bastante para a próxima avaliação
  const perto = t => t.ref.next <= (t.b < 0 ? 0.3 : 15), alvo = refs.filter(t => t.ref.i < 3 || (t.ref.i === 3 && perto(t))).map(t => ({ ...t, perto: perto(t) })).sort((a, b) => (b.perto - a.perto) || a.ref.next / (a.b < 0 ? 0.3 : 15) - b.ref.next / (b.b < 0 ? 0.3 : 15)), topo = refs.filter(t => t.ref.i === 4);
  const same = cmp.filter(t => t.ch === 'same');
  const nome = (P.name || '').trim().split(/\s+/)[0] || 'O atleta', dates = [...new Set(T.flatMap(t => [t.prevDate, t.date]).filter(Boolean))].sort();
  return { at, bad, T, perf, cmp, up, down, same, refs, alvo, topo, A, goal, need, just, med, focus: low[0] || null, strong, nome, dates, est: T.find(t => t.k === 'est'), sono: SONO(P.age) };
}
const pc = A => { const g = A.goal || 80, passa = x => A.pct < x && Math.round(A.pct) >= x; return passa(g) || passa(90) ? fmt(Math.floor(A.pct * 10) / 10, 1) : fmt(A.pct, 0); };
const gain = t => Math.abs(t.val - t.prev) / (MDC[t.k] || Math.abs(t.prev) * 0.05 || 1);
const dv = t => fmt(Math.abs(t.val - t.prev), t.d), un = t => t.k === 'vo2' ? '' : ' ' + esc(t.u);
const lista = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1];
const oT = t => ti(t).a + ' ' + ti(t).n.toLowerCase();
function headline(D, P) {
  const { nome, at, cmp, up, down, same, refs, A, strong } = D, n = esc(nome), q = at ? 'Você' : n, g = refs.slice().sort((x, y) => y.ref.i - x.ref.i)[0];
  const caiu = down.length ? ` ${lista(down.map(t => ti(t).n)).replace(/^./, c => c.toUpperCase())} ${pl(down.length, 'ficou', 'ficaram')} abaixo da avaliação anterior.${at ? ' Acontece, ainda mais em fase de crescimento.' : ''}` : ''; let a = '';
  if (up.length) a = `${q} evoluiu em <b>${up.length} de ${cmp.length} ${pl(cmp.length, 'teste', 'testes')}</b> desde ${mesAno(up[0].prevDate) || 'a última avaliação'}`;
  else if (same.length) a = `${q} ficou estável em <b>${same.length} de ${cmp.length} ${pl(cmp.length, 'teste', 'testes')}</b>`;
  else if (cmp.length) a = '';
  else if (g && g.ref.i > 0) a = `${q} está na faixa <b>${FX[at ? 'atleta' : 'pai'][g.ref.i]}</b> em ${ti(g).n.toLowerCase()} para ${g.ref.age} anos${g.date ? ' (teste de ' + mesAno(g.date) + ')' : ''}`;
  else if (strong.length && !strong[0].ref) a = at ? `Seu ponto forte hoje é <b>${oT(strong[0])}</b>` : `O ponto forte de ${n} hoje é <b>${oT(strong[0])}</b>`;
  else if (D.perf.length) a = at ? 'Seu ponto de partida tá marcado. Agora é você contra você' : `A primeira avaliação de ${n} está registrada: é o ponto de partida`;
  const b = !A || D.just ? '' : A.pct >= D.goal ? ' e já está na meta de presença do clube' : '';
  const fim = A && !D.just && A.pct < D.goal ? (at ? ' Agora é aparecer mais no treino.' : ' Vale combinar como aumentar a presença.') : '';
  if (!a && !caiu) return !A ? '' : D.just ? JUST[at ? 'atleta' : 'pai'] : A.pct >= D.goal ? `${q} já está na meta de presença do clube: <b>${pc(A)}%</b> dos treinos e jogos.` : `${q} esteve em <b>${pc(A)}%</b> dos treinos e jogos. ${META(D)}`;
  return `${a ? a + (/ponto de partida/.test(a) ? '' : b) + '.' : ''}${caiu}${fim}`.trim();
}

/* ================= peças visuais ================= */
/* Régua: 5 faixas da referência por idade, com o resultado de hoje e o anterior. */
function ruler(t, aud) {
  const f = FX[aud], inv = t.b < 0, vals = [t.val, t.prev].filter(v => v != null); let lo, hi, zones = '', ticks = '';
  const pos = v => { const p = (v - lo) / (hi - lo) * 100; return clamp(inv ? 100 - p : p, 1.5, 98.5); };
  if (t.ref) {
    const c = t.ref.cuts, s = Math.abs(c[3] - c[0]); lo = Math.min(c[0], c[3]) - s * 0.45; hi = Math.max(c[0], c[3]) + s * 0.45; vals.forEach(v => { lo = Math.min(lo, v - s * 0.08); hi = Math.max(hi, v + s * 0.08); });
    const e = [0, ...c.map(v => { const p = (v - lo) / (hi - lo) * 100; return inv ? 100 - p : p; }), 100];
    zones = [0, 1, 2, 3, 4].map(i => `<i class="z${i}${i === t.ref.i ? ' on' : ''}" style="left:${e[i].toFixed(2)}%;width:${(e[i + 1] - e[i]).toFixed(2)}%"></i>`).join('');
    ticks = c.map((v, i) => `<span style="left:${e[i + 1].toFixed(2)}%">${fmt(v, t.d > 1 ? 1 : 0)}</span>`).join('');
  } else {
    lo = Math.min(...vals, t.lo ?? Infinity, t.avg ?? Infinity); hi = Math.max(...vals, t.hi ?? -Infinity, t.avg ?? -Infinity); const s = (hi - lo) || Math.abs(hi) * 0.2 || 1; lo -= s * 0.08; hi += s * 0.08;
    zones = '<i class="zn" style="left:0;width:100%"></i>'; if (t.avg != null) ticks = `<span class="av" style="left:${clamp(pos(t.avg), 16, 84).toFixed(2)}%">média da turma ${fmt(t.avg, t.d)}</span><em class="avt" style="left:${pos(t.avg).toFixed(2)}%"></em>`;
  }
  const p = pos(t.val), q = t.prev != null ? pos(t.prev) : null;
  const alt = `${ti(t).n}: ${fmt(t.val, t.d)} ${t.u}${t.ref ? ', faixa ' + f[t.ref.i] : ''}${t.prev != null ? '; antes ' + fmt(t.prev, t.d) : ''}`;
  return `<div class="frul" role="img" aria-label="${esc(alt)}"><div class="fz">${zones}${q != null ? `<b class="pv" style="left:${q.toFixed(2)}%"></b>${Math.abs(p - q) > 4 ? `<u style="left:${Math.min(p, q).toFixed(2)}%;width:${Math.abs(p - q).toFixed(2)}%"></u>` : ''}` : ''}<b class="nw" style="left:${p.toFixed(2)}%"></b></div><div class="ftk">${ticks}</div></div>`;
}
/* Cada bolinha é um treino ou jogo. */
function dots(A, cls = '') {
  const seq = [...Array(A.P || 0).fill('p'), ...Array(A.FJ || 0).fill('j'), ...Array(A.F || 0).fill('f')];
  return `<div class="fdots ${cls}" role="img" aria-label="${A.P} presenças, ${A.FJ} faltas justificadas e ${A.F} faltas em ${A.ses} treinos e jogos">${seq.map((c, i) => `<i class="${c}" style="--i:${i}"></i>`).join('')}</div>`;
}
const dotsLg = A => `<div class="flg"><span><i class="p"></i>${A.P} ${pl(A.P, 'presença', 'presenças')}</span>${A.FJ ? `<span><i class="j"></i>${A.FJ} ${pl(A.FJ, 'justificada', 'justificadas')}</span>` : ''}<span><i class="f"></i>${A.F} ${pl(A.F, 'falta', 'faltas')}</span></div>`;
/* Salto em escala real: o arco vai da linha de partida até onde o atleta caiu. */
function jumpArc(t) {
  const mx = Math.max(t.val, t.prev || 0, 200) + 25, X = v => 24 + v / mx * 312, y = 128, arc = v => { const x = X(v), h = clamp((x - 24) * 0.42, 40, 104); return `M24 ${y}Q${((24 + x) / 2).toFixed(1)} ${(y - h * 1.5).toFixed(1)} ${x.toFixed(1)} ${y}`; };
  const near = t.prev != null && Math.abs(X(t.val) - X(t.prev)) < 46, tk = []; for (let v = 0; v <= mx; v += 50) tk.push(`<path d="M${X(v).toFixed(1)} ${y}v8"/><text x="${X(v).toFixed(1)}" y="${y + 22}">${v}</text>`);
  return `<svg class="fjump" viewBox="0 0 360 168" role="img" aria-label="Salto de ${fmt(t.val, 0)} centímetros${t.prev != null ? ', antes ' + fmt(t.prev, 0) : ''}"><g class="tk">${tk.join('')}<path d="M24 ${y}H346"/></g>${t.prev != null ? `<path class="ap" d="${arc(t.prev)}"/><circle class="cp" cx="${X(t.prev).toFixed(1)}" cy="${y}" r="5"/>` : ''}<path class="an" pathLength="1" d="${arc(t.val)}"/><circle class="cn" cx="${X(t.val).toFixed(1)}" cy="${y}" r="7"/>${t.prev != null ? `<text class="lp" x="${(X(t.prev) - (near ? 12 : 0)).toFixed(1)}" y="${y - 12}" text-anchor="end">${fmt(t.prev, 0)}</text>` : ''}</svg>`;
}
function grow(t) { // estatura: duas marcas numa trena
  const lo = Math.floor(Math.min(t.val, t.prev ?? t.val) / 10) * 10 - 10, hi = lo + 40, Y = v => 150 - (v - lo) / (hi - lo) * 140, tk = []; for (let v = lo; v <= hi; v += 5) tk.push(`<path d="M30 ${Y(v).toFixed(1)}h${v % 10 ? 8 : 16}"/>${v % 10 ? '' : `<text x="24" y="${(Y(v) + 4).toFixed(1)}">${v}</text>`}`);
  return `<svg class="fgrow" viewBox="0 0 150 162" role="img" aria-label="Estatura ${fmt(t.val, 1)} cm${t.prev != null ? ', antes ' + fmt(t.prev, 1) : ''}"><g class="tk"><path d="M30 8v146"/>${tk.join('')}</g>${t.prev != null && t.prev !== t.val ? `<path class="gp" d="M50 ${Y(t.prev).toFixed(1)}h52"/>` : ''}<path class="gn" d="M50 ${Y(t.val).toFixed(1)}h92"/><text class="gv" x="142" y="${(Y(t.val) - 7).toFixed(1)}">${fmt(t.val, 1)}</text></svg>`;
}
const chg = t => { if (t.prev == null) return `<span class="fch n">${t.sus ? 'mudança em conferência pela comissão' : 'primeira avaliação'}</span>`; const w = dv(t) + un(t), z = +(t.val - t.prev).toFixed(t.d) === 0, m = z ? 'Igual à anterior' : t.b < 0 ? `${w} mais ${t.val < t.prev ? 'rápido' : 'lento'}` : `${t.val > t.prev ? '+' : '−'}${w}`;
  return t.ch === 'up' ? `<span class="fch g">Melhorou: ${m}</span>` : t.ch === 'down' ? `<span class="fch m">Abaixo da anterior: ${m}</span>` : `<span class="fch n">${m}${z ? '' : ', dentro da variação normal do teste'}</span>`; };
const vsTurma = (t, at) => t.pct == null ? '' : t.pct >= 50 ? `Melhor que ${t.pct}% da turma.` : '';

/* ================= telas ================= */
const secH = (h, s) => `<div class="fsh"><h2>${h}</h2>${s ? `<span>${s}</span>` : ''}</div>`;
function testCard(t, aud) {
  const at = aud === 'atleta', x = ti(t), f = FX[aud], r = t.ref;
  const near = r && r.i < 4 && r.next <= (t.b < 0 ? 0.3 : 15), cm = r && r.i < 4 ? Math.max(1, Math.ceil(r.next)) : 0;
  const next = !r ? '' : r.i === 4 ? 'Topo da referência para a idade' : near ? (t.b < 0 ? `Falta <b>${fmt(Math.max(r.next, 0.01), 2)} s</b> para "${f[r.i + 1]}"` : `${cm === 1 ? 'Falta' : 'Faltam'} <b>${cm} cm</b> para "${f[r.i + 1]}"`) : r.i === 3 ? 'Segunda melhor faixa para a idade' : r.i ? `"${f[r.i + 1]}" começa em ${fmt(r.cuts[r.i], t.d)} ${esc(t.u)}` : 'O que vale é a próxima medida';
  return `<article class="ftest"><header><div><h3>${esc(x.n)}</h3><p>${at ? x.at : x.d}</p></div><div class="fval"><b>${fmt(t.val, t.d)}</b><small>${t.k === 'vo2' ? 'ml/kg/min' : esc(t.u)}</small></div></header>
   ${ruler(t, aud)}
   <footer>${r ? `<span class="fpill z${r.i}">${f[r.i]}</span>` : ''}${chg(t)}<span class="fnx">${r ? next : vsTurma(t, at)}</span></footer>
   ${t.ch === 'down' ? `<p class="fnote">${at ? 'Fala com o preparador sobre esse teste.' : 'Vale conversar com o preparador sobre este resultado.'}</p>` : ''}${t.k === 'vo2' && t.prev != null && t.val < t.prev ? '<p class="fnote">É uma estimativa que desconta a idade: depois do aniversário, cai um pouco mesmo correndo igual.</p>' : ''}</article>`;
}
const badCard = D => D.bad.length ? `<p class="fnote box">${lista(D.bad.map(t => esc(ti(t).n)))}: resultado em conferência pela comissão. ${D.bad.length > 1 ? 'Aparecem' : 'Aparece'} aqui assim que for confirmado.</p>` : '';
function coach(C) {
  const st = [['Jogos', C.jogos], ['Minutos', C.minutos], ['Gols', C.gols], ['Assist.', C.assist], ['Convoc.', C.convoc]].filter(x => x[1] != null && x[1] !== ''), nt = NOTAS.filter(([k]) => C.notas && C.notas[k] != null);
  const tx = [['Ponto forte', C.fortes], ['O que melhorar', C.melhorar], ['Meta', C.meta]].filter(x => x[1]);
  return `<section class="fsec fcoach">${secH('Palavra da comissão', esc(C.por || ''))}${C.comentario ? `<blockquote>${esc(C.comentario)}</blockquote>` : ''}
   ${st.length ? `<dl class="fstats">${st.map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
   ${tx.length ? `<dl class="ftx">${tx.map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
   ${nt.length ? `<div class="fnotas">${nt.map(([k, l]) => `<div><span>${l}</span><span class="fseg" role="img" aria-label="${+C.notas[k]} de 5">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= C.notas[k] ? 'on' : ''}"></i>`).join('')}</span></div>`).join('')}</div>` : ''}</section>`;
}
/* Mesma escolha na história e no painel. Quem está no departamento médico não recebe exercício. */
function plano(D) {
  if (D.med || D.dor) return [];
  if (!D.at) return D.focus ? [{ t: D.focus, h: `Ajudar em casa: ${ti(D.focus).n.toLowerCase()}`, s: ti(D.focus).n.toLowerCase(), p: (CASA[D.focus.k] || CASA._).pai }] : [];
  const o = D.alvo.slice(0, 2).map(t => ({ t, h: t.perto ? `${ti(t).n}: ${t.b < 0 ? fmt(Math.max(t.ref.next, 0.01), 2) + ' s' : Math.max(1, Math.ceil(t.ref.next)) + ' cm'} até "${FX.atleta[t.ref.i + 1]}"` : `${ti(t).n}: ${t.b < 0 ? 'baixar dos seus' : 'passar dos seus'} ${fmt(t.val, t.d)}${un(t)}` }));
  if (!o.length && D.focus) o.push({ t: D.focus, h: `Foco: ${ti(D.focus).n.toLowerCase()}` });
  if (!o.length && D.topo.length) o.push({ t: D.topo[0], h: `${ti(D.topo[0]).n}: segurar a Excelência na próxima avaliação` });
  return o.map(x => ({ ...x, s: x.h, p: (CASA[x.t.k] || CASA._).atleta }));
}
const META = D => `A meta do clube para a próxima temporada é ${D.goal}%.`;
const METAP = D => D.goal === 80 ? '4 de cada 5 treinos' : `${D.goal}% dos treinos`;
function steps(D, P, H, aud) { // o que fazer agora
  const at = D.at, out = plano(D).map(x => [x.h, x.p]);
  if (D.dor) out.unshift(at ? ['Primeiro, cuidar da dor', 'Nada de exercício em casa até o preparador liberar.'] : ['Primeiro, cuidar da dor', `Exercício em casa só depois que a comissão liberar ${esc(D.nome)}.`]);
  else if (D.just) out.unshift(at ? ['Acertar a sua rotina', 'Combina com o preparador como ficam os próximos treinos.'] : ['Acertar com a comissão a rotina de treinos', JUST.pai]);
  else if (D.need) { const x = at ? [`Presença: ${METAP(D)} na próxima temporada`, `Você foi em ${D.A.P} de ${D.A.ses}${D.A.period ? ' (' + esc(D.A.period) + ')' : ''}.`] : [`Combinar a semana de treinos com ${esc(D.nome)}`, `A meta para a próxima temporada é ${METAP(D)}${D.need <= 10 ? `, e ${pl(D.need, 'faltou', 'faltaram')} só ${D.need} ${pl(D.need, 'presença', 'presenças')}` : ''}. Quando não der para ir, avise a comissão.`]; at ? out.push(x) : out.unshift(x); }
  if (D.med && !D.dor) out.push(at ? ['Treino extra só com liberação', 'Você passou pelo departamento médico. Fala com o preparador antes de treinar por conta.'] : ['Treino extra só com liberação', `${esc(D.nome)} teve ${D.A.DM} sessões no departamento médico. Pergunte ao preparador antes de qualquer exercício em casa.`]);
  if (!D.perf.length && !D.bad.length) out.unshift(at ? ['Fazer a sua primeira avaliação', 'Depois dela, os seus resultados aparecem aqui.'] : ['Primeira avaliação física', `Quando ${esc(D.nome)} fizer os testes, os resultados aparecem aqui.`]);
  if (!at && !H) out.push(['Preencher a ficha de saúde', 'Leva 2 minutos e ajuda a comissão a agir rápido se algo acontecer.', 'cuidados']);
  if (out.length < 3) out.push(at ? [`Dormir ${D.sono} por noite`, 'É no sono que o treino vira evolução.'] : [`Sono de ${D.sono} por noite`, 'E pelo menos 1 dia por semana sem treino nem jogo, somando clube, escola e personal.']);
  return `<section class="fsec">${secH(at ? 'Próximo nível' : 'O que fazer agora')}<ol class="fsteps">${out.slice(0, 3).map(([h, p, go]) => `<li><div><b>${h}</b><p>${p}</p>${go ? `<button class="flink" data-act="ftab" data-t="${go}">Preencher agora ${ic('seta')}</button>` : ''}</div></li>`).join('')}</ol></section>`;
}
function signals(D, P) {
  const at = D.at, s = [];
  if (D.A) { const a = assInfo(D); s.push(['presenca', a.c, 'Presença', `${pc(D.A)}%`, a.n]); }
  if (D.up.length || D.same.length || (!at && D.cmp.length)) s.push(D.up.length ? ['evolucao', 'ok', 'Evolução', `${D.up.length}/${D.cmp.length}`, pl(D.up.length, 'teste melhorou', 'testes melhoraram')] : !D.same.length && !at ? ['evolucao', 'mid', 'Evolução', `${D.down.length}/${D.cmp.length}`, 'abaixo da anterior'] : ['evolucao', 'neu', 'Evolução', `${D.same.length}/${D.cmp.length}`, pl(D.same.length, 'teste estável', 'testes estáveis')]);
  if (D.refs.length) { const g = D.refs.slice().sort((a, b) => b.ref.i - a.ref.i)[0]; s.push(g.ref.i ? ['evolucao', g.ref.i >= 2 ? 'ok' : 'neu', `${ti(g).n} para a idade`, `${g.ref.i + 1}<small>/5</small>`, FX[at ? 'atleta' : 'pai'][g.ref.i]] : ['evolucao', 'neu', ti(g).n, `${fmt(g.val, g.d)}<small>${un(g)}</small>`, 'ponto de partida']); }
  else if (D.strong.length) s.push(['evolucao', 'ok', 'Ponto forte', `${fmt(D.strong[0].val, D.strong[0].d)}`, ti(D.strong[0]).n]);
  if (!at && s.length < 3 && D.est) s.push(['evolucao', 'ok', 'Altura', `${fmt(D.est.val, 0)}<small> cm</small>`, D.est.prev != null && D.est.val - D.est.prev >= 0.5 ? `+${fmt(D.est.val - D.est.prev, 1)} cm` : 'última medida']);
  return s.length ? `<div class="fsig" data-n="${s.length}">${s.map(([go, c, l, v, w]) => `<button data-act="ftab" data-t="${go}" class="${c}"><span>${l}</span><b>${v}</b><em>${w}</em></button>`).join('')}</div>` : '';
}
/* Carta do atleta */
function cardLevels(D) {
  const out = [], seen = new Set(); D.perf.forEach(t => { const c = ti(t).cap; if (t.lv == null || seen.has(c)) return; seen.add(c); out.push([c, t.lv + 1]); });
  if (D.A && !D.just) out.push(['Presença', D.A.pct >= 90 ? 5 : D.A.pct >= 80 ? 4 : D.A.pct >= 70 ? 3 : 2]);
  const f = out.filter(x => x[1] >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4); return f.length > 1 ? f : [];
}
function carta(D, P, crest) {
  const L = cardLevels(D); if (!D.perf.length && !D.A) return '';
  return `<section class="fsec">${secH('Sua carta', 'temporada 2026')}<div class="fcarta"><div class="fct"><img src="${crest}" alt="" width="64" height="64"><div><b>${esc(D.nome)}</b><span>${esc([P.pos, P.catName].filter(Boolean).join(' · '))}</span></div></div>
   ${L.length ? `<div class="fcl">${L.map(([l, n]) => `<div><span>${esc(l)}</span><span class="fseg" role="img" aria-label="nível ${n} de 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span><b>${n}</b></div>`).join('')}</div>` : '<p class="fpp">Ponto de partida</p>'}</div>
   <button class="fbtn" data-act="fcarta">${ic('img')} Salvar minha carta</button><p class="fnote">${L.length ? 'A carta mostra os seus pontos fortes. Potência e agilidade usam a referência brasileira da sua idade (PROESP-BR); os outros comparam com a turma.' : 'Seus pontos fortes entram na carta conforme você evolui.'} Só o primeiro nome aparece na imagem.</p></section>`;
}
export function drawCarta(P, crestImg) { // devolve um canvas 1080×1350
  const D = analyze(P, 'atleta'), L = cardLevels(D).slice(0, 6), c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), F = '"Saira Semi Condensed",sans-serif';
  const bg = g.createLinearGradient(0, 0, 1080, 1350); bg.addColorStop(0, '#0a3d28'); bg.addColorStop(1, '#042017'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = 'rgba(196,232,107,.16)'; g.lineWidth = 5; g.beginPath(); g.arc(900, 330, 250, 0, 7); g.moveTo(900, -20); g.lineTo(900, 700); g.stroke();
  g.drawImage(crestImg, 80, 80, 210, 210); g.fillStyle = '#c4e86b'; g.font = `600 40px ${F}`; g.fillText('SAFOR ACADEMY BRASIL', 330, 170); g.fillStyle = '#d9e8dc'; g.font = `500 38px ${F}`; g.fillText('Temporada 2026', 330, 224);
  g.fillStyle = '#fff'; let s = 168; do { g.font = `800 ${s}px ${F}`; s -= 6; } while (g.measureText(D.nome).width > 920 && s > 60); g.fillText(D.nome, 76, 500);
  g.fillStyle = '#c4e86b'; g.font = `600 46px ${F}`; g.fillText([P.pos, P.catName].filter(Boolean).join(' · '), 80, 570);
  if (!L.length) { g.fillStyle = '#fff'; g.font = `800 92px ${F}`; g.fillText('Ponto de partida', 80, 800, 920); g.fillStyle = '#d9e8dc'; g.font = `500 44px ${F}`; g.fillText('Agora é evoluir.', 80, 870); }
  const step = 120; L.forEach(([l, n], i) => { const y = 690 + i * step; g.fillStyle = '#fff'; g.font = `600 44px ${F}`; g.fillText(l, 80, y); for (let k = 0; k < 5; k++) { g.fillStyle = k < n ? '#c4e86b' : 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect ? g.roundRect(430 + k * 116, y - 34, 100, 34, 8) : g.rect(430 + k * 116, y - 34, 100, 34); g.fill(); } });
  g.fillStyle = 'rgba(255,255,255,.72)'; g.font = `500 32px ${F}`; g.fillText('Comprometimento · Espírito de equipe · Criatividade · Meritocracia', 80, 1290, 920);
  return c;
}

/* ---------- abas ---------- */
function tInicio(x) {
  const { P, D, H, W, aud, crest } = x, at = D.at, h = headline(D, P);
  return `${!at && x.L && x.L.length ? `<section class="fsec"><h2>${esc(D.nome)} avisou dor</h2>${x.L.map(i => `<p><b>${esc(i.local)}, ${esc(i.intensidade)} de 10</b> em ${fdate(i.date)}${obsDe(i) ? ': ' + esc(obsDe(i)) : ''}.${grave(i) ? ' Não deve treinar: procure atendimento médico.' : ' Converse com ele e com o preparador antes do próximo treino.'}</p>`).join('')}</section>` : ''}${at ? `<button class="fchk${D.grave ? ' al' : W ? ' ok' : ''}" data-act="ftab" data-t="cuidados"><span><b>${D.grave ? 'Hoje você não treina' : W ? 'Check-in de hoje feito' : 'Como você tá hoje?'}</b>${D.grave ? 'Conta agora para um adulto e procura atendimento médico.' : W ? (D.dor ? 'Fala com o preparador antes de treinar.' : 'Valeu! O preparador vê quando abrir o app.') : 'Check-in de 30 segundos antes do treino'}</span>${ic('seta')}</button>` : ''}${h ? `<p class="fhead">${h}</p>` : ''}${signals(D, P)}${!D.T.length && !D.A ? '<section class="fsec"><p>Os testes aparecem aqui depois da primeira avaliação.</p></section>' : ''}
   ${badCard(D)}${steps(D, P, H, aud)}${at && clube(P) ? carta(D, P, crest) : ''}${P.coach ? coach(P.coach) : ''}
   ${!at && (D.perf.length || D.A) ? `<section class="fsec fpdf"><div><h2>Boletim em PDF</h2><p>Tudo em uma folha. Na tela que abrir, escolha "Salvar como PDF".</p></div><button class="fbtn" data-act="fpdf">${ic('pdf')} Gerar boletim</button></section>` : ''}
   ${clube(P) ? `<section class="fdna"><h2>DNA Safor</h2><p>${DNA.map(v => `<span>${v}</span>`).join('')}</p></section>` : ''}`;
}
function tEvolucao(x) {
  const { P, D, aud } = x, at = D.at, e = D.est;
  const crescimento = e ? `<section class="fsec">${secH('Crescimento', e ? 'medido em ' + mesAno(e.date) : '')}<div class="fgw">${e ? grow(e) : ''}<div>${e ? `<p class="fbig">${fmt(e.val, 1)} <small>cm</small></p><p>${e.prev != null ? (e.val - e.prev >= 0.5 ? `Cresceu <b>${fmt(e.val - e.prev, 1)} cm</b>${e.prevDate ? ' desde ' + mesAno(e.prevDate) : ''}.` : e.val - e.prev > -0.5 ? `Mesma altura${e.prevDate ? ' desde ' + mesAno(e.prevDate) : ''}.` : 'Última medida.') : 'Primeira medida da temporada.'}</p>` : ''}
     ${P.age == null || P.age < 18 ? `<p class="fnote">${CRESCE[aud]}</p>` : ''}</div></div></section>` : '';
  const med = !at && !clube(P) ? D.T.filter(t => t.b === 0 && !['peso', 'est', 'sent'].includes(t.k)) : [];
  const medidas = med.length ? `<details class="fsec fdet"><summary>Medidas do corpo</summary><dl class="fmed">${med.map(t => `<div><dt>${esc(t.l)}</dt><dd>${fmt(t.val, t.d)} ${esc(t.u)}</dd></div>`).join('')}</dl></details>` : '';
  if (!D.perf.length && !crescimento) return `<section class="fsec"><p>Nenhuma avaliação física registrada ainda.</p></section>${badCard(D)}`;
  const fim = D.dates[D.dates.length - 1], falta = P.ult && fim && new Date(P.ult) - new Date(fim) > 45 * 864e5 ? `<p class="fnote box">A turma foi avaliada de novo em ${mesAno(P.ult)}. Não há resultado ${at ? 'seu' : 'de ' + esc(D.nome)} nessa data.</p>` : '';
  return `${D.perf.length ? `<section class="fsec flat">${secH('Testes físicos', D.dates.length > 1 ? `${mesAno(D.dates[0])} → ${mesAno(D.dates[D.dates.length - 1])}` : mesAno(D.dates[0]))}
    <div class="fkey"><span><b class="nw"></b>última</span>${D.cmp.length ? '<span><b class="pv"></b>anterior</span>' : ''}<span class="dir">mais à direita é melhor ${ic('seta')}</span></div>
    ${D.perf.map(t => testCard(t, aud)).join('')}</section>` : ''}${falta}${badCard(D)}
   ${D.refs.length ? `<details class="fsec fdet"><summary>Como ler as faixas</summary><p>Salto e agilidade são comparados com meninos brasileiros da mesma idade (${D.refs[0].ref.age} anos no dia do teste), pela tabela PROESP-BR usada nas avaliações${clube(P) ? ' da Safor' : ''}. São 5 faixas: ${FX[aud].join(', ')}. Na tabela original, a primeira se chama "Fraco": é o nome da tabela, não uma avaliação ${at ? 'sua' : 'do seu filho'}.</p><p>Fôlego e flexibilidade são comparados com a média da turma, que pode ter atletas mais velhos. ${at ? 'Ninguém vê o seu nome na comparação dos outros.' : 'Nenhum atleta é comparado pelo nome.'} Diferenças pequenas entre avaliações não contam como melhora nem como queda, porque fazem parte da variação normal do teste.</p></details>` : ''}${crescimento}${medidas}`;
}
function tPresenca(x) {
  const { P, D, aud } = x, A = D.A, at = D.at, S = P.season, C = assInfo(D);
  const wk = S && S.weeks ? S.weeks.filter(w => w.sum > 0).slice(-10) : [], mx = Math.max(1, ...wk.map(w => w.sum)), esf = v => v < 3 ? 'leve' : v < 5 ? 'moderado' : v < 7 ? 'forte' : 'muito forte';
  const carga = wk.length >= 2 ? `<section class="fsec">${secH('Esforço nos treinos', wk[0].ms.slice(0, 7) === wk[wk.length - 1].ms.slice(0, 7) ? mesAno(wk[0].ms) : `${mesAno(wk[0].ms).split('/')[0]}–${mesAno(wk[wk.length - 1].ms)}`)}<p>Depois do treino, ${at ? 'você dá' : 'o atleta dá'} uma nota de 0 a 10 para o cansaço. Média ${at ? 'sua' : 'dele'}: <b>${fmt(S.pse, 1)}</b>, ${esf(+S.pse.toFixed(1))}, em ${S.n} ${pl(S.n, 'treino', 'treinos')} com nota. É a sensação ${at ? 'sua' : 'dele'} depois do treino; a comissão usa para dosar a carga.${at ? '' : ' Cansaço que não passa em casa? Avise a comissão.'}</p>
    <div class="fwk" role="img" aria-label="Carga por semana, de ${fmt(Math.min(...wk.map(w => w.sum)), 0)} a ${fmt(mx, 0)} unidades">${wk.map(w => `<div><i style="height:${Math.max(5, w.sum / mx * 100).toFixed(0)}%"></i><span>${w.ms.slice(8, 10)}/${w.ms.slice(5, 7)}</span></div>`).join('')}</div><p class="fnote">Cada barra soma nota × minutos de uma semana. Barra menor pode ser semana de jogo, de folga ou sem nota registrada.</p></section>` : '';
  if (!A) return `<section class="fsec">${secH('Presença')}<p>${P.catAssid ? `Ainda não temos o registro de presença ${at ? 'seu' : 'de ' + esc(D.nome)} neste período. ${at ? 'Fala' : 'Fale'} com a comissão.` : 'O relatório de presença desta categoria ainda não foi enviado pela comissão.'}${P.P || P.F ? ` Nos últimos 28 dias: ${P.P || 0} ${pl(P.P, 'presença', 'presenças')} e ${P.F || 0} ${pl(P.F, 'falta', 'faltas')}.` : ''}</p></section>${carga}`;
  return `<section class="fsec">${secH('Presença em treinos e jogos', esc(A.period || ''))}
    <div class="fpr"><p class="fbig ${C ? C.c : ''}">${pc(A)}<small>%</small></p><div><b>${C ? C.n : esc(A.cls)}</b><p>${C ? C[aud] : ''}</p></div></div>
    ${dots(A)}${dotsLg(A)}
    <p>${at ? 'Você esteve' : esc(D.nome) + ' esteve'} em <b>${A.P} de ${A.ses}</b> treinos e jogos. A meta do clube para a próxima temporada é ${D.goal}%${D.need && D.need <= 10 ? `: ${pl(D.need, 'faltou', 'faltaram')} só <b>${D.need}</b> ${pl(D.need, 'presença', 'presenças')}` : ''}.${A.catAvg != null && (!at || A.pct >= A.catAvg) ? ` A média da categoria foi ${fmt(A.catAvg, 0)}%.` : ''}</p>
    ${A.DM ? `<p class="fnote">${A.DM} ${pl(A.DM, 'sessão', 'sessões')} no departamento médico. Não ${pl(A.DM, 'conta', 'contam')} como falta.</p>` : ''}<p class="fnote">As bolinhas estão agrupadas por tipo, não por data. Falta justificada entra na conta, mas a comissão sabe o motivo.${A.source ? ` Registro: ${esc(A.source)}.` : ''}</p></section>${carga}`;
}
const rate = (n, l, lo, hi) => `<fieldset class="frate"><legend>${l}</legend><div>${[1, 2, 3, 4, 5].map(v => `<label><input type="radio" name="${n}" value="${v}" required${v === 1 ? ` aria-label="1, ${lo}"` : v === 5 ? ` aria-label="5, ${hi}"` : ''}><i>${v}</i></label>`).join('')}</div><small><span>${lo}</span><span>${hi}</span></small></fieldset>`;
const wellForm = (at, W, redo, uid) => W && !redo ? (at || W.by === uid
    ? `<div class="fdone${W.dor <= 2 ? ' al' : ''}"><b>${W.dor <= 2 ? 'Recebido. Hoje, fala com o preparador antes de treinar.' : 'Check-in de hoje feito'}</b> <span>Sono ${W.sono} · Energia ${W.fadiga} · Corpo ${W.dor} · Mente ${W.estresse} · Humor ${W.humor}</span>${at && (W.humor === 1 || W.estresse === 1) ? '<span>Dia pesado? Conta para alguém de confiança: em casa, na escola ou na comissão. Se precisar conversar, o CVV atende de graça no 188, a qualquer hora.</span>' : ''}<button class="flink" data-act="fwredo">Refazer</button></div>`
    : '<div class="fdone"><b>Check-in de hoje feito pelo atleta</b><span>As respostas vão para a comissão.</span></div>')
  : `<form id="fWell" class="fform">${rate('sono', 'Como foi o sono?', 'péssimo', 'ótimo')}${rate('fadiga', 'Energia', 'esgotado', 'com gás')}${rate('dor', 'Corpo', 'muita dor', 'sem dor')}${rate('estresse', 'Mente', 'estressado', 'tranquilo')}${rate('humor', 'Humor', 'péssimo', 'ótimo')}<button class="fbtn pri">Enviar para o preparador</button><p class="fnote">${at ? 'Quem vê as respostas é a comissão. Na tela dos seus pais aparece só que você respondeu.' : 'As respostas vão para a comissão.'}</p></form>`;
const sa = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const obsDe = i => String(i.obs || '').replace('SINAL DE ALERTA marcado.', '').trim().replace(/[.\s]+$/, '');
export const grave = d => !!d.alerta || +d.intensidade >= 7 || /cabeca|\bnuca|\btesta\b|pescoco|desmai|\bapag(uei|ou)|tont|zonz|vomit|enjo|enxerg|\bvista\b|peito(?! do pe)|torax|coracao|respir|falta de ar|formig|quebr|fratur|do lugar|sinal de alerta|testicul|\bsaco\b|nao (consigo|consegui|da pra|da para) .{0,12}(apoi|pis|and|mex)/.test(sa(`${d.local} ${d.obs}`));
const injForm = (at, I) => (I ? `<div class="fdone${I === 'grave' ? ' al' : ''}" role="alert"><b>${I === 'grave' ? (at ? 'Não treina hoje. Conta agora para um adulto e procura atendimento médico.' : 'Não deve treinar hoje. Procure atendimento médico.') : at ? 'Aviso registrado. Fala também com o preparador no treino.' : 'Aviso registrado. Fale também com o preparador.'}</b><span>O preparador só vê o aviso quando abre o app. Em urgência, ligue 192 (SAMU).</span></div>` : '') + `<form id="fInj" class="fform"><label>Onde dói<input name="local" required maxlength="120" placeholder="Ex.: tornozelo direito"></label><label>Quanto dói (0 = nada, 10 = a pior dor)<input name="intensidade" type="number" min="0" max="10" step="1" inputmode="numeric" required></label><label>O que aconteceu<textarea name="obs" rows="2" maxlength="1000"></textarea></label><label class="ck"><input type="checkbox" name="alerta" value="1"> Bati a cabeça, fiquei tonto, com falta de ar ou não consigo apoiar ou mexer</label><button class="fbtn pri">Avisar o preparador</button>${at ? '<p class="fnote">A comissão e o seu responsável veem este aviso.</p>' : ''}<p class="fnote">Avise se a dor voltou em 2 treinos seguidos, se há inchaço, se está mancando ou se dói parado. Dor forte, pancada na cabeça ou não conseguir apoiar o pé: procure atendimento médico na hora.</p></form>`;
const dor = ({ D, W, I, redo, uid }) => `<details class="fsec fdet"${I ? ' open' : ''}><summary>Avisar dor ou lesão</summary>${injForm(false, I)}</details><details class="fsec fdet"${redo ? ' open' : ''}><summary>Check-in de ${esc(D.nome)} antes do treino</summary><p>Sono, energia e dor. Se ele tem acesso próprio, deixe que ele responda.</p>${wellForm(false, W, redo, uid)}</details>`;
function tCuidados(x) {
  const { H, D, notes, W, I, redo, uid } = x, at = D.at, v = k => esc(H && H[k]);
  const avisos = `<section class="fsec">${secH('Avisos da comissão')}<div id="pNotes">${notes || '<p class="fnote">Nenhum aviso por enquanto.</p>'}</div></section>`;
  if (at) return `<section class="fsec">${secH('Como você tá hoje?', '30 segundos')}<p>Responde antes do treino. O preparador usa para ajustar a carga.</p>${wellForm(at, W, redo, uid)}</section><section class="fsec">${secH('Sentiu alguma dor?')}<p>Avisar cedo é o que evita ficar de fora.</p>${injForm(at, I)}</section>${avisos}`;
  const quem = x.quem && x.quem.length ? `<section class="fsec">${secH('Quem acompanha ' + esc(D.nome))}<ul class="fquem">${x.quem.map(q => `<li>${esc(q)}</li>`).join('')}</ul><p class="fnote">Não reconhece alguém? Avise o Marcio, que ele retira o acesso.</p></section>` : '';
  if (H && H.lock) return `${avisos}<section class="fsec">${secH('Ficha de saúde', 'preenchida')}<p>Outro responsável já preencheu a ficha de ${esc(D.nome)}. Para ver ou mudar, fale com o Marcio.</p></section>${dor(x)}${quem}`;
  return `${avisos}<section class="fsec">${secH('Ficha de saúde', H ? 'salva em ' + fdate(H.date) : '<span class="fpill warn">pendente</span>')}<p>Só você e a comissão veem. Escreva "nenhum" quando não houver. Ao salvar, você autoriza a comissão a usar estas informações para cuidar do atleta.</p><form id="fHealth" class="fform"><label>Lesões ou cirurgias (qual e quando)<textarea name="lesoes" rows="2" maxlength="1000" required>${v('lesoes')}</textarea></label><label>Asma, alergias ou outras condições<textarea name="condicoes" rows="2" maxlength="1000" required>${v('condicoes')}</textarea></label><label>Remédios em uso<input name="remedios" maxlength="500" required value="${v('remedios')}"></label><label>Contato de emergência (nome e telefone)<input name="emerg" required maxlength="200" value="${v('emerg')}"></label><button class="fbtn pri">Salvar ficha</button></form></section>
   ${dor(x)}${quem}`;
}
export const TABS = { pai: [['inicio', 'Início', 'casa'], ['evolucao', 'Evolução', 'evo'], ['presenca', 'Presença', 'pres'], ['cuidados', 'Cuidados', 'cuid']], atleta: [['inicio', 'Início', 'casa'], ['evolucao', 'Evolução', 'evo'], ['presenca', 'Presença', 'pres'], ['cuidados', 'Hoje', 'hoje']] };
export function famHTML(c) {
  const { P, role, ids, names, pv, crest } = c, aud = role === 'atleta' ? 'atleta' : 'pai', at = aud === 'atleta', D = analyze(P, aud), x = { ...c, aud, D }, L = c.L || [], _ = (D.grave = c.I === 'grave', D.dor = !!c.I || L.length > 0 || (at && !!c.W && c.W.dor <= 2)), tabs = TABS[aud], tab = tabs.find(t => t[0] === c.tab) ? c.tab : 'inicio';
  const kids = ids.length > 1 ? `<div class="fkids" role="group" aria-label="Escolher atleta">${ids.map((i, n) => `<button data-act="fkid" data-id="${esc(i)}" aria-pressed="${i === pv}">${esc(names[i] ? names[i].name.split(' ')[0] : 'Atleta ' + (n + 1))}</button>`).join('')}</div>` : '';
  return `<div class="fam" data-aud="${aud}">${c.demo ? '<p class="fdemo">Demonstração com atleta fictício. <a href="safor/">Criar meu acesso</a></p>' : ''}
   <section class="fhero${tab === 'inicio' ? '' : ' mini'}">${pitch}<div class="fhi">${kids}<p class="fey">${esc([P.catName, P.age != null ? P.age + ' anos' : '', P.pos].filter(Boolean).join(' · '))}</p><h1>${at ? `Fala, ${esc(D.nome)}!` : esc(P.name)}</h1>
     ${tab === 'inicio' && (D.perf.length || D.A) ? `<button class="fbtn lime" data-act="fstory">${ic('play')} ${at ? 'Ver minha temporada' : 'Ver a temporada em 1 minuto'}</button>` : ''}</div></section>
   <nav class="ftabs" aria-label="Seções">${tabs.map(([k, l, i]) => `<button data-act="ftab" data-t="${k}"${k === tab ? ' aria-current="page"' : ''}>${ic(i)}<span>${l}</span></button>`).join('')}</nav>
   <div class="fbody">${({ inicio: tInicio, evolucao: tEvolucao, presenca: tPresenca, cuidados: tCuidados })[tab](x)}
   ${!at && !c.demo && tab === 'inicio' ? '<button class="flink fadd" data-act="addKid">Adicionar outro filho</button>' : ''}
   <p class="ffoot">Atualizado em ${P.updatedAt ? new Date(P.updatedAt).toLocaleDateString('pt-BR') : '–'}. Preparação física: Marcio&nbsp;Patyk.${clube(P) ? '<br>Safor Academy Brasil · São José dos Pinhais, PR' : ''}</p></div></div>`;
}

/* ================= história da temporada ================= */
export function storySlides(P, aud, crest, dor) {
  const D = Object.assign(analyze(P, aud), { dor }), at = D.at, n = esc(D.nome), f = FX[aud], S = [], best = D.up.find(t => t.k !== 'quad') || D.up[0], A = D.A;
  S.push(`<div class="sc"><img class="scr" src="${crest}" alt="${clube(P) ? 'Escudo do Safor Club de Fútbol' : ''}" width="190" height="190"><p class="sk">${esc([clube(P) ? 'Safor Academy Brasil' : 'MP Performance', P.catName].filter(Boolean).join(' · '))}</p><h2>${at ? `${n}, essa é a sua temporada` : `A temporada de ${n}`}</h2><p class="ss">2026</p></div>`);
  if (A) S.push(`<div><p class="sk">Presença${A.period ? ' · ' + esc(A.period) : ''}</p><h2>${at ? 'Você apareceu em' : n + ' esteve em'} <em data-count="${A.P}">${A.P}</em> treinos e jogos</h2>${dots(A, 'anim')}${dotsLg(A)}<p class="ss">${A.pct >= D.goal ? `${pc(A)}% de presença: já na meta do clube.` : D.just ? JUST[aud] : `Foram ${pc(A)}% dos treinos e jogos. ${META(D)}`}</p></div>`);
  if (best) { const x = ti(best), jump = best.k === 'sh', u = un(best).replace(' ', '\u00a0'), w = best.b < 0 ? `${dv(best)}${u} mais rápido` : jump ? `${dv(best)}\u00a0cm mais longe` : `+${dv(best)}${u}`;
    S.push(`<div><p class="sk">Maior evolução · ${esc(x.n)}</p><h2>${jump ? (at ? 'Você saltou' : 'Saltou') + ' <em>' + w + '</em>' : best.b < 0 ? (at ? 'Você ficou' : 'Ficou') + ' <em>' + w + '</em>' : `<em>${w}</em> em ${esc(x.n.toLowerCase())}`}</h2>${jump ? jumpArc(best) : ruler(best, aud)}<p class="ss">De ${fmt(best.prev, best.d)} para ${fmt(best.val, best.d)}${un(best)}, entre ${mesAno(best.prevDate)} e ${mesAno(best.date)}.</p></div>`); }
  else if (D.perf.length && !D.cmp.length) { const t = D.perf[0]; S.push(`<div><p class="sk">Ponto de partida</p><h2>${at ? 'Sua primeira avaliação' : 'Primeira avaliação'}: <em>${fmt(t.val, t.d)}\u00a0${esc(t.u)}</em> no ${esc(ti(t).n.toLowerCase())}</h2>${t.k === 'sh' ? jumpArc(t) : ruler(t, aud)}<p class="ss">Na próxima avaliação, ${at ? 'você vai ver' : 'dá para ver'} aqui quanto evoluiu.</p></div>`); }
  const base = D.refs.length && D.refs.every(t => t.ref.i === 0), dif = D.refs.length && P.age != null && P.age !== D.refs[0].ref.age;
  if (D.refs.length) S.push(`<div><p class="sk">${dif ? `Para ${D.refs[0].ref.age} anos, a idade no dia do teste` : `Para ${D.refs[0].ref.age} anos, no Brasil`}</p><h2>${base ? (at ? 'O seu ponto de partida' : `O ponto de partida de ${n}`) : D.refs.filter(t => t.ref.i > 0).map(t => `${esc(ti(t).n)}: <em>${f[t.ref.i]}</em>`).join('<br>')}</h2>${D.refs.map(t => `<div class="srl"><span>${esc(ti(t).n)} · ${fmt(t.val, t.d)} ${esc(t.u)}</span>${ruler(t, aud)}</div>`).join('')}<p class="ss">${base ? 'Primeira de 5 faixas. Cada corpo amadurece no seu tempo; o que vale é a próxima medida.' : 'Comparação com meninos da mesma idade, pela tabela PROESP-BR. Mais à direita é melhor.'}</p></div>`);
  if (D.est && D.est.prev != null && D.est.val - D.est.prev >= 0.5) S.push(`<div><p class="sk">Crescimento</p><h2>${`${at ? 'Você cresceu' : 'Cresceu'} <em>${fmt(D.est.val - D.est.prev, 1)}\u00a0cm</em>`}</h2>${grow(D.est)}<p class="ss">${CRESCE[aud]}</p></div>`);
  if (P.coach && P.coach.comentario) S.push(`<div><p class="sk">Recado da comissão</p><blockquote>${esc(P.coach.comentario)}</blockquote><p class="ss">${esc(P.coach.por || '')}</p></div>`);
  const pn = plano(D)[0], fim = dor ? ['Primeiro, <em>cuidar da dor</em>', 'Fala com o preparador. Exercício em casa só depois que ele liberar.'] : D.just ? ['Acertar a <em>sua rotina</em>', JUST.atleta] : !D.perf.length ? ['Próximo passo: <em>fazer sua primeira avaliação</em>', 'Depois dela, os seus resultados aparecem aqui.'] : pn ? [`<em>${pn.h}</em>`, pn.p] : D.med ? ['Treino extra <em>só com liberação</em>', 'Fala com o preparador antes de treinar por conta.'] : ['Segurar o nível e <em>puxar a turma</em>', CASA._.atleta];
  const q = best ? ti(best).q : 'O que você mais gostou de aprender este ano?';
  S.push(`<div><p class="sk">${at ? 'Agora é com você' : 'Para conversar hoje'}</p><h2>${at ? fim[0] : `Pergunte a ${n}: <em>“${q}”</em>`}</h2><p class="ss">${at ? fim[1] : `${D.down.length ? `${lista(D.down.map(t => ti(t).n)).replace(/ .*/s, m => m.toLowerCase())} ${pl(D.down.length, 'ficou', 'ficaram')} abaixo da avaliação anterior: veja em Evolução. ` : ''}Elogiar o esforço funciona melhor do que cobrar o número.`}</p><button class="fbtn lime" data-s="end">${at ? 'Abrir meu painel' : 'Abrir o painel'}</button></div>`);
  return S;
}
export function openStory(slides, onEnd) {
  const prev = document.activeElement, o = document.createElement('div'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let i = 0, x0 = null;
  o.className = 'fstory'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'História da temporada');
  o.innerHTML = `<div class="sbar">${slides.map(() => '<i></i>').join('')}</div><button class="sx" data-s="end" aria-label="Fechar">${ic('x')}</button><div class="sst"></div><div class="snv"><button data-s="prev">Voltar</button><button data-s="next" class="fbtn lime">Continuar</button></div>`;
  const st = o.querySelector('.sst'), bars = [...o.querySelectorAll('.sbar i')], pv = o.querySelector('[data-s=prev]');
  const show = () => { st.innerHTML = slides[i]; st.scrollTop = 0; bars.forEach((b, k) => b.classList.toggle('on', k <= i)); const h = st.querySelector('h2,blockquote'); if (h) { h.setAttribute('aria-label', h.textContent); h.tabIndex = -1; h.focus({ preventScroll: true }); } pv.style.visibility = i ? 'visible' : 'hidden'; o.querySelector('.snv').hidden = i === slides.length - 1;
    const c = st.querySelector('[data-count]'); if (c && !still) { const to = +c.dataset.count, t0 = performance.now(), f = t => { if (!c.isConnected) return; const p = Math.min(1, (t - t0) / 1100); c.textContent = Math.round(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); } };
  const end = () => { removeEventListener('keydown', key, true); document.body.classList.remove('fst-on'); o.remove(); const alvo = prev && prev !== document.body && prev.isConnected ? prev : document.querySelector('.fam h1'); if (alvo) { if (alvo.matches('h1')) alvo.tabIndex = -1; alvo.focus({ preventScroll: true }); } onEnd && onEnd(); };
  const go = d => { const n = i + d; if (n < 0) return; if (n >= slides.length) return end(); i = n; show(); };
  const key = e => { if (e.key === 'Escape') end(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) go(1); else if (e.key === 'Tab') { const f = [...o.querySelectorAll('button')].filter(b => b.offsetParent && b.style.visibility !== 'hidden'), k = f.indexOf(document.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } else return; e.stopPropagation(); };
  o.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; e.stopPropagation(); b.dataset.s === 'end' ? end() : go(b.dataset.s === 'next' ? 1 : -1); });
  o.addEventListener('pointerdown', e => { x0 = e.clientX; }); o.addEventListener('pointerup', e => { if (x0 == null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1); });
  addEventListener('keydown', key, true); document.body.classList.add('fst-on'); document.body.appendChild(o); show();
}

/* ================= boletim em PDF (uma folha A4) ================= */
export function sheetHTML(P, crest) {
  const D = analyze(P, 'pai'), A = D.A, C = P.coach, f = FX.pai;
  return `<header><img src="${crest}" alt="" width="66" height="66"><div><p>${clube(P) ? 'Safor Academy Brasil' : 'MP Performance'} · Boletim do atleta</p><h1>${esc(P.name)}</h1><p>${esc([P.catName, P.age != null ? P.age + ' anos' : '', P.pos].filter(Boolean).join(' · '))}</p></div><p class="pd">Emitido em<br><b>${new Date().toLocaleDateString('pt-BR')}</b></p></header>
   <p class="ph">${headline(D, P)}</p>
   ${A ? `<section><h2>Presença <span>${esc(A.period || '')}</span></h2><div class="pa"><b>${pc(A)}%</b><div>${dots(A)}${dotsLg(A)}<p>${A.P} de ${A.ses} treinos e jogos. Meta para a próxima temporada: ${D.goal}%.${A.catAvg != null ? ` Média da categoria: ${fmt(A.catAvg, 0)}%.` : ''}${D.just ? ' ' + JUST.pai : ''}</p></div></div></section>` : ''}
   ${D.perf.length ? `<section><h2>Testes físicos</h2><table><thead><tr><th>Teste</th><th>${D.cmp.length ? mesAno(D.cmp[0].prevDate) : 'Antes'}</th><th>${mesAno(D.perf[0].date)}</th><th>Mudança</th><th>Para a idade</th><th>Média da turma</th></tr></thead><tbody>${D.perf.map(t => `<tr><td><b>${esc(ti(t).n)}</b> <small>${esc(t.u)}</small></td><td>${t.prev != null ? fmt(t.prev, t.d) : '–'}</td><td><b>${fmt(t.val, t.d)}</b></td><td>${t.prev == null ? (t.sus ? 'em conferência' : '1ª avaliação') : t.ch === 'up' ? '<b>melhorou</b>' : t.ch === 'down' ? 'abaixo da anterior' : 'estável'}</td><td>${t.ref ? f[t.ref.i] : '–'}</td><td>${t.avg != null ? fmt(t.avg, t.d) : '–'}</td></tr>`).join('')}</tbody></table>${D.refs.length ? `<p class="pn">"Para a idade": referência PROESP-BR, masculino, ${D.refs[0].ref.age} anos (idade no dia do teste). Agilidade: menor tempo é melhor.</p>` : ''}</section>` : ''}
   ${D.est ? `<section><h2>Crescimento</h2><p>${D.est ? `Altura ${fmt(D.est.val, 1)} cm${D.est.prev != null && D.est.val - D.est.prev >= 0.5 ? ` (+${fmt(D.est.val - D.est.prev, 1)} cm${D.est.prevDate ? ' desde ' + mesAno(D.est.prevDate) : ''})` : ''}.` : ''} ${CRESCE.pai}</p></section>` : ''}
   ${C ? coach(C) : ''}
   ${D.perf.length || A ? `<section><h2>Próximos passos</h2><ul>${D.just ? '<li>Acertar com a comissão a rotina de treinos.</li>' : D.need ? `<li>Presença: buscar ${METAP(D)}.</li>` : ''}${plano(D).map(x => `<li>${esc(ti(x.t).n)}: ${x.p}</li>`).join('')}<li>Sono de ${D.sono} por noite e 1 dia por semana sem treino nem jogo.</li></ul></section>` : ''}
   ${D.bad.length ? `<p class="pn">${lista(D.bad.map(t => esc(ti(t).n)))}: resultado em conferência pela comissão.</p>` : ''}
   <footer>Preparação física: Marcio Patyk${clube(P) ? ' · ' + DNA.join(' · ') : ''}</footer>`;
}

/* ================= demonstração (atleta fictício) ================= */
export function demoData() {
  const wk = [['2026-09-07', 2650], ['2026-09-14', 2430], ['2026-09-21', 2790], ['2026-09-28', 1890], ['2026-10-05', 2520], ['2026-10-12', 2700], ['2026-10-19', 2340], ['2026-10-26', 1980]];
  const mk = (k, l, u, d, b, prev, val, avg, pct, lo, hi) => ({ k, l, u, d, b, prev, prevDate: '2026-07-03', val, date: '2026-10-28', avg, pct, lo, hi, ref: refOf(k, val, 15.4, 'M') });
  return { v: 2, demo: true, catId: 'demo', name: 'Tomás Exemplo', catName: 'SUB 15', age: 15, pos: 'Meia', updatedAt: Date.now(), 
    tests: [mk('est', 'Estatura', 'cm', 1, 0, 170.2, 172.3, 172, 50, 158, 184), mk('sh', 'Salto horizontal', 'cm', 0, 1, 196, 212, 205, 64, 171, 243), mk('quad', 'Agilidade quadrado', 's', 2, -1, 5.98, 5.64, 5.7, 58, 5.1, 6.6), mk('vo2', 'VO2máx', 'ml/kg/min', 1, 1, 47.9, 47.1, 48.3, 41, 38, 58), mk('wells', 'Wells', 'cm', 0, 1, 31, 35, 36, 47, 18, 53)],
    assid: { P: 71, F: 9, FJ: 8, DM: 2, ses: 88, pct: 80.7, cls: 'Boa', period: 'jun–nov/2026', source: 'exemplo', goal: 80, catAvg: 69.3 },
    season: { n: 34, pse: 6.7, weeks: wk.map(([ms, sum]) => ({ ms, sum, n: 4 })) },
    coach: { por: 'Comissão técnica (exemplo)', jogos: 18, minutos: 1040, gols: 3, assist: 5, convoc: 20, notas: { tecnica: 4, tatica: 3, fisico: 4, mental: 4, comportamento: 5, compromisso: 4 }, fortes: 'Passe curto e coragem para receber entre linhas.', melhorar: 'Reagir mais rápido quando perde a bola.', meta: 'Chegar a 90% de presença e finalizar mais.', comentario: 'Tomás cresceu muito no segundo semestre. É o primeiro a chegar e puxa o grupo no aquecimento.' } };
}
