// Чистая механика поиска по индексу файлов/папок (перенесена из Spotlight-подобного матчера):
// битовая маска-префильтр, порог релевантности имени, ярусы совпадений. Без глобалов Foundry -
// модуль полностью тестируем.

// browse() hands back percent-encoded paths, so anything shown to a human or sent to an endpoint
// that does not decode on its own (the upload route) has to go through this first
export function decodePath(path) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

const WORD_BOUNDARY = /[\s/_\-.]/;

// классический субпоследовательный fuzzy (как Ctrl+P в редакторах): все буквы запроса должны
// встретиться по порядку; бонусы за подряд идущие буквы, старт слова и цельную подстроку,
// штраф за разрывы. null - не совпало. Ожидает уже пониженные строки - горячий путь поиска.
// ponytail: жадный поиск слева направо, не DP-оптимум - на именах файлов разница не ощущается
export function fuzzyScoreLower(q, t) {
  if (!q) return 0;
  let score = 0;
  let ti = 0;
  let prevMatch = -2;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found === -1) return null;
    score += 1;
    if (found === prevMatch + 1) score += 5;
    if (found === 0 || WORD_BOUNDARY.test(t[found - 1])) score += 3;
    score -= Math.min(found - ti, 3) * 0.3;
    prevMatch = found;
    ti = found + 1;
  }
  if (t.includes(q)) score += q.length;
  return score;
}

// 32-bit char mask: bits 0-25 = a-z, bit 26 = any digit, bit 27 = anything else.
// (qMask & tMask) !== qMask proves the query CANNOT be a subsequence of the text:
// exact necessary condition, zero false negatives, ~96% of entries skipped before scoring.
export function charMask(lower) {
  let m = 0;
  for (let i = 0; i < lower.length; i++) {
    const c = lower.charCodeAt(i);
    if (c >= 97 && c <= 122) m |= 1 << (c - 97);
    else if (c >= 48 && c <= 57) m |= 1 << 26;
    else m |= 1 << 27;
  }
  return m;
}

export const NAME_FLOOR_PER_CHAR = 3;

// отсекает размазанные субпоследовательности на длинных именах: подстрока проходит всегда,
// fuzzy - только если набрал не меньше floor очков за букву запроса
export function passesNameFloor(lowerQuery, lowerName, score) {
  if (lowerName.includes(lowerQuery)) return true;
  return score !== null && score >= NAME_FLOOR_PER_CHAR * lowerQuery.length;
}

// ярусы релевантности имени (3 нет: в Spotlight это full-text, у файлов его не существует)
export function nameTier(lowerQuery, lowerName) {
  if (lowerName === lowerQuery) return 0;
  if (lowerName.startsWith(lowerQuery)) return 1;
  if (lowerName.includes(lowerQuery)) return 2;
  return 4;
}

// пониженные строки и маски считаются ОДИН раз при (пере)сборке корпуса, а не на каждое нажатие;
// записи штампуются на месте - этими же объектами пользуется палитра Ctrl+P
export function buildSearchEntries(list) {
  for (const e of list) {
    e.nl = e.name.toLowerCase();
    e.nm = charMask(e.nl);
    e.pl = decodePath(e.path).toLowerCase();
    e.pm = charMask(e.pl);
  }
  return list;
}

// счётчики скана для бенчмарка: без веток-конфигов, тесты сбрасывают вручную
export const counters = { scanned: 0, maskSkips: 0, fuzzyCalls: 0 };

// поиск по поддереву: префильтр по пути, маска отсекает заведомые промахи до вызова fuzzy,
// путь матчится только литеральной подстрокой (fuzzy по путям - это шум). Сортировка по ярусу,
// очкам и длине имени; возвращаются исходные записи - украшает вызывающий код
export function searchEntries(entries, query, { limit = 200, pathPrefix = "" } = {}) {
  const q = (query ?? "").trim().toLowerCase();
  if (!q) return [];
  const qMask = charMask(q);
  const hits = [];
  for (const e of entries) {
    if (pathPrefix && !e.path.startsWith(pathPrefix)) continue;
    counters.scanned += 1;
    let hit = null;
    if (q.length <= e.nl.length && (qMask & e.nm) === qMask) {
      counters.fuzzyCalls += 1;
      const s = fuzzyScoreLower(q, e.nl);
      if (passesNameFloor(q, e.nl, s)) hit = { e, tier: nameTier(q, e.nl), score: s };
    } else {
      counters.maskSkips += 1;
    }
    // совпадение по пути - ярус 4 со счётом q.length: ниже любого именного хита того же яруса
    if (!hit && (qMask & e.pm) === qMask && e.pl.includes(q)) {
      hit = { e, tier: 4, score: q.length };
    }
    if (hit) hits.push(hit);
  }
  hits.sort((a, b) => a.tier - b.tier || b.score - a.score || a.e.name.length - b.e.name.length);
  return hits.slice(0, limit).map((h) => h.e);
}
