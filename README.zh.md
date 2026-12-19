# 归档会话清理

[English](README.md)

一个面向 **DeepSeek Harness（DSH）** 的社区插件，只增加一个聚焦的动作：**永久删除已归档的 Session**。

> 这是独立的社区项目，不是 DeepSeek 官方插件。

> **安装状态：本插件目前尚未发布到 npm。** 请先按下面的 GitHub 方式安装。npm 一节是为了以后可能的发布保留的；真正发布后会更新本 README。

![已归档会话的右键菜单，底部为红色“删除已归档会话…”](docs/screenshots/context-menu-zoom.png)

![永久删除确认对话框](docs/screenshots/confirm-dialog-zoom.png)

## 使用方法

1. **安装并启用插件**（见[安装](#安装)）。
2. **先显示已归档会话。** DSH 默认隐藏它们。在侧栏点击工作区标题右侧的 **视图选项**（滑杆图标），在 **筛选会话** 下选择 **全部对话（显示已归档）** 或 **仅显示已归档**。
3. **打开删除入口。** 在已归档会话行上右键，或点击行尾的 **更多（…）**。在菜单底部、内置 **取消归档** 之后，点击红色的 **删除已归档会话…**。
4. **核对并确认。** 对话框会显示会话标题和删除范围。点击 **永久删除** 执行删除，点击 **改为取消归档** 保留会话并恢复到普通列表，或点击 **取消** / 按 Esc。
5. **查看结果。** 成功后该行消失并显示提示。如果日志已删除、但其他关联数据清理失败，会显示非成功样式提示，并在浏览器控制台记录详情。

入口只会出现在已归档会话上。未归档会话没有入口，直接发请求也会被 Host 拒绝。内置归档筛选仅用于列出和定位归档，不是内容查看器；DSH `0.3.0-rc.4` 中需先取消归档才能阅读会话内容。

插件是附加式的：不覆盖已有菜单项，不修改归档筛选，没有自定义设置或后台服务。禁用或卸载 bundle，额外入口就会消失。

## 安装

这是一个标准的 DSH bundle：Host 入口 + 浏览器入口。

### 从 GitHub 安装（当前可用）

1. 在 DSH 打开 **插件** 页面，选择 **添加插件**。
2. 填入本仓库的 GitHub 地址，例如：

   ```text
   https://github.com/<github-user>/dsh-session-archive-cleaner
   ```

   把 `<github-user>` 换成你的 GitHub 用户名或组织名。也可以从 GitHub 仓库的 **Code** 按钮复制地址。
3. 安装 bundle 并保持启用。**插件** 页面应出现名为 **归档会话清理 / Session archive cleaner** 的新 bundle。

如需固定到某次提交的可复现安装，可使用 DSH 的 Git 规格，并写完整的 40 位提交哈希：

```text
git+https://github.com/<github-user>/dsh-session-archive-cleaner.git#<full-commit-sha>
```

没有配置项，也不需要填写凭据。如果所用的 DSH 版本尚不支持内置的 Git 安装，或仓库暂时无法访问，可使用下面的“从本地源码安装”。

### 从 npm 安装（计划中，尚未发布）

> **目前不可用：** `dsh-session-archive-cleaner` 尚未发布到 npm。本节只为将来可能的发布保留，现在请使用 GitHub 安装。

将来发布后，在 DSH 打开 **插件 → 添加插件**，按包名安装（可带 `@版本`）：

```text
dsh-session-archive-cleaner
```

### 从本地源码安装（开发）

下载或克隆本仓库到本地，在 DSH 的 **插件 → 添加插件** 选择本仓库目录。首次安装后，开发时修改源码并重新加载插件即可。

安装完成后，插件列表中会多出一行 **删除已归档会话 / Delete archived sessions**。

## 删除对话框

确认对话框会显示会话标题并说明删除不可恢复。**取消** 是初始键盘焦点，Tab 会被限制在对话框内，Esc 可关闭对话框；失败提示出现后焦点回到重试按钮。对话框同时提供 **改为取消归档**，作为可恢复的替代操作。

## 会删除什么

- 该 Session 自己的 JSONL 日志目录（包括所有已保存的格式版本）。
- 它在工作区顺序中的成员记录，以及归档、置顶集合中的引用。
- DSH storage domain 中该 Session 的投影缓存记录。
- 如果 DSH 启用了持久化会话全文搜索索引，会立即触发对账，丢弃该会话的索引记录。Desktop 默认使用关闭的内存搜索配置，此时没有索引需要清理。
- 通过 DSH 的会话列表移除事件让已打开的浏览器列表刷新。

## 不会删除什么

- 工作区目录里的文件。
- DSH 附件库中已保存的图片或文件副本。附件可能被多个会话共享，本插件不直接删除共享对象。
- 其他 Session，包括隐藏的子代理会话。这里只删除选中的单个会话，不递归。
- 外部备份，以及已经导出或上传到别处的会话内容。

删除不可恢复，没有回收站或撤销；归档才是可恢复的隐藏方式。

## 工作方式

- **Host：** `index.js` 提供一个与 Typert 兼容的小型 Remote 服务 `sessionArchiveCleaner`，只有一个端点 `sessionArchiveCleaner/delete`。`lib/archive-delete.js` 重新校验归档状态，通过现有所有者生命周期释放仍在内存中的已归档会话，删除该会话自己的目录，清理 DSH 关联状态，并把非致命的清理问题作为警告返回。
- **浏览器：** `client.js` 仅使用 DSH 的公开 context-menu 注册表、图标 slot、overlay slot、locale 服务，以及现有的 Workspace/Session 服务。它只添加带命名空间的菜单动作和对话框，不导入 Harness 客户端组件包，不读取其他插件 DOM。
- **打包：** `cordis.patch.yml` 只插入一个 bundle 行，不覆盖任何 DSH 自带行；`package.json` 声明 `dsh.bundle.patch` 与 `dsh.client`。

对仍存活的已归档会话，Host 会在动日志之前通过当前 Agent-loop 的所有者生命周期完成取消和排空，避免关闭写入句柄后又写回文件。如果找不到这个生命周期能力，会在删除任何文件**之前**拒绝。这是实现中最依赖 DSH 版本的部分。

## 兼容性

- **实际测试：** Windows 上的 DSH Desktop `0.3.0-rc.4`，使用内置工作区侧栏与 context menus。
- **需要：** 带工作区侧栏和 context menus 的 DSH Desktop 或 Web profile。CLI-only、无 Web UI 的 profile 没有可显示入口的位置。
- `engines.dsh` 目前为 `^0.3.0-rc.4`。DSH 仍是早期版本，升级后需要重新测试后再依赖本插件。
- Node.js `>=20.11` 只用于开发和测试；插件运行在 DSH 内部，没有运行时依赖，也没有构建步骤。
- 释放存活会话依赖当前的 Agent 生命周期效果和 Remote 源码模式发现。未来 DSH 改动它们时，插件设计为拒绝删除而不是猜测；若升级需要绝对保证没有第三方入口，先禁用插件，升级后再复查兼容性。

## 开发

```powershell
npm run check       # Host、清理辅助模块、浏览器 bundle 的语法检查
npm test            # 清理规则与 Host 注册的单元测试
npm run pack:check  # 检查 npm 包内容
```

仓库使用纯 ESM JavaScript，没有转译器，没有运行时依赖。测试使用 Node 内置测试运行器与临时目录。

```text
dsh-session-archive-cleaner/
├─ package.json              npm 元数据、脚本、dsh.bundle / dsh.client 声明
├─ cordis.patch.yml          只插入一个 bundle 行；不覆盖任何配置
├─ index.js                  Host Remote 服务，并转换为线上错误形状
├─ lib/archive-delete.js     带保护的文件/日志/工作区/缓存清理
├─ client.js                 右键菜单动作、确认框、图标、提示和本地化
├─ locale/                   插件列表的英文与中文显示信息
├─ icon.svg                  原创插件图标
├─ test/                     Host 单元测试与注册测试
├─ docs/screenshots/         真实 Desktop UI 截图（仅使用测试会话）
├─ README.md / README.zh.md  中英文文档
└─ .github/                  issue 模板、PR 模板和 CI
```

添加扩展时保持附加式和带命名空间的贡献 ID；不要删除或覆盖已有菜单项，也不要打包或导入第二份 React 或 DSH 核心运行时。审查清单见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 安全与隐私

- 插件不向网络发送数据，也没有遥测。
- 删除只在用户明确确认后于本地 DSH Host 执行；Host 会重新验证会话已归档、且日志目录正是该会话自己的目录。
- 不删除工作区文件、共享附件对象或其他会话。
- 安全问题请按 [SECURITY.md](SECURITY.md) 私下报告，不要发公开 issue。

## 许可证

MIT © dsh-session-archive-cleaner contributors。见 [LICENSE](LICENSE)。版本变化记录在 [CHANGELOG.md](CHANGELOG.md)。
