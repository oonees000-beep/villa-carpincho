// Filtro del chat: sin enlaces, correos, teléfonos ni usuarios de redes, y con los insultos tapados aunque los escriban raro (p.u.t.o, pvt0, puuuto).
const LINK = /(https?:|www\.|\b[\w-]+\s*\.\s*(com|net|org|ar|io|gg|me|tv|app|xyz|ly)\b|[\w.+-]+\s*@\s*[\w-]+)\S*/gi, ARROBA = /(^|\s)@[\w.]{3,}/g, TEL = /(?:\+?\d[\s().-]*){7,}/g;
const MALAS = /^(put[oa]s?|puti?t[oa]s?|hijo?deput[ao]|hdp|pelotud[oa]s?|bolud[oa]s?demierda|for+[oa]s?|conchud[oa]s?|concha|chup(a|ame)la|mog[oó]lic[oa]s?|trol[oa]s?|marac[oa]s?|maric[oó]n(es)?|mierda|verga|pij[ao]s?|pit[oó]n?chico|culiad[oa]s?|culo|tetas?|porno\w*|sexo|nudes?|suicidate|matate|violar\w*|nig+[ea]r?|fag+ot|fuck\w*|bitch\w*|cunt|dick|pus+y|whore)$/;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', v: 'v' };
const llano = w => w.replace(/^[^\p{L}\p{N}@$]+|[^\p{L}\p{N}@$]+$/gu, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[013457@$!]/g, c => LEET[c]).replace(/[^a-z]/g, ''), mala = w => { const q = llano(w); if (q.length < 3) return false; const u = q.replace(/(.)\1+/g, '$1'); return MALAS.test(q) || MALAS.test(u) || MALAS.test(u.replace(/v/g, 'u')); };
const tapar = w => '*'.repeat(Math.min(6, [...w].length));
export const filtrar = v => { let t = String(v).normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 90).replace(LINK, '···').replace(ARROBA, '$1···').replace(TEL, '···');
  t = t.replace(/(?<![\p{L}\p{N}])[\p{L}\p{N}@$!](?:[\s.\-_*]+[\p{L}\p{N}@$!](?![\p{L}\p{N}])){2,}/gu, s => mala(s) ? tapar(s) : s).replace(/la concha de tu \S+|hij[oa]s? de (mil )?put[ao]s?/giu, tapar);
  return t.replace(/[^\s,;:?¿¡]+/g, w => mala(w) ? tapar(w) : w); };
