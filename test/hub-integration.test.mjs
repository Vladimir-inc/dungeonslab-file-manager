import { describe, it, expect, vi } from "vitest";
import { buildHubManifest, registerHubIntegration } from "../src/hub-integration.mjs";
import { registerSettings } from "../src/settings.mjs";
import { SETTINGS } from "../src/constants.mjs";
import en from "../lang/en.json";
import ru from "../lang/ru.json";

const INTERNAL_KEYS = [
  SETTINGS.ENTRIES,
  SETTINGS.TAGS,
  SETTINGS.PREVIEW_OPEN,
  SETTINGS.RECENT_FOLDERS,
];

const USER_KEYS = [
  SETTINGS.ACCENT_COLOR,
  SETTINGS.DEFAULT_VIEW,
  SETTINGS.DISABLE_CHAT_GREETING,
  SETTINGS.WEBP_QUALITY,
  SETTINGS.RECURSIVE_SEARCH,
  SETTINGS.SCOPED_QUICK_JUMP,
  SETTINGS.AUTO_WEBP_UPLOAD,
];

function collectRegistrations() {
  const registered = [];
  globalThis.game = {
    settings: {
      register(module, key, config) {
        registered.push({ module, key, config });
      },
    },
  };
  registerSettings();
  return registered;
}

function i18nGet(lang, key) {
  return key.split(".").reduce((acc, part) => (acc == null ? undefined : acc[part]), lang);
}

describe("buildHubManifest", () => {
  const manifest = buildHubManifest();

  // HubRegistry.register() бросает без непустых id и title - без этого модуль ронял бы init
  it("exposes the fields HubRegistry.register() requires", () => {
    expect(manifest.id).toBe("file-manager-dungeons-lab");
    expect(typeof manifest.title).toBe("string");
    expect(manifest.title.length).toBeGreaterThan(0);
    expect(Array.isArray(manifest.settings)).toBe(true);
  });

  it("types every view the way SettingViewV1 expects", () => {
    const byKey = Object.fromEntries(manifest.settings.map((v) => [v.key, v]));
    expect(manifest.settings.every((v) => typeof v.type === "string")).toBe(true);
    for (const key of [
      SETTINGS.DISABLE_CHAT_GREETING,
      SETTINGS.RECURSIVE_SEARCH,
      SETTINGS.SCOPED_QUICK_JUMP,
      SETTINGS.AUTO_WEBP_UPLOAD,
    ]) {
      expect(byKey[key].type).toBe("boolean");
    }
    for (const key of [SETTINGS.ACCENT_COLOR, SETTINGS.DEFAULT_VIEW]) {
      expect(byKey[key].type).toBe("select");
      expect(Object.keys(byKey[key].choices).length).toBeGreaterThan(0);
    }
    const quality = byKey[SETTINGS.WEBP_QUALITY];
    expect(quality.type).toBe("number");
    expect([quality.min, quality.max, quality.step]).toEqual([0.5, 1, 0.05]);
  });

  // choices строки хаба и choices регистрации - один объект, разъехаться не могут
  it("mirrors the choices of the registered settings", () => {
    const registered = Object.fromEntries(collectRegistrations().map((e) => [e.key, e.config]));
    for (const key of [SETTINGS.ACCENT_COLOR, SETTINGS.DEFAULT_VIEW]) {
      const view = manifest.settings.find((v) => v.key === key);
      expect(view.choices).toEqual(registered[key].choices);
    }
  });

  it("describes exactly the seven user-facing settings", () => {
    expect(manifest.settings.map((view) => view.key).sort()).toEqual([...USER_KEYS].sort());
  });

  it("gives every view the required view fields with correct types", () => {
    for (const view of manifest.settings) {
      expect(typeof view.key).toBe("string");
      expect(typeof view.label).toBe("string");
      expect(typeof view.hint).toBe("string");
      expect(typeof view.group).toBe("string");
      expect(Array.isArray(view.keywords)).toBe(true);
      expect(view.keywords.length).toBeGreaterThan(0);
      expect(view.keywords.every((keyword) => typeof keyword === "string")).toBe(true);
    }
  });

  it("does not duplicate scope/default/onChange into the view", () => {
    for (const view of manifest.settings) {
      expect(view.scope).toBeUndefined();
      expect(view.default).toBeUndefined();
      expect(view.onChange).toBeUndefined();
    }
  });

  it("does not leak internal keys", () => {
    const keys = manifest.settings.map((view) => view.key);
    for (const internal of INTERNAL_KEYS) {
      expect(keys).not.toContain(internal);
    }
  });

  it("references only keys that exist in SETTINGS", () => {
    const known = new Set(Object.values(SETTINGS));
    for (const view of manifest.settings) {
      expect(known.has(view.key)).toBe(true);
    }
  });

  it("references only keys actually registered by registerSettings()", () => {
    const registeredKeys = new Set(collectRegistrations().map((entry) => entry.key));
    for (const view of manifest.settings) {
      expect(registeredKeys.has(view.key)).toBe(true);
    }
  });

  it("has an en and ru translation for every label, hint and group key", () => {
    for (const view of manifest.settings) {
      for (const key of [view.label, view.hint, view.group]) {
        expect(i18nGet(en, key)).toBeDefined();
        expect(i18nGet(ru, key)).toBeDefined();
      }
    }
  });
});

describe("registerHubIntegration", () => {
  it("registers immediately when the hub is already loaded", () => {
    const registerModule = vi.fn();
    const once = vi.fn();
    globalThis.game = {
      modules: { get: vi.fn(() => ({ api: { apiVersion: 1, registerModule } })) },
    };
    globalThis.Hooks = { once };

    registerHubIntegration();

    expect(registerModule).toHaveBeenCalledTimes(1);
    expect(once).toHaveBeenCalledTimes(1);
  });

  it("waits for the hub ready hook when this module loads first", () => {
    const registerModule = vi.fn();
    const once = vi.fn((hook, callback) => {
      expect(hook).toBe("dungeonsLabHub.ready");
      callback({ registerModule });
    });
    globalThis.game = { modules: { get: vi.fn(() => undefined) } };
    globalThis.Hooks = { once };

    registerHubIntegration();

    expect(registerModule).toHaveBeenCalledTimes(1);
  });

  it("does nothing when the hub is absent or has an incompatible api version", () => {
    const registerModule = vi.fn();
    globalThis.game = {
      modules: { get: vi.fn(() => ({ api: { apiVersion: 2, registerModule } })) },
    };
    globalThis.Hooks = { once: vi.fn() };

    expect(() => registerHubIntegration()).not.toThrow();
    expect(registerModule).not.toHaveBeenCalled();
  });
});
