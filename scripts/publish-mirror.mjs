#!/usr/bin/env node
// Публикация публичного зеркала dungeonslab-file-manager (репозиторий, из которого
// ставят модуль): один коммит без истории разработки, как описано в процессе релиза.
// Берёт дерево master, подменяет README.md на публичный текст из mirror/README.md,
// собирает tree/commit через git plumbing (рабочая копия не трогается) и обновляет main.
// Требует настроенный remote "public" -> https://github.com/Vladimir-inc/dungeonslab-file-manager
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const idx = path.join(root, ".git", "tmp-release-index");
const git = (args, extraEnv = {}) =>
  execFileSync("git", args, {
    cwd: root,
    env: { ...process.env, ...extraEnv },
    encoding: "utf8",
  }).trim();

// Публичное зеркало подписывается аккаунтом Vladimir-inc, а не личным git-автором:
// коммит виден всем, кто ставит модуль.
const AUTHOR = {
  GIT_AUTHOR_NAME: "Vladimir-inc",
  GIT_AUTHOR_EMAIL: "Vladimir-inc@users.noreply.github.com",
  GIT_COMMITTER_NAME: "Vladimir-inc",
  GIT_COMMITTER_EMAIL: "Vladimir-inc@users.noreply.github.com",
};

const manifest = JSON.parse(git(["show", "master:module.json"]));
const readmeBlob = git(["hash-object", "-w", path.join(root, "mirror", "README.md")]);

rmSync(idx, { force: true });
const env = { GIT_INDEX_FILE: idx };
git(["read-tree", "master^{tree}"], env);
git(["update-index", "--cacheinfo", `100644,${readmeBlob},README.md`], env);
// mirror/README.md уже лежит в README.md зеркала, второй копии в дереве быть не должно.
git(["update-index", "--force-remove", "mirror/README.md"], env);
const tree = git(["write-tree"], env);
rmSync(idx, { force: true });

const commit = git(
  ["commit-tree", tree, "-m", `File Manager Dungeons Lab v${manifest.version}`],
  AUTHOR,
);
git(["push", "public", `+${commit}:refs/heads/main`]);
console.log(`mirror updated: v${manifest.version} -> ${commit}`);
