import fs from "node:fs";
import path from "node:path";
import { stringify } from "yaml";

const [slug, ...titleParts] = process.argv.slice(2);
if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  console.error("用法：npm run post:new -- my-post [文章标题]；slug 只使用小写字母、数字和连字符。");
  process.exit(1);
}
const title = titleParts.join(" ") || "请填写文章标题";
const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const file = path.join(process.cwd(), "src/posts", `${slug}.md`);
const metadata = stringify({ title, date, category: "前端", tags: [], excerpt: "", draft: true });
try {
  fs.writeFileSync(file, `---\n${metadata}---\n\n在这里开始写作。\n`, { flag: "wx" });
  console.log(`已创建草稿：${file}\n完成正文和元数据后，将 draft 改为 false 再发布。`);
} catch (error) {
  console.error(error.code === "EEXIST" ? "同名文章已存在，未覆盖。" : "创建文章失败，请检查目录和权限。");
  process.exitCode = 1;
}
