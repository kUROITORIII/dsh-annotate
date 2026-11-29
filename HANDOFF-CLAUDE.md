# 交给 Claude Code 的交接书 · dsh-annotate（2026-11-29）

> 给接手的 Claude Code 会话。**先读完这一页再动手**。所有路径都是本机绝对路径。

## 0. 一句话

`dsh-annotate` 是 DSH（DeepSeek Harness）的客户端插件，右侧栏能打开对话产出的文档/表格/Word/PPT，选中内容就地写批注，攒批发给 AI、回复配对、结论写回文件。源码在
`D:\DSH工作区\短期\annotate`，通过 profile 的 `link:` 挂进 DSH。

## 1. 现在的状态（别猜，用这个）

| 项 | 值 |
| --- | --- |
| 版本 | **0.124.1** |
| HEAD | `ed9906a`（工作区干净） |
| 断言 | **477/477** 全绿（`D:\DSH工作区\短期\.lab\test-payload.cjs`） |
| 语法检查 | `node --check client.js` / `index.js` 均 0 |
| 备份 | `D:\DSH工作区\短期\annotate.backup-0.124.1-*`（改前先建新的） |

Node 用 DSH 自带的：`C:\Users\31226\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`
Python 用：`C:\Users\31226\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`（含 openpyxl / python-docx / python-pptx）

## 2. 三条硬约束（违反会出事）

1. **`client.js` 改动热重载**（改完看屏幕就行）；**`index.js`（宿主）改动必须重启 DSH**。
   **用户现在不能重启**（同一台机器上还有别的项目在跑）→ 所以这一轮**只做 `client.js`**，任何 `index.js` 的活先攒着。
2. 不许碰以下几处对外契约：Slot id（`annotate-panel` / `annotate-float` / `annotate-marks` / `annotate-reply-bridge` / `annotate-doc`）、命令 `/doc` `/doctab`、工具名 `doc_read`/`doc_replace`/`doc_append`、现有路由 `/annotate-doc/*`、`/annotate-file/*`、浮层层级（**86–98**，98 = 表格候选值浮层；完整表见 `docs/FORMAT.md`「层级」一节，0.130.0 起）。
3. **不许删用户文档**：用户数据在 `C:\Users\31226\.dsh\annotate-docs\<会话尾巴>\`。历史上出过两次事故（`tidy` 用 `fs.rm` 删整目录、把文档往别的会话目录拷）。破坏性操作一律先挪 `_trash` 并要求确认。

## 3. 已知的坑（踩过，别重踩）

- **渲染路径里插 `const` 辅助函数必须放在使用它的函数之前**，否则 `const` 暂时性死区会让整个面板白屏（0.120.0 就是这么挂的，`node --check` 查不出来）。测试里已有「表格视图冒烟」组兜这个。
- 文档按会话尾巴分目录；**会话 id 会变**（重启/续话），改完目录后文档看起来会「消失」，实际还在旧目录。
- 面板与批注的身份判据是 `docBelongsTo`（sid 一致 + 文件键尾巴一致）；不要绕过它做「猜归属」。
- 版本号必须**三处同步**：`package.json`、`client.js` 的 `PLUGIN_VERSION`、`docs/FORMAT.md`。

## 4. 这一轮要做的（按顺序，只取客户端可验的）

### 任务 A（优先）：A2 回复配对跨会话
- **现象**：切到别的会话再切回来，刚才发出去的批注不落绿（要等 2–3 秒的扫描才补上）。
- **原因线索**：`reconcileReplies(sessionId)` 只扫当前会话的聊天流（`document.querySelector('[data-chat-flow]')`），切走的会话流不在 DOM 里；队列 `state.sentTails` 是全局的，但配对只在当前会话跑。
- **做法提示**：给「有未回复批注的会话」记一个待补配对清单，切回时立刻扫一次（不要等定时器）；或把配对结果写成「未确认」状态，等扫描补绿。
- **完成标志**：切走 → 切回，批注在 1 次 tick（≤1 秒）内变绿；不再出现「永远蓝着」。

### 任务 B：UI 整体美化（用户已定：这一项**交给 Claude 做**，正是你）
- 范围：文档面板（工具栏、下拉、正文排版）、表格视图（表头/单元格/选中态）、状态胶囊（Notion 风格彩色胶囊 + ▾）、批注卡片（引号条、标签、按钮）、批注浮层。
- **用户明确说过「UI 做得确实不太行」**，请以「和 Notion / Linear 一个水准」为目标，而不是微调颜色。
- 顺带统一一处不一致：**行内代码底色**（我们面板里没有底色，better-sidebar 编辑器预览里是浅绿底）——统一成中性灰。
- 这一项不要求跑断言，但要求**截图对比**：改前 / 改后各一张，说明改了哪几处。

## 5. 每次改完必须做的（缺一项就不算完）

1. `node --check client.js`（要 0）
2. `node .lab\test-payload.cjs`（≥477 全绿，只能增不能减；新增一组要报告从多少到多少）
3. 版本号三处同步 + `CHANGELOG.md` 加一节 + `docs/releases/v<版本>.md`
4. 建快照：`robocopy D:\DSH工作区\短期\annotate D:\DSH工作区\短期\annotate.backup-<版本>-<用途>-<日期> /E /XD .git`
5. `git -c user.name="kUROITORIII" -c user.email="kUROITORIII@users.noreply.github.com" commit -m "..."` → `push` → `git tag -a v<版本>` → `git push --tags` → `gh release create v<版本> --repo kUROITORIII/dsh-annotate --title "..." --notes-file docs/releases/v<版本>.md`（`gh` 在 `C:\Program Files\GitHub CLI\gh.exe`，已登录 kUROITORIII）
6. 写日志：`E:\Memory\DSH工作日志\项目\dsh-annotate\工作日志\2026-11-26.md`（一天一个文件，追加；**主体一行带数字**）

## 5.1 改 `client.js` 的暂存流程（2026-11-29 起，必须照做）

`client.js` 一落盘就会被 DSH **热重载**。改到一半（比如先存了调用、还没加定义）存下去，用户的面板当场就是「文档面板渲染失败：X is not defined」——0.126 / 0.128.1 各出过一次，还让验收方以为是自己点歪了。所以：

1. 把 `client.js` 拷到插件目录**之外**的暂存目录，所有编辑都在副本上做；
2. 在副本上跑：`node --check <副本>`，以及 `DSHA_CLIENT=<副本路径> node .lab\test-payload.cjs`（测试脚本支持这个环境变量；不设就读插件里那份）；
3. 全绿后，先确认插件里那份自上次提交起没被别人改过（`git diff --quiet HEAD -- client.js`），再在插件目录里**写成临时名、再改名覆盖**（同一个磁盘上改名是一步完成的），热重载只会吃到完整、测过的版本；
4. 换完再在插件目录上跑一遍第 5 节的三条命令，然后提交。

另：查问题需要临时诊断时，日志前缀固定（如 `[diag-xxx]`）、只记结构不记正文、限次数；查清后**整组删掉**，并把对应断言改成「已删干净」。

## 5.2 验收时不盲点浮层（2026-11-29 起）

三按钮的弹框、下拉 / 浮层里的选项、划句后才出现的工具条，**不按旧截图估坐标去点**：交给用户亲手点，或做受控复现（单击、不拖、先截一张新图再点）；拿不准时先加一次性诊断看日志。这一轮因为盲点，「预批注没存上」「点高亮不开线程卡」各误判一次，多花了两版。

## 5.3 写回路由的结论（③，2026-11-29 定，0.133 起）

**结论：覆盖原文件的写回路由 `POST /annotate-file/set` 保留，但不扩用；新功能一律另存为新文件。**（这一条只是结论，没有改代码。）

理由：
- 它是**就地覆盖**原表，只留最早的一份 `<文件名>.bak`。第二次改的时候，第一次改之前的那一版就找不回来了，`.bak` 也不跟着更新。
- 它有防护：mtime 不对回 409，跨会话回 409，xlsx 写完重新解析、确认目标格是新值才落盘。现在只有表格里「双击改一格 / 状态下拉」在用，一次一格，是用户亲手确认的，风险可控，所以保留。
- 批量写（比如「改后.xlsx」一次写几十格，而且新值来自 AI 回复）如果也走就地覆盖，写错一格就会污染用户的原表，而且没法按格回退。所以 0.133 的导出另开 `POST /annotate-file/export-xlsx`：只读原文件、改好的字节回给浏览器另存、逐格自检，不过就不出文件。它只复用 zip 打包和自检那部分，不复用落盘。
- 以后要加任何「按 AI 结论改用户文件」的功能，默认都走另存。确实要就地写，要先跟用户确认，并且换成每次写都留一份带时间戳的备份，不能再只留一份 `.bak`。

## 6. 别做的事

- 不要重启 DSH、不要启停别的进程、不要动别的仓库（`computer-use` / `task-memory` / `turn-ledger` 都在跑）。
- 不要发 npm（用户决定保持 `link:` 安装）。
- 不要回填/改动别的仓库的 GitHub Release。
- 不要一次性大改 UI 又不给对比截图。

## 7. 交付怎么回

改完在 Claude 会话里直接说：改了哪几个文件、断言从多少到多少、`--check` 结果、版本号、有没有截图、还有哪些没验。**没有本轮新证据不要说「完成」**。
