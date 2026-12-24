// Keeps nicknames short, printable and kid friendly.
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigg', 'fag', 'slut', 'whore', 'penis', 'vagina', 'porn', 'nazi', 'hitler', 'bastard', 'wank', 'twat', 'tits', 'boob', 'asshole', 'sexy', 'retard'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
export function isRude(s) { const t = s.toLowerCase().replace(/[013457@$!]/g, c => LEET[c]).replace(/[^a-z]/g, ''), u = t.replace(/(.)\1+/g, '$1'); return BAD.some(b => t.includes(b) || u.includes(b)) || /(^|\W)(ass|sex|hoe|rape|anus|cock|cum|kkk)(\W|$)/i.test(s); }
export function cleanName(s) { s = String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); return !s || isRude(s) ? 'Silly Goose' : s; }
