---
title: "从 CoPaw 到 QwenPaw：本地 AI 助手的安装与模型配置"
date: "2026-02-08"
updated: "2026-10-11"
tags: ["AI", "开发工具", "本地部署", "QwenPaw"]
category: "开发工具"
excerpt: "依据当前官方文档整理 QwenPaw（原 CoPaw）的安装、初始化与模型配置，区分本地运行和本地推理，并提供首次使用的验证方法。"
---

本地部署 AI 助手，首先要区分两件事：助手程序运行在哪里，模型推理发生在哪里。程序装在电脑上，并不代表所有内容都不会离开电脑；连接云端模型时，请求中的内容仍会发送到模型服务商。

> 本文于 2026-10-11 核对更新。原 CoPaw 官方仓库地址目前重定向到 QwenPaw，本文按当前名称和文档整理，保留原文章 URL。以下是文档核对后的操作指南，不代表已在所有系统和硬件上实测。[官方仓库](https://github.com/agentscope-ai/QwenPaw)

## 先选择模型运行方式

| 方式 | 助手程序 | 模型推理 | 主要准备 |
| --- | --- | --- | --- |
| 本地运行 + 云端模型 | 本机 | 服务商 | API Key、网络与调用额度 |
| 本地运行 + 本地模型 | 本机 | 本机模型服务 | 模型文件与足够的硬件资源 |

本地模型无需云端推理 API Key，但安装、下载模型和联网工具仍可能需要网络。是否能够完全离线，要逐项检查模型、搜索、消息渠道和第三方工具，而不能仅凭“本地部署”判断。

首次使用建议先跑通控制台和一种模型，再接入消息渠道与自动化任务，便于定位问题。

## 1. 准备独立的 Python 环境

当前项目要求 Python `>=3.11,<3.14`，即 3.11 至 3.13。硬件需求主要由模型大小、量化方式和上下文长度决定，不能用一个固定内存数字保证所有模型可用。参见 [项目依赖声明](https://github.com/agentscope-ai/QwenPaw/blob/main/pyproject.toml)。

下面假设 `python` 已指向受支持的 Python。先检查版本，再创建虚拟环境：

```bash
python --version
python -m venv .venv
```

Windows PowerShell 激活环境：

```powershell
.\.venv\Scripts\Activate.ps1
```

macOS / Linux 激活环境：

```bash
source .venv/bin/activate
```

两种激活方式根据系统择一。若 PowerShell 的执行策略阻止激活，可以使用 `.\.venv\Scripts\python.exe` 和 `.\.venv\Scripts\qwenpaw.exe` 的完整路径执行后续命令，不必为了这一步全局关闭执行策略。

## 2. 安装、初始化并启动

激活后执行：

```bash
python -m pip install qwenpaw
qwenpaw init --defaults
qwenpaw app
```

`init --defaults` 创建默认配置，不代表模型已经配置完成。初次启动后打开 `http://127.0.0.1:8088/`，继续设置模型。安装发行包时，不需要照搬源码开发中的前端构建步骤，也不需要自行创建 PostgreSQL 或运行不存在的 `manage.py`。参见 [官方快速开始](https://github.com/agentscope-ai/QwenPaw/blob/main/website/public/docs/quickstart.en.md)。

如果已经有旧配置，先查看当前版本的迁移说明和备份方式，不要直接用强制初始化覆盖。需要复现环境时，记录实际安装版本：

```bash
python -m pip show qwenpaw
qwenpaw --help
```

## 3. 在控制台配置模型

进入 **Settings → Models**，配置供应商与模型，并设置默认模型。至少要有一个可用模型，控制台打开本身不代表可以正常对话。

使用云端模型时，选择实际供应商，填写它的 API Key，并测试所选模型是否可用。不要把密钥写进文章、截图或仓库。

使用本地模型时，可以选择官方支持的 QwenPaw Local、Ollama 或 LM Studio。先确认模型服务已经运行，再检查连接地址与模型名称；Ollama 和 LM Studio 需要单独安装。当前文档对上下文长度等选项有要求，应结合显存、内存和实际模型逐项配置。参见 [官方模型配置](https://github.com/agentscope-ai/QwenPaw/blob/main/website/public/docs/models.en.md)。

模型下载完成、服务连接成功、模型可正常生成，是三个不同的检查点。只测试连接还不足以证明长上下文和工具调用都能工作。

## 4. 用一个小任务验证完整链路

第一次对话可以使用公开的短代码，例如：

```text
解释下面函数的输入、输出和一个边界情况。只分析，不执行命令，也不修改文件：

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}
```

收到回答后，再确认当前选择的是哪个模型、请求走本地还是云端。接着用一个隔离的示例目录测试文件读取；需要修改时，检查差异和运行结果。

测试应从小任务逐步扩大：短文本对话能排查模型连接，文件分析能验证工具权限，修改与运行则能验证更完整的工作流。它们不能相互替代。

## 5. 扩展能力时从 Skills 开始

当前项目通过 Skills 等机制扩展任务能力，可以从控制台管理。自定义技能通常以 `SKILL.md` 描述任务规则，并按需要附带脚本或资源；原教程中的 `from copaw.skill import Skill` 不能当作当前官方接口使用。实际目录和启用方式请参考 [官方 Skills 文档](https://github.com/agentscope-ai/QwenPaw/blob/main/website/public/docs/skills.en.md)。

例如，代码检查技能可以规定读取目标文件、列出问题、提出修改，再执行项目已有检查。不要仅写“完成重构”，应明确允许访问的目录、预期输出和验证方式。

## 常见问题如何定位？

| 现象 | 优先检查 |
| --- | --- |
| qwenpaw 命令不存在 | 虚拟环境是否激活，pip 与 python 是否来自同一环境 |
| 安装失败 | Python 版本、安装错误日志、平台依赖和网络 |
| 控制台打不开 | 进程是否启动成功、端口和监听地址 |
| 对话失败 | 默认模型、模型名称、API Key 或本地模型服务 |
| 本地生成很慢 | 模型大小、上下文长度、硬件加速和资源占用 |

端口占用时可以在确认当前版本支持参数后换一个本地端口：

```bash
qwenpaw app --help
qwenpaw app --host 127.0.0.1 --port 8089
```

浏览器地址相应改为 `http://127.0.0.1:8089/`。这些参数可在 [官方启动命令源码](https://github.com/agentscope-ai/QwenPaw/blob/main/src/qwenpaw/cli/app_cmd.py)核对。没有必要先结束不明进程、删除模型或重置数据库。

## 日常使用要记录什么？

记录软件版本、模型名称、关键配置和验证任务，更新前保存配置与需要保留的数据。保持控制台只在预期的本地范围可访问；需要远程接入时，另行配置认证与网络访问控制。

“服务启动成功”“模型调用成功”“能完成目标任务”是三层结果。只有逐层验证，才能判断这套助手是否适合当前开发环境。
