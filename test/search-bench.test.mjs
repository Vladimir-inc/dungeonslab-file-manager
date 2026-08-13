import { describe, it, expect } from "vitest";
import {
  buildSearchEntries,
  searchEntries,
  fuzzyScoreLower,
  passesNameFloor,
  counters,
} from "../src/data/search-ops.mjs";

// Бенчмарк рекурсивного поиска: старый подход (fuzzy по имени и пути каждой записи - то, что
// делает filterQuickJump) против нового (маска-префильтр + порог + ярусы). Утверждения только
// о корректности, не о секундомере - CI шумный. Таблица со скоростью печатается в консоль,
// это и есть человеческий отчёт "на сколько быстрее".

// детерминированный LCG: корпус воспроизводим от прогона к прогону, никаких Math.random
function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

const ZONES = ["dungeon", "dragon-lairs", "forest", "crypt", "sewers"];
const WORDS = [
  "dragon",
  "dread",
  "drake",
  "map",
  "room",
  "crypt",
  "tower",
  "goblin",
  "orc",
  "treasure",
  "trap",
  "portal",
  "arena",
  "tavern",
  "temple",
  "ruins",
  "wyrm",
  "hydra",
  "slime",
  "altar",
];
const EXTS = ["webp", "png", "jpg", "ogg", "mp3", "json"];

function makeCorpus(size) {
  const rand = lcg(0x51ab + size);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const list = [];
  const folders = Math.max(1, Math.floor(size * 0.05));
  for (let i = 0; i < folders; i++) {
    const path = `assets/maps/${pick(ZONES)}/level-${i}`;
    list.push({ source: "data", path, name: `level-${i}`, isFolder: true });
  }
  for (let i = folders; i < size; i++) {
    const name = `${pick(WORDS)}-${i}.${pick(EXTS)}`;
    const path = `assets/maps/${pick(ZONES)}/level-${Math.floor(rand() * 20)}/${name}`;
    list.push({ source: "data", path, name, isFolder: false });
  }
  return buildSearchEntries(list);
}

// старый подход один-в-один как filterQuickJump: fuzzy зовётся на КАЖДУЮ запись, без префильтра
function baselineSearch(entries, query, limit = 200) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const NONE = -1e9;
  const scored = [];
  for (const e of entries) {
    const nameScore = fuzzyScoreLower(q, e.nl);
    const pathScore = fuzzyScoreLower(q, e.pl);
    const score = Math.max(nameScore ?? NONE, pathScore == null ? NONE : pathScore * 0.5);
    if (score !== NONE) scored.push({ e, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.e.name.length - b.e.name.length)
    .slice(0, limit)
    .map((x) => x.e);
}

const RUNS = 15;
const WARMUP = 3;

function medianMs(fn) {
  for (let i = 0; i < WARMUP; i++) fn();
  const times = [];
  for (let i = 0; i < RUNS; i++) {
    const t0 = performance.now();
    fn();
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)];
}

const QUERIES = ["dr", "dragon", "drgn", "maps/drag", "zzqx"];
const SIZES = [1_000, 10_000, 50_000];

console.log(
  `\nsearch bench: median of ${RUNS} runs after ${WARMUP} warm-ups\n` +
    `${"size".padStart(6)} | ${"query".padEnd(9)} | ${"old ms".padStart(7)} | ${"new ms".padStart(7)} | ${"speedup".padStart(7)} | maskSkips`,
);

describe("search-bench", () => {
  for (const size of SIZES) {
    it(`corpus ${size}: faster than the full fuzzy scan, same accepted name hits`, () => {
      const corpus = makeCorpus(size);
      for (const q of QUERIES) {
        // корректность: каждая запись, которую базовая линия принимает по имени
        // (подстрока или прошедший порог fuzzy), обязана оказаться в новых результатах
        const found = new Set(searchEntries(corpus, q, { limit: corpus.length }));
        for (const e of corpus) {
          if (passesNameFloor(q, e.nl, fuzzyScoreLower(q, e.nl))) {
            expect(found.has(e), `"${q}" must include ${e.path}`).toBe(true);
          }
        }

        const oldMs = medianMs(() => baselineSearch(corpus, q));
        const newMs = medianMs(() => searchEntries(corpus, q));
        counters.maskSkips = 0;
        searchEntries(corpus, q);
        const skips = counters.maskSkips;
        const speedup = oldMs / Math.max(newMs, 0.005);
        const speedupLabel = `${speedup.toFixed(1)}x`;
        console.log(
          `${String(size).padStart(6)} | ${q.padEnd(9)} | ${oldMs.toFixed(2).padStart(7)} | ` +
            `${newMs.toFixed(2).padStart(7)} | ${speedupLabel.padStart(7)} | ${skips}`,
        );

        if (size === 50_000 && q === "zzqx") {
          expect(skips).toBeGreaterThan(0.5 * corpus.length);
        }
      }
    }, 30_000);
  }
});
