# 交给 Claude Code 的交接书 · dsh-annotate（2026-11-29）

> 给接手的 Claude Code 会话。**先读完这一页再动手**。所有路径都是本机绝对路径。

## 0. 一句话

`dsh-annotate` 是 DSH（DeepSeek Harness）的客户端插件，右侧栏能打开对话产出的文档/表格/Word/PPT，选中内容就地写批注，攒批发给 AI、回复配对、结论写回文件。源码在
`D:\DSH工作区\短期\annotate`，通过 profile 的 `link:` 挂进 DSH。

## 1. 现在的状态（别猜，用这个）

| 项 | 值 |
| --- | --- |
| 版本 | **0.140.2，已提交，等 DSH 会话真机验收后发布**（「其它文件」的清单没拿到时不再悄悄不画；打开下拉记日志）。上一个发布的是 **0.140.1**（`v0.140.1` → 78bb20f）；0.140.0 是「等你检查 N」徽标 + 提醒，0.139.0 是可点清单（计划 `docs/PLAN-0.139-checklist.md`）。替用户定的事：`docs/DECISIONS-0.138.md` D1–D42、`docs/DECISIONS-0.139.md` D43–D55、`docs/DECISIONS-0.140.md` D56–D62，都等用户核对。 |
| HEAD | 以 `git log -1` 为准 |
| 断言 | **1145/1145** 全绿（`D:\DSH工作区\短期\.lab\test-payload.cjs`；`DSHA_CLIENT` / `DSHA_HOST` 可指向暂存副本；宿主源码另存为 `hostBody`，可换一个假的 fs 再实例化） |
| 语法检查 | `node --check client.js` / `index.js` 均 0 |
| 备份 | `D:\DSH工作区\短期\annotate.backup-<版本>-*`（改前先建新的） |

**还没做的（下一轮从这里接）**
- **1b 时间戳备份**：0.134.0 做完了，0.134.1、0.134.2 补了「绝不覆盖」（时间戳备份、_trash、.bak 都只能建、不能盖）（改了 `index.js`，**要重启 DSH 才生效**）。重启后的完成标志：写一格以后，目录里多一份 `<文件名>.bak-YYYYMMDD-HHMMSS`，`.bak` 仍然只有 1 份，面板不报错。
- **待真机验收**（DSH 侧负责）：0.133.8 的胶囊已经按像素坐实（深色、浅色的字色都和预期逐位一致）；灰色胶囊的浅色取样框还要修。0.133.9 的「下载跳过清单」按钮，需要一次带跳过的导出。
- **每日快照**：0.136.1 起，7 天以前的快照挪进 `<根>/_trash/_backup-<名>`，不再删除。md 落盘也是 0.136.1 起才有保护：`.md.bak`（EXCL）加原子写。见 FORMAT.md「md 文档怎么落盘」。**0.136.1 改了 index.js，要重启 DSH 才生效。**
- **跨会话副本**：0.136.5 修了长副本的根因：藏着的文档页签实例会扫屏幕上别的会话的聊天，见 CHANGELOG。真机过（106 秒、切 4 次会话，目录不变）。已经长出来的两份副本，DSH 会话手动挪进了 `_trash`。那两个会话的 localStorage 里可能还存着聊天键条目，无害。用户**不要**插件内的「清理跨会话副本」动作。
- **真机没走通的一条**：「真跨两格仍判跨格」只有断言加反向验证覆盖，DSH 会话在真机上拖不稳，Release 里没写成已验证。以后谁有机会在真机上跨两格拖一次，补上。
- **docs 小尾巴**：0.137.0 已补进 FORMAT.md「点工具条上的表情做什么」。
- **宿主重载不一定要重启 DSH**：0.137.0 是用 `plugin_manager` 把 `include:annotate` 关→开重载的。判据：`doc_read` / `doc_replace` / `doc_append` 当场回来（它们是 index.js 注册的）。风险：关成功、开失败时插件会停在关闭状态，肉眼看不出来，所以关→开以后一定要看这三个工具在不在。
  **Config 加字段的验收步骤是「关→开 + Ctrl+R」**：关→开让宿主换上新 Config；设置表单是客户端画的，要 Ctrl+R 重载界面（或重启）才会画出新字段。不用重启 DSH，也不用重装插件。Ctrl+R 会丢掉输入框里排着的消息，先跟用户说一声。
- **migrateLegacy**：0.137.0 起搬完把原件挪 `_trash`，不再 unlink。index.js 里剩下的 `fs.unlink` 只删自己写的临时文件、和「拷进 _trash 成功后移走原位置」那一步。
- **诊断都删干净了**：0.136.8 删掉了 `[diag-bar]`。`instanceRef` 和 `docToolbar.owner` 是修复本身要用的，留着。现在插件里没有任何临时诊断。
- **自动打开文档**（0.137.2）：除了聊天里的 dsh-doc 围栏，ReplyBridge 还每 4 秒对一次当前会话（docSid）的文档清单，看着以后才出现的新 .md 自动打开一次（`autoOpenFromDisk`，和聊天那条共用 `runtime.autoOpen`）。别把它挪进 DocPanel：停靠模式下页签没开过时 DocPanel 根本不存在。
- **docSid 0.137.2 起才真的有值**：顶栏按钮的槽位是 `scope:'session'`，会话 id 在 `props.sessionId` 上（不是 `props.scope.sessionId`）。只有显示着的按钮才报，每秒复查。依赖它的三处（窗口模式面板跟随会话、回执配对、`shouldWriteDoc` 核对会话）0.112.2 起设计好、0.137.2 起才生效；以后这几处出怪事，先想到这一条。
- **多实例是这一轮两个 bug 的同一个根子**：DSH 侧栏为去过的会话各留一个文档页签实例，它们都在看 document 级的东西，一个是聊天区（0.136.5 修），一个是 mouseup（0.136.6 修）。以后凡是在 document 上挂监听、或者读 document 级 DOM 的代码，都要先问一句：藏着的实例也会这么做吗？
- **0.138 批次 2 之后的规矩**：藏着的实例整拍不跑（`tick` 开头判 `elementShown`，`beat` 用 `panelBeat` 决定 hidden / resume / steady）。「我的当前文档」一律用 `docForSession(sessionId)`，不要直接读 `state.doc`（它可能是别的会话的）。「正在看哪份历史版」用 `docViewOf(sid)` / `pickOf(sid)` / `viewPatch(sid, view)`，全局的 `docPick` / `docView` 已经不用了。**新写函数前先搜一下有没有重名**：同一个作用域里后定义的会悄悄顶掉先定义的（有断言守着）。
- **0.138 · B10 之后**：面板的核心逻辑在组件外面——`panelLoad` / `panelAdoptFromLibrary` / `panelTick` / `panelEscape`，签名是 `(ctx, deps)`，`deps` 不传就用 `PANEL_DEPS`。改这几段时：新用到的「会碰 DOM / 网络 / 全局状态」的函数要加进 `PANEL_DEPS` 并从 `deps` 里解构；不要引用 `DocPanel` 里的名字（有断言守着）。测它们：要隔离场景就按函数名切出来配假的 `state`；要测接线就直接调 `t.panelTick(ctx, 假 deps)`。
- **0.140 · 等你检查**：`reviewPending(blocks)` 数那一节的未勾项；`reviewWatch(next, why)` 挂在 `putDoc` 末尾，靠 `runtime.docWhy` 分辨「从外面来的改动」（名单 `REVIEW_OUTSIDE_WHY`）。**新加一条会调 `putDoc` 的路时，记得想一下它的 `docWhy` 该不该进这个名单**；不设 `docWhy` 的（记成 unknown）一律不提醒。
- **提示放哪儿**：文档面板里的操作，结果写 `docNotice`（文档正文上方那一条）；`reanchorHint` 只画在批注面板里，批注面板没开就看不到（0.139.3 的教训）。
- **0.139 · 可点清单**：逻辑在组件外面——`planTaskToggle(source, blocks, index, parse)`（纯函数，算新全文并核对）、`taskToggleRun(ctx, deps)`（写盘成功后才 `putDoc`，`deps` 不传就用 `TASK_DEPS`）。任务项的方框是**没有文字的按钮**（符号用 CSS 画）：往任务项这一行里加任何带文字的 DOM 都会让划句偏移错位。改「磁盘上的内容进面板」的任何一条路时，记得库里那条要一起换（0.138.1 F2 的教训）；测磁盘变化要包含「字节数不变」的例子。
- **`reactionAction` 配置项**：0.137.0 加上了（send 默认 / insert，Ctrl+点击永远 insert；设置页只在宿主认得这个字段时显示、才写）。设置表单在 **DSH「插件」页 → annotate 这一行 → 「配置」**（槽位 `plugins.row.config`，键 `<包名>#annotate`），不在「设置 → 内置插件」的详情卡里，也不在面板「N 份 ▾ → 设置」里（那里只有行内代码灰底一行）。真机已确认：这一行在「文档停靠在右侧栏」之后、「划句表情」之前，默认不勾（= send）。聊天里的表情条 Ctrl+点击以前照样发送，0.137.0 一起修了。
- **`fs.access` 预检**：0.138 批次 1 清完了。`exists()` 只认 ENOENT（别的错误往外抛）；导入、从其它会话导入、每日快照的拷贝都用 `COPYFILE_EXCL`。剩下的 `fs.access` 只在 `moveToTrash`（只认 ENOENT）、`snapshotDocs`（只认 ENOENT）和 `tidy` 路由（失败就不挪）里。以后新写「先查在不在、再写」的代码，一律用 EXCL / EEXIST，不再预检。
- **反向验证的做法（0.138 起）**：`scratchpad\audit\mkrev138.cjs` 那种「毒值」写法——旧版没有的函数换成一个怎么调都不抛错、和谁都不相等的值，这样每条断言各自失败，能数出「旧版上失败几条」，而不是整组在第一条就抛错。
- **md 表格批注**：0.135.0 起可以批注，0.136.0 起格内批注可以「写回这一格」（locator 可选 `cell`，纯函数 `planTableCellWriteBack`）。规则见 FORMAT.md「Markdown 表格里的批注」。以后改这一块要守住：
  - 表格块上的格式按钮和 `applyInline` / `applyBlockKind` 必须继续挡住（A6）；
  - 「追加到段后 / 写回这段」对表格块不给；
  - 写回只改那一格的字，改完结构核对不过就放弃。
  待真机：0.136 的 R 项（写回前后对 md 做逐行 diff，只允许那一格变）。`quoteInDocBlocks` 的注释 0.137.0 已改对（退回的是块的 `text`，不是 md 源码）。
- 阴影在浅色主题下偏重（审计 P5），约定先不动。审计表在 `.lab\light-theme-audit-0.133.md`。

Node 用 DSH 自带的：`C:\Users\31226\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`
Python 用：`C:\Users\31226\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`（含 openpyxl / python-docx / python-pptx）

## 2. 三条硬约束（违反会出事）

1. **`client.js` 改动热重载**（改完看屏幕就行）；**`index.js`（宿主）改动必须重启 DSH**。
   重启要先问用户（同一台机器上还有别的项目在跑），批准了才动；`index.js` 的活先攒着，攒够了一次重启做完。0.132.0 和 0.133.0 各重启过一次，都是用户批准的。
2. 不许碰以下几处对外契约：Slot id（`annotate-panel` / `annotate-float` / `annotate-marks` / `annotate-reply-bridge` / `annotate-doc`）、命令 `/doc` `/doctab`、工具名 `doc_read`/`doc_replace`/`doc_append`、现有路由 `/annotate-doc/*`、`/annotate-file/*`、浮层层级（**86–98**，98 = 表格候选值浮层；完整表见 `docs/FORMAT.md`「层级」一节，0.130.0 起）。
3. **不许删用户文档**：用户数据在 `C:\Users\31226\.dsh\annotate-docs\<会话尾巴>\`。历史上出过两次事故（`tidy` 用 `fs.rm` 删整目录、把文档往别的会话目录拷）。破坏性操作一律先挪 `_trash` 并要求确认。

## 3. 已知的坑（踩过，别重踩）

- **渲染路径里插 `const` 辅助函数必须放在使用它的函数之前**，否则 `const` 暂时性死区会让整个面板白屏（0.120.0 就是这么挂的，`node --check` 查不出来）。测试里已有「表格视图冒烟」组兜这个。
- 文档按会话尾巴分目录；**会话 id 会变**（重启/续话），改完目录后文档看起来会「消失」，实际还在旧目录。
- 面板与批注的身份判据是 `docBelongsTo`（sid 一致 + 文件键尾巴一致）；不要绕过它做「猜归属」。
- 版本号必须**三处同步**：`package.json`、`client.js` 的 `PLUGIN_VERSION`、`docs/FORMAT.md`。

## 4. 上一轮的任务单（已完成，留作记录）

> A（0.125）和 B（0.126–0.131）都已做完并验收。之后这一轮又做了：
> - 0.132：Config 开关；
> - 0.133：「改后.xlsx」导出；
> - 0.133.1–0.133.9：表格候选值浮层、写回撤销、线程卡上的导出结论、面板「当前文档」、键盘、浅色主题、下载跳过清单。
>
> 下面是原文。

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
2. `node .lab\test-payload.cjs`（≥739 全绿，只能增不能减；新增一组要报告从多少到多少，并按 §5.4 做反向验证）
3. 版本号三处同步 + `CHANGELOG.md` 加一节 + `docs/releases/v<版本>.md`
4. 建快照：`robocopy D:\DSH工作区\短期\annotate D:\DSH工作区\短期\annotate.backup-<版本>-<用途>-<日期> /E /XD .git`
5. `git -c user.name="kUROITORIII" -c user.email="kUROITORIII@users.noreply.github.com" commit -m "..."` → `push` → `git tag -a v<版本>` → `git push --tags` → `gh release create v<版本> --repo kUROITORIII/dsh-annotate --title "..." --notes-file docs/releases/v<版本>.md`（`gh` 在 `C:\Program Files\GitHub CLI\gh.exe`，已登录 kUROITORIII）
   - 2026-11-29 起的分工：Claude 只做本地 `commit`；`push`、tag、Release 由 DSH-Annotate 会话做。**建 tag 必须显式写 commit**（`git tag -a v<版本> <commit>`），不能用 HEAD 图省事。`v0.133.6` 就因为这样被打到了 0.133.7 的提交上。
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

## 5.4 断言与验收的规矩（2026-11-29 起）

1. **反向验证**：每批新断言都拿上一版跑一次，回报里写明「在旧版上挂了几条」，并分开说：哪几条锁的是新行为（旧版上应该挂），哪几条是防退化（旧版上本来就该过）。在旧版上也全过的新断言，可能只是在重复实现本身。
2. **断言锁行为和结构标记，不锁整行源码**：可以断言函数的返回值、导出的键、DOM 属性、能命中语义片段的正则。不要断言一整行源码长什么样，除非那条断言本身就是要锁「这一行不许改」。0.133.9 就出过这个事：在 `runtime` 初始化那一行里加了一个字段，一条按整行匹配的断言跟着挂了。
3. **样式对不对，看最终计算值，不看规则源码**：0.129 的胶囊配色被一条优先级更高的旧规则压住，验收只看了「有没有这套样式」，结果整整一轮都没发现。审计里也有两处误报，原因相同：后面有一条同优先级的规则把它覆盖了。所以样式验收以 `getComputedStyle` 或截图取色为准；要写断言，就断言「没有更高优先级的规则在设这个属性」。
4. **真机验收不盲点**（§5.2）：浮层用 `find` / `read_page` 按 ref 点，或者请用户点。

## 6. 别做的事

- 不要重启 DSH、不要启停别的进程、不要动别的仓库（`computer-use` / `task-memory` / `turn-ledger` 都在跑）。
- 不要发 npm（用户决定保持 `link:` 安装）。
- 不要回填/改动别的仓库的 GitHub Release。
- 不要一次性大改 UI 又不给对比截图。

## 7. 交付怎么回

改完在 Claude 会话里直接说：改了哪几个文件、断言从多少到多少、`--check` 结果、版本号、有没有截图、还有哪些没验。**没有本轮新证据不要说「完成」**。
