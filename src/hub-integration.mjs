import {
  MODULE_ID,
  SETTINGS,
  ACCENT_CHOICES,
  VIEW_CHOICES,
  WEBP_QUALITY_RANGE,
} from "./constants.mjs";

// Identifiers owned by dungeons-lab-hub; the hook fires with the hub api as its single argument.
const HUB_MODULE_ID = "dungeons-lab-hub";
const HUB_READY_HOOK = "dungeonsLabHub.ready";

const GROUP = {
  APPEARANCE: "FILE_MANAGER_DUNGEONS_LAB.Hub.Group.Appearance",
  SEARCH: "FILE_MANAGER_DUNGEONS_LAB.Hub.Group.Search",
  FILES_UPLOAD: "FILE_MANAGER_DUNGEONS_LAB.Hub.Group.FilesUpload",
  MISC: "FILE_MANAGER_DUNGEONS_LAB.Hub.Group.Misc",
};

// Views only describe presentation; scope/type/default/onChange stay in src/settings.mjs.
// Internal keys (entries/tags/previewOpen/recentFolders) are deliberately absent.
const VIEWS = [
  {
    key: SETTINGS.ACCENT_COLOR,
    type: "select",
    choices: ACCENT_CHOICES,
    label: "FILE_MANAGER_DUNGEONS_LAB.Settings.AccentColor.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.AccentColor.Hint",
    group: GROUP.APPEARANCE,
    keywords: ["color", "цвет", "accent", "акцент", "highlight", "выделение", "theme", "тема"],
  },
  {
    key: SETTINGS.DEFAULT_VIEW,
    type: "select",
    choices: VIEW_CHOICES,
    label: "FILE_MANAGER_DUNGEONS_LAB.Settings.DefaultView.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.DefaultView.Hint",
    group: GROUP.APPEARANCE,
    keywords: [
      "view",
      "вид",
      "layout",
      "раскладка",
      "grid",
      "сетка",
      "list",
      "список",
      "compact",
      "компактный",
      "portrait",
      "портрет",
    ],
  },
  {
    key: SETTINGS.DISABLE_CHAT_GREETING,
    type: "boolean",
    label: "FILE_MANAGER_DUNGEONS_LAB.Settings.DisableChatGreeting.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.DisableChatGreeting.Hint",
    group: GROUP.MISC,
    keywords: [
      "greeting",
      "приветствие",
      "chat",
      "чат",
      "welcome",
      "сообщение",
      "message",
      "disable",
      "отключить",
    ],
  },
  {
    key: SETTINGS.WEBP_QUALITY,
    type: "number",
    ...WEBP_QUALITY_RANGE,
    label: "FILE_MANAGER_DUNGEONS_LAB.Settings.WebpQuality.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.WebpQuality.Hint",
    group: GROUP.FILES_UPLOAD,
    keywords: [
      "webp",
      "вебп",
      "quality",
      "качество",
      "compress",
      "сжатие",
      "convert",
      "конвертация",
      "image",
      "картинка",
      "size",
      "размер",
    ],
  },
  {
    key: SETTINGS.RECURSIVE_SEARCH,
    type: "boolean",
    label: "FILE_MANAGER_DUNGEONS_LAB.Settings.RecursiveSearch.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.RecursiveSearch.Hint",
    group: GROUP.SEARCH,
    keywords: [
      "search",
      "поиск",
      "recursive",
      "рекурсивный",
      "index",
      "индекс",
      "nested",
      "вложенные",
      "folders",
      "папки",
      "subfolders",
      "подпапки",
    ],
  },
  {
    key: SETTINGS.SCOPED_QUICK_JUMP,
    type: "boolean",
    label: "FILE_MANAGER_DUNGEONS_LAB.Settings.ScopedQuickJump.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.ScopedQuickJump.Hint",
    group: GROUP.SEARCH,
    keywords: [
      "search",
      "поиск",
      "jump",
      "переход",
      "palette",
      "палитра",
      "quick",
      "быстрый",
      "folder",
      "папка",
      "scope",
      "ограничение",
    ],
  },
  {
    key: SETTINGS.AUTO_WEBP_UPLOAD,
    type: "boolean",
    label: "FILE_MANAGER_DUNGEONS_LAB.Settings.AutoWebpUpload.Name",
    hint: "FILE_MANAGER_DUNGEONS_LAB.Settings.AutoWebpUpload.Hint",
    group: GROUP.FILES_UPLOAD,
    keywords: [
      "webp",
      "вебп",
      "upload",
      "загрузка",
      "convert",
      "конвертация",
      "image",
      "картинка",
      "compress",
      "сжатие",
      "auto",
      "автоматически",
    ],
  },
];

export function buildHubManifest() {
  return {
    id: MODULE_ID,
    title: "FILE_MANAGER_DUNGEONS_LAB.Title", // обязателен: registry.register() без него бросает
    icon: "fa-solid fa-folder-open", // тот же значок, что у кнопки менеджера в сайдбаре
    settings: VIEWS,
  };
}

export function registerHubIntegration() {
  const manifest = buildHubManifest();
  const hub = game.modules.get(HUB_MODULE_ID)?.api;
  if (hub?.apiVersion === 1) hub.registerModule(manifest);
  Hooks.once(HUB_READY_HOOK, (api) => api.registerModule(manifest));
}
