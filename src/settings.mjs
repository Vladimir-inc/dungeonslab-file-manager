import {
  MODULE_ID,
  SETTINGS,
  ACCENT_OPTIONS,
  ACCENT_CHOICES,
  VIEW_CHOICES,
  VIEW_MODES,
  WEBP_QUALITY_RANGE,
} from "./constants.mjs";

export function registerSettings() {
  game.settings.register(MODULE_ID, SETTINGS.ENTRIES, {
    scope: "world",
    config: false,
    type: Object,
    default: {},
  });

  game.settings.register(MODULE_ID, SETTINGS.TAGS, {
    scope: "world",
    config: false,
    type: Array,
    default: [],
  });

  game.settings.register(MODULE_ID, SETTINGS.PREVIEW_OPEN, {
    scope: "client",
    config: false,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, SETTINGS.RECENT_FOLDERS, {
    scope: "client",
    config: false,
    type: Array,
    default: [],
  });

  game.settings.register(MODULE_ID, SETTINGS.ACCENT_COLOR, {
    name: "FILE_MANAGER_DUNGEONS_LAB.Settings.AccentColor.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.AccentColor.Hint",
    scope: "client",
    config: true,
    type: String,
    choices: ACCENT_CHOICES,
    default: ACCENT_OPTIONS[0],
  });

  game.settings.register(MODULE_ID, SETTINGS.DEFAULT_VIEW, {
    name: "FILE_MANAGER_DUNGEONS_LAB.Settings.DefaultView.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.DefaultView.Hint",
    scope: "client",
    config: true,
    type: String,
    choices: VIEW_CHOICES,
    default: VIEW_MODES[0],
  });

  game.settings.register(MODULE_ID, SETTINGS.DISABLE_CHAT_GREETING, {
    name: "FILE_MANAGER_DUNGEONS_LAB.Settings.DisableChatGreeting.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.DisableChatGreeting.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
  });

  game.settings.register(MODULE_ID, SETTINGS.WEBP_QUALITY, {
    name: "FILE_MANAGER_DUNGEONS_LAB.Settings.WebpQuality.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.WebpQuality.Hint",
    scope: "client",
    config: true,
    type: Number,
    range: WEBP_QUALITY_RANGE,
    default: 0.9,
  });

  game.settings.register(MODULE_ID, SETTINGS.RECURSIVE_SEARCH, {
    name: "FILE_MANAGER_DUNGEONS_LAB.Settings.RecursiveSearch.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.RecursiveSearch.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, SETTINGS.SCOPED_QUICK_JUMP, {
    name: "FILE_MANAGER_DUNGEONS_LAB.Settings.ScopedQuickJump.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.ScopedQuickJump.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, SETTINGS.AUTO_WEBP_UPLOAD, {
    name: "FILE_MANAGER_DUNGEONS_LAB.Settings.AutoWebpUpload.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.AutoWebpUpload.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });
}
