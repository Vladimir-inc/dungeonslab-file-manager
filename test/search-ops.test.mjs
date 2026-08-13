import { describe, it, expect, beforeEach } from "vitest";
import {
  charMask,
  fuzzyScoreLower,
  passesNameFloor,
  nameTier,
  buildSearchEntries,
  searchEntries,
  counters,
  NAME_FLOOR_PER_CHAR,
} from "../src/data/search-ops.mjs";

describe("charMask", () => {
  it("sets one bit per letter, folds digits into bit 26 and the rest into bit 27", () => {
    expect(charMask("abc")).toBe(0b111);
    expect(charMask("z")).toBe(1 << 25);
    expect(charMask("19")).toBe(1 << 26);
    expect(charMask("/-")).toBe(1 << 27);
    expect(charMask("a1/")).toBe((1 << 0) | (1 << 26) | (1 << 27));
  });

  it("mask of a substring is always a subset of the string mask", () => {
    const s = "maps/dungeon/level-3/room-07.webp";
    const mask = charMask(s);
    for (let i = 0; i + 3 <= s.length; i += 5) {
      const sub = s.slice(i, i + 3).toLowerCase();
      expect(charMask(sub) & mask).toBe(charMask(sub));
    }
  });
});

describe("mask prefilter", () => {
  // детерминированный LCG, чтобы тест не зависел от удачного seed Math.random
  const lcg = (() => {
    let seed = 0x2f6e2b1;
    return () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  })();
  const alphabet = "abcdefgdrgn0123456789-_/ .";

  it("never produces false negatives against fuzzyScoreLower", () => {
    const rand = (max) => Math.floor(lcg() * max);
    const randString = (len) =>
      Array.from({ length: len }, () => alphabet[rand(alphabet.length)]).join("");
    let checked = 0;
    for (let i = 0; i < 200; i++) {
      const q = randString(1 + rand(5));
      const name = randString(4 + rand(20));
      if (fuzzyScoreLower(q, name) === null) continue;
      checked += 1;
      const qMask = charMask(q);
      expect((qMask & charMask(name)) === qMask).toBe(true);
    }
    // страховка от вырожденного прогона, где совпадений вообще не нашлось
    expect(checked).toBeGreaterThan(20);
  });
});

describe("passesNameFloor", () => {
  it("always passes a plain substring hit regardless of length", () => {
    expect(passesNameFloor("dra", "a-dragon-born", null)).toBe(true);
    expect(passesNameFloor("d", "d", 8)).toBe(true);
  });

  it("rejects a scattered subsequence on a long name", () => {
    const q = "drgn";
    const name = "dxxxrxxxgxxxnxxx";
    const score = fuzzyScoreLower(q, name);
    expect(score).not.toBeNull();
    expect(score).toBeLessThan(NAME_FLOOR_PER_CHAR * q.length);
    expect(passesNameFloor(q, name, score)).toBe(false);
  });

  it("accepts a tight fuzzy hit scoring above the per-char floor", () => {
    const q = "dragn";
    const name = "dragon";
    expect(passesNameFloor(q, name, fuzzyScoreLower(q, name))).toBe(true);
  });
});

describe("nameTier", () => {
  it("0 exact, 1 prefix, 2 substring, 4 fuzzy-only", () => {
    expect(nameTier("dragon", "dragon")).toBe(0);
    expect(nameTier("drag", "dragon.webp")).toBe(1);
    expect(nameTier("ragon", "dragon.webp")).toBe(2);
    expect(nameTier("drgn", "dragon.webp")).toBe(4);
  });
});

describe("buildSearchEntries", () => {
  it("stamps entries with lowered name/path and their masks", () => {
    const [e] = buildSearchEntries([
      { source: "data", path: "Maps/Dragon%20Lair", name: "Dragon Lair", isFolder: true },
    ]);
    expect(e.nl).toBe("dragon lair");
    expect(e.pl).toBe("maps/dragon lair");
    expect(e.nm).toBe(charMask("dragon lair"));
    expect(e.pm).toBe(charMask("maps/dragon lair"));
  });
});

describe("searchEntries", () => {
  const corpus = buildSearchEntries([
    { source: "data", path: "assets/maps/dragon", name: "dragon", isFolder: true },
    {
      source: "data",
      path: "assets/maps/dragon/dragon-lair.webp",
      name: "dragon-lair.webp",
      isFolder: false,
    },
    {
      source: "data",
      path: "assets/maps/cave/ancient-dragon.webp",
      name: "ancient-dragon.webp",
      isFolder: false,
    },
    // "dread-gorgon" держит d-r-a-g-o-n субпоследовательностью, но не подстрокой - чистый fuzzy-хит
    {
      source: "data",
      path: "assets/maps/cave/dread-gorgon.webp",
      name: "dread-gorgon.webp",
      isFolder: false,
    },
    {
      source: "data",
      path: "assets/maps/dragon-road/tavern.webp",
      name: "tavern.webp",
      isFolder: false,
    },
    { source: "data", path: "audio/dragon-roar.ogg", name: "dragon-roar.ogg", isFolder: false },
  ]);

  beforeEach(() => {
    counters.scanned = 0;
    counters.maskSkips = 0;
    counters.fuzzyCalls = 0;
  });

  it("ranks exact above prefix above substring above fuzzy above path hit", () => {
    const hits = searchEntries(corpus, "dragon");
    expect(hits.map((h) => h.name)).toEqual([
      "dragon", // точное имя
      "dragon-roar.ogg", // префикс (короче - выше внутри яруса)
      "dragon-lair.webp", // префикс
      "ancient-dragon.webp", // подстрока
      "dread-gorgon.webp", // fuzzy
      "tavern.webp", // только путь
    ]);
  });

  it("scopes results to the encoded path prefix", () => {
    const hits = searchEntries(corpus, "dragon", { pathPrefix: "assets/maps/cave/" });
    expect(hits.map((h) => h.name)).toEqual(["ancient-dragon.webp", "dread-gorgon.webp"]);
    expect(searchEntries(corpus, "dragon", { pathPrefix: "nowhere/" })).toEqual([]);
  });

  it("slices to the limit", () => {
    expect(searchEntries(corpus, "dr", { limit: 2 })).toHaveLength(2);
  });

  it("returns an empty array for a blank query without touching counters", () => {
    expect(searchEntries(corpus, "   ")).toEqual([]);
    expect(counters.scanned).toBe(0);
  });

  it("counts scanned entries, mask skips and fuzzy calls", () => {
    searchEntries(corpus, "zzqx");
    expect(counters.scanned).toBe(corpus.length);
    // у "zzqx" биты, которых нет ни в одном имени, - весь корпус отсеян маской
    expect(counters.maskSkips).toBe(corpus.length);
    expect(counters.fuzzyCalls).toBe(0);
  });

  it("returns the original stamped objects, not clones", () => {
    const hits = searchEntries(corpus, "dragon");
    for (const hit of hits) expect(corpus).toContain(hit);
  });
});
