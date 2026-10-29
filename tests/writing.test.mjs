import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { parsePost } from "../src/lib/posts.js";

test("新建文章命令生成可解析草稿，支持特殊标题且不会覆盖文件或越界写入", (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "kamida-writing-"));
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.mkdirSync(path.join(directory, "src/posts"), { recursive: true });
  const script = fileURLToPath(new URL("../scripts/new-post.mjs", import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: directory, encoding: "utf8" });
  const title = 'React: "组件"\n---';
  assert.equal(run("my-post", title).status, 0);
  const file = path.join(directory, "src/posts/my-post.md");
  const source = fs.readFileSync(file, "utf8");
  const post = parsePost(source, "my-post");
  assert.equal(post.title, title);
  assert.equal(post.draft, true);
  assert.equal(run("my-post", "覆盖").status, 1);
  assert.equal(fs.readFileSync(file, "utf8"), source);
  assert.equal(run("../escape").status, 1);
  assert.equal(run("Uppercase").status, 1);
  assert.equal(fs.existsSync(path.join(directory, "src/escape.md")), false);
});
