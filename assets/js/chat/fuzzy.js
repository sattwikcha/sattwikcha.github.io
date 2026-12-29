// Typo-tolerant matching: Damerau-Levenshtein + a consonant "skeleton" (plawrite -> plwrt == playwright).
export function normalize(s) {
    return s
        .toLowerCase()
        .normalize('NFKD').replace(/[̀-ͯ]/g, '')
        .replace(/[’']/g, '')
        .replace(/c\+\+/g, 'cplusplus')
        .replace(/[^a-z0-9+\-./&\s]/g, ' ')
        .replace(/(^|\s)[-./]+|[-./]+(?=\s|$)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
export function damerau(a, b) {
    const al = a.length, bl = b.length;
    if (!al)
        return bl;
    if (!bl)
        return al;
    const d = Array.from({ length: al + 1 }, (_, i) => [i, ...Array(bl).fill(0)]);
    for (let j = 1; j <= bl; j++)
        d[0][j] = j;
    for (let i = 1; i <= al; i++) {
        for (let j = 1; j <= bl; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
                d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
    }
    return d[al][bl];
}
export function skeleton(w) {
    return w
        .replace(/ght/g, 't').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/q/g, 'k').replace(/x/g, 'ks')
        .replace(/[aeiouy\s\-./]/g, '')
        .replace(/(.)\1+/g, '$1');
}
/** Similarity in 0..1 between a typed word/phrase and a vocabulary entry. */
export function similarity(typed, vocab) {
    if (typed === vocab)
        return 1;
    const minLen = Math.min(typed.length, vocab.length);
    if (minLen < 4)
        return 0; // short words must match exactly
    const sk1 = skeleton(typed), sk2 = skeleton(vocab);
    if (sk1.length >= 4 && sk1 === sk2 && typed[0] === vocab[0] && Math.abs(typed.length - vocab.length) <= 2 && typed.slice(0, 2) === vocab.slice(0, 2))
        return 0.9;
    const dist = damerau(typed, vocab);
    const maxLen = Math.max(typed.length, vocab.length);
    const allowed = maxLen <= 5 ? 1 : maxLen <= 8 ? 2 : 3;
    if (dist > allowed)
        return 0;
    return 1 - dist / maxLen;
}
// Common words that must never be "corrected" into a tool name.
export const COMMON = new Set(`a an the and or but if of to in on at by for with from about as is are was were be been being am do does did done doing have has had having
  he him his she her they them their you your yours we us our i me my mine it its this that these those there here what which who whom whose
  when where why how can could should would will shall may might must not no yes any some all each every more most much many few lot lots
  tell know knows known use uses used using work works worked working experience experienced years year good great well best better nice
  please thanks thank hello hey hi morning evening night afternoon day today time role roles job jobs team teams lead leader manager
  skill skills tool tools doesnt dont isnt hes shes also just only very really still ever never maybe like want need needs show me
  sattwik kavach site page cv resume candidate person people company companies current currently now than then into over under
  security secure data cloud email mail access system systems network networks level senior junior hands handson strong deep basic
  anything something someone everything nothing other another such same different quick quickly fast slow help helps question questions
  answer answers find found give given make made take taken see seen say said look looks around stop next back start where
  change changed changes move moved leave left switch join joined join prior earlier later recent recently`.split(/\s+/));
