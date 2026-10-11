import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test } from "node:test";

test("发布命令保存总结，重复运行跳过缓存，修改正文只重新生成该文章", (context) => {
  const directory = fs.mkdtempSync(path.join(process.cwd(), ".test-fixtures-"));
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.mkdirSync(path.join(directory, "src/posts"), { recursive: true });
  fs.mkdirSync(path.join(directory, "src/generated"), { recursive: true });
  fs.writeFileSync(path.join(directory, "src/generated/summaries.json"), "{}");
  for (const slug of ["first", "second"]) {
    fs.writeFileSync(path.join(directory, `src/posts/${slug}.md`), `---\ntitle: ${slug}\ndate: "2026-10-11"\n---\n正文`);
  }
  const log = path.join(directory, "requests.log");
  const mock = path.join(directory, "provider.mjs");
  fs.writeFileSync(mock, `
    import fs from 'node:fs';
    globalThis.fetch = async (url, options) => {
      if (url !== 'https://api.chatanywhere.tech/v1/chat/completions') throw new Error('Unexpected URL');
      if (options.headers.Authorization !== 'Bearer fixture-key') throw new Error('Unexpected credential');
      fs.appendFileSync(process.env.SUMMARY_TEST_LOG, 'request\\n');
      const summary = { summary: '测试摘要', highlights: ['测试要点'], tags: ['React'] };
      return Response.json({ choices: [{ message: { content: JSON.stringify(summary) } }] });
    };
  `);
  const run = () => spawnSync(process.execPath, ["--import", pathToFileURL(mock).href, fileURLToPath(new URL("../scripts/generate-summaries.mjs", import.meta.url))], {
    cwd: directory,
    env: { ...process.env, CHATANYWHERE_API_KEY: "fixture-key", SUMMARY_TEST_LOG: log },
    encoding: "utf8", timeout: 30000,
  });
  let result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(log, "utf8").trim().split("\n").length, 2);
  result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(log, "utf8").trim().split("\n").length, 2);
  fs.appendFileSync(path.join(directory, "src/posts/first.md"), "\n修改后的正文");
  result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(log, "utf8").trim().split("\n").length, 3);
  assert.equal(Object.keys(JSON.parse(fs.readFileSync(path.join(directory, "src/generated/summaries.json"), "utf8"))).length, 2);
});
