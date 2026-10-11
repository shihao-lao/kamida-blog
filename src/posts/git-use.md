---
title: "Git 团队协作：从功能分支到合并请求"
date: "2025-12-14"
updated: "2026-10-11"
tags: ["Git", "团队协作"]
category: "开发工具"
excerpt: "沿着功能开发的实际顺序，讲清 clone、fetch、提交、推送、同步与冲突处理，并区分个人分支和共享分支的操作边界。"
---

团队协作中的 Git 流程，核心是让每次修改可追踪、可审查，并在合并前完成验证。分支名称和发布方式由团队决定，不是所有仓库都需要 `dev`、`release`、`hotfix`。

本文以 `main` 为目标分支演示。若团队通过 `dev` 集成功能，可以将流程中的目标分支替换为 `dev`，再按团队发布规则进入 `main`。

## clone 和 fetch 分别做什么？

第一次获取仓库使用 `clone`。以下两种地址择一，仓库地址需要替换为真实地址。

```bash
git clone https://github.com/<org>/<repo>.git my-project
# 或：git clone git@github.com:<org>/<repo>.git my-project
cd my-project
```

`clone` 会创建本地仓库、下载历史，并通常检出默认分支，所以它会创建工作区文件。已有仓库需要更新远程分支信息时使用 `fetch`：

```bash
git fetch origin
```

`fetch` 更新 `origin/main` 等远程跟踪引用，不会自动把这些提交合并到当前分支，也不会直接改动当前工作区。参见 [Git 的 clone 文档](https://git-scm.com/docs/git-clone)和 [fetch 文档](https://git-scm.com/docs/git-fetch)。

## 开始开发：先确认基线

```bash
git status
git switch main
git pull --ff-only origin main
git switch -c feature/add-language-switch
```

切换前先检查未提交修改。若本地已经存在另一个功能分支，不要把它的未提交内容混进新任务。

`--ff-only` 只接受快进更新：本地没有独有提交时，把分支指针移动到远程的新位置。如果本地与远程已经分叉，它会停止，让你先检查原因，而不是意外创建合并提交。参见 [Git 的 pull 文档](https://git-scm.com/docs/git-pull)。

## 提交前：检查真正要保存的修改

```bash
git diff
git add src/components/LanguageSwitcher.jsx
git diff --cached
git commit -m "feat: add language switch"
```

示例文件路径需按项目替换。按文件暂存可以减少把调试文件、环境配置或无关改动一起提交的机会。提交前运行项目约定的检查，例如这个博客中的：

```bash
npm run lint
npm run test
npm run build
```

提交信息应说明这次修改的目的。`feat`、`fix`、`docs`、`refactor` 等前缀来自 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)，是否强制采用取决于仓库约定。

## 推送并发起 PR 或 MR

```bash
git push -u origin feature/add-language-switch
```

`-u` 设置上游分支，后续在此分支上通常可以直接使用 `git push`。然后在 GitHub 或 GitLab 发起合并请求：源分支为功能分支，目标为团队规定的集成分支。

合并说明建议包含三个部分：解决了什么问题、修改后如何使用、已经完成哪些验证。不要把“本地构建成功”写成“线上已经验证”。

如果目标分支启用了保护规则，应通过平台审核和 CI 后合并。直接在本地合并并推送 `main` 不是这套流程的必要步骤。

## 开发期间如何同步目标分支？

先更新远程引用，再选择团队允许的方式。下面两种方式择一，不需要连续执行。

```bash
git fetch origin

# 方式一：保留已有提交，以合并提交整合最新 main
git merge origin/main
```

如果这是自己独占的功能分支，且团队允许整理提交历史，也可以使用：

```bash
git fetch origin
git rebase origin/main
```

`merge` 保留既有提交，`rebase` 把当前分支的提交重新应用到新基线上，会改变这些提交的标识。多人共享的分支不应未经协商改写历史。若已经推送过的个人分支经过 rebase，普通推送可能被拒绝；确认远程没有他人的新提交后，可按团队规则使用 `git push --force-with-lease`。它有检查保护，但仍是改写远程历史的操作。参见 [Git 的 rebase 文档](https://git-scm.com/docs/git-rebase)。

## 冲突处理：先确认当前进行的操作

```bash
git status
git diff
```

打开冲突文件，理解两边修改，保留最终需要的逻辑并移除冲突标记。冲突消失只代表 Git 能继续，代码是否正确仍需运行检查。

完成合并冲突后：

```bash
git add <resolved-file>
git merge --continue
```

完成 rebase 冲突后：

```bash
git add <resolved-file>
git rebase --continue
```

若决定放弃本次整合，分别使用 `git merge --abort` 或 `git rebase --abort`。操作前保持工作区干净，有助于避免原有未提交修改与冲突处理混在一起。

## 合并之后再清理分支

平台完成合并后，先切换回目标分支并更新：

```bash
git switch main
git pull --ff-only origin main
git branch -d feature/add-language-switch
```

如果平台使用 squash 或 rebase merge，本地 `-d` 可能无法判断旧提交已进入目标分支而拒绝删除。此时先核对 PR 与目标分支中的结果，不要习惯性改成强制删除。远程分支可以使用平台的合并后删除功能，或确认无人继续使用后删除。

## 常见问题速查

| 现象 | 先检查 | 处理方向 |
| --- | --- | --- |
| push 提示 non-fast-forward | fetch 后查看本地与上游提交 | 整合远程提交，避免直接强推 |
| 找不到远程分支 | git branch -r | fetch 后确认远程和分支名 |
| 切换分支被拒绝 | git status | 先提交当前任务，或按需暂存修改 |
| pull --ff-only 失败 | 本地是否有独有提交 | 检查分叉原因，再决定 merge 或 rebase |

排查历史可以使用 `git log --oneline --graph --all --decorate`。保持功能分支聚焦、小步提交、明确合并目标，比记住某套固定分支名称更有帮助。



