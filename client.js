/**
 * dsh-annotate · 客户端半边
 *
 * 选中对话里的一句 → 右键 → 写批注（问一句 / 要改）→ 攒着 → 一次发给 AI。
 * v0.1 不读宿主 DOM：只用手势、Slot 和 InputActions 这些公开接口。
 */
window.__ModuleLoader__.load({
  id: 'dsh-annotate',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const PLUGIN_NAME = 'dsh-annotate'
    const STORAGE_KEY = 'dsh-annotate/v1'

    /* ------------------------------------------------------------------ 样式 */

    const CSS = `
.dsha-btn{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:7px;
  border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);
  font-size:12px;line-height:1;cursor:pointer;white-space:nowrap;font-family:inherit}
.dsha-btn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dsha-btn:disabled{opacity:.45;cursor:default}
.dsha-btn-primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:var(--dsw-alias-bg-base)}
.dsha-btn-primary:hover{filter:brightness(1.08);background:var(--dsw-alias-brand-primary);color:#fff}
.dsha-ico{font-size:13px;line-height:1}
.dsha-surface{position:relative;display:flex;flex-direction:column;gap:10px;width:360px;max-width:min(80vw,460px);
  padding:12px;border-radius:14px;
  background:var(--dsw-alias-bg-layer-1);
  border:1px solid var(--dsw-alias-border-l1);
  box-shadow:0 18px 44px rgba(0,0,0,.42);
  color:var(--dsw-alias-label-primary);font-size:12.5px;font-family:inherit}
.dsha-quote{background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent);
  border:none;border-left:none;border-radius:8px;padding:8px 10px;max-height:66px;overflow:hidden;
  color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;word-break:break-word}
.dsha-kinds{display:flex;gap:6px}
.dsha-kind{flex:1;height:27px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1);
  background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;font-family:inherit}
.dsha-kind[data-on="1"]{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 60%,transparent);color:var(--dsw-alias-brand-primary,#8aa0ff);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 14%,transparent)}
.dsha-kind:disabled{opacity:.45;cursor:not-allowed}
.dsha-textarea{width:100%;box-sizing:border-box;resize:none;min-height:52px;padding:8px 10px;
  border-radius:9px;border:1px solid var(--dsw-alias-border-l1);
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);
  color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:1.6;font-family:inherit;outline:none}
.dsha-textarea:focus{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent)}
.dsha-row{display:flex;align-items:center;gap:8px}
.dsha-spacer{flex:1}
.dsha-hint{font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsha-path{font-size:10.5px;line-height:1.4;color:var(--dsw-alias-brand-primary);
  font-family:ui-monospace,Consolas,monospace;word-break:break-all}
.dsha-warn{font-size:11px;line-height:1.55;color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,var(--dsw-alias-label-primary));border-radius:6px;
  padding:6px 7px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent)}
.dsha-tag[data-target="file"]{color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 55%,var(--dsw-alias-label-primary));border-color:currentColor}
.dsha-float{position:fixed;z-index:97;pointer-events:auto}
.dsha-panel{position:fixed;top:64px;left:50%;transform:translateX(-50%);bottom:96px;width:380px;max-width:calc(100vw - 32px);
  display:flex;flex-direction:column;z-index:96;pointer-events:auto;
  border-radius:13px;border:1px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-bg-layer-1);box-shadow:0 16px 40px rgba(0,0,0,.34);
  color:var(--dsw-alias-label-primary);font-size:12px;font-family:inherit;overflow:hidden}
.dsha-head{display:flex;align-items:center;gap:8px;padding:11px 12px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.dsha-title{font-size:13px;font-weight:600}
.dsha-body{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px}
.dsha-card{border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:9px;
  background:var(--dsw-alias-bg-layer-2);display:flex;flex-direction:column;gap:6px}
.dsha-card[data-status="sent"]{opacity:.62}
.dsha-card[data-lost="1"]{border-color:rgba(255,170,90,.45);background:rgba(255,170,90,.05)}
.dsha-pick{width:14px;height:14px;margin:0;flex:none;cursor:pointer;accent-color:var(--dsw-alias-brand-primary,#4d6bfe)}
.dsha-card-quote{color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
  border-left:2px solid var(--dsw-alias-state-warn-primary);padding-left:7px;word-break:break-word}
.dsha-card-note{font-size:12px;line-height:1.55;white-space:pre-wrap;word-break:break-word}
.dsha-card-foot{display:flex;align-items:center;gap:6px}
.dsha-tag{font-size:10.5px;padding:1px 6px;border-radius:9px;border:1px solid var(--dsw-alias-border-l2);
  color:var(--dsw-alias-label-secondary)}
.dsha-tag[data-kind="edit"]{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,var(--dsw-alias-label-primary));border-color:currentColor}
.dsha-tag[data-kind="question"]{color:var(--dsw-alias-brand-primary);border-color:currentColor}
.dsha-mini{border:none;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;
  cursor:pointer;padding:2px 4px;border-radius:4px;font-family:inherit;
  display:inline-flex;align-items:center;gap:6px;max-width:320px}
.dsha-mini:hover{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-state-error-primary)}
.dsha-mini[data-on="1"]{color:var(--dsw-alias-brand-primary);font-weight:600}
.dsha-nav-ico{flex:none;width:1.1em;text-align:center;color:var(--dsw-alias-label-secondary)}
.dsha-btn-attn{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent);color:var(--dsw-alias-brand-primary,#8aa0ff)}
.dsha-attn-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-brand-primary);
  margin-left:2px;flex:none;animation:dsha-pulse 1.6s ease-in-out infinite}
@keyframes dsha-pulse{0%,100%{opacity:.35;transform:scale(.85)}50%{opacity:1;transform:scale(1)}}
@media (prefers-reduced-motion: reduce){.dsha-attn-dot{animation:none;opacity:.9}}
.dsha-foot{padding:10px 12px;border-top:1px solid var(--dsw-alias-border-l1);display:flex;align-items:center;gap:8px}
.dsha-empty{padding:22px 14px;text-align:center;line-height:1.7;color:var(--dsw-alias-label-secondary);font-size:12px}
.dsha-undo{padding:7px 12px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,transparent);
  display:flex;align-items:center;gap:8px;font-size:11.5px}

/* ---- v0.3：可拖拽/可缩放的浮动卡片，替代原来横在屏幕中间的面板 ---- */
.dsha-panel{position:fixed;left:0;top:0;right:auto;bottom:auto;transform:none;
  display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;
  min-width:280px;min-height:200px;flex:0 0 auto;margin:0;box-sizing:border-box;
  border-radius:14px;border:1px solid var(--dsw-alias-border-l2);
  background:var(--dsw-alias-bg-layer-1);
  box-shadow:0 20px 52px rgba(0,0,0,.46),0 0 0 .5px rgba(255,255,255,.05) inset}
.dsha-head{height:42px;padding:0 8px 0 13px;gap:8px;flex:none;cursor:move;user-select:none;
  border-bottom:1px solid var(--dsw-alias-border-l1);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 55%,transparent)}
.dsha-title{font-size:12.5px;font-weight:600;letter-spacing:.3px}
.dsha-count{font-size:10.5px;line-height:17px;padding:0 7px;border-radius:9px;font-weight:600;
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent);
  color:var(--dsw-alias-brand-primary)}
.dsha-body{padding:10px;gap:9px;flex:1;overflow:auto}
.dsha-card{border-radius:10px;padding:10px 11px;gap:7px;
  background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);
  transition:border-color .15s ease,background .15s ease}
.dsha-card:hover{border-color:var(--dsw-alias-border-l2)}
.dsha-card-quote{font-size:11.5px;line-height:1.6;border-left:2px solid var(--dsw-alias-brand-primary);
  border-radius:2px;padding-left:8px}
.dsha-card-note{font-size:12.5px;line-height:1.6}
.dsha-card-foot{gap:5px;margin-top:1px}
.dsha-tag{font-size:10px;line-height:16px;padding:0 6px;border-radius:999px;letter-spacing:.2px;
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 65%,transparent)}
.dsha-foot{height:48px;padding:0 12px;gap:8px;flex:none;
  border-top:1px solid var(--dsw-alias-border-l1);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 45%,transparent)}
.dsha-btn{height:28px;padding:0 11px;border-radius:8px;font-size:12px;transition:background .15s ease}
.dsha-btn-primary{font-weight:600;box-shadow:0 1px 0 rgba(255,255,255,.14) inset}
.dsha-mini{border-radius:6px;padding:3px 7px}
.dsha-empty{padding:28px 18px;font-size:12px}
.dsha-grip{position:absolute;right:3px;bottom:3px;width:15px;height:15px;cursor:nwse-resize;opacity:.5;z-index:4}
.dsha-grip::after{content:"";position:absolute;right:3px;bottom:3px;width:7px;height:7px;
  border-right:2px solid var(--dsw-alias-label-secondary);
  border-bottom:2px solid var(--dsw-alias-label-secondary)}
.dsha-grip:hover{opacity:.95}
.dsha-edge{position:absolute;z-index:3}
.dsha-edge-e{top:12px;right:0;bottom:14px;width:6px;cursor:ew-resize}
.dsha-edge-w{top:12px;left:0;bottom:14px;width:6px;cursor:ew-resize}
.dsha-edge-s{left:14px;right:14px;bottom:0;height:6px;cursor:ns-resize}
.dsha-edge-n{left:14px;right:14px;top:0;height:6px;cursor:ns-resize}
.dsha-group-wrap{display:flex;flex-direction:column;gap:6px}
.dsha-group{display:flex;align-items:center;gap:6px;width:100%;height:26px;padding:0 6px;
  border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);
  font-size:11.5px;cursor:pointer;font-family:inherit;text-align:left}
.dsha-group:hover{background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent)}
.dsha-caret{width:10px;font-size:9px;opacity:.65}
.dsha-group-name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-family:ui-monospace,Consolas,monospace;font-size:11px}
.dsha-group-count{font-size:10px;line-height:15px;padding:0 6px;border-radius:9px;
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent)}
.dsha-dot{width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-brand-primary)}
.dsha-group-body{display:flex;flex-direction:column;gap:7px;padding-left:2px}
/* 编辑器里的常驻标记：批注过的地方一直带底色，不随选区消失。
   先给显式颜色再叠 color-mix：浮层这一层可能取不到主题变量，取不到就退回显式蓝/绿。 */
.dsha-marks{position:fixed;inset:0;pointer-events:none;z-index:45}
.dsha-mark{position:fixed;pointer-events:none;border-radius:3px;
  background:color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 46%,transparent);
  box-shadow:inset 0 -2px 0 color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 95%,transparent);
  transition:background .25s ease,opacity .25s ease}
/* 蓝色：还没回复 / 回复中；绿色：已经回复完成 */
.dsha-mark[data-status="queued"]{background:color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 32%,transparent)}
.dsha-mark[data-status="sent"]{animation:dsha-breathe 1.7s ease-in-out infinite}
.dsha-mark[data-status="sent-idle"]{background:color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 36%,transparent)}
.dsha-mark[data-status="answered"]{
  background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3cbe78) 42%,transparent);
  box-shadow:inset 0 -2px 0 color-mix(in srgb,var(--dsw-alias-state-success-primary,#3cbe78) 95%,transparent)}
.dsha-debug{font-size:10px;color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,var(--dsw-alias-label-primary));max-width:170px;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsha-reply{font-size:11.5px;line-height:1.55;border-left:2px solid color-mix(in srgb,var(--dsw-alias-state-success-primary,#3cbe78) 90%,transparent);
  padding-left:8px;color:var(--dsw-alias-label-secondary);white-space:pre-wrap;word-break:break-word}
/* 预览兜底用的 ::highlight 也跟随同一套语义色 */
::highlight(dsha-q){background-color:color-mix(in srgb,var(--dsha-status-blue) 14%,transparent);
  text-decoration:underline}
::highlight(dsha-a){background-color:color-mix(in srgb,var(--dsha-status-blue) 32%,transparent)}
::highlight(dsha-b){background-color:color-mix(in srgb,var(--dsha-status-blue) 12%,transparent)}
::highlight(dsha-idle){background-color:color-mix(in srgb,var(--dsha-status-blue) 15%,transparent)}
::highlight(dsha-ans){background-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 18%,transparent)}
@keyframes dsha-breathe{
  0%,100%{opacity:.42}
  50%{opacity:1}
}
.dsha-surface{border-radius:13px;padding:12px;box-shadow:0 14px 40px rgba(0,0,0,.48);
  border:1px solid var(--dsw-alias-border-l2)}
.dsha-kind{border-radius:8px;height:28px;transition:background .15s ease,border-color .15s ease}
/* ---------------- 文档模式：我们自己渲染的文档面板 ---------------- */
.dsha-fig{margin:10px 0;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;overflow:hidden;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 60%,transparent)}
.dsha-fig-bar{display:flex;align-items:center;gap:8px;padding:5px 8px 5px 10px;
  border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 85%,transparent)}
.dsha-fig-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dsha-fig-img{display:block;width:100%;height:auto;background:#fff;padding:10px;box-sizing:border-box}
.dsha-fig-bad{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,var(--dsw-alias-label-primary));font-size:12px;line-height:1.6}
.dsha-doc-li[data-num]::before{content:attr(data-num) ". ";color:var(--dsw-alias-label-secondary)}
.dsha-doc-li[data-task="open"]::before{content:"☐ ";color:var(--dsw-alias-label-secondary)}
.dsha-doc-li[data-task="done"]::before{content:"✓ ";color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 55%,var(--dsw-alias-label-primary))}
/* 0.139：任务项的方框是个真按钮（.dsha-task-box，里面没有字，符号用 ::before 画——DOM 文本不多一个字，划句偏移不变）。
   有按钮时 li 自己不再画符号；编辑模式下没有按钮，还是上面两条。完成的任务项：字变灰 + 删除线（按钮是 inline-block，删除线不会划到它身上）。 */
.dsha-doc-li[data-task-box]::before{content:none}
/* 0.139.1：方框和对勾用边框画，不再用 ☐ / ✓ 这两个字符。字符在字体里的位置各不相同（✓ 明显偏上），和旁边的汉字对不齐；
   边框画的盒子是 1em 见方，vertical-align 往下沉一点点，中心就落在这一行文字的中心上，换字号也一样。 */
.dsha-task-box{display:inline-block;box-sizing:border-box;width:1em;height:1em;margin:0 .5em 0 0;padding:0;border:1.5px solid currentColor;border-radius:.22em;background:transparent;
  font:inherit;line-height:1;vertical-align:-0.06em;cursor:pointer;user-select:none;-webkit-user-select:none;text-decoration:none;color:var(--dsw-alias-label-secondary)}
.dsha-task-box{position:relative}
/* 可点的范围比看得见的方框四周各大 6px：方框只有一个字那么大，稍微点偏也算数。 */
.dsha-task-box::after{content:"";position:absolute;inset:-6px}
.dsha-task-box[data-state="done"]{color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 55%,var(--dsw-alias-label-primary));background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 16%,transparent)}
.dsha-task-box[data-state="done"]::before{content:"";position:absolute;left:50%;top:46%;width:.26em;height:.52em;border:solid currentColor;border-width:0 .13em .13em 0;transform:translate(-50%,-50%) rotate(45deg)}
.dsha-task-box:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent)}
.dsha-task-box:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:1px}
.dsha-task-box[data-busy="1"]{opacity:.45;cursor:progress}
/* 0.139.3：只读视图里的方框——看得出来不能点（变淡、禁止光标、不给悬停底色）。还是按钮、还能点：点了会在面板上说明为什么不能勾。 */
.dsha-task-box[data-readonly="1"]{opacity:.45;cursor:not-allowed}
.dsha-task-box[data-readonly="1"]:hover{background:transparent}
.dsha-doc-li[data-task="done"]{color:var(--dsw-alias-label-secondary);text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--dsw-alias-label-secondary) 70%,transparent)}
/* 0.139.2：每个列表项本来就有 20px 的左边距（.dsha-doc-body li）。这里以前写的是 18px × 层数——它是**替换**那 20px，不是加上去：
   第 1 层子项成了 18px，比顶层的 20px 还靠左 2px，嵌套根本看不出来。现在是 20px + 每层 1.5em。 */
.dsha-doc-li[data-depth="1"]{margin-left:calc(20px + 1.5em)}
.dsha-doc-li[data-depth="2"]{margin-left:calc(20px + 3em)}
.dsha-doc-li[data-depth="3"]{margin-left:calc(20px + 4.5em)}
.dsha-doc-li[data-depth="4"]{margin-left:calc(20px + 6em)}
.dsha-doc-li[data-depth="5"]{margin-left:calc(20px + 7.5em)}
.dsha-doc-li[data-depth="6"]{margin-left:calc(20px + 9em)}
.dsha-doc-code{position:relative}
.dsha-doc-code[data-lang]::before{content:attr(data-lang);position:absolute;right:8px;top:4px;
  font-size:10.5px;color:var(--dsw-alias-label-secondary);opacity:.85;letter-spacing:.02em}
.dsha-doc-body hr,.dsha-doc-hr{border:none;border-top:1px solid var(--dsw-alias-border-l1);margin:14px 0}
.dsha-doc-h5{font-size:.98em;font-weight:600;margin:12px 0 6px}
.dsha-doc-h6{font-size:.92em;font-weight:600;margin:10px 0 4px;color:var(--dsw-alias-label-secondary)}
.dsha-task[data-done="done"]{color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 55%,var(--dsw-alias-label-primary))}.dsha-doc-card{display:flex;align-items:center;gap:10px;margin:8px 0;padding:10px 12px;max-width:520px;
  border-radius:10px;border:1px solid var(--dsw-alias-border-l1);cursor:pointer;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 92%,transparent);
  font-family:inherit;transition:border-color .12s ease,background .12s ease}
.dsha-doc-card:hover{border-color:var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-2))}
.dsha-doc-card-ico{flex:none;width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;
  font-size:15px;color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 55%,var(--dsw-alias-label-primary));
  background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent)}
.dsha-doc-card-main{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.dsha-doc-card-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsha-doc-card-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dsha-doc-card-go{flex:none;font-size:16px;color:var(--dsw-alias-label-secondary)}
.dsha-doc-link{display:inline-flex;align-items:center;gap:6px;margin:6px 0 2px;padding:5px 10px;
  border-radius:8px;border:1px solid var(--dsw-alias-border-l1);cursor:pointer;font-family:inherit;
  font-size:12px;color:var(--dsw-alias-label-primary);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 90%,transparent)}
.dsha-doc-link:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}.dsha-doc-table-wrap{margin:10px 0;overflow:auto}
.dsha-doc-table{border-collapse:collapse;width:100%;font-size:12px;line-height:1.6}
.dsha-doc-table th,.dsha-doc-table td{border:1px solid var(--dsw-alias-border-l1);padding:5px 8px;text-align:left;vertical-align:top}
.dsha-doc-table th{background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 85%,transparent);
  font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap}
.dsha-doc-table tr:nth-child(even) td{background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 35%,transparent)}.dsha-doc{position:fixed;top:72px;right:24px;bottom:96px;width:640px;max-width:calc(100vw - 48px);
  display:flex;flex-direction:column;z-index:55;pointer-events:auto;overflow:hidden;
  border-radius:14px;border:1px solid var(--dsw-alias-border-l2);
  background:var(--dsw-alias-bg-layer-1);box-shadow:0 20px 52px rgba(0,0,0,.46)}
.dsha-doc-head{height:42px;padding:0 12px;display:flex;align-items:center;gap:8px;flex:none;
  border-bottom:1px solid var(--dsw-alias-border-l1);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 55%,transparent)}
.dsha-doc-embedded{position:relative;inset:auto;width:auto;height:100%;max-width:none;
  border:none;border-radius:0;box-shadow:none;background:transparent}
/* 放大阅读：铺到窗口上，正文按阅读宽度居中，不靠 transform（否则线程卡的 fixed 坐标会跑） */
/* 放大阅读：一个可以拖动、可以拉边的窗口（几何存在 docWideBox） */
/* 层级约定：文档窗口 86 < 工具条 90 < 抽屉 94 < 线程卡 95 < 批注面板 96 < 批注浮层 97。
   文档是用来读的，批注是用来操作的 —— 批注永远压在上面，否则一开文档就把批注盖住。 */
.dsha-doc-wide{z-index:86;border-radius:16px;box-shadow:0 32px 80px rgba(0,0,0,.55)}
.dsha-doc-wide .dsha-doc-head{cursor:grab}
.dsha-doc-wide .dsha-doc-head:active{cursor:grabbing}
/* 文档窗口（放大 / 浮动）四面八向都能拖 */
.dsha-doc-grip{position:absolute;z-index:20}
.dsha-doc-grip-n{top:0;left:16px;right:16px;height:10px;cursor:ns-resize;
  box-shadow:inset 0 2px 0 rgba(120,140,255,.22)}
.dsha-doc-grip-s{bottom:0;left:16px;right:16px;height:10px;cursor:ns-resize;
  box-shadow:inset 0 -2px 0 rgba(120,140,255,.22)}
.dsha-doc-grip-w{left:0;top:16px;bottom:16px;width:10px;cursor:ew-resize;
  box-shadow:inset 2px 0 0 rgba(120,140,255,.22)}
.dsha-doc-grip-e{right:0;top:16px;bottom:16px;width:10px;cursor:ew-resize;
  box-shadow:inset -2px 0 0 rgba(120,140,255,.22)}
.dsha-doc-grip-ne{right:0;top:0;width:18px;height:18px;cursor:nesw-resize}
.dsha-doc-grip-nw{left:0;top:0;width:18px;height:18px;cursor:nwse-resize}
.dsha-doc-grip-se{right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize}
.dsha-doc-grip-sw{left:0;bottom:0;width:18px;height:18px;cursor:nesw-resize}
/* 滚动条贴窗口边：body 铺满、内容用自己的窄栏居中 */
.dsha-doc-inner{max-width:none;margin:0 auto;width:100%}
.dsha-doc-wide .dsha-doc-bar{max-width:none;margin:0;width:100%;padding:6px 34px}
.dsha-doc-wide .dsha-doc-bar-inner{max-width:1040px;margin:0 auto}
.dsha-doc-wide .dsha-doc-body{max-width:none;padding:0}
.dsha-doc-wide .dsha-doc-inner{max-width:1040px;padding:26px 34px}
.dsha-doc-wide-hint{display:flex;flex-direction:column;gap:10px;align-items:center;
  justify-content:center;height:100%;font-size:12.5px;color:var(--dsw-alias-label-secondary)}
/* 聊天流里的文档块不再折叠（2026-11-24 用户要求取消：折起来只看到半行字）。
   旧样式留着会误伤，一律不用；正文在右侧看，聊天里完整显示。 */
.dsha-doc-body{flex:1;overflow:auto;padding:20px 24px;font-size:var(--dsha-doc-size,15px);line-height:1.85}
.dsha-doc-bar{display:flex;align-items:center;gap:8px;flex:none;padding:6px 10px;box-sizing:border-box;
  border-bottom:1px solid var(--dsw-alias-border-l1)}
.dsha-doc-bar-inner{display:flex;align-items:center;gap:8px;width:100%}
/* 查找条 */
.dsha-find{display:flex;align-items:center;gap:6px;flex:none;padding:5px 10px;
  border-bottom:1px solid var(--dsw-alias-border-l1);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 40%,transparent)}
.dsha-find input{flex:1;min-width:0;height:22px;border-radius:6px;padding:0 8px;font:inherit;font-size:12px;
  color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);
  border:1px solid var(--dsw-alias-border-l2)}
.dsha-find input:focus{outline:none;border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 60%,transparent)}
.dsha-doc-span[data-status="find"]{background:rgba(255,206,84,.28);border-radius:2px}
.dsha-doc-span[data-status="find-on"]{background:rgba(255,170,40,.62);border-radius:2px}
/* 编辑模式里每段下面的一排小按钮 */
.dsha-blk-tools{display:flex;align-items:center;gap:4px;margin:2px 0 10px;opacity:.55}
.dsha-blk-tools:hover{opacity:1}
.dsha-blk-tools button{font-size:10.5px;line-height:1;padding:3px 6px;border-radius:5px;cursor:pointer;
  color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-bg-base) 60%,transparent);
  border:1px solid var(--dsw-alias-border-l1);font-family:inherit}
.dsha-blk-tools button:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
.dsha-mini-on{color:var(--dsw-alias-brand-primary,#8aa0ff);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 16%,transparent)}
/* 文档切换下拉 */
.dsha-nav{position:relative;display:inline-flex;align-items:center;gap:5px}
.dsha-nav-menu{position:absolute;top:calc(100% + 6px);left:0;min-width:230px;max-width:330px;z-index:6;
  border:1px solid var(--dsw-alias-border-l2);border-radius:10px;overflow:hidden;
  background:var(--dsw-alias-bg-layer-2);box-shadow:0 18px 40px rgba(0,0,0,.45)}
.dsha-nav-item{display:flex;align-items:center;gap:6px;padding:8px 10px;font-size:12.5px;cursor:pointer;
  color:var(--dsw-alias-label-primary)}
.dsha-nav-item:hover{background:rgba(127,127,127,.12)}
.dsha-nav-item[data-on="1"]{color:var(--dsw-alias-brand-primary,#8aa0ff)}
.dsha-nav-item span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsha-nav-name{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
.dsha-nav-name>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsha-doc-count{flex:none}
.dsha-doc-caret{flex:none;opacity:.8}
.dsha-doc-file{display:inline-flex;align-items:center;height:18px;font-size:11.5px;line-height:1;min-width:0;
  color:var(--dsw-alias-label-secondary);opacity:.85;max-width:220px;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,Consolas,monospace}
.dsha-nav-file{font-size:10.5px;line-height:1.2;color:var(--dsw-alias-label-secondary);opacity:.75;
  font-family:ui-monospace,Consolas,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsha-nav-sep{height:1px;margin:5px 4px;background:var(--dsw-alias-border-l1);opacity:.8}
.dsha-nav-chips{display:flex;gap:4px;margin-left:auto;flex:none}
.dsha-nav-chips .dsha-mini{font-size:11px;padding:1px 5px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px}
.dsha-nav-foot{padding:6px 10px;font-size:11px;border-top:1px solid var(--dsw-alias-border-l1);
  color:var(--dsw-alias-label-secondary)}
.dsha-nav-group{display:flex;flex-direction:column}
.dsha-nav-caret{width:18px;text-align:center;color:var(--dsw-alias-label-secondary);flex:none}
.dsha-nav-item[data-version="1"]{padding-left:28px;font-size:12px;color:var(--dsw-alias-label-secondary)}
/* 批注总览抽屉：用 fixed 直接挂到窗口右侧，避免被侧栏的层叠上下文吃掉。
   top:40 = 正好贴着 DSH 那条 40px 窗口按钮带的下沿：再高会抢窗口按钮的点击，再低（48）就会在上沿露出一条背景缝。 */
.dsha-drawer{position:fixed;top:40px;right:0;bottom:0;width:min(360px,80vw);z-index:94;
  display:flex;flex-direction:column;background:var(--dsw-alias-bg-layer-1);
  border-left:1px solid var(--dsw-alias-border-l2);box-shadow:-14px 0 40px rgba(0,0,0,.38)}
/* 抽屉也能拉宽：左边一条热区 */
.dsha-drawer-grip{position:absolute;left:0;top:0;bottom:0;width:8px;cursor:ew-resize;z-index:5;
  box-shadow:inset 2px 0 0 rgba(120,140,255,.22)}
.dsha-drawer-head{display:flex;align-items:center;gap:8px;padding:8px 10px;flex:none;
  border-bottom:1px solid var(--dsw-alias-border-l1);font-size:12px}
.dsha-drawer-list{flex:1;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:6px}
.dsha-drawer-row{display:flex;flex-direction:column;gap:4px;padding:8px 9px;border-radius:9px;cursor:pointer;
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 45%,transparent)}
.dsha-drawer-row:hover{background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent)}
.dsha-drawer-quote{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dsha-drawer-say{font-size:12px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;
  -webkit-box-orient:vertical;overflow:hidden}
.dsha-dot{width:6px;height:6px;border-radius:3px;flex:none;display:inline-block}
.dsha-dot[data-status="queued"]{background:rgba(140,140,150,.8)}
.dsha-dot[data-status="sent"]{background:var(--dsha-status-blue,#4d6bfe)}
.dsha-dot[data-status="answered"]{background:var(--dsw-alias-state-success-primary,#3cbe78)}
.dsha-dot[data-status="failed"]{background:var(--dsw-alias-state-error-primary)}
.dsha-mark[data-status="failed"]{background:rgba(255,92,92,.42)}
.dsha-card[data-status="failed"]{border-color:rgba(255,120,120,.55)}
.dsha-fail{font-size:11.5px;line-height:1.55;color:var(--dsw-alias-state-error-primary)}
/* 卡片收紧（2026-11-27）：引文 1 行、批注与回复各 3 行，长内容点「展开全部」。 */
.dsha-card-quote{-webkit-line-clamp:1}
.dsha-card-note{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.dsha-reply{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.dsha-card-open .dsha-card-note,.dsha-card-open .dsha-reply{display:block;-webkit-line-clamp:unset;overflow:visible}
.dsha-search{width:150px;height:22px;padding:0 7px;border-radius:6px;font-family:inherit;font-size:11.5px;
  border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);
  color:var(--dsw-alias-label-primary);outline:none;transition:width .15s ease,border-color .12s ease}
.dsha-search:focus{width:190px;border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent)}
/* 0.133.6：有字时一圈状态蓝、保持加宽——在筛选就看得出来（以前 132px 夹在按钮中间，很容易漏看）。 */
.dsha-search:not(:placeholder-shown){width:190px;border-color:var(--dsha-status-blue)}
.dsha-flash{font-size:11px;color:var(--dsw-alias-brand-primary,#8aa0ff);flex:none}
.dsha-doc-editable{outline:none;border-radius:4px;white-space:pre-wrap;
  box-shadow:inset 0 0 0 1px transparent}
.dsha-doc-editable:hover{box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l1)}
.dsha-doc-editable:focus{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 6%,transparent)}
/* 段落右上角的批注标记：用浮动待、跟着正文边界走，不用绝对定位 */
.dsha-doc-body [data-block]{position:relative}
.dsha-block-mark{float:right;margin:1px 0 0 8px;min-width:16px;height:16px;padding:0 4px;
  border-radius:8px;font-size:10px;line-height:16px;text-align:center;cursor:pointer;
  color:#fff;font-weight:600;user-select:none;transition:transform .12s ease}
.dsha-block-mark:hover{transform:scale(1.15)}
.dsha-block-mark[data-status="queued"]{background:rgba(140,140,150,.6)}
.dsha-block-mark[data-status="sent"]{background:var(--dsha-status-blue,#4d6bfe);animation:dsha-breathe 1.7s ease-in-out infinite}
.dsha-block-mark[data-status="answered"]{background:var(--dsw-alias-state-success-primary,#3cbe78)}
.dsha-block-mark[data-lost="1"]{background:#ff8c32}
.dsha-block-mark[data-lost="1"]:hover{background:#ffa14f}
.dsha-doc-body h1{font-size:1.53em;margin:8px 0 14px;line-height:1.4}
.dsha-doc-body h2{font-size:1.27em;margin:22px 0 10px;line-height:1.45}
.dsha-doc-body h3{font-size:1.1em;margin:18px 0 8px;line-height:1.5}
.dsha-doc-body h4{font-size:1em;font-weight:600;margin:14px 0 6px}
.dsha-doc-body p{margin:10px 0}
.dsha-doc-body li{margin:6px 0 6px 20px;list-style:disc}
.dsha-doc-body blockquote{margin:10px 0;padding-left:12px;font-size:.97em;
  border-left:2px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}
.dsha-doc-body pre{margin:12px 0;padding:11px 13px;border-radius:8px;overflow:auto;
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 80%,transparent);
  font-family:ui-monospace,Consolas,monospace;font-size:.87em;line-height:1.7}
.dsha-doc-span{border-radius:3px}
.dsha-file-pre{margin:0;padding:12px 14px;border-radius:8px;overflow:auto;white-space:pre;tab-size:4;
  font-family:ui-monospace,Consolas,monospace;font-size:.87em;line-height:1.65;user-select:text;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 60%,transparent)}
.dsha-file-tip{padding:22px 14px;text-align:center;line-height:1.7;color:var(--dsw-alias-label-secondary);font-size:12px}
.dsha-file-notice{display:flex;align-items:center;gap:8px;margin:0 0 10px;padding:6px 10px;border-radius:6px;font-size:12px;
  background:rgba(255,150,60,.14);color:var(--dsw-alias-label-primary)}
.dsha-file-notice button{margin-left:auto}
/* ---- 0.127 · UI ②：表格视图（只作用于 .dsha-tv* / .dsha-wb*；状态胶囊与候选浮层在 ④） ----
   规则：外框一圈细线 + 圆角 8；单元格 6/10 内边距、13px；表头与行号是不透明的浅底（吸附时盖得住下面）；
   行悬停淡底；选中格主题色描边；有批注的格子是淡底 + 右侧小角标；颜色全走 --dsw-alias-*。 */
.dsha-tv-wrap{overflow:auto;max-height:100%;border:1px solid var(--dsw-alias-border-l1);border-radius:8px}
.dsha-tv{border-collapse:separate;border-spacing:0;font-size:13px;line-height:1.5;width:max-content;min-width:100%}
.dsha-tv th,.dsha-tv td{border-right:1px solid var(--dsw-alias-border-l1);border-bottom:1px solid var(--dsw-alias-border-l1);
  padding:6px 10px;text-align:left;vertical-align:top;white-space:pre-wrap;min-width:64px;max-width:360px;cursor:cell;
  color:var(--dsw-alias-label-primary)}
.dsha-tv tr>:last-child{border-right:none}
.dsha-tv tbody tr:last-child>*{border-bottom:none}
.dsha-tv thead th{position:sticky;top:0;z-index:1;font-size:12.5px;font-weight:500;white-space:nowrap;
  color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2,#2a2a2e)}
.dsha-tv tbody tr:hover>td:not(.dsha-tv-rn){background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}
.dsha-tv .dsha-tv-rn{position:sticky;left:0;min-width:0;width:36px;padding:6px 6px;text-align:center;cursor:default;
  font-size:11.5px;font-weight:400;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);
  background:var(--dsw-alias-bg-layer-2,#2a2a2e)}
.dsha-tv thead .dsha-tv-rn{z-index:2}
.dsha-tv td[data-on="1"],.dsha-tv th[data-on="1"]{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.dsha-tv td[data-status="queued"],.dsha-tv tbody tr:hover>td[data-status="queued"]{background:color-mix(in srgb,var(--dsha-status-blue) 12%,transparent)}
.dsha-tv td[data-status="sent"],.dsha-tv tbody tr:hover>td[data-status="sent"]{background:color-mix(in srgb,var(--dsha-status-blue) 20%,transparent)}
.dsha-tv td[data-status="answered"],.dsha-tv tbody tr:hover>td[data-status="answered"]{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3fb950) 16%,transparent)}
.dsha-tv-badge{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;margin-left:6px;padding:0 4px;
  border-radius:4px;font-size:10.5px;font-weight:500;line-height:1;vertical-align:1px;cursor:pointer;
  color:var(--dsha-status-blue);background:color-mix(in srgb,var(--dsha-status-blue) 18%,transparent)}
.dsha-tv-badge[data-status="answered"]{color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3fb950) 55%,var(--dsw-alias-label-primary));
  background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3fb950) 20%,transparent)}
.dsha-tv-ftext{font-family:ui-monospace,Consolas,monospace;font-size:11.5px;color:var(--dsw-alias-label-secondary);opacity:.8}
.dsha-tv-merged{background:color-mix(in srgb,var(--dsw-alias-label-primary) 2%,transparent)}
.dsha-tv-foot{display:flex;align-items:center;gap:8px;padding:8px 2px 0;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dsha-chip{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11.5px;line-height:1.5;
  border:1px solid transparent;white-space:nowrap}
.dsha-chip-caret{display:inline-block;margin-left:4px;font-size:9px;opacity:0;transition:opacity .12s}
.dsha-tv td[data-pickable="1"] .dsha-chip-caret{opacity:.45}
.dsha-tv td[data-pickable="1"]:hover .dsha-chip-caret,.dsha-tv td[data-on="1"] .dsha-chip-caret{opacity:1}
.dsha-tv td[data-pickable="1"]{cursor:pointer}
.dsha-pick-row{display:flex;align-items:center;gap:2px;border-radius:6px}
.dsha-pick-row:hover{background:rgba(127,127,127,.12)}
.dsha-pick-grow{flex:1;min-width:0}
.dsha-pick-more-btn{border:none;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;
  padding:2px 6px;border-radius:4px;font-size:13px;line-height:1}
.dsha-pick-more-btn:hover{background:rgba(127,127,127,.18);color:var(--dsw-alias-label-primary)}
.dsha-pick-head{padding:2px 6px 6px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.dsha-pick-grid{display:flex;flex-wrap:wrap;gap:6px;padding:2px 4px 6px;max-width:220px}
.dsha-pick-swatch{width:22px;height:22px;border-radius:50%;cursor:pointer;font-size:9px;color:var(--dsw-alias-label-secondary);
  border:1px solid var(--dsw-alias-border-l1);background:transparent}
.dsha-pick-swatch[data-on="1"]{outline:2px solid var(--dsw-alias-brand-primary,#8aa0ff);outline-offset:1px}
.dsha-pick-swatch[data-tone="red"]{background:#c4554d}.dsha-pick-swatch[data-tone="orange"]{background:#cb7b3a}
.dsha-pick-swatch[data-tone="yellow"]{background:#c2a43b}.dsha-pick-swatch[data-tone="green"]{background:#3f9d5b}
.dsha-pick-swatch[data-tone="teal"]{background:#2fa3a3}.dsha-pick-swatch[data-tone="blue"]{background:#4a72c4}
.dsha-pick-swatch[data-tone="purple"]{background:#8a5cc4}.dsha-pick-swatch[data-tone="magenta"]{background:#b854a0}
.dsha-pick-danger{color:var(--dsw-alias-state-error-primary)}
.dsha-pick-dots{display:inline-flex;gap:3px;margin-left:auto}
.dsha-dot{width:8px;height:8px;border-radius:50%;background:#7f7f8f}
.dsha-dot[data-tone="red"]{background:#c4554d}.dsha-dot[data-tone="orange"]{background:#cb7b3a}
.dsha-dot[data-tone="yellow"]{background:#c2a43b}.dsha-dot[data-tone="green"]{background:#3f9d5b}
.dsha-dot[data-tone="teal"]{background:#2fa3a3}.dsha-dot[data-tone="blue"]{background:#4a72c4}
.dsha-dot[data-tone="purple"]{background:#8a5cc4}.dsha-dot[data-tone="magenta"]{background:#b854a0}
.dsha-pick-sep{height:1px;margin:4px 2px;background:var(--dsw-alias-border-l1);opacity:.7}
.dsha-pick-item{display:flex;align-items:center;gap:8px;background:transparent;border:none;border-radius:6px;
  padding:3px 6px;cursor:pointer;font:inherit;color:var(--dsw-alias-label-primary);text-align:left}
.dsha-pick-item:hover{background:rgba(127,127,127,.14)}
.dsha-pick-item-on{background:rgba(127,127,127,.1)}
.dsha-pick-tick{margin-left:auto;color:var(--dsw-alias-brand-primary,#8aa0ff);font-size:11px}
.dsha-cell-pick{position:fixed;z-index:98;display:flex;flex-direction:column;gap:2px;padding:4px;
  border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);
  box-shadow:0 10px 26px rgba(0,0,0,.4);max-height:240px;overflow:auto}
.dsha-cell-pick .dsha-mini{text-align:left;padding:4px 10px;border-radius:6px}
.dsha-cell-pick .dsha-mini:hover{background:var(--dsw-alias-bg-layer-2)}
.dsha-tv-edit{width:100%;box-sizing:border-box;font:inherit;font-size:12px;padding:2px 4px;border-radius:4px;
  border:1px solid var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.dsha-tv-fx{display:inline-block;margin-right:5px;font-size:11px;font-style:italic;font-weight:500;
  color:var(--dsw-alias-brand-primary);opacity:.85;cursor:help}
/* 工作表标签：下划线式（Notion / Excel 底部标签那种），当前那张主题色下划线 + 文字变亮。 */
.dsha-wb{display:flex;flex-direction:column;min-height:0}
.dsha-wb-tabs{display:flex;flex-wrap:wrap;gap:2px;margin:0 0 10px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.dsha-wb-tab{display:inline-flex;align-items:center;gap:6px;height:30px;margin-bottom:-1px;padding:0 10px;border:none;
  border-bottom:2px solid transparent;background:transparent;font:inherit;font-size:12.5px;white-space:nowrap;cursor:pointer;
  color:var(--dsw-alias-label-secondary);transition:color .12s ease,border-color .12s ease}
.dsha-wb-tab:hover{color:var(--dsw-alias-label-primary)}
.dsha-wb-tab[aria-selected="true"]{color:var(--dsw-alias-label-primary);font-weight:500;border-bottom-color:var(--dsw-alias-brand-primary)}
.dsha-wb-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:4px;
  font-size:10.5px;font-weight:500;line-height:1;color:var(--dsw-alias-label-secondary);
  background:color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent)}
.dsha-wb-tab[aria-selected="true"] .dsha-wb-count{color:var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent)}
.dsha-export-wrap{position:relative;display:inline-flex}
.dsha-export-menu{position:absolute;top:100%;left:0;margin-top:4px;min-width:210px;padding:4px;border-radius:8px;z-index:6;
  background:var(--dsw-alias-bg-layer-2,#2a2a2e);border:1px solid var(--dsw-alias-border-l1);box-shadow:0 6px 18px rgba(0,0,0,.25)}
.dsha-export-menu button{display:block;width:100%;text-align:left;margin:2px 0}
/* ---- 0.126 · UI ①：文档工具栏（只作用于 .dsha-doc-bar 里面，别的块不受影响） ----
   规则：按钮一律不换行、不收缩；只有「N 份 + 文件名」那颗可以缩，文件名省略号截断。
   高度 26 / 圆角 6 / 间距 2；悬停是中性底色（以前悬停变红，像要删东西）；选中态用 DSH 主题色。 */
.dsha-doc-bar{gap:2px;min-height:40px;padding:6px 10px}
.dsha-doc-bar .dsha-doc-bar-inner{gap:2px;min-width:0}
.dsha-doc-bar .dsha-mini{height:26px;padding:0 8px;border-radius:6px;gap:4px;flex:none;white-space:nowrap;
  font-size:12.5px;line-height:1;color:var(--dsw-alias-label-secondary);transition:background .12s ease,color .12s ease}
.dsha-doc-bar .dsha-mini:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);
  color:var(--dsw-alias-label-primary)}
.dsha-doc-bar .dsha-mini:focus-visible{outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 60%,transparent);outline-offset:1px}
.dsha-doc-bar .dsha-mini:disabled{opacity:.45;cursor:default;background:transparent}
.dsha-doc-bar .dsha-mini-on,.dsha-doc-bar .dsha-mini-on:hover{color:var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.dsha-doc-bar .dsha-nav{flex:0 1 auto;min-width:0;gap:2px}
.dsha-doc-bar .dsha-nav>.dsha-mini:first-child{flex:0 1 auto;min-width:0;max-width:100%;
  color:var(--dsw-alias-label-primary);font-weight:500}
.dsha-doc-bar .dsha-doc-count{color:var(--dsw-alias-label-secondary);font-weight:400}
/* 0.140：「等你检查 N」。有没勾的项时是醒目的橙色；都勾完了（N=0）变成不起眼的灰色。 */
.dsha-doc-bar .dsha-review-badge{flex:none;position:relative;z-index:96;border:0;border-radius:999px;padding:2px 9px;font:inherit;font-size:12px;line-height:1.5;cursor:pointer;white-space:nowrap;
  color:#ff9d4d;background:color-mix(in srgb,#ff8c32 18%,transparent)}
.dsha-doc-bar .dsha-review-badge:hover{background:color-mix(in srgb,#ff8c32 28%,transparent)}
.dsha-doc-bar .dsha-review-badge[data-open="0"]{color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent)}
.dsha-doc-bar .dsha-doc-file{flex:0 1 auto;min-width:0;max-width:260px;height:auto;font-size:12px;opacity:1;
  color:var(--dsw-alias-label-primary);font-family:inherit}
.dsha-doc-bar .dsha-doc-caret{font-size:10px;opacity:.6}
.dsha-tb-div{flex:none;width:1px;height:16px;margin:0 4px;background:var(--dsw-alias-border-l1)}
.dsha-tb-sec{display:inline-flex;align-items:center;gap:2px;flex:none}
.dsha-tb-more{position:relative;display:inline-flex;flex:none}
.dsha-tb-menu{position:absolute;top:calc(100% + 6px);left:0;min-width:140px;padding:4px;border-radius:8px;z-index:6;
  display:flex;flex-direction:column;gap:2px;background:var(--dsw-alias-bg-layer-2,#2a2a2e);
  border:1px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l1));box-shadow:0 12px 28px rgba(0,0,0,.28)}
.dsha-doc-bar .dsha-tb-menu .dsha-mini{width:100%;justify-content:flex-start}
/* 「导出 ▾」下拉与「⋯」同一套外形（1c 没截到图，按 ①b 的规则对齐）。 */
.dsha-doc-bar .dsha-export-menu{display:flex;flex-direction:column;gap:2px;min-width:220px;padding:4px;border-radius:8px;
  border:1px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l1));box-shadow:0 12px 28px rgba(0,0,0,.28)}
.dsha-doc-bar .dsha-export-menu .dsha-mini{width:100%;margin:0;justify-content:flex-start}
/* ---- 0.126 · UI ①b：「N 份 ▾」下拉（只作用于 .dsha-nav-menu 里面） ----
   规则：限高、内部滚动，版本号那行贴底；分节标题；行高 30、左右留 4 的内缩圆角行；
   悬停中性底色，当前那份是淡主题色底；「最新」是小徽章，「N 版 / 不支持预览 / 开关」是右侧灰字。 */
.dsha-nav-menu{min-width:260px;max-width:360px;max-height:min(70vh,560px);overflow-x:hidden;overflow-y:auto;
  padding:4px 0 0;border-radius:8px;border:1px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l1));
  box-shadow:0 12px 32px rgba(0,0,0,.30);overscroll-behavior:contain}
.dsha-nav-menu .dsha-nav-label{display:flex;align-items:center;gap:6px;padding:8px 12px 4px;font-size:11.5px;font-weight:500;
  color:var(--dsw-alias-label-secondary);letter-spacing:.02em;user-select:none}
.dsha-nav-menu .dsha-nav-label-n{font-weight:400;opacity:.7}
.dsha-nav-menu .dsha-nav-item{min-height:30px;margin:0 4px;padding:5px 8px;border-radius:6px;gap:8px;font-size:13px;line-height:1.35;
  color:var(--dsw-alias-label-primary);transition:background .1s ease}
.dsha-nav-menu .dsha-nav-item:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
.dsha-nav-menu .dsha-nav-item[data-on="1"]{color:var(--dsw-alias-label-primary);font-weight:500;
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,transparent)}
.dsha-nav-menu .dsha-nav-item[data-on="1"] .dsha-nav-ico{color:var(--dsw-alias-brand-primary)}
.dsha-nav-menu .dsha-nav-item>span:not(.dsha-nav-ico):not(.dsha-nav-meta):not(.dsha-nav-badge):not(.dsha-nav-caret){flex:1 1 auto;min-width:0}
.dsha-nav-menu .dsha-nav-ico{width:16px;opacity:.75}
.dsha-nav-menu .dsha-nav-meta{flex:none;margin-left:auto;padding-left:8px;font-size:12px;font-weight:400;
  color:var(--dsw-alias-label-secondary)}
.dsha-nav-menu .dsha-nav-meta[data-on="1"]{color:var(--dsw-alias-brand-primary)}
.dsha-nav-menu .dsha-nav-badge{flex:none;margin-left:6px;padding:1px 6px;border-radius:4px;font-size:11px;font-weight:500;line-height:1.5;
  color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.dsha-nav-menu .dsha-nav-meta+.dsha-nav-badge{margin-left:6px}
.dsha-nav-menu .dsha-nav-item[data-version="1"]{padding-left:30px;font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.dsha-nav-menu .dsha-nav-sep{margin:6px 12px;opacity:1}
.dsha-nav-menu .dsha-nav-foot{position:sticky;bottom:0;margin-top:4px;padding:6px 12px;
  background:var(--dsw-alias-bg-layer-2,#2a2a2e);border-top:1px solid var(--dsw-alias-border-l1)}

.dsha-doc-span[data-status="queued"]{background:color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 20%,transparent);
  box-shadow:inset 0 -2px 0 color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 75%,transparent)}
.dsha-doc-span[data-status="sent"]{background:color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 30%,transparent);
  animation:dsha-breathe 1.7s ease-in-out infinite}
.dsha-doc-span[data-status="answered"]{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3cbe78) 28%,transparent);
  box-shadow:inset 0 -2px 0 color-mix(in srgb,var(--dsw-alias-state-success-primary,#3cbe78) 80%,transparent)}
/* 右键那一刻的选区：把浏览器的选区高亮接过来，浮层抢焦点后也不会“看起来没选中” */
.dsha-doc-span[data-status="pending"]{background:color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 26%,transparent);
  box-shadow:inset 0 -2px 0 color-mix(in srgb,var(--dsha-status-blue,#4d6bfe) 75%,transparent)}
/* 原文被改过、位置是「认回来的」：橙色底，和卡片上的橙红边框一致。
   以后写在这几条之后，覆盖上面的蓝/绿。 */
.dsha-doc-span[data-shifted="1"]{background:rgba(255,170,90,.30);
  box-shadow:inset 0 -2px 0 rgba(255,140,50,.9)}
.dsha-doc-span[data-shifted="1"][data-status="answered"]{background:rgba(255,170,90,.34);
  box-shadow:inset 0 -2px 0 rgba(255,140,50,.95)}
/* 选中即刻弹出的工具条 */
.dsha-toolbar{position:fixed;z-index:90;display:flex;align-items:center;gap:2px;padding:4px;
  border-radius:10px;pointer-events:auto;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 97%,transparent);border:1px solid var(--dsw-alias-border-l2);
  box-shadow:0 10px 26px rgba(0,0,0,.42)}
.dsha-tb{height:26px;padding:0 9px;border:none;border-radius:6px;background:transparent;
  color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;font-family:inherit}
.dsha-tb:hover{background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);
  color:var(--dsw-alias-label-primary)}
.dsha-tb-primary{color:var(--dsw-alias-brand-primary,#8aa0ff);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 16%,transparent);font-weight:600}
.dsha-tb-sep{width:1px;height:16px;margin:0 3px;background:var(--dsw-alias-border-l1)}
.dsha-tb-group{display:flex;align-items:center;gap:1px}
.dsha-tb-small{padding:0 6px;font-size:11px;min-width:26px}
.dsha-tb[data-on="1"]{color:var(--dsw-alias-brand-primary,#8aa0ff);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 18%,transparent);font-weight:600}
/* 划句即刻弹出的表情条：点一下就把这个表情的含义连同选中的句子发给我 */
.dsha-emoji{position:fixed;z-index:91;display:flex;align-items:center;gap:1px;padding:3px 4px;
  border-radius:10px;pointer-events:auto;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 97%,transparent);border:1px solid var(--dsw-alias-border-l2);
  box-shadow:0 10px 26px rgba(0,0,0,.42)}
.dsha-emoji-btn{width:30px;height:28px;padding:0;border:none;border-radius:7px;background:transparent;
  font-size:17px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;
  transition:transform .12s ease,background .12s ease}
.dsha-emoji-btn:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 18%,transparent);transform:scale(1.14)}
.dsha-emoji-btn:active{transform:scale(.94)}
.dsha-emoji-more{color:var(--dsw-alias-label-secondary);font-size:16px;font-weight:600}
.dsha-emoji-add{display:flex;align-items:center;gap:4px;padding:0 2px}
.dsha-emoji-input{height:26px;width:150px;border-radius:6px;padding:0 7px;font-size:11.5px;font-family:inherit;
  color:var(--dsw-alias-label-primary);box-sizing:border-box;outline:none;
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);border:1px solid var(--dsw-alias-border-l1)}
.dsha-emoji-emoji{width:46px;text-align:center;font-size:15px}
.dsha-emoji-ok{height:26px;padding:0 9px;border:none;border-radius:6px;cursor:pointer;font-size:11.5px;
  font-family:inherit;color:var(--dsw-alias-brand-primary,#8aa0ff);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 18%,transparent)}
/* 批注浮层里的表态：单独一颗胶囊，贴在批注卡上沿的外面（卡片里不放它，卡片自己的圆角不受影响）。
   不放「表态」这两个字，只留表情；高度 40px、按钮 36px、表情 20px，和划词那排表情一个量级。
   表情多到比卡片还宽时，表情那一段横向滚动 —— 滚轮也能拨（见 AnnotateSurface 里的 wheel 监听）。 */
.dsha-say-pill{position:absolute;left:0;bottom:calc(100% + 4px);display:flex;align-items:center;gap:2px;
  max-width:100%;height:40px;padding:0 6px;box-sizing:border-box;border-radius:13px;overflow:hidden;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 97%,transparent);border:1px solid var(--dsw-alias-border-l2);
  box-shadow:0 8px 22px rgba(0,0,0,.38)}
.dsha-say-scroll{display:flex;align-items:center;gap:4px;flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;
  scrollbar-width:none}
.dsha-say-scroll::-webkit-scrollbar{display:none}
/* 胶囊末尾的「+」：就地加一个表情（写进 Config.reactions，和划词那排的「+」同一套）；前面一条细线隔开 */
.dsha-say-sep{width:2px;height:20px;border-radius:1px;flex:none;margin:0 4px;background:rgba(255,255,255,.30)}
.dsha-say-add{width:32px;height:32px;padding:0;border:none;border-radius:16px;background:transparent;flex:none;
  color:var(--dsw-alias-label-secondary);font-size:17px;font-weight:600;line-height:1;cursor:pointer;
  display:flex;align-items:center;justify-content:center;font-family:inherit}
.dsha-say-add:hover{background:rgba(255,255,255,.10);color:var(--dsw-alias-label-primary)}
.dsha-say-addrow{display:flex;align-items:center;gap:4px;flex:none}
.dsha-say-input{height:30px;width:132px;box-sizing:border-box;border-radius:8px;padding:0 7px;font-size:11.5px;
  font-family:inherit;color:var(--dsw-alias-label-primary);outline:none;
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);border:1px solid var(--dsw-alias-border-l1)}
.dsha-say-input:focus{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent)}
.dsha-say-emoji{width:50px;text-align:center;font-size:15px}
.dsha-say-ok{height:30px;padding:0 9px;border:none;border-radius:8px;cursor:pointer;font-size:11.5px;
  font-family:inherit;color:var(--dsw-alias-brand-primary,#8aa0ff);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 18%,transparent)}
.dsha-say-btn{width:36px;height:36px;padding:0;border:none;border-radius:18px;background:transparent;
  font-size:20px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}
.dsha-say-btn:hover{background:rgba(255,255,255,.10);transform:scale(1.08)}
/* 设置页：表情 / 含义 / 开关 三列 */
.dsha-set-reacts{display:flex;flex-direction:column;gap:6px;margin-top:8px;max-width:420px}
.dsha-set-react{display:flex;align-items:center;gap:8px}
.dsha-set-emoji{width:52px;flex:none;text-align:center;font-size:15px}
.dsha-set-meaning{flex:1;min-width:0;height:28px;border-radius:7px;padding:0 8px;font-size:12px;
  font-family:inherit;color:var(--dsw-alias-label-primary);box-sizing:border-box;
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);
  border:1px solid var(--dsw-alias-border-l1);outline:none}
.dsha-set-meaning:focus{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent)}
.dsha-set-meaning[disabled]{opacity:.55;cursor:default}
/* 文档里的批注线程卡：像聊天，但只在右栏 */
.dsha-thread{position:fixed;z-index:95;width:340px;max-height:calc(100vh - 64px);display:flex;flex-direction:column;
  gap:8px;padding:10px;border-radius:12px;pointer-events:auto;
  background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);
  box-shadow:0 16px 40px rgba(0,0,0,.46);font-size:12px}
.dsha-thread-head{display:flex;align-items:center;gap:6px;flex:none;cursor:move;user-select:none}
/* 右下角的缩放把手：两条斜线，和系统窗口的角标一个语感 */
.dsha-thread-grip{position:absolute;right:3px;bottom:3px;width:14px;height:14px;cursor:nwse-resize;
  border-radius:3px;opacity:.75;box-shadow:inset -2px -2px 0 color-mix(in srgb,var(--dsw-alias-label-secondary) 55%,transparent)}
.dsha-thread-grip:hover{opacity:1;box-shadow:inset -2px -2px 0 color-mix(in srgb,var(--dsw-alias-label-secondary) 85%,transparent)}
/* 八向缩放把手：四条边 + 四个角（铁律 6：只给右下角一个 grip 不算能调大小） */
.dsha-thread-drag{position:absolute;z-index:6}
.dsha-thread-drag[data-dir="n"]{left:14px;right:14px;top:-3px;height:8px;cursor:ns-resize}
.dsha-thread-drag[data-dir="s"]{left:14px;right:14px;bottom:-3px;height:8px;cursor:ns-resize}
.dsha-thread-drag[data-dir="w"]{top:14px;bottom:14px;left:-3px;width:8px;cursor:ew-resize}
.dsha-thread-drag[data-dir="e"]{top:14px;bottom:14px;right:-3px;width:8px;cursor:ew-resize}
.dsha-thread-drag[data-dir="nw"]{left:-3px;top:-3px;width:16px;height:16px;cursor:nwse-resize}
.dsha-thread-drag[data-dir="ne"]{right:-3px;top:-3px;width:16px;height:16px;cursor:nesw-resize}
.dsha-thread-drag[data-dir="sw"]{left:-3px;bottom:-3px;width:16px;height:16px;cursor:nesw-resize}
.dsha-thread-drag[data-dir="se"]{right:-3px;bottom:-3px;width:16px;height:16px;cursor:nwse-resize}
.dsha-thread-title{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.dsha-thread-quote{background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent);
  border-radius:7px;padding:6px 8px;font-size:11.5px;line-height:1.55;
  color:var(--dsw-alias-label-secondary);max-height:56px;overflow:hidden;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.dsha-thread-list{display:flex;flex-direction:column;gap:7px;overflow:auto;flex:1;min-height:40px}
.dsha-msg{display:flex;flex-direction:column;gap:2px}
.dsha-msg[data-who="me"]{align-items:flex-end}
.dsha-msg-who{font-size:10px;color:var(--dsw-alias-label-secondary)}
.dsha-msg-text{max-width:92%;padding:6px 9px;border-radius:9px;line-height:1.55;white-space:pre-wrap;
  word-break:break-word;background:color-mix(in srgb,var(--dsw-alias-bg-base) 60%,transparent)}
.dsha-msg[data-who="me"] .dsha-msg-text{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 20%,transparent)}
.dsha-msg[data-who="ai"] .dsha-msg-text{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3cbe78) 16%,transparent)}
.dsha-thread-send{display:flex;align-items:center;gap:8px;padding:6px 10px;
  border-top:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 60%,transparent)}.dsha-thread-input{display:flex;align-items:flex-end;gap:6px;flex:none}
.dsha-thread-input .dsha-textarea{min-height:28px;max-height:72px;padding:5px 8px;font-size:12px;line-height:1.45;resize:none}
/* 听写按钮：录音中显示红点，转写中变暗 */
.dsha-mic{width:28px;height:28px;flex:none;border-radius:8px;font-size:13px;line-height:1;cursor:pointer;
  display:inline-flex;align-items:center;justify-content:center;
  color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent);
  border:1px solid var(--dsw-alias-border-l1)}
.dsha-mic:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
.dsha-mic-on{color:var(--dsw-alias-state-error-primary);border-color:rgba(255,110,110,.55);background:rgba(255,90,90,.12)}
.dsha-mic-busy{opacity:.55;cursor:progress}
.dsha-mic-dot{width:9px;height:9px;border-radius:5px;background:currentColor}
/* 线程卡的关闭按钮：右下角一个红框方按钮，叉用两根线画，避免字形上偏 */
.dsha-mini.dsha-close{position:relative;width:24px;height:22px;padding:0;font-size:0;line-height:0;
  display:inline-flex;align-items:center;justify-content:center;border-radius:6px;
  color:var(--dsw-alias-state-error-primary);border:1px solid rgba(255,110,110,.5);background:rgba(255,90,90,.08)}
.dsha-mini.dsha-close::before,.dsha-mini.dsha-close::after{content:"";position:absolute;left:50%;top:50%;
  width:10px;height:1.5px;border-radius:1px;background:currentColor}
.dsha-mini.dsha-close::before{transform:translate(-50%,-50%) rotate(45deg)}
.dsha-mini.dsha-close::after{transform:translate(-50%,-50%) rotate(-45deg)}
.dsha-mini.dsha-close:hover{color:#fff;border-color:rgba(255,110,110,.9);background:rgba(255,90,90,.24)}
/* 设置页（插件 → 本行 → 配置） */
.dsha-settings{display:flex;flex-direction:column;gap:2px;max-width:660px;
  color:var(--dsw-alias-label-primary);font-size:12.5px;font-family:inherit}
.dsha-set-row{display:flex;align-items:flex-start;gap:14px;padding:12px 0;
  border-top:1px solid var(--dsw-alias-border-l1)}
.dsha-set-row:first-child{border-top:none}
.dsha-set-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.dsha-set-label{font-size:12.5px;font-weight:600;line-height:1.5}
.dsha-set-desc{font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.dsha-set-ctl{flex:none;display:flex;align-items:center;gap:6px;padding-top:1px}
.dsha-set-input{height:28px;width:64px;border-radius:7px;padding:0 8px;font-size:12px;
  font-family:inherit;color:var(--dsw-alias-label-primary);box-sizing:border-box;
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);
  border:1px solid var(--dsw-alias-border-l1);outline:none}
.dsha-set-input:focus{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent)}
.dsha-set-input[disabled]{opacity:.55;cursor:default}
.dsha-set-area{width:210px;min-height:56px;box-sizing:border-box;border-radius:7px;padding:6px 8px;
  font-size:11.5px;line-height:1.6;font-family:inherit;resize:vertical;
  color:var(--dsw-alias-label-primary);
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);
  border:1px solid var(--dsw-alias-border-l1);outline:none}
.dsha-set-area:focus{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 55%,transparent)}
.dsha-set-area[disabled]{opacity:.55;cursor:default}
.dsha-set-switch{width:16px;height:16px;margin:0;cursor:pointer;accent-color:var(--dsw-alias-brand-primary,#4d6bfe)}
.dsha-set-actions{display:flex;align-items:center;gap:10px;padding-top:12px;
  border-top:1px solid var(--dsw-alias-border-l1)}
.dsha-set-note{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dsha-set-ver{width:110px;text-align:center;font-family:ui-monospace,Consolas,monospace;font-size:11.5px}
/* 0.113 · 拖动/拉伸/窗口缩放期间：阴影、过渡一律关掉，合成器只搬像素不重算（见设计书 7.4）。 */
:root[data-dsha-dragging="1"] [class*="dsha-"],:root[data-dsha-resizing="1"] [class*="dsha-"]{
  box-shadow:none!important;transition:none!important;animation:none!important}
:root[data-dsha-dragging="1"]{cursor:grabbing}
:root[data-dsha-dragging="1"] [class*="dsha-"]{user-select:none}
/* ---- 0.128 · UI ③：批注卡片（抽屉 / 左侧批注面板的卡片 / 线程卡）——放在样式表最后，压过前面零散的旧规则 ----
   规则：圆角 8（卡片、行）/ 10（浮起的线程卡）；正文 13、引文 12、元信息 11.5；
   引文是一条中性灰竖线（不再一会儿橙一会儿蓝）；状态色只用四个：待发送 中性、已发送 主题色、已回复 成功色、没发出去 错误色；
   颜色全走 --dsw-alias-*，不写死。 */
.dsha-dot[data-status="queued"]{background:color-mix(in srgb,var(--dsw-alias-label-secondary) 70%,transparent)}
.dsha-dot[data-status="sent"]{background:var(--dsha-status-blue)}
.dsha-dot[data-status="answered"]{background:var(--dsw-alias-state-success-primary,#3fb950)}
.dsha-dot[data-status="resolved"]{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3fb950) 55%,transparent)}
.dsha-dot[data-status="failed"]{background:var(--dsw-alias-state-error-primary)}
/* 抽屉 */
.dsha-drawer-head{gap:6px;min-height:40px;padding:6px 10px;font-size:12.5px}
.dsha-drawer-title{font-weight:600;color:var(--dsw-alias-label-primary)}
.dsha-drawer-list{padding:8px;gap:4px}
.dsha-drawer-row{gap:4px;padding:10px 12px;border-radius:8px;background:transparent;border:1px solid transparent;
  transition:background .12s ease,border-color .12s ease}
.dsha-drawer-row:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);border-color:var(--dsw-alias-border-l1)}
.dsha-drawer-row[data-status="failed"]{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,transparent)}
.dsha-drawer-row:focus{outline:none}
.dsha-drawer-row:focus-visible{outline:2px solid var(--dsha-status-blue);outline-offset:-2px}
.dsha-drawer-quote{font-size:12px;line-height:1.55;padding-left:8px;-webkit-line-clamp:1;
  border-left:2px solid color-mix(in srgb,var(--dsw-alias-label-secondary) 45%,transparent)}
.dsha-drawer-say{font-size:13px;line-height:1.55;color:var(--dsw-alias-label-primary)}
.dsha-drawer-meta{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dsha-drawer-meta .dsha-dot{width:6px;height:6px}
.dsha-drawer-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:48px 20px;text-align:center}
.dsha-drawer-empty-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.dsha-drawer-empty-hint{max-width:240px;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
/* 左侧批注面板的卡片 */
.dsha-card{border-radius:8px;padding:10px 12px;gap:6px}
.dsha-card[data-status="sent"]{opacity:.75}
.dsha-card[data-status="failed"]{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent)}
.dsha-card[data-lost="1"]{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 45%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 5%,var(--dsw-alias-bg-layer-2))}
.dsha-card-quote{font-size:12px;line-height:1.55;padding-left:8px;border-radius:0;
  border-left:2px solid color-mix(in srgb,var(--dsw-alias-label-secondary) 45%,transparent)}
.dsha-card-note{font-size:13px;line-height:1.55}
.dsha-reply{font-size:12px;line-height:1.55;padding-left:8px;
  border-left:2px solid var(--dsw-alias-state-success-primary,#3fb950)}
.dsha-fail{font-size:12px;line-height:1.55}
.dsha-tag{height:18px;line-height:18px;padding:0 6px;border-radius:4px;font-size:11px;letter-spacing:0;border:none;
  color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent)}
.dsha-tag[data-kind="edit"]{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,var(--dsw-alias-label-primary));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 14%,transparent)}
.dsha-tag[data-kind="question"]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.dsha-tag[data-target="file"]{color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3fb950) 55%,var(--dsw-alias-label-primary));background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3fb950) 14%,transparent)}
/* 线程卡 */
.dsha-thread{gap:10px;padding:12px;border-radius:10px;font-size:13px;box-shadow:0 16px 40px rgba(0,0,0,.36)}
.dsha-thread-title{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dsha-thread-quote{border-radius:0;padding:2px 0 2px 8px;font-size:12px;background:transparent;
  border-left:2px solid color-mix(in srgb,var(--dsw-alias-label-secondary) 45%,transparent)}
.dsha-thread-list{gap:8px}
.dsha-msg-who{font-size:11px}
.dsha-msg-text{padding:7px 10px;border-radius:8px;font-size:13px}
.dsha-msg[data-who="me"] .dsha-msg-text{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.dsha-msg[data-who="ai"] .dsha-msg-text{background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);
  box-shadow:inset 2px 0 0 var(--dsw-alias-state-success-primary,#3fb950)}
.dsha-thread .dsha-mini.dsha-close{border:none;background:transparent;color:var(--dsw-alias-label-secondary)}
.dsha-thread .dsha-mini.dsha-close:hover{color:var(--dsw-alias-state-error-primary);
  background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent)}
/* ---- 0.129 · UI ④：状态胶囊 / 标签 / 候选值浮层 / 批注框按钮 —— 放在样式表最后 ----
   一套色调：每个色调只定义一个色值 --dsha-tone（和颜色选择里的色块同一组），
   胶囊 = 淡底（16%）+ 有色字（与正文色混合，深浅主题自动跟随）+ 细边（40%）；不做实心块。 */
.dsha-chip,.dsha-dot[data-tone],.dsha-pick-swatch{--dsha-tone:#8b8b95}
.dsha-chip[data-tone="red"],.dsha-dot[data-tone="red"],.dsha-pick-swatch[data-tone="red"]{--dsha-tone:#c4554d}
.dsha-chip[data-tone="orange"],.dsha-dot[data-tone="orange"],.dsha-pick-swatch[data-tone="orange"]{--dsha-tone:#cb7b3a}
.dsha-chip[data-tone="yellow"],.dsha-dot[data-tone="yellow"],.dsha-pick-swatch[data-tone="yellow"]{--dsha-tone:#c2a43b}
.dsha-chip[data-tone="green"],.dsha-dot[data-tone="green"],.dsha-pick-swatch[data-tone="green"]{--dsha-tone:#3f9d5b}
.dsha-chip[data-tone="teal"],.dsha-dot[data-tone="teal"],.dsha-pick-swatch[data-tone="teal"]{--dsha-tone:#2fa3a3}
.dsha-chip[data-tone="blue"],.dsha-dot[data-tone="blue"],.dsha-pick-swatch[data-tone="blue"]{--dsha-tone:#4a72c4}
.dsha-chip[data-tone="purple"],.dsha-dot[data-tone="purple"],.dsha-pick-swatch[data-tone="purple"]{--dsha-tone:#8a5cc4}
.dsha-chip[data-tone="magenta"],.dsha-dot[data-tone="magenta"],.dsha-pick-swatch[data-tone="magenta"]{--dsha-tone:#b854a0}
.dsha-chip[data-tone="gray"],.dsha-dot[data-tone="gray"],.dsha-pick-swatch[data-tone="gray"]{--dsha-tone:#8b8b95}
.dsha-chip{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:999px;font-size:12px;font-weight:500;line-height:1;
  white-space:nowrap;vertical-align:middle;background:color-mix(in srgb,var(--dsha-tone) 16%,transparent);
  color:color-mix(in srgb,var(--dsha-tone) 60%,var(--dsw-alias-label-primary));
  border:1px solid color-mix(in srgb,var(--dsha-tone) 40%,transparent)}
.dsha-dot[data-tone]{background:var(--dsha-tone)}
.dsha-pick-swatch[data-tone]:not([data-tone=""]){background:var(--dsha-tone)}
.dsha-pick-swatch[data-on="1"]{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsha-chip-caret{margin-left:4px;font-size:10px;vertical-align:middle;color:var(--dsw-alias-label-secondary)}
.dsha-tv td[data-pickable="1"] .dsha-chip-caret{opacity:.35}
/* 问 / 改 / 文件 标签：和胶囊同一个语法——淡底 + 有色字 + 细边（③ 时缺的细边在这里补上）。 */
.dsha-tag{border:1px solid color-mix(in srgb,var(--dsw-alias-label-secondary) 30%,transparent)}
.dsha-tag[data-kind="edit"]{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 40%,transparent)}
.dsha-tag[data-kind="question"]{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 40%,transparent)}
.dsha-tag[data-target="file"]{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#3fb950) 40%,transparent)}
/* 候选值浮层（点状态格弹出的那个） */
.dsha-cell-pick{min-width:180px;padding:4px;border-radius:8px;gap:1px;background:var(--dsw-alias-bg-layer-2,#2a2a2e);
  border:1px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l1));box-shadow:0 12px 32px rgba(0,0,0,.30)}
.dsha-pick-row{min-height:30px;border-radius:6px}
.dsha-pick-row:hover,.dsha-pick-item:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
.dsha-pick-item{min-height:30px;padding:0 8px;border-radius:6px;font-size:13px;color:var(--dsw-alias-label-primary)}
.dsha-pick-item-on{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.dsha-pick-tick{color:var(--dsw-alias-brand-primary)}
.dsha-pick-more-btn:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent)}
.dsha-pick-head{padding:6px 8px 4px;font-size:11.5px;font-weight:500}
.dsha-pick-sep{margin:4px 4px;opacity:1}
.dsha-pick-danger{color:var(--dsw-alias-state-error-primary)}
/* 批注框底部的按钮：三颗不再并排挤着（用户两次点错）。
   「取消」单独在左、无边框；「预批注」次要（细边、无底色）；「添加并发送」主按钮；按钮之间 ≥ 8px。 */
.dsha-surface-actions{display:flex;align-items:center;gap:8px;padding-top:2px}
.dsha-surface-actions .dsha-btn{height:30px;padding:0 12px;font-size:12.5px}
.dsha-surface-actions .dsha-btn-ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}
.dsha-surface-actions .dsha-btn-ghost:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent);color:var(--dsw-alias-label-primary)}
.dsha-surface-actions .dsha-btn-secondary{background:transparent;border:1px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l1));
  color:var(--dsw-alias-label-primary)}
.dsha-surface-actions .dsha-btn-primary{margin-left:4px}
/* ---- 0.130 · UI ⑤：划句工具条 / 表情条 / 批注框本体 —— 放在样式表最后 ----
   规则：浮起来的东西圆角 8（工具条、表情条）/ 10（批注框），阴影统一偏轻；按钮高 28、悬停中性底、按下态主题色；
   引文改成竖线式（和 ③ 的卡片一个语法），路径改成灰色等宽小字（以前是主题色，太抢）；输入框聚焦一圈主题色光晕；
   颜色全走 --dsw-alias-*，不再写死旧的蓝色和白色半透明。层级（90 / 91 / 97）不动。 */
.dsha-toolbar{gap:2px;padding:4px;border-radius:8px;box-shadow:0 10px 28px rgba(0,0,0,.30)}
.dsha-tb{height:28px;padding:0 8px;border-radius:6px;font-size:12.5px;color:var(--dsw-alias-label-secondary);
  transition:background .1s ease,color .1s ease}
.dsha-tb:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);color:var(--dsw-alias-label-primary)}
.dsha-tb-primary,.dsha-tb-primary:hover{font-weight:500;color:var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.dsha-tb[data-on="1"]{font-weight:500;color:var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.dsha-tb-small{min-width:28px;padding:0 6px;font-size:12px}
.dsha-tb-sep{height:16px;margin:0 4px}
.dsha-emoji{gap:2px;padding:3px 4px;border-radius:8px;box-shadow:0 10px 28px rgba(0,0,0,.30)}
.dsha-emoji-btn{border-radius:6px}
.dsha-emoji-btn:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);transform:scale(1.08)}
.dsha-emoji-ok,.dsha-say-ok{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent)}
.dsha-surface{gap:10px;padding:14px;border-radius:10px;font-size:13px;border:1px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l1));
  box-shadow:0 16px 40px rgba(0,0,0,.36)}
.dsha-quote{padding:2px 0 2px 10px;border-radius:0;background:transparent;font-size:12.5px;line-height:1.6;
  border-left:2px solid color-mix(in srgb,var(--dsw-alias-label-secondary) 45%,transparent)}
.dsha-path{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dsha-textarea{min-height:64px;padding:8px 10px;border-radius:8px;font-size:13px;line-height:1.6;
  transition:border-color .12s ease,box-shadow .12s ease}
.dsha-textarea:focus{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 70%,transparent);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent)}
.dsha-surface .dsha-hint{font-size:12px}
.dsha-warn{padding:6px 8px;font-size:12px}
.dsha-kind[data-on="1"]{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent)}
.dsha-say-pill{height:36px;border-radius:10px;box-shadow:0 8px 22px rgba(0,0,0,.28)}
.dsha-say-sep{width:1px;height:18px;background:var(--dsw-alias-border-l2,var(--dsw-alias-border-l1))}
.dsha-say-btn{width:32px;height:32px;border-radius:8px;font-size:18px}
.dsha-say-btn:hover,.dsha-say-add:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent)}
.dsha-say-add{width:28px;height:28px;border-radius:8px}
.dsha-say-input:focus{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 70%,transparent)}
/* 0.130.1：正文里有批注的句子是可以点的（点开线程卡）——给手型。 */
.dsha-doc-span[data-mark]:not([data-mark="__pending__"]){cursor:pointer}
/* ---- 0.131 · UI ⑥：行内代码一组色值 + 列表符号去重 ----
   --dsha-code-*：本插件正文里的行内代码、和 better-sidebar 预览的覆盖样式共用这一组，两边同一个中性灰；
   深浅主题都由 --dsw-alias-label-primary 混出来，不写死色值。 */
:root{--dsha-code-bg:color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent);
  --dsha-code-fg:var(--dsw-alias-label-primary);--dsha-code-radius:4px;
  /* 0.131.2：表示「批注状态」的蓝（高亮 / 已发送）。DSH 的 brand-primary 是中性黑白（界面外壳用它没问题），
     状态色要真的是蓝：用 DSH 的 state-business-primary（= deepseek-500 / 400，深浅主题各一档），取不到退回旧蓝。 */
  --dsha-status-blue:var(--dsw-alias-state-business-primary,#4d6bfe)}
/* 有序列表 / 任务项自己用 ::before 画「1.」「☐」，再留默认的圆点就成了「• 1.」——去掉默认圆点。 */
.dsha-doc-li[data-num],.dsha-doc-li[data-task]{list-style:none}
`

    function installStyles() {
      const id = 'dsh-annotate-styles'
      if (document.getElementById(id) !== null) return () => {}
      const element = document.createElement('style')
      element.id = id
      element.textContent = CSS
      document.head.appendChild(element)
      return () => { element.remove() }
    }

    /* ------------------------------------------------ 0.131 · UI ⑥：better-sidebar 编辑器预览里的行内代码统一成中性灰
       依赖它预览根容器上的语义属性 `data-dsh-md-surface`（[idec-probe] 2026-11-29 实测的层级：
       code < li < ol < div._markdown_13jw0_5 < div < div.nArs4W_editorMd{data-dsh-md-surface} < div.nArs4W_editorMain）。
       不挂带构建哈希的类名（nArs4W_* / _markdown_*_*），它们一升级就会变。
       只改 background / color / border-radius；不动 font-family / 字号 / 行高（那是它排版的底盘）。
       颜色走变量（和本插件正文里的行内代码同一组 --dsha-code-*，取不到就退回同样的 color-mix），深浅主题自动跟随。
       有本地开关（「N 份 ▾ → 设置」）：开着才注入、关掉就移除；插件卸载时移除；页面上没有这个属性时这段样式什么都不命中。 */
    const IDEC_OVERRIDE_ID = 'dsh-annotate-idec-override'

    /** 纯函数：覆盖样式本体（属性选择器写两遍提高特异性，不用 !important）。 */
    function idecOverrideCss() {
      return '[data-dsh-md-surface][data-dsh-md-surface] :not(pre) > code{'
        + 'background:var(--dsha-code-bg,color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent));'
        + 'color:var(--dsha-code-fg,var(--dsw-alias-label-primary));'
        + 'border-radius:var(--dsha-code-radius,4px)}'
    }

    /** 纯函数：要不要注入（本地开关，默认开）。 */
    function idecOverrideWanted(snapshot) {
      return snapshot === null || snapshot === undefined || snapshot.idecGray !== false
    }

    /**
     * 0.132 · 纯函数：行内代码灰底的最终取值（Config `codeGrayBg` 与本地开关谁说了算）。
     * - Config 里显式设过（user 里有这个字段）→ 以 Config 为准；Config 显式 false 时本地 true 盖不回来；
     * - Config 没设过 → 本地动过就用本地；
     * - 都没有 → Config 的默认值（true）。
     */
    function resolveIdecGray(configValue, configExplicit, localValue, localSet) {
      if (configExplicit === true) return configValue !== false
      if (localSet === true) return localValue !== false
      return configValue !== false
    }

    /** 跟着开关注入 / 移除那一段样式；返回卸载函数（移除样式 + 退订）。失败一律静默。 */
    function installIdecOverride() {
      const sync = () => {
        try {
          const existing = document.getElementById(IDEC_OVERRIDE_ID)
          const want = idecOverrideWanted(state)
          if (want && existing === null) {
            const element = document.createElement('style')
            element.id = IDEC_OVERRIDE_ID
            element.textContent = idecOverrideCss()
            document.head.appendChild(element)
          } else if (!want && existing !== null) {
            existing.remove()
          }
        } catch (error) { /* 静默：覆盖样式失败不影响任何功能 */ }
      }
      sync()
      subscribers.add(sync)
      return () => {
        subscribers.delete(sync)
        try {
          const existing = document.getElementById(IDEC_OVERRIDE_ID)
          if (existing !== null) existing.remove()
        } catch (error) { /* 静默 */ }
      }
    }

    /* ============ 0.113 · P0 性能：拖动合帧 / 缩放标记 / 测量 / 事件驱动扫描 ============ */

    const raf = (fn) => (typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame(fn)
      : window.setTimeout(fn, 16))
    const cancelRaf = (id) => {
      if (typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(id)
      else if (typeof window.clearTimeout === 'function') window.clearTimeout(id)
    }

    /**
     * 拖动/拉伸合帧：pointermove 只记「最后一次要做的提交」，一帧最多提交一次。
     * 以前每个 pointermove 都 commit → 14 个订阅组件全量重渲染，60+ 次/秒。
     */
    function rafGeom() {
      let pending = null
      let frame = 0
      const run = () => {
        frame = 0
        const job = pending
        pending = null
        if (job !== null) job()
      }
      return {
        push(job) {
          pending = job
          if (frame === 0) frame = raf(run)
        },
        /** 松手时调用：把最后一帧立刻落下去。 */
        flush() {
          if (frame !== 0) { cancelRaf(frame); frame = 0 }
          run()
        },
      }
    }

    /** 拖动/拉伸期间在根节点挂 data-dsha-dragging="1"（CSS 据此关阴影与过渡）。 */
    function setDragging(on) {
      try {
        const root = document.documentElement
        if (root === null || root === undefined) return
        if (on) root.setAttribute('data-dsha-dragging', '1')
        else root.removeAttribute('data-dsha-dragging')
      } catch (error) { /* 忽略 */ }
    }

    /** 窗口缩放期间挂 data-dsha-resizing="1"，停 200ms 后摘掉。返回卸载函数。 */
    function installResizeMarker() {
      let timer
      const onResize = () => {
        try { document.documentElement.setAttribute('data-dsha-resizing', '1') } catch (error) { /* 忽略 */ }
        if (timer !== undefined) window.clearTimeout(timer)
        timer = window.setTimeout(() => {
          timer = undefined
          try { document.documentElement.removeAttribute('data-dsha-resizing') } catch (error) { /* 忽略 */ }
        }, 200)
      }
      window.addEventListener('resize', onResize, { passive: true })
      return () => {
        window.removeEventListener('resize', onResize)
        if (timer !== undefined) window.clearTimeout(timer)
        try { document.documentElement.removeAttribute('data-dsha-resizing') } catch (error) { /* 忽略 */ }
      }
    }

    /* ---- 测量（设计书 7.2）：只记次数与耗时，不记正文 ---- */
    const perfNow = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now())
    function perfBlank() {
      return { since: Date.now(), tick: { n: 0, sum: 0, max: 0 }, scan: { n: 0, sum: 0, max: 0 }, commit: 0, persist: 0, beat: 0, pre: 0, sid: '' }
    }
    const perf = { cur: perfBlank(), last: null }
    function perfAdd(slot, ms) {
      const bucket = perf.cur[slot]
      bucket.n += 1
      bucket.sum += ms
      if (ms > bucket.max) bucket.max = ms
    }
    /** 一行性能日志（纯函数，方便测）。 */
    function perfLine(snap, mode, tail) {
      const avg = (b) => (b.n === 0 ? 0 : b.sum / b.n)
      const f = (x) => (Math.round(x * 10) / 10).toFixed(1)
      const secs = Math.max(1, (Number(snap.until || Date.now()) - snap.since) / 1000)
      return '性能 [' + tail + '] tick 平均 ' + f(avg(snap.tick)) + 'ms/最大 ' + f(snap.tick.max) + 'ms/' + String(snap.tick.n) + ' 次'
        + ' | scan 平均 ' + f(avg(snap.scan)) + 'ms/' + String(snap.scan.n) + ' 次/' + f(snap.scan.n / secs) + '每秒'
        + ' | commit ' + String(snap.commit) + ' | persist ' + String(snap.persist)
        + ' | pre 块 ' + String(snap.pre) + ' | 模式 ' + mode
    }
    /** 每 10 秒收一次账，写一行到 /annotate-log；什么都没发生就不写。 */
    function perfFlush() {
      const snap = perf.cur
      snap.until = Date.now()
      try { snap.pre = document.querySelectorAll('[data-chat-flow] pre').length } catch (error) { snap.pre = 0 }
      perf.last = snap
      perf.cur = perfBlank()
      perf.cur.sid = snap.sid
      if (snap.tick.n === 0 && snap.scan.n === 0 && snap.commit === 0) return
      const text = perfLine(snap, scanMode(), sessionTail(snap.sid))
      try {
        fetch('/annotate-log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ at: new Date().toISOString(), text }),
        }).catch(() => {})
      } catch (error) { /* 忽略 */ }
    }

    /* ---- 扫描调度（设计书 7.3） ---- */
    const SCAN = { BEAT_MS: 100, MIN_GAP_MS: 250, IDLE_MS: 1600, STREAM_MS: 250, STREAM_HOLD_MS: 1500, POLL_MS: 300, DISK_MS: 4000 }
    const scanState = { mode: 'event', dirty: true, streamingUntil: 0 }
    function scanMode() { return scanState.mode }
    /** 标脏：下一拍（≤100ms）就扫。why 只用于调试。 */
    function markScanDirty(why) {
      scanState.dirty = true
      scanState.why = typeof why === 'string' ? why : ''
    }

    /**
     * 这一拍要不要真扫（纯函数）。
     * - poll：老行为，固定 300ms 一次（A/B 对照用）；
     * - event：脏了（聊天 DOM 变了 / 切会话 / 开面板 / 窗口聚焦 / 文档变长 / 页签同步 / 磁盘该对账）且距上次 ≥ minGapMs；
     *          流式期间每 250ms；其余时间每 idleMs 兜底一次。
     */
    function shouldScanNow(input) {
      const o = input === null || input === undefined ? {} : input
      const now = Number(o.now) || 0
      const last = Number(o.lastScanAt) || 0
      const gap = now - last
      if (last === 0) return true
      if (o.mode === 'poll') return gap >= SCAN.POLL_MS
      const minGap = Number.isFinite(o.minGapMs) ? o.minGapMs : SCAN.MIN_GAP_MS
      if (o.dirty === true && gap >= minGap) return true
      if (Number(o.streamingUntil) > now && gap >= SCAN.STREAM_MS) return true
      const idle = Number.isFinite(o.idleMs) ? o.idleMs : SCAN.IDLE_MS
      return gap >= idle
    }

    /**
     * 0.138 · A4：面板这一拍该干什么（纯函数）。
     * - 'hidden'：这个实例现在看不见（DSH 侧栏为去过的会话各留一个藏着的页签实例）→ 什么都不做，也不消耗全局的脏标记；
     * - 'resume'：上一拍还看不见、这一拍看得见了（切回这个会话）→ 不等节流，立刻扫一次；
     * - 'steady'：一直看得见 → 按平常的节奏（shouldScanNow）。
     */
    function panelBeat(shown, wasShown) {
      if (shown !== true) return 'hidden'
      return wasShown === true ? 'steady' : 'resume'
    }

    /**
     * 聊天流观察器（全插件一份）：DocPanel 的扫描和 ReplyBridge 的回执都订阅它。
     * [data-chat-flow] 节点被宿主换掉（切会话）时自动重挂。
     */
    const chatWatch = { el: null, observer: null, listeners: new Set() }
    function ensureChatWatch() {
      let flow = null
      try { flow = document.querySelector('[data-chat-flow]') } catch (error) { flow = null }
      if (flow === chatWatch.el) return
      if (chatWatch.observer !== null) {
        try { chatWatch.observer.disconnect() } catch (error) { /* 忽略 */ }
        chatWatch.observer = null
      }
      chatWatch.el = flow
      markScanDirty('flow-swap')
      if (flow === null || typeof MutationObserver !== 'function') return
      try {
        chatWatch.observer = new MutationObserver(() => {
          markScanDirty('mutation')
          for (const fn of [...chatWatch.listeners]) {
            try { fn() } catch (error) { /* 忽略 */ }
          }
        })
        chatWatch.observer.observe(flow, { childList: true, subtree: true, characterData: true })
      } catch (error) {
        chatWatch.observer = null
      }
    }
    function onChatMutation(fn) {
      chatWatch.listeners.add(fn)
      ensureChatWatch()
      return () => { chatWatch.listeners.delete(fn) }
    }

    /* ------------------------------------------------------------- 状态与存储 */

    const subscribers = new Set()
    let state = null

    /* schema 3（0.112.0）：文档库按会话分桶 —— docs[sid][key]。旧的全局 docLibrary 原样保留一个版本，只读不写。 */
    const SCHEMA = 3
    /* 空库：固定一个引用，避免 useMemo 每拍失效。 */
    const EMPTY_LIB = Object.freeze({})
    /* 每个会话的文档库最多留几条（全文存在 localStorage，太多会撞配额）。 */
    const DOCS_PER_SESSION = 40
    /* 最多留几个会话的文档库（按最近一次入库时间）。 */
    const DOCS_SESSIONS_MAX = 24
    const MAX_ITEMS_PER_BATCH = 12
    const MAX_CHARS_PER_BATCH = 8000
    const QUOTE_IN_MSG_MAX = 160
    const NOTE_MAX = 600
    const QUOTE_STORE_MAX = 500
    const TARGET_TTL = 60000

    function emptyState() {
      return { schema: SCHEMA, batchSeq: 0, sessions: {}, open: false, active: null, undo: null, surface: null, debug: '', ui: null, collapsed: {}, docOpen: false, docPending: null, docToolbar: null, doc: null, docEditing: false, docThread: null, docThreadBox: null, docWide: false, docWideBox: null, docFloatBox: null, docDrawer: false, docDrawerW: 340, docPick: '', docView: null, docViews: {}, docFont: 15, docFontLocal: false, docSid: '', docs: {}, docLibraryLegacy: null, docMigration: null, docDemote: true, docDemoted: 0, sentTail: '', sentTails: [], picked: {}, reanchorId: '', reanchorHint: '', autoDoc: true, autoDocLocal: false, hideDocBlocks: true, docSeen: '', onlyQueued: false, onlyLost: false, onlyDoc: false, keepReplyWindow: 4, docFind: '', docFindAt: 0, docFindOpen: false, reactions: '', reactionAction: 'send', wideRightClick: true, dockDocTab: false, docDetached: false, docNotice: '', idecGray: true, idecGrayLocal: false }
    }

    /** 聊天引文可以压空白；文件引文必须逐字保留换行，否则模型定位不到原文。 */
    function storeQuote(text, target) {
      const raw = String(text === undefined || text === null ? '' : text)
      if (target === 'file') {
        const trimmed = raw.trim()
        return trimmed.length > QUOTE_STORE_MAX ? trimmed.slice(0, QUOTE_STORE_MAX) + '…' : trimmed
      }
      return clipQuote(raw, QUOTE_STORE_MAX)
    }

    function normalizePath(raw) {
      if (typeof raw !== 'string') return null
      const path = raw.trim().replace(/\\/gu, '/').replace(/^\.\//u, '')
      if (path === '') return null
      if (path.startsWith('/') || /^[a-zA-Z]:/u.test(path)) return null
      if (path.split('/').some(part => part === '..')) return null
      return path
    }

    function clipQuote(text, max) {
      const flat = String(text === undefined || text === null ? '' : text).replace(/\s+/gu, ' ').trim()
      if (flat.length <= max) return flat
      return flat.slice(0, max - 1) + '…'
    }

    /* ------------------------------------------------------------ 表情表态 */

    /** 没配置时用的两条：对 / 错。用户可以在设置页改成自己的说法。 */
    const REACTION_FALLBACK = [
      { emoji: '👍', meaning: '对，就这么做' },
      { emoji: '❌', meaning: '不对，换个做法' },
    ]
    const REACTION_MAX = 8

    /**
     * 把设置页里那几行「表情=含义」解析成表情条。
     * 只认 `=`／`＝` 连接的写法；坏行跳过，全坏才退回默认两条 —— 绝不让表情条变成空白。
     */
    function parseReactions(raw) {
      const text = typeof raw === 'string' ? raw : ''
      const out = []
      for (const line of text.split(/\r?\n/gu)) {
        const item = line.trim()
        if (item === '') continue
        /* 行首带 `-` = 用户在设置页把它关掉了：还留着含义，但不出现在表情条上 */
        if (item.startsWith('-')) continue
        const at = item.search(/[=＝]/u)
        if (at <= 0) continue
        const emoji = item.slice(0, at).trim()
        const meaning = item.slice(at + 1).trim()
        if (emoji === '' || meaning === '') continue
        if (out.some(entry => entry.emoji === emoji)) continue
        out.push({ emoji: emoji.slice(0, 8), meaning: meaning.slice(0, 60) })
        if (out.length >= REACTION_MAX) break
      }
      return out
    }

    /** 当前该显示哪些表情（含默认）。 */
    function reactionList() {
      const parsed = parseReactions(state === null ? '' : state.reactions)
      return parsed.length === 0 ? REACTION_FALLBACK : parsed
    }

    /** 设置页里列出来的候选表情（默认只开前两个，其余等用户拨开关）。 */
    const REACTION_PRESETS = [
      { emoji: '👍', meaning: '对，就这么做', on: true },
      { emoji: '❌', meaning: '不对，换个做法', on: true },
      { emoji: '❤️', meaning: '喜欢这个', on: false },
      { emoji: '🎉', meaning: '可以收了', on: false },
      { emoji: '👀', meaning: '再看看', on: false },
      { emoji: '😂', meaning: '有意思', on: false },
      { emoji: '🚀', meaning: '直接开干', on: false },
      { emoji: '✅', meaning: '确认无误', on: false },
    ]

    /** 整张表（含关掉的）：设置页三列要用它，关掉的行也得留着。 */
    function parseReactionRows(raw) {
      const text = typeof raw === 'string' ? raw : ''
      const out = []
      for (const line of text.split(/\r?\n/gu)) {
        const item = line.trim()
        if (item === '') continue
        const off = item.startsWith('-')
        const body = off ? item.slice(1).trim() : item
        const at = body.search(/[=＝]/u)
        if (at <= 0) continue
        const emoji = body.slice(0, at).trim()
        const meaning = body.slice(at + 1).trim()
        if (emoji === '' || meaning === '') continue
        if (out.some(entry => entry.emoji === emoji)) continue
        out.push({ emoji: emoji.slice(0, 8), meaning: meaning.slice(0, 60), on: !off })
      }
      return out
    }

    /** 表压回文本：关掉的带 `-`，这样开关再打开时含义还在。 */
    function reactionText(rows) {
      const list = Array.isArray(rows) ? rows : []
      return list
        .slice(0, 64)
        .map(row => (row.on === false ? '-' : '') + String(row.emoji) + '=' + String(row.meaning))
        .join('\n')
    }

    /** 设置页要显示的那张表：候选按顺序在前，自定义的跟在后面。 */
    function reactionRows(raw) {
      const stored = parseReactionRows(raw)
      const rows = REACTION_PRESETS.map((preset) => {
        const hit = stored.find(entry => entry.emoji === preset.emoji)
        return hit === undefined
          ? { emoji: preset.emoji, meaning: preset.meaning, on: false }
          : { emoji: hit.emoji, meaning: hit.meaning, on: hit.on }
      })
      for (const entry of stored) {
        if (rows.some(row => row.emoji === entry.emoji)) continue
        rows.push({ emoji: entry.emoji, meaning: entry.meaning, on: entry.on })
      }
      return rows
    }

    /** 加一个自定义表情：同表情改含义，不重复占位，加完是开着的。 */
    function mergeReactionText(current, emoji, meaning) {
      const rows = reactionRows(current)
      const key = String(emoji === undefined || emoji === null ? '' : emoji).trim().slice(0, 8)
      const say = String(meaning === undefined || meaning === null ? '' : meaning).trim().slice(0, 60)
      if (key === '' || say === '') return reactionText(parseReactionRows(current))
      const at = rows.findIndex(row => row.emoji === key)
      const next = at < 0
        ? [...rows, { emoji: key, meaning: say, on: true }]
        : rows.map((row, index) => (index === at ? { emoji: key, meaning: say, on: true } : row))
      return reactionText(next)
    }

    /* ------------------------------------------------ 0.115 · 批注的 ref + locator（P1 落地，P2 直接用） */

    /** ref = { sid, fileKey }：批注挂在哪个会话的哪个文件上。坏输入 → null。 */
    function sanitizeRef(raw) {
      if (raw === null || raw === undefined || typeof raw !== 'object') return null
      const sid = typeof raw.sid === 'string' ? raw.sid : ''
      const fileKey = typeof raw.fileKey === 'string' ? raw.fileKey : ''
      if (sid === '' && fileKey === '') return null
      return { sid, fileKey }
    }

    /**
     * locator：批注在文件里的位置。
     * - md   → { kind:'md', blockIndex, startChar, endChar }
     * - cell → { kind:'cell', sheet, row, col }（row/col 从 0 起，row 0 是表头那一行）
     * - text → { kind:'text', blockIndex:0, startChar, endChar, line }（txt / 代码，line 从 1 起）
     * 认不出的 kind → null。
     */
    function sanitizeLocator(raw) {
      if (raw === null || raw === undefined || typeof raw !== 'object') return null
      const int = (value) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0)
      if (raw.kind === 'md') {
        const out = { kind: 'md', blockIndex: int(raw.blockIndex), startChar: int(raw.startChar), endChar: int(raw.endChar) }
        /* 0.136：md 表格格内批注带格坐标（row 含表头、从 0 起）；不带 cell 的是块级批注（含跨格）。 */
        const cell = raw.cell
        if (cell !== null && cell !== undefined && typeof cell === 'object'
          && Number.isInteger(cell.row) && cell.row >= 0 && Number.isInteger(cell.col) && cell.col >= 0) {
          out.cell = { row: cell.row, col: cell.col }
        }
        return out
      }
      if (raw.kind === 'cell') {
        return { kind: 'cell', sheet: typeof raw.sheet === 'string' ? raw.sheet : '', row: int(raw.row), col: int(raw.col) }
      }
      if (raw.kind === 'text') {
        return { kind: 'text', blockIndex: 0, startChar: int(raw.startChar), endChar: int(raw.endChar), line: Math.max(1, int(raw.line)) }
      }
      return null
    }

    /** 列序号 → 列名：0→A，25→Z，26→AA。 */
    function colLetters(col) {
      let n = (typeof col === 'number' && Number.isFinite(col) && col >= 0 ? Math.floor(col) : 0) + 1
      let out = ''
      while (n > 0) {
        const r = (n - 1) % 26
        out = String.fromCharCode(65 + r) + out
        n = Math.floor((n - 1) / 26)
      }
      return out
    }

    /** 单元格名：列名 + 行号（行号从 1 起，表头是第 1 行）。 */
    function cellLabel(row, col) {
      const r = typeof row === 'number' && Number.isFinite(row) && row >= 0 ? Math.floor(row) : 0
      return colLetters(col) + String(r + 1)
    }

    /** 单元格的值（不带单元格名）。 */
    function cellValue(rows, row, col) {
      const line = Array.isArray(rows) ? rows[row] : undefined
      return Array.isArray(line) && line[col] !== undefined && line[col] !== null ? String(line[col]) : ''
    }

    /** 单元格在正文里的文本：`B3: 12.5%`（锚点匹配、断言找原文都用它）。 */
    function cellQuote(rows, row, col) {
      return cellLabel(row, col) + ': ' + cellValue(rows, row, col)
    }

    /** 偏移 → 行号（从 1 起），纯文本批注发出去写成 `文件:行号`。 */
    function lineAtOffset(text, offset) {
      const body = typeof text === 'string' ? text : ''
      const at = Math.max(0, Math.min(typeof offset === 'number' && Number.isFinite(offset) ? Math.floor(offset) : 0, body.length))
      let line = 1
      for (let index = 0; index < at; index += 1) if (body.charCodeAt(index) === 10) line += 1
      return line
    }

    function migrateItem(raw) {
      if (raw === null || typeof raw !== 'object') return null
      const quote = typeof raw.quote === 'string' ? raw.quote : null
      const note = typeof raw.note === 'string' ? raw.note : null
      if (quote === null || note === null) return null
      const target = raw.target === 'file' ? 'file' : (raw.target === 'doc' ? 'doc' : 'chat')
      const statuses = ['queued', 'sent', 'answered', 'resolved']
      const status = statuses.includes(raw.status) ? raw.status : 'queued'
      const item = {
        id: typeof raw.id === 'string' && raw.id !== '' ? raw.id : makeId(),
        target,
        kind: raw.kind === 'question'
          ? 'question'
          : (raw.kind === 'edit' ? (target === 'chat' ? 'question' : 'edit') : 'auto'),
        status,
        anchorState: typeof raw.anchorState === 'string'
          ? raw.anchorState
          : (target === 'chat' ? 'n/a' : 'unset'),
        quote,
        note,
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      }
      if (target === 'doc') {
        item.path = typeof raw.path === 'string' ? raw.path : '对话文档'
        if (typeof raw.blockIndex === 'number') item.blockIndex = raw.blockIndex
        if (typeof raw.startChar === 'number') item.startChar = raw.startChar
        if (typeof raw.endChar === 'number') item.endChar = raw.endChar
      }
      if (target === 'file') {
        const path = normalizePath(raw.path)
        if (path !== null) item.path = path
        if (typeof raw.absPath === 'string') item.absPath = raw.absPath
        if (typeof raw.lineStart === 'number') item.lineStart = raw.lineStart
        if (typeof raw.lineEnd === 'number') item.lineEnd = raw.lineEnd
        if (typeof raw.prefix === 'string') item.prefix = raw.prefix
        if (typeof raw.suffix === 'string') item.suffix = raw.suffix
      }
      if (typeof raw.sentAs === 'string') item.sentAs = raw.sentAs
      if (typeof raw.sentAt === 'number') item.sentAt = raw.sentAt
      /* 分批号与批内序号必须留住：reconcile 靠它们分组、排序，丢了所有历史批注会并成一批。 */
      if (typeof raw.sentBatch === 'string') item.sentBatch = raw.sentBatch
      if (typeof raw.slot === 'number') item.slot = raw.slot
      if (typeof raw.suggested === 'string') item.suggested = raw.suggested
      if (typeof raw.docKey === 'string') item.docKey = raw.docKey
      /* 0.115：ref + locator 与 docKey 并存一个版本；旧条目没有就不补（按 docKey 解析，逻辑不动）。 */
      {
        const ref = sanitizeRef(raw.ref)
        if (ref !== null) item.ref = ref
        const locator = sanitizeLocator(raw.locator)
        if (locator !== null) item.locator = locator
      }
      if (typeof raw.reply === 'string') item.reply = raw.reply
      if (typeof raw.repliedAt === 'number') item.repliedAt = raw.repliedAt
      if (Array.isArray(raw.thread)) {
        item.thread = raw.thread
          .filter(entry => entry !== null && typeof entry === 'object'
            && typeof entry.text === 'string' && (entry.who === 'me' || entry.who === 'ai'))
          .map(entry => ({
            who: entry.who,
            text: entry.who === 'ai' ? cleanReply(entry.text) : entry.text,
            at: typeof entry.at === 'number' ? entry.at : 0,
          }))
          .filter(entry => entry.text !== '')
      }
      if (typeof item.reply === 'string') item.reply = cleanReply(item.reply)
      if (raw.downgraded === true) item.downgraded = true
      if (raw.dirty === true) item.dirty = true
      return item
    }

    function readState() {
      const base = emptyState()
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (raw === null) return base
        const parsed = JSON.parse(raw)
        if (parsed === null || typeof parsed !== 'object') return base
        if (typeof parsed.batchSeq === 'number' && Number.isFinite(parsed.batchSeq)) {
          base.batchSeq = Math.max(0, Math.floor(parsed.batchSeq))
        }
        if (typeof parsed.sentTail === 'string') base.sentTail = parsed.sentTail
        if (Array.isArray(parsed.sentTails)) {
          base.sentTails = parsed.sentTails
            .filter(entry => entry !== null && typeof entry === 'object'
              && typeof entry.tail === 'string' && entry.tail !== '')
            .slice(-4)
            .map(entry => ({
              tail: entry.tail,
              batch: typeof entry.batch === 'string' ? entry.batch : '',
              at: typeof entry.at === 'number' ? entry.at : 0,
            }))
        } else if (base.sentTail !== '') {
          /* 旧数据只有一根锚点：迁移成一条队列记录。 */
          base.sentTails = [{ tail: base.sentTail, batch: '', at: 0 }]
        }
        /* 0.113.1：**不再恢复 docPick**。它是「正在看历史版」的锁定键，一旦被持久化，
           重启后列表里最新那份排第一、正文却还是上次点开的那份（用户看到的就是「标题和文档对不上」）。
           0.87 修过一轮，这里把加载这一半也关掉；运行期点列表仍然照常生效。 */
        if (typeof parsed.docFont === 'number' && parsed.docFont >= 11 && parsed.docFont <= 24) {
          base.docFont = parsed.docFont
          /* 本地手动调过字号：设置页里的「默认字号」只当默认值，不再覆盖它。 */
          base.docFontLocal = true
        }
        /* 文档库（schema 3）：按会话分桶。
           - 已经是 3：直接读 docs，旧 docLibrary 原样带着（下个版本再删）。
           - 还是 2：从旧的全局 docLibrary 迁移一次（migrateDocLibrary，纯函数、幂等）。
           旧字段一个字节都不改，回滚到 0.111.x 时它仍然能读到原来的库。 */
        const legacyLib = parsed.docLibrary !== null && typeof parsed.docLibrary === 'object' ? parsed.docLibrary : null
        base.docLibraryLegacy = legacyLib
        if (Number(parsed.schema) >= 3 && parsed.docs !== null && typeof parsed.docs === 'object') {
          base.docs = sanitizeDocs(parsed.docs)
          base.docMigration = { from: 3, kept: 0, orphans: 0, skipped: true }
        } else if (legacyLib !== null) {
          const migrated = migrateDocLibrary(legacyLib)
          base.docs = migrated.docs
          base.docMigration = { from: Number(parsed.schema) || 2, kept: migrated.kept, orphans: migrated.orphans, skipped: false }
        }
        /* 0.112.1：一次性把**聊天键**条目降级为不可信。
           原因：0.111 及更早时期，切会话瞬间聊天区 DOM 可能还是上一个会话的，
           扫描会把 A 的文档以 B 的 sid 写进库并标成可信（trusted=true）。
           这种条目在分桶之后仍会显示在 B 里（2026-11-27 现场：99b5ca3a 显示 059068b6 的「技能三层机制」）。
           降级之后：只有当它自己的会话里聊天重新扫到同一份正文时，才会再被标回可信。
           只做一次（docDemote 标记），不影响正常使用。 */
        if (parsed.docDemote !== true) {
          const demoted = demoteChatTrust(base.docs)
          base.docs = demoted.docs
          base.docDemoted = demoted.demoted
        }
        base.docDemote = true
        if (parsed.dockDocTab === true) base.dockDocTab = true
      if (parsed.docWideBox !== null && typeof parsed.docWideBox === 'object') {
          const box = parsed.docWideBox
          if (typeof box.x === 'number' && typeof box.y === 'number'
            && typeof box.w === 'number' && typeof box.h === 'number') {
            base.docWideBox = { x: box.x, y: box.y, w: box.w, h: box.h }
          }
        }
        if (parsed.docFloatBox !== null && typeof parsed.docFloatBox === 'object') {
          const box = parsed.docFloatBox
          if (typeof box.x === 'number' && typeof box.y === 'number'
            && typeof box.w === 'number' && typeof box.h === 'number') {
            base.docFloatBox = { x: box.x, y: box.y, w: box.w, h: box.h }
          }
        }
        /* 线程卡：只记尺寸（用户说「对话过的窗口才改」—— 位置每次跟着点的句子走） */
        if (parsed.docThreadBox !== null && typeof parsed.docThreadBox === 'object') {
          const box = parsed.docThreadBox
          if (typeof box.w === 'number' && typeof box.h === 'number' && box.w >= 200 && box.h >= 120) {
            base.docThreadBox = { w: box.w, h: box.h }
          }
        }
        if (typeof parsed.docDrawerW === 'number' && parsed.docDrawerW >= 240 && parsed.docDrawerW <= 900) {
          base.docDrawerW = parsed.docDrawerW
        }
        if (typeof parsed.docSeen === 'string') base.docSeen = parsed.docSeen
        if (parsed.onlyLost === true || parsed.onlyLost === false) {
          base.onlyLost = parsed.onlyLost
        }
        if (parsed.onlyDoc === true || parsed.onlyDoc === false) base.onlyDoc = parsed.onlyDoc
        if (parsed.onlyQueued === true || parsed.onlyQueued === false) {
          base.onlyQueued = parsed.onlyQueued
        }
        if (parsed.hideDocBlocks === true || parsed.hideDocBlocks === false) {
          base.hideDocBlocks = parsed.hideDocBlocks
        }
        if (parsed.autoDoc === true || parsed.autoDoc === false) {
          base.autoDoc = parsed.autoDoc
          /* 文档下拉菜单里点过：没有设置页的显式覆盖时，以这条本地选择为准。 */
          base.autoDocLocal = true
        }
        /* 0.131 · ⑥：编辑器预览行内代码灰底（本地开关）。只认显式的 false，其余（没存过 / 坏值）一律默认开。
           待宿主：将来 Config 补同名字段后，Config 优先；Config 显式关掉时本地值不能把它盖回去。 */
        if (parsed.idecGray === false) base.idecGray = false
        /* 0.132：本地动过的标记。0.131 存下的 false 也算「本地动过」（那时只有本地开关）。 */
        if (parsed.idecGrayLocal === true || parsed.idecGray === false) base.idecGrayLocal = true
        if (parsed.ui !== null && typeof parsed.ui === 'object') {          const ui = parsed.ui
          if (typeof ui.x === 'number' && typeof ui.y === 'number'
            && typeof ui.w === 'number' && typeof ui.h === 'number') {
            base.ui = { x: ui.x, y: ui.y, w: ui.w, h: ui.h }
          }
        }
        /* 启动时不恢复「当前文档」（2026-11-27 起）：以前把上次的 doc 原样塞回来、不核对它属于哪个会话，
           别的会话的文档会在重启后继续显示。面板自己按「磁盘 → 对话块 → 文档库」重新取。0.138 把那段早就不执行的恢复代码删了。 */
        const sessions = parsed.sessions
        if (sessions === null || typeof sessions !== 'object') return base
        const next = {}
        let maxBatch = 0
        for (const [sessionId, list] of Object.entries(sessions)) {
          if (!Array.isArray(list)) continue
          const kept = []
          for (const entry of list) {
            const item = migrateItem(entry)
            if (item === null) continue
            kept.push(item)
            const matched = /^B(\d+)-/u.exec(typeof item.sentAs === 'string' ? item.sentAs : '')
            if (matched !== null) maxBatch = Math.max(maxBatch, Number(matched[1]))
          }
          next[sessionId] = kept
        }
        base.sessions = next
        base.batchSeq = Math.max(base.batchSeq, maxBatch)
      } catch (error) {
        /* JSON 坏了就整库归零（所有批注和文档一次性消失）。至少先把原始串留一份，
           用户还能让我捞回来；顺便给一次可见提示。 */
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY)
          if (typeof raw === 'string' && raw !== '') {
            window.localStorage.setItem(STORAGE_KEY + '.broken.' + String(Date.now()), raw)
          }
        } catch (inner) { /* 备份也失败就没办法了 */ }
        console.warn('[annotate] 本地存储读不出来，已备份原始串并按空处理', error)
      }
      return base
    }

    /* 0.113 · 落盘减重（设计书 7.5）：旧 docLibrary（≈56 KB）只序列化一次，之后每次 persist 直接拼接缓存串。
       不能干脆不写：0.111.x 只从 'dsh-annotate/v1' 的 docLibrary 字段读库，省掉它回滚就读不到了。 */
    const legacyCache = { src: undefined, json: '' }
    function legacyJsonOf(legacy) {
      if (legacy === null || legacy === undefined) return ''
      if (legacyCache.src !== legacy) {
        legacyCache.src = legacy
        legacyCache.json = JSON.stringify(legacy)
      }
      return legacyCache.json
    }
    /** 把旧库缓存串拼进主 JSON（纯函数）：结果与 JSON.stringify({...body, docLibrary}) 等价。 */
    function spliceLegacy(bodyJson, legacyJson) {
      if (typeof legacyJson !== 'string' || legacyJson === '') return bodyJson
      if (bodyJson === '{}') return '{"docLibrary":' + legacyJson + '}'
      return bodyJson.slice(0, -1) + ',"docLibrary":' + legacyJson + '}'
    }

    /** 文档库落盘的字节预算（按字符数算）。localStorage 一个源大约 500 万字符，给批注和别的留一半。 */
    const DOCS_BUDGET_CHARS = 2500000

    /**
     * 0.138 · B6：文档库超过预算时，从最久没动的条目开始丢，直到放得下（纯函数，只影响落盘的那份，内存里的不动）。
     * keepSid 那个会话的条目最后才动。以前只按条数裁（每会话 40 条 × 24 个会话），一条多大不管，
     * 放不下时整份都写不进去——连批注也跟着不落盘，而且只在控制台说一声。
     */
    function trimDocsToBudget(docs, budget, keepSid) {
      const all = docs === null || docs === undefined ? {} : docs
      const rows = []
      let total = 0
      for (const [sid, bucket] of Object.entries(all)) {
        for (const [key, entry] of Object.entries(bucket === null || bucket === undefined ? {} : bucket)) {
          const size = entry !== null && entry !== undefined && typeof entry.text === 'string' ? entry.text.length : 0
          total += size
          rows.push({ sid, key, size, at: Number(entry !== null && entry !== undefined ? entry.at : 0) || 0 })
        }
      }
      if (total <= budget) return { docs: all, dropped: 0 }
      rows.sort((a, b) => ((a.sid === keepSid ? 1 : 0) - (b.sid === keepSid ? 1 : 0)) || (a.at - b.at))
      const drop = new Set()
      for (const row of rows) {
        if (total <= budget) break
        drop.add(row.sid + '\u0000' + row.key)
        total -= row.size
      }
      const out = {}
      for (const [sid, bucket] of Object.entries(all)) {
        const kept = {}
        for (const [key, entry] of Object.entries(bucket === null || bucket === undefined ? {} : bucket)) {
          if (drop.has(sid + '\u0000' + key) !== true) kept[key] = entry
        }
        if (Object.keys(kept).length > 0) out[sid] = kept
      }
      return { docs: out, dropped: drop.size }
    }

    /** 本地存储写不进去时在面板上说一次（每次页面加载只说一次）。 */
    let persistWarned = false

    function persist() {
      perf.cur.persist += 1
      try {
        window.localStorage.setItem(STORAGE_KEY, spliceLegacy(JSON.stringify({
          schema: SCHEMA,
          batchSeq: state.batchSeq,
          sessions: state.sessions,
          ui: state.ui,
          docFont: state.docFont,
          /* schema 3：按会话分桶的文档库。 */
          docs: trimDocsToBudget(state.docs, DOCS_BUDGET_CHARS, typeof state.docSid === 'string' ? state.docSid : '').docs,
          docDemote: state.docDemote === true,
          docDemoted: typeof state.docDemoted === 'number' ? state.docDemoted : 0,
          /* 旧的全局库 docLibrary：不在这里序列化，见 spliceLegacy（0.113）。 */
          docWideBox: state.docWideBox,
          docFloatBox: state.docFloatBox,
          docThreadBox: state.docThreadBox,
          docDrawerW: state.docDrawerW,
          autoDoc: state.autoDoc,
          /* 0.131 · ⑥：编辑器预览行内代码灰底的本地开关（默认开）。 */
          idecGray: state.idecGray !== false,
          /* 0.132：本地是否动过（Config 没设过时，本地动过才算数）。 */
          idecGrayLocal: state.idecGrayLocal === true,
          dockDocTab: state.dockDocTab === true,
          hideDocBlocks: state.hideDocBlocks !== false,
          docSeen: typeof state.docSeen === 'string' ? state.docSeen : '',
          onlyQueued: state.onlyQueued === true,
          onlyLost: state.onlyLost === true,
          onlyDoc: state.onlyDoc === true,
          sentTails: state.sentTails,
          sentTail: state.sentTail,
        }), legacyJsonOf(state.docLibraryLegacy)))
      } catch (error) {
        console.warn('[annotate] 本地存储写不进去', error)
        /* 0.138 · B6：以前只在控制台说。写不进去意味着之后的批注重启就没了，得让人知道。 */
        if (persistWarned !== true) {
          persistWarned = true
          try {
            window.setTimeout(() => {
              try { logLine('本地存储写不进去：' + String(error !== null && error !== undefined && error.name !== undefined ? error.name : error)) } catch (inner) { /* 忽略 */ }
              commit({ reanchorHint: '浏览器本地存储写不进去了（多半是满了）：这之后新加的批注，重启后可能不在。可以在文档下拉里点「只清显示」腾地方' })
            }, 0)
          } catch (inner) { /* 忽略 */ }
        }
      }
    }

    /* 流式期间 doc / docLibrary 每 300ms 各提交一次，而 persist() 是「全量 JSON + 同步 localStorage」：
       每拍写一次等于每 300ms 在主线程上切一刀。改成最多 800ms 落一次盘；
       关面板、切会话这种关键时刻仍然直接 persist()。 */
    let persistTimer
    function schedulePersist() {
      if (persistTimer !== undefined) return
      persistTimer = window.setTimeout(() => {
        persistTimer = undefined
        persist()
      }, 800)
    }
    function flushPersist() {
      if (persistTimer === undefined) return
      window.clearTimeout(persistTimer)
      persistTimer = undefined
      persist()
    }

    /* 常量与函数都就位之后再读盘，避免 TDZ：readState 会用到 SCHEMA 与迁移函数。 */
    state = readState()

    function notify() {
      for (const listener of [...subscribers]) {
        try {
          listener()
        } catch (error) {
          console.warn('[annotate] 订阅者出错', error)
        }
      }
    }

    function commit(patch, shouldPersist) {
      perf.cur.commit += 1
      state = { ...state, ...patch }
      if (shouldPersist === true) persist()
      notify()
    }

    /* 文档指纹：判断「这次 putDoc 和现在这份到底是不是同一份」。
       光比长度不够 —— 改一个字的编辑（段数不变）会被当成没变化丢掉，所以要比内容哈希。 */
    function docFingerprint(doc) {
      if (doc === null || doc === undefined) return ''
      const blocks = Array.isArray(doc.blocks) ? doc.blocks : []
      let hash = 2166136261
      const mix = (text) => {
        for (let index = 0; index < text.length; index += 1) {
          hash ^= text.charCodeAt(index)
          hash = Math.imul(hash, 16777619) >>> 0
        }
      }
      for (const block of blocks) {
        mix(String(block === null || block === undefined ? '' : block.kind))
        mix('\u0000')
        mix(String(block === null || block === undefined ? '' : block.text))
        mix('\u0001')
        /* 0.139：列表项的完成态 / 层级 / 编号也算进指纹。以前只看 kind + text：`- [ ]` 变 `- [x]`（字没变）被当成「没变化」，
           putDoc 直接返回、面板不换——点方框勾上了画面不动，AI 用工具把一项改成完成面板也不跟。没有这三个字段的块，指纹和以前一样。 */
        if (block !== null && block !== undefined) {
          if (block.task !== undefined && block.task !== null) mix('t:' + String(block.task) + '\u0002')
          if (typeof block.depth === 'number') mix('d:' + String(block.depth) + '\u0002')
          if (typeof block.num === 'number') mix('n:' + String(block.num) + '\u0002')
        }
      }
      const appends = Array.isArray(doc.appends) ? doc.appends : []
      for (const part of appends) mix(String(part === null || part === undefined ? '' : part.src))
      /* 0.115：非 md 文件没有 blocks，指纹改看类型 + 正文 / 表格尺寸（md 文档不走这里，指纹不变）。 */
      if (isFileDoc(doc)) {
        mix(String(doc.fileKind) + (doc.unsupported === true ? '!' : '') + (doc.needsLoad === true ? '?' : ''))
        mix(typeof doc.fileText === 'string' ? doc.fileText : '')
        const rows = doc.model !== null && doc.model !== undefined && Array.isArray(doc.model.rows) ? doc.model.rows : []
        mix(String(rows.length) + 'x' + String(rows.length === 0 ? 0 : rows[0].length) + '@' + String(doc.fileMtime || 0))
        /* 0.116：工作簿看每张表的名字与尺寸。 */
        const sheets = doc.model !== null && doc.model !== undefined && Array.isArray(doc.model.sheets) ? doc.model.sheets : []
        for (const sheet of sheets) {
          const sr = Array.isArray(sheet.rows) ? sheet.rows : []
          mix('|' + String(sheet.name) + ':' + String(sr.length) + 'x' + String(sr.length === 0 ? 0 : sr[0].length))
        }
      }
      return [
        String(doc.sid === undefined || doc.sid === null ? '' : doc.sid),
        String(doc.key === undefined || doc.key === null ? '' : doc.key),
        String(doc.baseCount),
        doc.local === true ? '1' : '0',
        String(blocks.length),
        String(appends.length),
        hash.toString(16),
      ].join('|')
    }

    function sameDocShape(a, b) {
      if (a === b) return true
      if (a === null || a === undefined || b === null || b === undefined) return false
      return docFingerprint(a) === docFingerprint(b)
    }

    /* 切换文档时留一条记录：「两份文档来回跳」只能靠它定位。写进 ~/.dsh/annotate-client-debug.log */
    function logDocSwitch(why, next) {
      const from = state.doc
      if (from === null || from === undefined || next === null || next === undefined) return
      const fromKey = String(from.key === undefined ? '' : from.key)
      const toKey = String(next.key === undefined ? '' : next.key)
      if (fromKey === toKey) return
      const line = '文档切换 [' + why + '] ' + fromKey + '(' + String(from.title === undefined ? '' : from.title) + ') → ' + toKey + '(' + String(next.title === undefined ? '' : next.title) + ')'
      try { console.warn('[annotate] ' + line) } catch (error) { /* 忽略 */ }
      try {
        fetch('/annotate-log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ at: new Date().toISOString(), text: line }),
        }).catch(() => {})
      } catch (error) { /* 忽略 */ }
    }

    /* ============ 0.140：「等你检查」——长任务交接账本里，要用户看的那一节 ============ */

    /** 一个标题是不是「等你检查」那一节：标题文字就是这四个字，后面可以跟空格、括号、冒号之类（「等你检查（3）」「等你检查：」也认）。只认这一个写法，不可配置。 */
    const REVIEW_HEADING = /^等你检查(?:$|[\s:：(（\[【·\-—、，,])/u

    /**
     * 纯函数：数「等你检查」这一节里的任务项。
     * - 这一节 = 从这个标题开始，到下一个**同级或更高级**的标题为止（里面的小标题、缩进的子项都算在内）；
     * - 文档里有不止一个这样的标题就加在一起；
     * - at = 第一个这样的标题是第几块（点徽标跳过去用），没有这一节就是 -1。
     * @returns {{ has: boolean, open: number, done: number, at: number }}
     */
    function reviewPending(blocks) {
      const out = { has: false, open: 0, done: 0, at: -1 }
      let level = 0
      const list = Array.isArray(blocks) ? blocks : []
      for (let i = 0; i < list.length; i += 1) {
        const block = list[i]
        if (block === null || block === undefined) continue
        const heading = /^h([1-6])$/u.exec(String(block.kind))
        if (heading !== null) {
          const depth = Number(heading[1])
          if (REVIEW_HEADING.test(String(block.text === undefined ? '' : block.text).trim())) {
            level = depth
            out.has = true
            if (out.at < 0) out.at = i
          } else if (level > 0 && depth <= level) {
            level = 0
          }
          continue
        }
        if (level > 0 && block.kind === 'li') {
          if (block.task === 'open') out.open += 1
          else if (block.task === 'done') out.done += 1
        }
      }
      return out
    }

    /** 徽标上的字和悬停说明（纯函数）；没有这一节就是 null。 */
    function reviewBadge(pending) {
      if (pending === null || pending === undefined || pending.has !== true) return null
      return {
        text: '等你检查 ' + String(pending.open),
        title: pending.open === 0
          ? '「等你检查」这一节的 ' + String(pending.done) + ' 项都勾过了 · 点一下跳到这一节'
          : '「等你检查」这一节还有 ' + String(pending.open) + ' 项没勾（已勾 ' + String(pending.done) + ' 项）· 点一下跳到这一节',
      }
    }

    /** 哪些「换文档」的原因算「内容是从外面来的」（AI 用工具改了文件、聊天里重发了一版）。用户自己勾、自己编辑不算。 */
    const REVIEW_OUTSIDE_WHY = ['file-refresh', 'repair', 'library-sync', 'chat-adopt']

    /**
     * 纯函数：这次要不要提醒「等你检查多了几项」。
     * before = 这份文档上一次记下的未勾数（这次启动后头一回见到它就是 undefined）；pending = 现在的；why = 这次换文档的原因。
     * 只在「同一份文档、见过、未勾数变大、内容是从外面来的」时提醒；返回多了几项（不提醒就是 0）。
     */
    function reviewGrowth(before, pending, why) {
      if (typeof before !== 'number' || pending === null || pending === undefined || pending.has !== true) return 0
      if (REVIEW_OUTSIDE_WHY.indexOf(String(why)) < 0) return 0
      return pending.open > before ? pending.open - before : 0
    }

    /** 提醒的那句话（纯函数）。 */
    function reviewNoticeText(title, grown, open) {
      const name = typeof title === 'string' && title.replace(/\.md$/iu, '') !== '' ? '《' + title.replace(/\.md$/iu, '') + '》' : '这份文档'
      return name + '的「等你检查」多了 ' + String(grown) + ' 项，现在有 ' + String(open) + ' 项没勾'
    }

    /**
     * 每次换文档之后跑一下：记下这份文档「等你检查」的未勾数；从外面来的改动让它变大了，就在文档面板上提醒一次（docNotice）。
     * 不滚动、不展开、不发系统通知。用户勾了一项之后，还挂着的那条提醒顺手撤掉。
     * @returns {number} 这次提醒多了几项（没提醒就是 0），断言用
     */
    function reviewWatch(next, why, commitFn) {
      const say = typeof commitFn === 'function' ? commitFn : commit
      if (next === null || next === undefined || typeof next.sid !== 'string' || next.sid === '' || isFileDoc(next)) return 0
      if (runtime.reviewSeen === undefined) runtime.reviewSeen = {}
      const slot = next.sid + '|' + String(next.key === undefined ? '' : next.key)
      const pending = reviewPending(next.blocks)
      const before = runtime.reviewSeen[slot]
      if (pending.has) runtime.reviewSeen[slot] = pending.open
      else delete runtime.reviewSeen[slot]
      const grown = reviewGrowth(before, pending, why)
      if (grown > 0) {
        runtime.reviewNotice = reviewNoticeText(next.title, grown, pending.open)
        try { logLine('等你检查 提醒 [' + sessionTail(next.sid) + '] ' + String(next.key || '-') + ' ' + String(before) + ' → ' + String(pending.open) + ' why=' + String(why)) } catch (error) { /* 忽略 */ }
        say({ docNotice: runtime.reviewNotice })
        return grown
      }
      if (why === 'task-toggle' && typeof runtime.reviewNotice === 'string' && runtime.reviewNotice !== '' && state.docNotice === runtime.reviewNotice) {
        runtime.reviewNotice = ''
        say({ docNotice: '' })
      }
      return 0
    }

    /** 0.139.1 · 诊断用：这份文档里任务项的数目，写进「换文档」日志（没有任务项就是空串）。面板上画的和磁盘对不对得上，拿它对账。 */
    function taskCountsText(blocks) {
      let open = 0
      let done = 0
      for (const block of (Array.isArray(blocks) ? blocks : [])) {
        if (block === null || block === undefined || block.kind !== 'li') continue
        if (block.task === 'open') open += 1
        else if (block.task === 'done') done += 1
      }
      return open + done === 0 ? '' : ' 任务=未完成' + String(open) + '/完成' + String(done)
    }

    /** 0.139.1 · 诊断用：文件刷新这一次为什么重取 / 为什么跳过（纯函数，和 shouldReloadFile 的判断一一对应）。 */
    function fileRefreshWhy(file, current, docEditing) {
      if (shouldReloadFile(file, current, docEditing) === true) return '重取'
      if (file === null || file === undefined || file.ok !== true || typeof file.text !== 'string' || file.text === '') return '跳过：没读到正文'
      if (docEditing === true) return '跳过：正在编辑'
      if (current !== null && current !== undefined && current.local === true) return '跳过：面板里这份本地改过'
      return '跳过：内容和面板一样'
    }

    function putDoc(next, extra) {
      /* 0.112：没有会话 id 的文档一律不收。sid 只能由来源（聊天扫描 / 磁盘目录 / 库桶）给出，
         这里不补、不猜 —— 以前「没 sid 就认领给当前会话」正是串会话的入口之一。 */
      if (next !== null && next !== undefined && (typeof next.sid !== 'string' || next.sid === '')) {
        try { console.warn('[annotate] putDoc 拒收：文档没有 sid', String(next.key === undefined ? '' : next.key)) } catch (error) { /* 忽略 */ }
        return
      }
      if (sameDocShape(state.doc, next)) {
        /* 内容没变也要给写穿一个机会：重启后文档是从 localStorage 恢复的，
           这里若直接 return，磁盘上永远不会有文件。 */
        scheduleDocFile(next)
        runtime.docWhy = ''
        return
      }
      /* extra 用来把「换文档」和「退出历史版」放进同一次 commit：
         分两次写会出现「先换文档再清 pick」的中间态，面板闪一下。 */
      const why = runtime.docWhy === undefined || runtime.docWhy === '' ? 'unknown' : runtime.docWhy
      runtime.docWhy = ''
      /* 0.113.3 诊断：谁把当前文档换成了什么。只记键与标题，不记正文。 */
      try {
        const prevKey = state.doc !== null && state.doc !== undefined && typeof state.doc.key === 'string' ? state.doc.key : '-'
        logLine('换文档 why=' + why + ' 新=' + String(next.key || '-') + ' (' + String(next.title || '-') + ') 旧=' + prevKey + taskCountsText(next.blocks))
      } catch (error) { /* 忽略 */ }
      logDocSwitch(why, next)
      {
        /* 文档变长（流式续写 / 采纳）：标脏，下一拍就再扫一次，跟上生成（7.3）。 */
        const before = state.doc !== null && state.doc !== undefined && Array.isArray(state.doc.blocks) ? state.doc.blocks.length : 0
        const after = next !== null && next !== undefined && Array.isArray(next.blocks) ? next.blocks.length : 0
        if (after > before) markScanDirty('grow')
      }
      commit(extra === undefined ? { doc: next } : { ...extra, doc: next })
      /* 0.121.2：每个会话各自的当前文档。两个会话的文档面板同时开着时，
         全局 state.doc 会被互相覆盖（互相判「不是我的」→ 各自清空 → 每秒换几次），
         这里按 sid 各存一份，面板优先读自己那份。 */
      if (next !== null && next !== undefined && typeof next.sid === 'string' && next.sid !== '') {
        runtime.docBySid[next.sid] = next
      }
      schedulePersist()
      scheduleDocFile(next)
      /* 0.140：「等你检查」多了几项的提醒（只看从外面来的改动）。 */
      try { reviewWatch(next, why) } catch (error) { /* 提醒出错不能挡住换文档 */ }
    }

    /* ---------------- 文档落文件（方案 B′ 第①步） ---------------- */

    /**
     * 用 better-sidebar 打开一个文件。
     *
     * 公开接口是服务的 `openTab({ type:'editor', path, title, id })`；
     * `openFile` 只在 Markdown 表面对象上存在，不是服务方法（曾用它，点了没反应）。
     */
    function openInSidebar(fullPath, line) {
      if (typeof fullPath !== 'string' || fullPath === '') return false
      const service = runtime.ctx === null || runtime.ctx === undefined ? null : runtime.ctx.get('betterSidebar')
      if (service === null || service === undefined) return false
      try {
        if (typeof service.openTab === 'function') {
          const at = Math.max(fullPath.lastIndexOf('/'), fullPath.lastIndexOf('\\'))
          const title = at === -1 ? fullPath : fullPath.slice(at + 1)
          service.openTab({
            type: 'editor',
            title,
            path: fullPath,
            id: 'editor:' + fullPath,
            ...(typeof line === 'number' ? { line } : {}),
          })
          return true
        }
        if (typeof service.openFile === 'function') {
          service.openFile(fullPath, typeof line === 'number' ? { line } : undefined)
          return true
        }
      } catch (error) {
        console.warn('[annotate] 打开侧栏文件失败', error)
      }
      return false
    }

    /** 短 id：会话 id 一律 session-xxx，取尾巴 8 位做前缀。 */
    function sessionTail(sessionId) {
      const raw = typeof sessionId === 'string' ? sessionId : ''
      return raw.replace(/^session-/u, '').slice(0, 8) || 'nosid'
    }

    /* ================= 文档归属（0.112.0）=================
       文档库按会话分桶：state.docs[sid][key] = { title, text, at, sid, trusted }。
       规则只有三条，全部在这里：
         1. 读：一律经 libOf(sid)。结构上拿不到别的会话的条目，不再需要「这份是不是我的」判据。
         2. 写：一律经 libCommit(sid, …)。sid 是写入方显式传进来的会话，不从条目里猜、也不改写。
         3. 文件键 file:<尾巴>/<名> 只能放进尾巴等于 sessionTail(sid) 的那个桶。 */

    /** 一条库条目整理成标准形状；坏条目返回 null。纯函数。 */
    function sanitizeLibEntry(key, value, ownerSid) {
      if (value === null || value === undefined || typeof value !== 'object') return null
      if (typeof value.text !== 'string') return null
      return {
        title: typeof value.title === 'string' && value.title !== '' ? value.title : '未命名文档',
        text: value.text,
        at: typeof value.at === 'number' ? value.at : 0,
        sid: ownerSid,
        /* 文件键天然可信（目录就是归属）；聊天键要本会话聊天里真的扫到过才可信。 */
        trusted: String(key).indexOf('file:') === 0 ? true : value.trusted === true,
      }
    }

    /** 文件键属于哪个会话尾巴；不是文件键返回 ''。纯函数。 */
    function fileKeyTail(key) {
      const k = String(key === undefined || key === null ? '' : key)
      if (k.indexOf('file:') !== 0) return ''
      const at = k.indexOf('/', 5)
      return at > 5 ? k.slice(5, at) : ''
    }

    /** 这条键能不能放进 sid 的桶：文件键看目录尾巴，聊天键只要 sid 有效。纯函数。 */
    function keyFitsSession(key, sid) {
      if (typeof sid !== 'string' || sid === '') return false
      const tail = fileKeyTail(key)
      if (String(key).indexOf('file:') === 0) return tail !== '' && tail === sessionTail(sid)
      return String(key) !== ''
    }

    /**
     * schema 2 → 3：把旧的全局 docLibrary 拆进各会话的桶。纯函数、幂等（同样的输入永远同样的输出）。
     * - 条目没有 sid：进不了任何桶（孤儿）。它们仍留在旧字段里，回滚能找回。
     * - 文件键的目录尾巴和 sid 对不上：说明 sid 被写串过 → 孤儿。
     * - 聊天键：放进它记录的 sid 桶，可信标记原样保留（0.111 起旧聊天键默认不可信，不会显示）。
     */
    function migrateDocLibrary(legacy) {
      const docs = {}
      let kept = 0
      let orphans = 0
      if (legacy === null || legacy === undefined || typeof legacy !== 'object') return { docs, kept, orphans }
      for (const [key, value] of Object.entries(legacy)) {
        const sid = value !== null && value !== undefined && typeof value === 'object' && typeof value.sid === 'string' ? value.sid : ''
        const entry = sid === '' ? null : sanitizeLibEntry(key, value, sid)
        if (entry === null || keyFitsSession(key, sid) !== true) { orphans += 1; continue }
        if (docs[sid] === undefined) docs[sid] = {}
        docs[sid][key] = entry
        kept += 1
      }
      return { docs, kept, orphans }
    }

    /** schema 3 的 docs 读回来时再过一遍：桶名必须是会话 id，键必须属于这个桶。纯函数。 */
    function sanitizeDocs(raw) {
      const docs = {}
      if (raw === null || raw === undefined || typeof raw !== 'object') return docs
      for (const [sid, bucket] of Object.entries(raw)) {
        if (typeof sid !== 'string' || sid === '' || bucket === null || typeof bucket !== 'object') continue
        const clean = {}
        for (const [key, value] of Object.entries(bucket)) {
          if (keyFitsSession(key, sid) !== true) continue
          const entry = sanitizeLibEntry(key, value, sid)
          if (entry !== null) clean[key] = entry
        }
        if (Object.keys(clean).length > 0) docs[sid] = clean
      }
      return docs
    }

    /**
     * 一次性把所有「聊天键」条目的可信标记降级（纯函数、幂等）。
     * 文件键不动：目录就是归属证据。
     * 返回 { docs, demoted }。 */
    function demoteChatTrust(docs) {
      const out = {}
      let demoted = 0
      if (docs === null || docs === undefined || typeof docs !== 'object') return { docs: out, demoted }
      for (const [sid, bucket] of Object.entries(docs)) {
        if (bucket === null || typeof bucket !== 'object') continue
        const clean = {}
        for (const [key, entry] of Object.entries(bucket)) {
          if (String(key).indexOf('file:') === 0) { clean[key] = entry; continue }
          if (entry !== null && entry !== undefined && entry.trusted === true) {
            clean[key] = { ...entry, trusted: false }
            demoted += 1
          } else {
            clean[key] = entry
          }
        }
        out[sid] = clean
      }
      return { docs: out, demoted }
    }

    /** 桶太大就按 at 留最近 limit 条；keepKey 那条必留。纯函数。 */
    function trimBucket(bucket, limit, keepKey) {
      const entries = Object.entries(bucket).filter(([, v]) => v !== null && v !== undefined)
      if (entries.length <= limit) return bucket
      entries.sort((a, b) => Number(b[1].at || 0) - Number(a[1].at || 0))
      const out = {}
      entries.slice(0, limit).forEach(([k, v]) => { out[k] = v })
      if (typeof keepKey === 'string' && keepKey !== '' && out[keepKey] === undefined && bucket[keepKey] !== undefined) {
        out[keepKey] = bucket[keepKey]
      }
      return out
    }

    /** 会话太多就丢掉最久没动的桶；keepSid 必留。纯函数。 */
    function trimDocs(docs, maxSessions, keepSid) {
      const sids = Object.keys(docs)
      if (sids.length <= maxSessions) return docs
      const newest = (bucket) => Object.values(bucket).reduce((m, v) => Math.max(m, Number(v && v.at) || 0), 0)
      sids.sort((a, b) => newest(docs[b]) - newest(docs[a]))
      const out = {}
      sids.slice(0, maxSessions).forEach(sid => { out[sid] = docs[sid] })
      if (typeof keepSid === 'string' && keepSid !== '' && out[keepSid] === undefined && docs[keepSid] !== undefined) {
        out[keepSid] = docs[keepSid]
      }
      return out
    }

    /** 唯一的读口：某个会话的文档库（只读，别改返回值）。 */
    function libOf(sid) {
      if (typeof sid !== 'string' || sid === '') return {}
      const all = state === null || state === undefined || state.docs === null || state.docs === undefined ? {} : state.docs
      const bucket = all[sid]
      return bucket === null || bucket === undefined ? {} : bucket
    }

    /** 某会话库里的一条（看历史版 / 批注取标题都用它）。 */
    function libEntryOf(sid, key) {
      if (typeof key !== 'string' || key === '') return undefined
      return libOf(sid)[key]
    }

    /**
     * 唯一的写口：整桶替换 sid 的文档库。
     * 放不进这个桶的键（别的会话目录的文件键）直接丢弃并记一笔 —— 结构上就写不串。
     * extra：要和库一起原子提交的其它字段（如 doc / docPick）。
     */
    function libCommit(sid, bucket, extra, persistNow) {
      if (typeof sid !== 'string' || sid === '') return
      const clean = {}
      let refused = 0
      for (const [key, value] of Object.entries(bucket === null || bucket === undefined ? {} : bucket)) {
        if (value === null || value === undefined) continue
        if (keyFitsSession(key, sid) !== true) { refused += 1; continue }
        clean[key] = { ...value, sid }
      }
      if (refused > 0) {
        try { console.warn('[annotate] 文档库拒收 ' + String(refused) + ' 条不属于本会话的键 [' + sessionTail(sid) + ']') } catch (error) { /* 忽略 */ }
      }
      const keepKey = state.doc !== null && state.doc !== undefined && state.doc.sid === sid ? state.doc.key : ''
      const all = { ...(state.docs === null || state.docs === undefined ? {} : state.docs) }
      const trimmed = trimBucket(clean, DOCS_PER_SESSION, keepKey)
      if (Object.keys(trimmed).length === 0) delete all[sid]
      else all[sid] = trimmed
      commit({ ...(extra === undefined ? {} : extra), docs: trimDocs(all, DOCS_SESSIONS_MAX, sid) }, persistNow === true)
      if (persistNow !== true) schedulePersist()
    }

    /** 当前文档是否属于 sid：sid 必须一致；文件键还要求目录尾巴一致。纯函数。 */
    function docBelongsTo(doc, sid) {
      if (doc === null || doc === undefined || typeof sid !== 'string' || sid === '') return false
      if (typeof doc.sid !== 'string' || doc.sid !== sid) return false
      const key = typeof doc.key === 'string' ? doc.key : ''
      if (key.indexOf('file:') === 0) return fileKeyTail(key) === sessionTail(sid)
      return true
    }

    /** 诊断用：sid 只留前后各 4 位。 */
    function sidBrief(sid) {
      const raw = typeof sid === 'string' ? sid.replace(/^session-/u, '') : ''
      if (raw === '') return '-'
      return raw.length <= 8 ? raw : raw.slice(0, 4) + '…' + raw.slice(-4)
    }

    /** 诊断用：键只留前缀（不带正文）。 */
    function keyBrief(key) {
      const k = typeof key === 'string' ? key : ''
      if (k === '') return '-'
      return k.length <= 28 ? k : k.slice(0, 28) + '…'
    }

    /** 诊断两行：本会话桶 + 全局。纯函数，方便测。 */
    function docDiagLines(docs, legacy, migration, sid, doc) {
      const tail = sessionTail(sid)
      const bucket = docs !== null && docs !== undefined && docs[sid] !== undefined ? docs[sid] : {}
      let chat = 0
      let file = 0
      let trusted = 0
      for (const [key, entry] of Object.entries(bucket)) {
        if (String(key).indexOf('file:') === 0) file += 1
        else chat += 1
        if (entry !== null && entry !== undefined && entry.trusted !== false) trusted += 1
      }
      const total = chat + file
      const active = doc === null || doc === undefined
        ? 'active=(-, -)'
        : 'active=(' + keyBrief(doc.key) + ', ' + sidBrief(doc.sid) + (docBelongsTo(doc, sid) ? '' : ' ≠本会话') + ')'
      const line1 = '文档诊断 [' + tail + '] lib=聊天键' + String(chat) + '/文件键' + String(file)
        + ' trusted=' + String(trusted) + '/' + String(total) + ' ' + active
      const buckets = docs === null || docs === undefined ? {} : docs
      const all = Object.values(buckets).reduce((n, b) => n + Object.keys(b || {}).length, 0)
      const legacyCount = legacy === null || legacy === undefined ? 0 : Object.keys(legacy).length
      const mig = migration === null || migration === undefined
        ? '迁移=无'
        : (migration.skipped === true ? '迁移=已是3' : '迁移=' + String(migration.from) + '→3 保留' + String(migration.kept) + ' 孤儿' + String(migration.orphans))
      const line2 = '文档诊断 [' + tail + '] 全局 schema=' + String(SCHEMA) + ' 会话桶=' + String(Object.keys(buckets).length)
        + ' 条目=' + String(all) + ' 旧库=' + String(legacyCount) + ' ' + mig
      return [line1, line2]
    }

    const docDiagSent = new Set()
    /** 每个会话首次加载文档时写两行诊断到 /annotate-log（不带正文）。 */
    function sendDocDiag(sid) {
      if (typeof sid !== 'string' || sid === '' || docDiagSent.has(sid)) return
      docDiagSent.add(sid)
      const lines = docDiagLines(state.docs, state.docLibraryLegacy, state.docMigration, sid, state.doc)
      /* 诊断加强：把本会话库里的条目逐条写出来（键尾、标题、时间），用来核对「文件名和文档是否对得上」。
         只在本会话第一次加载时写一次；不带正文。 */
        try {
          const bucket = state.docs !== null && state.docs !== undefined && typeof sid === 'string' ? (state.docs[sid] || {}) : {}
          const entries = Object.entries(bucket)
            .map(([key, value]) => ({ key: String(key), title: String(value && value.title ? value.title : ''), at: Number(value && value.at) || 0 }))
            .sort((a, b) => b.at - a.at)
            .slice(0, 12)
          for (const one of entries) {
            const tailPart = one.key.indexOf('/') >= 0 ? one.key.slice(one.key.indexOf('/') + 1) : one.key
            lines.push('库条目 [' + sessionTail(sid) + '] ' + tailPart + ' | 标题=' + one.title + ' | at=' + new Date(one.at).toISOString().slice(11, 19))
          }
          const cur = state.doc
          if (cur !== null && cur !== undefined) {
            lines.push('当前文档 [' + sessionTail(sid) + '] key=' + String(cur.key || '') + ' | 标题=' + String(cur.title || '') + ' | 文件名=' + String(cur.fileName || ''))
          }
        } catch (error) { /* 诊断失败不影响功能 */ }
      for (const text of lines) {
        try { console.info('[annotate] ' + text) } catch (error) { /* 忽略 */ }
        try {
          fetch('/annotate-log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ at: new Date().toISOString(), text }),
          }).catch(() => {})
        } catch (error) { /* 忽略 */ }
      }
    }

    let docFileTimer
    let docFileSig = ''
    /** 写穿：内容指纹变了才 600ms 落一次盘；失败只 warn，绝不打断编辑。 */
    function scheduleDocFile(doc) {
      const sid = doc === null || doc === undefined || typeof doc.sid !== 'string' ? '' : doc.sid
      const text = doc === null || doc === undefined || typeof doc.source !== 'string' ? '' : doc.source
      if (sid === '' || text === '') return
      /* 0.136.5：带上「当前会话」（顶栏文档按钮报上来的 docSid），sid 对不上的不写。 */
      if (shouldWriteDoc(doc, typeof state.docSid === 'string' ? state.docSid : '') !== true) {
        /* 0.138 · B8：这份是用户在面板里改过的（local），只是因为「当前会话」这一刻对不上才没写：先记着，
           等对上了再写（retryHeldWrite，每 1.5 秒看一次）。以前直接返回——不写、不记、不重试、不提示。 */
        if (doc.local === true && shouldWriteDoc(doc, '') === true) runtime.heldWrite = doc
        return
      }
      if (runtime.heldWrite !== undefined && runtime.heldWrite !== null && runtime.heldWrite.sid === doc.sid && runtime.heldWrite.key === doc.key) runtime.heldWrite = null
      /* **只有「本地改过」的内容才允许写盘。**
         以前从聊天采纳来的、从文件读来的内容也会写回去：模型用 doc_replace 改了文件，
         客户端下一拍把内存里的旧文写回，外部改动就被顶掉
         （2026-11-26：文件被改回「## 1. 一句话」，就是这条）。 */
      let hash = 2166136261
      for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index)
        hash = Math.imul(hash, 16777619) >>> 0
      }
      const sig = sid + '|' + text.length + '|' + hash.toString(16)
      if (sig === docFileSig) return
      docFileSig = sig
      if (docFileTimer !== undefined) window.clearTimeout(docFileTimer)
      docFileTimer = window.setTimeout(() => {
        docFileTimer = undefined
        void writeDocFile(doc, sig, 0)
      }, 600)
    }

    /** 0.138 · B15：宿主回的候选清单 → 面板上的勾选行（纯函数）。请求失败返回 null；默认都不勾，本会话已有同名的不能勾。 */
    function rescueRows(data) {
      if (data === null || data === undefined || data.ok !== true || Array.isArray(data.items) !== true) return null
      return data.items
        .filter(item => item !== null && item !== undefined && typeof item.folder === 'string' && typeof item.file === 'string')
        .map(item => ({ folder: item.folder, file: item.file, bytes: Number(item.bytes) || 0, exists: item.exists === true, on: false }))
    }

    /** 0.138 · B15：勾了哪些（已有同名的不算），就是要发给宿主的 picks。 */
    function rescuePicks(rows) {
      return (Array.isArray(rows) ? rows : [])
        .filter(row => row !== null && row !== undefined && row.on === true && row.exists !== true)
        .map(row => ({ folder: row.folder, file: row.file }))
    }

    /** 0.138 · A12：「删本会话」那次 tidy 请求的结果 → 给用户的一句话（纯函数）。 */
    function tidyVerdict(data) {
      if (data === null || data === undefined) return { ok: false, text: '没挪成：连不上宿主，文件和列表都没动' }
      if (data.ok !== true) return { ok: false, text: '没挪成：' + String(data.reason === undefined || data.reason === '' ? '未知原因' : data.reason) + '，文件和列表都没动' }
      if (data.moved === true) return { ok: true, text: '已把本会话的文档文件挪进回收目录：' + String(data.trash === undefined ? '_trash' : data.trash) }
      return { ok: true, text: '本会话在磁盘上没有文档文件夹（或挪不动），只清空了列表' }
    }

    /** 0.138 · B8：有被挡下的本地改动、现在「当前会话」对上了，就把它写下去。返回这次有没有去写。 */
    function retryHeldWrite() {
      const held = runtime.heldWrite
      if (held === undefined || held === null) return false
      if (shouldWriteDoc(held, typeof state.docSid === 'string' ? state.docSid : '') !== true) return false
      runtime.heldWrite = null
      scheduleDocFile(held)
      return true
    }

    /** 0.138 · A3：这份文档对应的磁盘文件，客户端最后一次确知的 mtime（读进面板时的，或自己上一次写成功后宿主回的），取较新的；都没有回 0。 */
    function docExpectMtime(doc, wrote) {
      const read = doc !== null && doc !== undefined && typeof doc.fileMtime === 'number' && Number.isFinite(doc.fileMtime) ? doc.fileMtime : 0
      const mine = typeof wrote === 'number' && Number.isFinite(wrote) ? wrote : 0
      return Math.max(read, mine, 0)
    }

    /** 0.138 · A3：一次写盘请求的结果归类（纯函数）。ok / stale（磁盘上已经不是我读到的那份）/ fail（其它，带原因）。 */
    function docWriteVerdict(status, data) {
      if (data !== null && data !== undefined && data.ok === true) return { kind: 'ok', reason: '' }
      const reason = data !== null && data !== undefined && typeof data.reason === 'string' && data.reason !== '' ? data.reason : (status === 0 ? '连不上宿主' : 'HTTP ' + String(status))
      if (status === 409 && reason === 'stale') return { kind: 'stale', reason }
      return { kind: 'fail', reason }
    }

    /** 0.138 · A3：写盘失败时给用户的一句话。 */
    function docWriteHint(verdict) {
      if (verdict.kind === 'stale') return '没写进磁盘：这份文件在别处被改过了（比如 AI 刚用工具改过），硬写会盖掉那边的改动。面板里你的改动还在；先在文档清单里重新点开这一份，看过最新内容再改'
      return '没写进磁盘（' + String(verdict.reason) + '）。面板里的改动还在，下次再改一个字会重新保存'
    }

    /**
     * 0.138 · A3：真正发写盘请求。以前是「发出去就不管」：不看响应、失败不提示、同样的内容不会再试。
     * 现在：带上读到这份时的 mtime（宿主比对不上回 409，不覆盖）；写成功记下新的 mtime；
     * 失败就把指纹清掉（允许重试），普通失败隔 4 秒自动再试两次，还不行就在面板上说一声。
     */
    async function writeDocFile(doc, sig, attempt) {
      const sid = doc.sid
      const stampKey = sid + '|' + String(doc.key === undefined ? '' : doc.key)
      const expect = docExpectMtime(doc, runtime.docWrote === undefined ? 0 : runtime.docWrote[stampKey])
      let status = 0
      let data = null
      try {
        const response = await fetch('/annotate-doc', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sid, title: typeof doc.title === 'string' ? doc.title : '', text: doc.source,
            /* 把这份文档的文件名一起带上：同名/无标题的两份按 title 路由会写错文件（0.101）。 */
            fileName: typeof doc.fileName === 'string' ? doc.fileName : '',
            /* 从某个会话目录读来的文档，写回那个目录：只按 sid 落盘的话，sid 一旦写串就会
               在别的会话目录里长出副本（2026-11-27 实测同一份文档出现在 3 个目录）。 */
            tail: (function () {
              const k = typeof doc.key === 'string' ? doc.key : ''
              if (k.indexOf('file:') !== 0) return ''
              const at = k.indexOf('/', 5)
              return at > 5 ? k.slice(5, at) : ''
            })(),
            ...(expect > 0 ? { mtime: expect } : {}),
          }),
        })
        status = response.status
        data = await response.json()
      } catch (error) {
        data = null
      }
      const verdict = docWriteVerdict(status, data)
      if (verdict.kind === 'ok') {
        if (typeof data.mtime === 'number' && data.mtime > 0) {
          if (runtime.docWrote === undefined) runtime.docWrote = {}
          runtime.docWrote[stampKey] = data.mtime
        }
        return
      }
      /* 没写成：指纹清掉，同样的内容下次还能再试。 */
      if (docFileSig === sig) docFileSig = ''
      if (verdict.kind === 'fail' && attempt < 2) {
        window.setTimeout(() => {
          /* 这 4 秒里又有新的写盘排上了（指纹被别的内容占了）就不重试这份旧的。 */
          if (docFileSig !== '') return
          docFileSig = sig
          void writeDocFile(doc, sig, attempt + 1)
        }, 4000)
        return
      }
      try { logLine('写盘失败 [' + sessionTail(sid) + '] ' + verdict.kind + ' ' + String(verdict.reason)) } catch (error) { /* 忽略 */ }
      /* 0.139.3：这句也放进文档面板（docNotice）。以前只有批注面板开着才看得到。 */
      commit({ reanchorHint: docWriteHint(verdict), docNotice: docWriteHint(verdict) })
    }

    /** 从磁盘读回本会话最新那份；找不到就返回 null。 */
    async function readDocFile(sessionId, wantedFile) {
      try {
        const asked = typeof wantedFile === 'string' && wantedFile !== ''
          ? '&file=' + encodeURIComponent(wantedFile) : ''
        const one = await fetch('/annotate-doc/latest?sid=' + encodeURIComponent(sessionId) + asked).then(response => response.json())
        if (one === null || one.ok !== true || typeof one.text !== 'string' || one.text === '') return null
        const blocks = parseMarkdownDoc(one.text)
        return {
          sid: sessionId,
          key: 'file:' + sessionTail(sessionId) + '/' + String(one.file === undefined ? '' : one.file),
          /* 必须带上文件名：`shouldWriteDoc` 靠它判断「这份已经有文件了，别再写」。
             以前这里漏了，于是从磁盘读回来的文档每次启动都当新文档再写一遍，
             在别的会话目录里反复长副本（2026-11-27 实测：重启后 9 秒又写回）。 */
          fileName: String(one.file === undefined ? '' : one.file),
          title: typeof one.title === 'string' ? one.title : '',
          /* 0.138 · A3：读到的是磁盘上哪一版（写回时带给宿主比对）。 */
          fileMtime: typeof one.mtime === 'number' ? one.mtime : 0,
          source: one.text,
          blocks,
          baseCount: blocks.length,
          local: false,
          appends: [],
        }
      } catch (error) {
        return null
      }
    }

    /**
     * 把磁盘上「本会话目录里已有、但库里还没有」的文档并进文档库。
     * 为什么需要：工具（doc_append / doc_replace）直接写盘，不带聊天块，
     * 而库只从聊天扫描更新 —— 于是刚写好的文档在面板里看不到（2026-11-27 用户报）。
     * 规则：每个会话首次同步只登记、不切画面（避免启动时抢走正在看的那份）；
     * 之后新出现的文件才自动切过去（表示「刚给你写了一份」）。 */
    /**
     * 纯函数：磁盘清单里哪些条目本会话库里还没有（按会话尾巴过滤 + 去掉 .md 后缀）。
     * items: [{ file, title, mtime }]；bucket: 本会话文档库。
     * 返回 [{ key, file, title, at }]。 */
    /**
     * 纯函数：列表去重 —— 同一个标题既有聊天键条目又有文件条目时，只留文件条目。
     * 聊天键那条是当初从聊天里扫到的旧副本，和磁盘上的文件同名但内容可能不同（用户看到的"2 版"）。 */
    function dedupeDocList(entries) {
      const list = Array.isArray(entries) ? entries : []
      const fileTitles = new Set()
      for (const one of list) {
        const key = String(one === null || one === undefined ? '' : one.key)
        if (key.indexOf('file:') === 0) fileTitles.add(String(one.title || ''))
      }
      return list.filter((one) => {
        const key = String(one === null || one === undefined ? '' : one.key)
        if (key.indexOf('file:') === 0) return true
        return fileTitles.has(String(one.title || '')) !== true
      })
    }

    /**
     * 0.138.1 · 纯函数：文档清单里哪一条是「面板上正显示的那份」，返回它的键（没有就空串）。
     * 以前清单默认「按时间排第一的那条 = 面板显示的那份」，点它就只是退出历史视图。两者不是一回事时
     * （真机：排第一的是早年跨会话留下的聊天键条目，面板显示的是另一份文件），点第一行等于什么都没做、也没有提示。
     * - 面板上没有文档：按老规矩认排第一的那条（面板这时由库兜底显示的就是它）；
     * - 面板上是 txt / csv / xlsx 这类文件（0.140.1）：清单里**没有哪一条是当前这份**，返回空串。以前也认排第一的那条，
     *   于是在表格视图里点排第一的那份 md，被当成「就是当前这份」、什么都不做，屏幕上还是那张表（真机：连点三次没反应）；
     * - 否则先按键找；找不到再按文件名、再按标题找（聊天键的当前文档落盘后，清单里只留同名的文件条目）。
     */
    function navCurrentKey(doc, docs) {
      const list = Array.isArray(docs) ? docs : []
      if (isFileDoc(doc)) return ''
      if (doc === null || doc === undefined) return list.length === 0 ? '' : String(list[0].key)
      const key = typeof doc.key === 'string' ? doc.key : ''
      if (key !== '' && list.some(entry => entry.key === key)) return key
      const fileName = typeof doc.fileName === 'string' && doc.fileName !== '' ? doc.fileName : fileNameOfKey(key)
      if (fileName !== '') {
        const byFile = list.find(entry => fileNameOfKey(entry.key) === fileName)
        if (byFile !== undefined) return String(byFile.key)
      }
      const title = typeof doc.title === 'string' ? doc.title : ''
      if (title !== '') {
        const byTitle = list.find(entry => String(entry.title === undefined ? '' : entry.title) === title)
        if (byTitle !== undefined) return String(byTitle.key)
      }
      return ''
    }

    /**
     * 0.140.2 · 纯函数：`/annotate-file/list` 的回包 → 「其它文件」那一段要画的条目，和（没拿到时的）原因。
     * 以前没拿到（宿主回了错误、连不上）就当成「一个都没有」，那一段整个不画——表格 / Word / PPT 没有入口，而且没有任何提示。
     * @returns {{ items: { file: string, kind: string, supported: boolean, mtime: number }[], fail: string }}
     */
    function extraFilesOf(listed) {
      if (listed === null || listed === undefined) return { items: [], fail: '连不上宿主' }
      if (listed.ok !== true || Array.isArray(listed.items) !== true) {
        return { items: [], fail: String(typeof listed.reason === 'string' && listed.reason !== '' ? listed.reason : '宿主没有返回清单') }
      }
      const items = listed.items.map(item => ({
        file: String(item === null || item === undefined || item.file === undefined ? '' : item.file),
        kind: String(item === null || item === undefined || item.kind === undefined ? '' : item.kind),
        supported: item !== null && item !== undefined && item.supported === true,
        mtime: item === null || item === undefined ? 0 : (Number(item.mtime) || 0),
      /* 0.118.1：`.bak` / `~$` / `.tmp` 不列（宿主也过滤了，这里双保险）。 */
      })).filter(item => item.file !== '' && /\.bak$|\.tmp$|^~\$/u.test(item.file) !== true)
      return { items, fail: '' }
    }

    /**
     * 0.139.3 · 纯函数：清单里这一条如果是**本会话目录里的 Markdown 文件**，返回文件名（带 .md）；否则空串。
     * 点这样的条目是「把这份文件打开成当前文档」（能勾、能改、跟着磁盘变），不是只读看一眼库里存的那份。
     * 聊天键的条目、别的会话目录的条目没有文件可开，仍然只读显示。
     */
    function navRowFile(rowKey, sessionId) {
      const key = typeof rowKey === 'string' ? rowKey : ''
      if (typeof sessionId !== 'string' || sessionId === '') return ''
      const tail = 'file:' + sessionTail(sessionId) + '/'
      if (key.indexOf(tail) !== 0) return ''
      const name = key.slice(tail.length)
      return name !== '' && name.indexOf('/') < 0 && name.indexOf(String.fromCharCode(92)) < 0 && /\.md$/iu.test(name) ? name : ''
    }

    /** 0.138.1 · 纯函数：点清单的一行该做什么。'current' = 就是正显示的那份，退出历史视图即可；'view' = 把这一份的正文拿出来只读看。 */
    function navRowAction(rowKey, currentKey) {
      return typeof rowKey === 'string' && rowKey !== '' && rowKey === currentKey ? 'current' : 'view'
    }

    /** UTF-8 字节数（浏览器与 Node 的行为一致）。 */
    function textBytes(text) {
      if (typeof text !== 'string' || text === '') return 0
      try {
        return new TextEncoder().encode(text).length
      } catch (error) {
        return text.length
      }
    }

    /** 库里的正文和磁盘上的字节数对不上 → 说明当初取错了文件，需要重取。 */
    function needsTextRefresh(text, bytes) {
      const size = Number(bytes)
      if (!Number.isFinite(size) || size <= 0) return false
      return textBytes(typeof text === 'string' ? text : '') !== size
    }

    /** 文档键 → 文件名（file:<尾巴>/<名> → 名；聊天键返回空串）。 */
    function fileNameOfKey(key) {
      const k = typeof key === 'string' ? key : ''
      if (k.indexOf('file:') !== 0) return ''
      const at = k.indexOf('/', 5)
      return at > 5 ? k.slice(at + 1) : ''
    }

    /* ------------------------------------------------ 0.115 · 非 Markdown 文件（txt / code / csv） */

    /** 文件名 → kind（与宿主 fileKindOf 同一张表的子集；只用于图标与派发，认不出返回空串）。 */
    const CLIENT_FILE_KINDS = {
      md: 'md', markdown: 'md', txt: 'txt', log: 'txt', text: 'txt', csv: 'csv',
      xlsx: 'xlsx', xlsm: 'xlsx', xls: 'xlsx', docx: 'docx', pptx: 'pptx',
      png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', bmp: 'image', svg: 'image',
    }
    const CLIENT_CODE_EXTS = 'js cjs mjs jsx ts tsx json py css html htm xml yml yaml toml ini sh ps1 bat cmd sql c h cpp hpp cs java kt go rs rb php lua swift vue'.split(' ')
    function fileKindOfName(name) {
      const base = String(name === undefined || name === null ? '' : name)
      const dot = base.lastIndexOf('.')
      if (dot <= 0 || dot === base.length - 1) return ''
      const ext = base.slice(dot + 1).toLowerCase()
      if (Object.prototype.hasOwnProperty.call(CLIENT_FILE_KINDS, ext)) return CLIENT_FILE_KINDS[ext]
      return CLIENT_CODE_EXTS.indexOf(ext) >= 0 ? 'code' : ''
    }

    /** 这份文档是不是「非 Markdown 文件」（txt / code / csv / 不支持的类型）。 */
    function isFileDoc(doc) {
      return doc !== null && doc !== undefined && typeof doc.fileKind === 'string'
        && doc.fileKind !== '' && doc.fileKind !== 'md'
    }

    /**
     * `/annotate-file` 的响应 → 面板里的文档对象。
     * 关键：**正文不放进 `source`**（放 `fileText` / `model`）。`source` 是 Markdown 那条链路的字段：
     * 写穿、入库、库同步、写回都看它；非 md 文件放进去就会被当成 Markdown 入库或写成 `x.csv.md`。
     */
    function fileDocOf(sessionId, body) {
      const one = body === null || body === undefined || typeof body !== 'object' ? {} : body
      const file = String(one.file === undefined ? '' : one.file)
      const kind = typeof one.kind === 'string' && one.kind !== '' ? one.kind : fileKindOfName(file)
      const doc = {
        id: 'main',
        sid: sessionId,
        key: 'file:' + sessionTail(sessionId) + '/' + file,
        fileName: file,
        fileKind: kind === '' ? 'unknown' : kind,
        title: typeof one.title === 'string' && one.title !== '' ? one.title : file,
        source: '',
        blocks: [],
        baseCount: 0,
        local: false,
        appends: [],
        fileMtime: typeof one.mtime === 'number' ? one.mtime : 0,
        caps: one.caps !== null && typeof one.caps === 'object' ? one.caps : { read: false, writeBack: false, export: false },
      }
      if (one.ok !== true) {
        doc.unsupported = true
        /* 0.116：xlsx 认得但这一份解析不了（坏文件 / 老 .xls / zip64）。 */
        if (one.reason === 'parse-failed') doc.parseFailed = true
        return doc
      }
      /* 0.138 · A10a：宿主说这份不是 UTF-8（比如 Excel 存的 GBK）：能看（可能是乱码），不许写回。 */
      if (one.encoding === 'not-utf8') doc.badEncoding = true
      const cleanRows = rows => (Array.isArray(rows) ? rows : []).map(row => (Array.isArray(row) ? row.map(cell => String(cell)) : []))
      if (one.model !== null && one.model !== undefined && one.model.type === 'table' && Array.isArray(one.model.rows)) {
        doc.model = { type: 'table', rows: cleanRows(one.model.rows) }
      } else if (one.model !== null && one.model !== undefined && one.model.type === 'workbook' && Array.isArray(one.model.sheets)) {
        doc.model = {
          type: 'workbook',
          sheets: one.model.sheets.map((sheet, index) => {
            const out = {
              name: typeof sheet.name === 'string' && sheet.name !== '' ? sheet.name : 'Sheet' + String(index + 1),
              rows: cleanRows(sheet.rows),
            }
            if (sheet.truncated === true) out.truncated = true
            if (sheet.formulas !== null && typeof sheet.formulas === 'object') out.formulas = { ...sheet.formulas }
            if (Array.isArray(sheet.merges)) out.merges = sheet.merges.map(String)
            return out
          }),
        }
      } else {
        doc.fileText = typeof one.text === 'string' ? one.text : ''
      }
      return doc
    }

    /** 打开文件失败时给用户的一句话；成功（或「不支持预览」走文档对象显示）返回空串。 */
    function fileOpenNotice(status, body) {
      const reason = body !== null && body !== undefined && typeof body.reason === 'string' ? body.reason : ''
      if (status === 409 || reason === 'cross-session') return '这个文件不在本会话的目录里，不能在这里打开。'
      if (status === 404 || reason === 'missing') return '找不到这个文件（可能已经被移走或删除）。'
      if (status === 413 || reason === 'too-large') return '文件太大（超过 8 MB），暂不预览。'
      if (status === 415 || reason === 'unsupported') return ''
      if (status >= 400 || (body !== null && body !== undefined && body.ok === false)) return '文件读取失败，稍后再试。'
      return ''
    }

    /** 落 localStorage 的文档：非 md 文件不存正文 / 表格（可能有 5000×64），重开面板时按文件名重读。 */
    function docForStorage(doc) {
      if (isFileDoc(doc) !== true) return doc
      const out = { ...doc }
      delete out.model
      delete out.fileText
      if (out.unsupported !== true) out.needsLoad = true
      return out
    }

    /**
     * 非 md 文件的「伪段落」：只给「原文还在不在」这类判断用（docBlocksNow / 线程卡）。
     * 纯文本 → 一整块；表格 → 每个单元格一块，正文是 `B3: 值`（和单元格批注的引文同形）。
     */
    const fileBlocksCache = new WeakMap()
    function fileDocBlocks(doc) {
      if (isFileDoc(doc) !== true) return []
      const cached = fileBlocksCache.get(doc)
      if (cached !== undefined) return cached
      let out = []
      if (doc.model !== null && doc.model !== undefined && Array.isArray(doc.model.rows)) {
        const rows = doc.model.rows
        rows.forEach((row, r) => {
          if (!Array.isArray(row)) return
          row.forEach((ignored, c) => out.push({ kind: 'cell', text: cellQuote(rows, r, c) }))
        })
      } else if (doc.model !== null && doc.model !== undefined && Array.isArray(doc.model.sheets)) {
        /* 0.116：工作簿每张表的每个单元格一块，正文带表名（`Sheet1!B3: 值`），值本身仍能被逐字找到。 */
        for (const sheet of doc.model.sheets) {
          const rows = Array.isArray(sheet.rows) ? sheet.rows : []
          rows.forEach((row, r) => {
            if (!Array.isArray(row)) return
            row.forEach((ignored, c) => out.push({ kind: 'cell', text: String(sheet.name) + '!' + cellQuote(rows, r, c) }))
          })
        }
      } else if (typeof doc.fileText === 'string' && doc.fileText !== '') {
        out = [{ kind: 'pre', text: doc.fileText }]
      }
      fileBlocksCache.set(doc, out)
      return out
    }

    /** 从宿主读一个本会话文件并切到面板；越界 / 找不到时在面板顶上给一句提示。 */
    async function openSessionFile(sessionId, file) {
      if (typeof sessionId !== 'string' || sessionId === '' || typeof file !== 'string' || file === '') return false
      let status = 0
      let body = null
      try {
        const response = await fetch('/annotate-file?sid=' + encodeURIComponent(sessionId) + '&path=' + encodeURIComponent(file))
        status = response.status
        body = await response.json()
      } catch (error) {
        commit({ docNotice: fileOpenNotice(500, null) })
        return false
      }      const notice = fileOpenNotice(status, body)
      if (notice !== '') {
        /* 重开面板时按名字重读失败（文件没了）：别一直停在「正在读取」。 */
        const stale = isFileDoc(state.doc) && state.doc.needsLoad === true && state.doc.fileName === file
        commit(stale ? { docNotice: notice, doc: null } : { docNotice: notice })
        return false
      }
      const kind = body !== null && typeof body.kind === 'string' ? body.kind : ''
      if (kind === 'md' && body.ok === true && typeof body.text === 'string') {
        /* md 仍走原来那条链路（键、写穿规则都不变）。 */
        const blocks = parseMarkdownDoc(body.text)
        runtime.docWhy = 'file-open'
        putDoc({
          id: 'main', sid: sessionId,
          key: 'file:' + sessionTail(sessionId) + '/' + String(body.file || file),
          fileName: String(body.file || file), title: String(body.title || file),
          fileMtime: typeof body.mtime === 'number' ? body.mtime : 0,
          source: body.text, blocks, baseCount: blocks.length, local: false, appends: [],
        }, { ...viewPatch(sessionId, null), docNotice: '' })
        return true
      }
      runtime.docWhy = 'file-open'
      putDoc(fileDocOf(sessionId, { file, ...body }), { ...viewPatch(sessionId, null), docNotice: '' })
      return true
    }

    function freshDiskDocs(bucket, items, tail, now) {
      const out = []
      const mine = bucket === null || bucket === undefined ? {} : bucket
      if (Array.isArray(items) !== true) return out
      for (const item of items) {
        const file = String(item === null || item === undefined || item.file === undefined ? '' : item.file)
        if (file.endsWith('.md') !== true) continue
        /* 键必须**保留 .md**：readDocFile / 历史库里的文件键都是 `file:<尾巴>/<名>.md`，
           0.112.5 这里去掉了后缀，导致同一个文件在库里出现两条（列表标题和打开的文档对不上，2026-11-27）。 */
        const key = tail + file
        const shortKey = tail + file.replace(/\.md$/iu, '')
        if (mine[key] !== undefined) continue
        const replaces = mine[shortKey] !== undefined ? shortKey : ''
        out.push({
          key,
          file,
          replaces,
          title: typeof item.title === 'string' && item.title !== '' ? item.title : file,
          at: Number(item.mtime) || Number(now) || 0,
        })
      }
      return out
    }

    /**
     * 纯函数：清掉 0.112.5 造成的重复条目（同一个文件既有 `x.md` 又有 `x` 两种键）。
     * 保留带 .md 的那条（与磁盘、readDocFile 一致）。返回 { bucket, removed }。 */
    function healDiskKeys(bucket, items, tail) {
      const out = { bucket: { ...(bucket === null || bucket === undefined ? {} : bucket) }, removed: 0 }
      if (Array.isArray(items) !== true) return out
      for (const item of items) {
        const file = String(item === null || item === undefined || item.file === undefined ? '' : item.file)
        if (file.endsWith('.md') !== true) continue
        const shortKey = tail + file.replace(/\.md$/iu, '')
        const fullKey = tail + file
        if (out.bucket[shortKey] !== undefined && out.bucket[fullKey] !== undefined) {
          delete out.bucket[shortKey]
          out.removed += 1
        }
      }
      return out
    }

    /**
     * 启动后第一次同步：直接把面板切到磁盘上最新的那份（除非用户正在本地编辑）。
     * 为什么需要：库里通常已经「全都有」，于是 fresh 为空、不会切；而聊天块那条路又被
     * 历史块挡掉了 —— 结果启动后停在几小时前的旧文档（2026-11-27）。 */
    async function switchToNewestOnDisk(sessionId) {
      const current = docForSession(sessionId)
      if (current !== null && current !== undefined && current.local === true) return
      const one = await readDocFile(sessionId)
      if (one === null || one === undefined) return
      if (current !== null && current !== undefined && current.key === one.key
        && current.source === one.source) return
      runtime.docWhy = 'disk-first'
      if (docViewOf(sessionId) !== null) commit(viewPatch(sessionId, null))
      putDoc(one)
    }

    /** 清单多久之内算新鲜（两处轮询都是 4 秒一次）。 */
    const LIST_CACHE_MS = 3500

    /**
     * 0.138 · B4：取本会话的文档清单，3.5 秒内的重复请求共用同一次。
     * 以前文档面板、自动打开、清理各取各的，面板开着时同一个会话每 4 秒打两三次。失败不缓存（下一次照常重试）。
     */
    function fetchDocList(sessionId) {
      if (runtime.listCache === undefined) runtime.listCache = {}
      const now = Date.now()
      const hit = runtime.listCache[sessionId]
      if (hit !== undefined && now - hit.at < LIST_CACHE_MS) return hit.promise
      const promise = fetch('/annotate-doc/list?sid=' + encodeURIComponent(sessionId)).then(response => response.json())
      runtime.listCache[sessionId] = { at: now, promise }
      promise.catch(() => {
        if (runtime.listCache[sessionId] !== undefined && runtime.listCache[sessionId].promise === promise) delete runtime.listCache[sessionId]
      })
      return promise
    }

    async function syncDocsFromDisk(sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return
      const now = Date.now()
      if (runtime.diskSyncAt[sessionId] !== undefined && now - runtime.diskSyncAt[sessionId] < 4000) return
      runtime.diskSyncAt[sessionId] = now
      let listed = null
      try {
        listed = await fetchDocList(sessionId)
      } catch (error) {
        return
      }
      if (listed === null || listed.ok !== true || Array.isArray(listed.items) !== true) return
      const tail = 'file:' + sessionTail(sessionId) + '/'
      const healed = healDiskKeys(libOf(sessionId), listed.items, tail)
      if (healed.removed > 0) libCommit(sessionId, healed.bucket)
      const bucket = libOf(sessionId)
      const firstSync = runtime.diskKnown[sessionId] !== true
      /* 0.138 · A1：把这次的磁盘清单留一份，建聊天基线时要用（先存清单，再把 diskKnown 置上）。 */
      if (runtime.diskItems === undefined) runtime.diskItems = {}
      runtime.diskItems[sessionId] = listed.items
      runtime.diskKnown[sessionId] = true
      /* 0.113.4：已有条目的正文可能和磁盘对不上（旧版本取错文件留下的）。
         按 UTF-8 字节数比对，对不上就重取一次；服务器现在会 404 而不是退回别的文件。 */
      const repaired = { ...bucket }
      /* 0.138.1 · F2：字节数一样、但磁盘上的版本戳更新的条目也重取。当前文档那一条不在这里管（文件刷新管它，那边会避开正在编辑的时候）。 */
      const shownNow = docForSession(sessionId)
      const shownKeyNow = shownNow !== null && shownNow !== undefined && typeof shownNow.key === 'string' ? shownNow.key : ''
      /* 0.138 · A6：只记「这一轮改了哪几条」，提交时叠到那一刻最新的库上。以前提交的是开头那份快照，
         中间等网络的时候别处入库的条目会被盖掉；更糟的是下面「新文件」那一步又拿开头的快照当底，把刚修好的正文盖回旧的。 */
      const fixes = {}
      const repairedKeys = new Set()
      let repairCount = 0
      for (const item of (Array.isArray(listed.items) ? listed.items : [])) {
        const file = String(item === null || item === undefined || item.file === undefined ? '' : item.file)
        if (file.endsWith('.md') !== true) continue
        const key = tail + file
        const entry = repaired[key]
        if (entry === undefined || entry === null) continue
        if (needsTextRefresh(entry.text, item.bytes) !== true && (key === shownKeyNow || libStaleByMtime(entry, item) !== true)) continue
        try {
          const got = await fetch('/annotate-doc/latest?sid=' + encodeURIComponent(sessionId) + '&file=' + encodeURIComponent(file)).then(response => response.json())
          if (got !== null && got.ok === true && typeof got.text === 'string' && got.text !== '') {
            repaired[key] = { ...entry, text: got.text, at: Number(item.mtime) || entry.at, title: String(got.title || entry.title), mtime: typeof got.mtime === 'number' ? got.mtime : 0 }
            fixes[key] = repaired[key]
            repairedKeys.add(key)
            repairCount += 1
          }
        } catch (error) { /* 下一轮再试 */ }
      }
      if (repairCount > 0) {
        libCommit(sessionId, { ...libOf(sessionId), ...fixes })
        logLine('文档修复 [' + sessionTail(sessionId) + '] 重取正文 ' + String(repairCount) + ' 份（字节数和磁盘对不上）')
        /* 关键：当前文档如果就是被修的那份，要按修好的正文重建。
           否则 state.doc 里还留着错的 blocks —— 键已经是新文档、正文还是旧的，
           面板画的正是 doc.blocks，于是「标题和内容对不上」（2026-11-27 现场）。 */
        /* 0.138 · A2：看「本会话自己的当前文档」。以前看全局 state.doc——别的会话占着它时，这里永远对不上，面板就不跟着磁盘变。 */
        const cur = docForSession(sessionId)
        const curKey = cur !== null && cur !== undefined && typeof cur.key === 'string' ? cur.key : ''
        if (curKey !== '' && repairedKeys.has(curKey) && cur.local !== true) {
          const fixed = repaired[curKey]
          if (fixed !== undefined && typeof fixed.text === 'string') {
            const freshBlocks = parseMarkdownDoc(fixed.text)
            runtime.docWhy = 'repair'
            putDoc({
              ...cur,
              blocks: freshBlocks,
              baseCount: freshBlocks.length,
              source: fixed.text,
              title: fixed.title || cur.title,
              fileName: cur.fileName,
              fileMtime: typeof fixed.mtime === 'number' && fixed.mtime > 0 ? fixed.mtime : cur.fileMtime,
            })
          }
        }
      }
      if (firstSync === true) {
        try { await switchToNewestOnDisk(sessionId) } catch (error) { /* 下一轮再试 */ }
      }
      const fresh = freshDiskDocs(libOf(sessionId), listed.items, tail, now)
      if (fresh.length === 0) return
      const nextBucket = {}
      const dropKeys = []
      const loaded = []
      for (const one of fresh) {
        let text = ''
        let mtime = 0
        try {
          const got = await fetch('/annotate-doc/latest?sid=' + encodeURIComponent(sessionId) + '&file=' + encodeURIComponent(one.file)).then(response => response.json())
          if (got !== null && got.ok === true && typeof got.text === 'string') {
            text = got.text
            mtime = typeof got.mtime === 'number' ? got.mtime : 0
          }
        } catch (error) {
          text = ''
        }
        if (text === '') continue
        if (typeof one.replaces === 'string' && one.replaces !== '') dropKeys.push(one.replaces)
        nextBucket[one.key] = { title: one.title, text, at: one.at, sid: sessionId, trusted: true, mtime }
        loaded.push({ ...one, text, mtime })
      }
      if (loaded.length === 0) return
      {
        /* 0.138 · A6：叠到「现在的」库上（见上面 fixes 的说明）。 */
        const merged = { ...libOf(sessionId) }
        for (const key of dropKeys) delete merged[key]
        libCommit(sessionId, { ...merged, ...nextBucket })
      }
      /* 首次同步也切到最新那份：以前首次只登记不切，于是启动时采纳到旧文档后永不改动，
         列表里「最新」是新的、正文还是旧的（2026-11-27 用户报的"文件名和文档没对上"）。 */
      const newest = loaded.slice().sort((a, b) => b.at - a.at)[0]
      const current = docForSession(sessionId)
      if (current !== null && current !== undefined && current.local === true) return
      const blocks = parseMarkdownDoc(newest.text)
      runtime.docWhy = 'disk-new'
      /* 新文件来了就退出历史版，否则正文被 docPick 锁着不换。 */
      if (docViewOf(sessionId) !== null) commit(viewPatch(sessionId, null))
      putDoc({
        id: 'main',
        sid: sessionId,
        key: newest.key,
        fileName: newest.file,
        title: newest.title,
        fileMtime: newest.mtime,
        source: newest.text,
        blocks,
        baseCount: blocks.length,
        local: false,
        appends: [],
      })
    }

    /**
     * 清掉本地文档库里「指向的文件已经不在磁盘上」的条目。
     * 背景：文档副本删掉后，localStorage 里的库条目还在，面板会继续显示它（2026-11-27）。
     * 每个会话每次启动只跑一次。 */
    /* ------------------------------------------------ 0.130.1 · ⑥ 第一步：只读探针 [idec-probe] ----------------
       目的：看清 better-sidebar 编辑器预览里「行内代码」的真实 DOM 层级，再写只作用于它的覆盖样式（0.131）。
       规则（与 DSH 会话约定）：只读；每个页面会话只写一行（写过就永远不再跑）；只记结构——标签名、class、
       data-* 属性名（短的布尔 / 枚举值可带，长的截断），外加那段行内代码的计算背景色；不记正文；整行 ≤ 400 字；
       找不到就一行不写、不报错。挂在 ReplyBridge 那个 1.5 秒的节拍上，找到一次就停。 */

    /** 纯函数：一个节点 → `tag.cls1.cls2{data-a,data-b=on}`（每段截断，不含正文）。 */
    function probeDescribe(node) {
      if (node === null || node === undefined || typeof node.tagName !== 'string') return '?'
      const tag = node.tagName.toLowerCase()
      const cls = String(typeof node.className === 'string' ? node.className : '')
        .trim().split(/\s+/u).filter(Boolean).slice(0, 4).map(one => one.slice(0, 28)).join('.')
      const attrs = []
      const list = node.attributes === undefined || node.attributes === null ? [] : Array.from(node.attributes)
      for (const attr of list) {
        const name = String(attr.name)
        if (name.indexOf('data-') !== 0) continue
        const value = String(attr.value === undefined || attr.value === null ? '' : attr.value)
        /* 只带「像开关 / 枚举」的短值；其余只记名字。 */
        attrs.push(value !== '' && value.length <= 12 && /^[\w-]+$/u.test(value) ? name + '=' + value : name)
        if (attrs.length >= 4) break
      }
      return tag + (cls === '' ? '' : '.' + cls) + (attrs.length === 0 ? '' : '{' + attrs.join(',') + '}')
    }

    /** 纯函数：探针那一行（前缀固定、≤ 400 字）。chain 是从行内代码往上的各层描述。 */
    function probeLine(version, count, background, chain) {
      const head = '[idec-probe] v=' + String(version) + ' n=' + String(count) + ' bg=' + String(background || '-') + ' chain='
      const body = (Array.isArray(chain) ? chain : []).join(' < ')
      const line = head + body
      return line.length <= 400 ? line : line.slice(0, 399) + '…'
    }

    /* 0.130.4：把关从「背景偏绿」改成「形状 + 归属」。
       0.130.1 的「偏绿」只在浅色主题成立；深色主题下 better-sidebar 预览里的行内代码是深灰小药丸，探针一次都不跑（2026-11-29 实测）。
       DOM 层级与主题无关，抓到结构就够写选择器。 */

    /** 纯函数：计算后的背景色是不是「看得见」（不是透明）。 */
    function hasVisibleBackground(cssColor) {
      const text = String(cssColor === undefined || cssColor === null ? '' : cssColor).trim()
      if (text === '' || text === 'transparent') return false
      const m = /rgba?\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+(?:[,\s/]+([\d.]+%?))?\s*\)/u.exec(text)
      if (m === null) return true
      if (m[1] === undefined) return true
      const alpha = m[1].endsWith('%') ? Number(m[1].slice(0, -1)) / 100 : Number(m[1])
      return alpha > 0.02
    }

    /** 纯函数：像不像一颗行内代码「药丸」——有看得见的背景，或者有圆角。深色 / 浅色主题都成立。 */
    function looksLikeCodePill(backgroundColor, borderRadius) {
      const radius = parseFloat(String(borderRadius === undefined || borderRadius === null ? '' : borderRadius))
      return hasVisibleBackground(backgroundColor) || (Number.isFinite(radius) && radius > 0)
    }

    /** 纯函数：祖先的 class 里有没有「预览 / Markdown 正文容器」的特征（大小写不敏感；带哈希前缀的类名也认，如 bdiHEa_mdBody）。 */
    function classLooksLikePreview(className) {
      return /markdown|md[-_]?body|mdbody|preview|prose|viewer/iu.test(String(className === undefined || className === null ? '' : className))
    }

    /** 这一页里有没有「不在 pre 里、不在聊天流里、不在我们自己面板里、长得像药丸、且祖先里有预览容器」的行内代码；
        找到第一个就写一行，然后永远不再跑。找不到什么都不写、下一拍再看（不算「跑过」）。 */
    function idecProbeTick() {
      if (runtime.idecProbeDone === true) return
      let codes = []
      try {
        codes = Array.from(document.querySelectorAll('code'))
      } catch (error) {
        return
      }
      const found = codes.filter(node => node.closest('pre') === null
        && node.closest('[data-chat-flow]') === null
        && node.closest('[class*="dsha-"]') === null)
      if (found.length === 0) return
      let first = null
      let background = ''
      /* 兜底：预览容器的类名不一定含 markdown / preview 这些字（它是构建时加哈希的）。
         连续 20 拍（约 30 秒）都有「药丸」、却没有一个在可认的预览容器里，就记第一颗药丸，并标 fallback=1 让人核对。 */
      let pill = null
      let pillBackground = ''
      for (const node of found.slice(0, 60)) {
        let color = ''
        let radius = ''
        try {
          const cs = window.getComputedStyle(node)
          color = String(cs.backgroundColor || '')
          radius = String(cs.borderTopLeftRadius || cs.borderRadius || '')
        } catch (error) {
          continue
        }
        if (looksLikeCodePill(color, radius) !== true) continue
        if (pill === null) { pill = node; pillBackground = color }
        /* 往上 8 层里要有「预览 / Markdown 正文容器」的类名特征：排除侧聊、别的插件里的行内代码。 */
        let up = node.parentElement
        let inPreview = false
        for (let depth = 0; depth < 8 && up !== null && up !== document.body; depth += 1) {
          if (classLooksLikePreview(typeof up.className === 'string' ? up.className : '')) { inPreview = true; break }
          up = up.parentElement
        }
        if (inPreview !== true) continue
        first = node
        background = color
        break
      }
      let fallback = false
      if (first === null) {
        if (pill === null) return
        runtime.idecProbePillTicks = (runtime.idecProbePillTicks || 0) + 1
        if (runtime.idecProbePillTicks < 20) return
        first = pill
        background = pillBackground
        fallback = true
      }
      runtime.idecProbeDone = true
      const chain = []
      let node = first
      for (let depth = 0; depth < 7 && node !== null && node !== undefined && node !== document.body; depth += 1) {
        chain.push(probeDescribe(node))
        node = node.parentElement
      }
      logLine(probeLine(PLUGIN_VERSION + (fallback ? ' fallback=1' : ''), found.length, background, chain))
    }

    /** 往 ~/.dsh/annotate-client-debug.log 写一行（诊断用，失败静默）。 */
    function logLine(text) {
      try {
        fetch('/annotate-log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ at: new Date().toISOString(), text }),
        }).catch(() => {})
      } catch (error) { /* 忽略 */ }
    }

    async function purgeMissingDocs(sessionId, force) {
      if (typeof sessionId !== 'string' || sessionId === '') return
      if (force !== true && runtime.docPurged[sessionId] === true) return
      runtime.docPurged[sessionId] = true
      let items = []
      try {
        const res = await fetchDocList(sessionId)
        /* 0.138 · A15：宿主回的是失败（{ok:false}）就什么都不清。以前当成「磁盘上 0 份」，把本会话库里的文件条目全清、当前文档也清空。
           这次清理就不做了（它只是打扫残影，每个会话每次启动一次）；在面板上说一声，日志记一行。 */
        if (res === null || res === undefined || res.ok !== true || Array.isArray(res.items) !== true) {
          logLine('文档清理 [' + sessionTail(sessionId) + '] 清单没拿到（' + String(res === null || res === undefined ? '空响应' : res.reason || '失败') + '），这次不清')
          commit({ reanchorHint: '读不到本会话的文档清单（宿主返回了错误），面板里的文档列表先保持原样' })
          return
        }
        items = res.items
      } catch (error) {
        return
      }
      const tail = 'file:' + sessionTail(sessionId) + '/'
      const present = new Set(items.map(it => String(it.file === undefined ? '' : it.file).replace(/\.md$/iu, '')))
      /* 只动本会话自己的桶：别的会话的条目在结构上就不在这里。 */
      const lib = libOf(sessionId)
      const next = {}
      let changed = false
      for (const [key, entry] of Object.entries(lib)) {
        if (String(key).indexOf(tail) === 0) {
          const name = String(key).slice(tail.length).replace(/\.md$/iu, '')
          if (present.has(name) !== true) { changed = true; continue }
        }
        next[key] = entry
      }
      if (changed) libCommit(sessionId, next, undefined, true)
      try {
        fetch('/annotate-log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ at: new Date().toISOString(), text: '文档清理 [' + sessionTail(sessionId) + '] 磁盘 ' + String(present.size) + ' 份，库清理 ' + (changed ? '有' : '无') }),
        }).catch(() => {})
      } catch (error) { /* 忽略 */ }
      const cur = state.doc
      /* 0.115：非 md 文件不在 /annotate-doc/list 里，别把它当「磁盘上没了」放下。 */
      if (cur !== null && cur !== undefined && isFileDoc(cur) !== true && typeof cur.key === 'string' && cur.key.indexOf(tail) === 0) {
        const name = String(cur.key).slice(tail.length).replace(/\.md$/iu, '')
        if (present.has(name) !== true) commit({ doc: null, ...viewPatch(sessionId, null) })
      }
    }

    /**
     * 文件被工具改过就重读：每 3 秒看一次 mtime，比上次新才拉正文。
     * 0.138 · A2 / A4：
     * - 只认「本会话自己的当前文档」（docForSession），不再读全局 state.doc。以前别的会话占着全局文档时，
     *   这里拿别人的文件名去问自己的目录：不同名白发一条 404，同名就把别人的文档换成自己的；
     * - 节流和「见过的 mtime」按会话分开记。以前是模块级的一份，谁先跑谁占，别的面板的刷新被饿着。
     */
    async function refreshDocFile(sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return
      const now = Date.now()
      if (runtime.fileCheckedAt === undefined) runtime.fileCheckedAt = {}
      if (runtime.fileSeenMtime === undefined) runtime.fileSeenMtime = {}
      if (now - (runtime.fileCheckedAt[sessionId] || 0) < 3000) return
      runtime.fileCheckedAt[sessionId] = now
      const mine = docForSession(sessionId)
      /* 0.115：非 md 文件不走 /annotate-doc/latest（那条只认 .md，会一直 404）。 */
      if (isFileDoc(mine)) return
      try {
        /* 已经知道是哪份文件就带上 ?file=：否则宿主的「最新一份」可能把面板拽到别的文档上。 */
        const knownFile = mine !== null && typeof mine.fileName === 'string' ? mine.fileName : ''
        /* 当前这份还没对上文件（典型是刚在聊天里采纳）：先让 scheduleDocFile 把它写下去，
           别让「最新一份」把它顶成别的文档（会看起来像面板自己跳）。 */
        if (knownFile === '' && mine !== null) return
        const url = '/annotate-doc/latest?sid=' + encodeURIComponent(sessionId)
          + (knownFile === '' ? '' : '&file=' + encodeURIComponent(knownFile))
        const one = await fetch(url).then(response => response.json())
        if (one === null || one.ok !== true || typeof one.text !== 'string') return
        const current = docForSession(sessionId)
        const mtime = typeof one.mtime === 'number' ? one.mtime : 0
        const seenKey = sessionId + '|' + String(one.file === undefined ? '' : one.file)
        const seenBefore = runtime.fileSeenMtime[seenKey] || 0
        const seen = mtime <= seenBefore
        if (mtime > 0) runtime.fileSeenMtime[seenKey] = Math.max(seenBefore, mtime)
        /* 0.139.1 · 诊断：这一次查到了什么、怎么判的。只在「版本戳或判定」和上次不一样时记一行，不刷屏。 */
        {
          const grace = seen && Date.now() - docChatTouchedAt < 4000
          const why = grace ? '跳过：刚从聊天采纳（宽限 4 秒，下一拍再看）' : fileRefreshWhy(one, current, state.docEditing)
          const note = String(mtime) + '|' + why
          if (runtime.refreshNoted === undefined) runtime.refreshNoted = {}
          if (runtime.refreshNoted[seenKey] !== note) {
            runtime.refreshNoted[seenKey] = note
            try { logLine('刷新 检查 [' + sessionTail(sessionId) + '] ' + String(one.file === undefined ? '' : one.file) + ' mtime=' + String(Math.round(mtime)) + ' 见过=' + (seen ? '是' : '否') + ' 判定=' + why) } catch (error) { /* 忽略 */ }
          }
        }
        /* 宽限只挡「没有新写盘」的旧内容，不挡真正的更新。 */
        if (seen && Date.now() - docChatTouchedAt < 4000) return
        if (shouldReloadFile(one, current, state.docEditing) !== true) return
        const prevKey = current === null || current === undefined ? '' : String(current.key === undefined ? '' : current.key)
        /* 被文件顶掉的聊天块记进本会话的 adopted：否则下一拍又被聊天采纳，来回抢。 */
        if (prevKey !== '' && prevKey.indexOf('file:') !== 0) adoptedSetOf(sessionId).add(prevKey)
        docSwitchCount += 1
        const blocks = parseMarkdownDoc(one.text)
        /* 正在看历史版时，这次刷新要**同时退出历史版**，否则文件内容进不了面板
           （0.87 之前正是被持久化的 docPick 锁死的）。只退本会话自己的。 */
        const leavePick = docViewOf(sessionId) !== null
        /* 0.138.1 · F2：库里那条跟着换成刚读到的正文。以前只换面板、不换库：字节数没变时库永远不会重取，
           下一拍「库对齐」就拿库里的旧正文把面板换回去（真机：换文档 file-refresh / library-sync 每 4 秒成对出现）。 */
        {
          const fileKey = 'file:' + sessionTail(sessionId) + '/' + String(one.file === undefined ? '' : one.file)
          const old = libEntryOf(sessionId, fileKey)
          const base = old === undefined || old === null ? { trusted: true } : old
          libCommit(sessionId, {
            ...libOf(sessionId),
            [fileKey]: { ...base, title: typeof one.title === 'string' && one.title !== '' ? one.title : String(base.title === undefined ? '' : base.title), text: one.text, at: mtime > 0 ? mtime : Date.now(), sid: sessionId, mtime },
          })
        }
        runtime.docWhy = 'file-refresh'
        putDoc({
          sid: sessionId,
          key: 'file:' + sessionTail(sessionId) + '/' + String(one.file === undefined ? '' : one.file),
          title: typeof one.title === 'string' ? one.title : '',
          fileName: String(one.file === undefined ? '' : one.file),
          fileMtime: mtime,
          source: one.text,
          blocks,
          baseCount: blocks.length,
          local: false,
          appends: [],
        }, leavePick ? viewPatch(sessionId, null) : undefined)
      } catch (error) { /* 读不到就算了，下一拍再试 */ }
    }

    /* 本会话已经采纳过的聊天块。
       以前是**一个全局 Set + 一个 sid**：面板有两个实例（页签 + 嵌入窗）时，
       两边的 sessionId 不同 → 每边都把对边的记录清掉 → 聊天版本每拍重新采纳，
       把磁盘上的新内容顶回去（现象：doc_replace 改了文件，面板里还是旧标题），
       并且和文件刷新互相抢（现象：面板闪）。现在**按会话分开存**。 */
    const docAdoptedBySid = new Map()

    function adoptedSetOf(sessionId) {
      const key = typeof sessionId === 'string' && sessionId !== '' ? sessionId : ''
      let set = docAdoptedBySid.get(key)
      if (set === undefined) {
        set = new Set()
        /* 只留最近 8 个会话，防止无限增长。 */
        if (docAdoptedBySid.size > 8) docAdoptedBySid.clear()
        docAdoptedBySid.set(key, set)
      }
      return set
    }
    /* 流式生成判定：上一次扫到的正文 + 它连续稳定的拍数。 */
    let chatSeenText = ''
    let chatSeenTicks = 0
    /* 刚从聊天采纳/更新完的时间：这段时间内不理会「文件刷新」，等写盘的旧内容先落定。 */
    let docChatTouchedAt = 0
    /* 补两个被引用却从没定义的符号：以前 state.doc 为空时 tick 每拍在这里抛错，
       刷新根本走不到，「清理文档库」两个菜单项也会 ReferenceError。 */
    const docFileTried = new Set()
    /* 面板「换了一份文档」的次数：一直涨就说明还在切换循环里（调试用，静止时应停在个位数）。 */
    let docSwitchCount = 0

    /** 批注导出：一条一行，带原文、要求、状态和 AI 回复。 */
    function annotationsToMarkdown(list, title) {
      const rows = Array.isArray(list) ? list : []
      const head = '# 批注：' + (typeof title === 'string' && title !== '' ? title : '对话文档')
      const out = [head, '', '共 ' + String(rows.length) + ' 条 · 导出于 ' + new Date().toISOString().slice(0, 16).replace('T', ' '), '']
      rows.forEach((entry, index) => {
        if (entry === null || entry === undefined) return
        const where = entry.target === 'doc'
          ? '第 ' + String((typeof entry.blockIndex === 'number' ? entry.blockIndex : 0) + 1) + ' 段'
          : (typeof entry.path === 'string' ? entry.path : '聊天')
        out.push('## ' + String(index + 1) + '. ' + where + ' · ' + String(entry.status === undefined ? '' : entry.status))
        out.push('')
        out.push('> ' + String(entry.quote === undefined ? '' : entry.quote).replace(/\n/gu, ' '))
        out.push('')
        out.push('**批注**：' + String(entry.note === undefined ? '' : entry.note))
        if (typeof entry.reply === 'string' && entry.reply.trim() !== '') {
          out.push('')
          out.push('**回复**：' + entry.reply.trim())
        }
        out.push('')
      })
      return out.join('\n')
    }

    /** CSV：字段里含逗号/引号/换行时按 RFC4180 转义。 */
    function annotationsToCsv(list) {
      const rows = Array.isArray(list) ? list : []
      const cell = (value) => {
        const text = String(value === undefined || value === null ? '' : value)
        return '"' + text.replace(/"/gu, '""') + '"'
      }
      const out = [['序号', '位置', '状态', '原文', '批注', '回复'].map(cell).join(',')]
      rows.forEach((entry, index) => {
        if (entry === null || entry === undefined) return
        const where = entry.target === 'doc'
          ? '第' + String((typeof entry.blockIndex === 'number' ? entry.blockIndex : 0) + 1) + '段'
          : (typeof entry.path === 'string' ? entry.path : '聊天')
        out.push([index + 1, where, entry.status, entry.quote, entry.note, entry.reply].map(cell).join(','))
      })
      return out.join('\r\n')
    }

    /** 批注状态 → 导出里给人看的中文。 */
    const STATUS_LABEL = { queued: '待发送', sent: '已发送', answered: '已回复', resolved: '已解决', failed: '没发出去' }

    /** 0.128 · UI ③：状态 → 给人看的字；认不出的原样返回（不吞掉新状态）。 */
    function statusLabelOf(status) {
      const key = String(status === undefined || status === null ? '' : status)
      return Object.prototype.hasOwnProperty.call(STATUS_LABEL, key) ? STATUS_LABEL[key] : key
    }

    /** 0.136.2 · 线程卡认表格批注用「屏幕上正在显示的那份」：screenDoc 优先，旧调用方没传就退回 doc。 */
    function screenDocOf(props) {
      if (props === null || props === undefined) return null
      if (props.screenDoc !== null && props.screenDoc !== undefined) return props.screenDoc
      return props.doc === undefined ? null : props.doc
    }

    /** 0.136 · md 表格格内批注的 locator 片段：有格坐标才给（展开进 runtime.target / addAnnotation 的入参），没有就是空对象。 */
    function mdCellLocator(blockIndex, startChar, endChar, cell) {
      if (cell === null || cell === undefined || !Number.isInteger(cell.row) || !Number.isInteger(cell.col)) return {}
      return { locator: { kind: 'md', blockIndex, startChar, endChar, cell: { row: cell.row, col: cell.col } } }
    }

    /** 0.135 · 这条 md 批注挂在一个表格块上（按卡片对着的那份文档的 blocks[blockIndex] 判）。 */
    function tableEntryOf(entry, doc) {
      if (entry === null || entry === undefined || doc === null || doc === undefined || !Array.isArray(doc.blocks)) return false
      if (entry.locator !== null && entry.locator !== undefined && entry.locator.kind !== undefined && entry.locator.kind !== 'md') return false
      const index = typeof entry.blockIndex === 'number' ? entry.blockIndex : -1
      const block = index >= 0 ? doc.blocks[index] : undefined
      return block !== undefined && block !== null && block.kind === 'table'
    }

    /** 0.133.5 · 「只看当前文档」：这条批注挂在这份文档上（ref.fileKey 或 docKey 任一对上）。主对话批注、key 为空都算不在。 */
    function entryOnDoc(entry, docKey) {
      if (entry === null || entry === undefined || entry.target !== 'doc') return false
      if (typeof docKey !== 'string' || docKey === '') return false
      const fileKey = entry.ref !== null && entry.ref !== undefined && typeof entry.ref.fileKey === 'string' ? entry.ref.fileKey : ''
      const own = typeof entry.docKey === 'string' ? entry.docKey : ''
      return fileKey === docKey || own === docKey
    }

    /** 这条批注是不是挂在这份文件的单元格上（先认 ref.fileKey，旧条目认 docKey）。 */
    function isCellAnnotationOf(entry, docKey) {
      if (entry === null || entry === undefined || entry.target !== 'doc') return false
      const loc = entry.locator
      if (loc === null || loc === undefined || loc.kind !== 'cell') return false
      const key = entry.ref !== null && entry.ref !== undefined && typeof entry.ref.fileKey === 'string' && entry.ref.fileKey !== ''
        ? entry.ref.fileKey
        : (typeof entry.docKey === 'string' ? entry.docKey : '')
      return key !== '' && key === docKey
    }

    /**
     * 0.116 · 表格批注导出（批注.csv）：列 `文件,工作表,单元格,值,批注,状态,回复`；
     * 按工作表顺序 → 行 → 列 → 创建时间排序；UTF-8 带 BOM（Excel 直接双击不乱码）、CRLF、RFC 4180 转义。
     * 「值」取文件里现在的值（读不到就用批注当时的引文）。
     */
    function cellAnnotationsToCsv(list, doc) {
      const key = doc !== null && doc !== undefined && typeof doc.key === 'string' ? doc.key : ''
      const name = doc !== null && doc !== undefined && typeof doc.fileName === 'string' ? doc.fileName : ''
      const model = doc !== null && doc !== undefined ? doc.model : null
      const sheets = model !== null && model !== undefined && Array.isArray(model.sheets)
        ? model.sheets
        : [{ name: '', rows: model !== null && model !== undefined && Array.isArray(model.rows) ? model.rows : [] }]
      const order = new Map(sheets.map((sheet, index) => [String(sheet.name), index]))
      const rowsOf = sheetName => {
        const hit = sheets.find(sheet => String(sheet.name) === sheetName)
        return hit === undefined ? [] : hit.rows
      }
      const cell = (value) => {
        const text = String(value === undefined || value === null ? '' : value)
        return /[",\r\n]/u.test(text) || /^\s|\s$/u.test(text) ? '"' + text.replace(/"/gu, '""') + '"' : text
      }
      const picked = (Array.isArray(list) ? list : []).filter(entry => isCellAnnotationOf(entry, key))
      picked.sort((a, b) => {
        const sa = order.has(a.locator.sheet) ? order.get(a.locator.sheet) : 9999
        const sb = order.has(b.locator.sheet) ? order.get(b.locator.sheet) : 9999
        if (sa !== sb) return sa - sb
        if (a.locator.row !== b.locator.row) return a.locator.row - b.locator.row
        if (a.locator.col !== b.locator.col) return a.locator.col - b.locator.col
        return String(a.createdAt).localeCompare(String(b.createdAt))
      })
      const out = [['文件', '工作表', '单元格', '值', '批注', '状态', '回复'].join(',')]
      for (const entry of picked) {
        const loc = entry.locator
        const sheetName = typeof loc.sheet === 'string' ? loc.sheet : ''
        const rows = rowsOf(sheetName)
        const now = Array.isArray(rows) && Array.isArray(rows[loc.row]) && rows[loc.row][loc.col] !== undefined
          ? String(rows[loc.row][loc.col])
          : String(entry.quote === undefined ? '' : entry.quote)
        const thread = Array.isArray(entry.thread) ? entry.thread : []
        const lastAi = thread.filter(item => item !== null && item !== undefined && item.who === 'ai').slice(-1)[0]
        const reply = typeof entry.reply === 'string' && entry.reply !== '' ? entry.reply : (lastAi === undefined ? '' : lastAi.text)
        out.push([name, sheetName, cellLabel(loc.row, loc.col), now, entry.note,
          STATUS_LABEL[entry.status] || String(entry.status || ''), reply].map(cell).join(','))
      }
      return '﻿' + out.join('\r\n') + '\r\n'
    }

    /** 导出文件名：`<原名去扩展> · 批注.csv`。 */
    function cellExportName(fileName) {
      const base = String(fileName === undefined || fileName === null ? '' : fileName).replace(/\.[^./\\]+$/u, '')
      return (base === '' ? '表格' : base) + ' · 批注.csv'
    }

    /* ---------------------------------------------------------------- 0.133 · 「改后.xlsx」 */

    /**
     * 表格格子回复里的新值：最后一处「新文：X」那一行的 X（去掉包着的引号 / 反引号 / 加粗）；没有就 ''。
     * 只给单元格批注用——md 段落仍走原来那条（至少 4 个字），两条规则分开，不互相放宽。
     */
    function cellSuggestionOf(text) {
      const lines = String(text === undefined || text === null ? '' : text).split('\n')
      for (let i = lines.length - 1; i >= 0; i -= 1) {
        const at = lines[i].lastIndexOf('新文')
        if (at < 0) continue
        const m = /^新文(?:\*\*)?[:：](?:\*\*)?[ \t]*(.*)$/u.exec(lines[i].slice(at))
        if (m === null) continue
        let value = m[1].trim()
        value = value.replace(/^[「“"'`*]+/u, '').replace(/[」”"'`*。]+$/u, '').trim()
        return value.length > 0 && value.length <= 1000 ? value : ''
      }
      return ''
    }

    /** 宿主跳过原因 → 给人看的字（跳过清单里的「原因」列）。 */
    const XLSX_SKIP_REASON = {
      'bad-ref': '格子位置不对',
      'no-sheet': '原表里找不到这个工作表',
      'no-cell': '原表里没有这个格子（空格子没写过）',
      merged: '在合并单元格里（不是左上角）',
      formula: '格子是公式，不覆盖（要改请在 Excel 里改）',
      date: '格子是日期格式，暂不写',
      same: '新值和原值一样',
      empty: '新值是空的',
      'bad-char': '新值里有表格存不了的控制字符',
      duplicate: '同一格重复',
    }

    /**
     * 这份表格上的格子批注 → { edits, skipped }。
     * 写：状态是「已回复 / 已解决」且有新值（suggested）；同一格多条结论一致就合成一条，不一致整格跳过。
     * 其余全部进 skipped（每条批注要么写进去、要么在清单里，不悄悄丢）。
     */
    function planXlsxExport(list, doc) {
      const key = doc !== null && doc !== undefined && typeof doc.key === 'string' ? doc.key : ''
      const edits = []
      const skipped = []
      const groups = new Map()
      const picked = (Array.isArray(list) ? list : []).filter(entry => isCellAnnotationOf(entry, key))
      for (const entry of picked) {
        const loc = entry.locator
        const base = {
          id: entry.id,
          sheet: typeof loc.sheet === 'string' ? loc.sheet : '',
          row: loc.row,
          col: loc.col,
          note: String(entry.note === undefined || entry.note === null ? '' : entry.note),
          value: typeof entry.suggested === 'string' ? entry.suggested.trim() : '',
        }
        if (entry.status === 'queued') { skipped.push({ ...base, reason: '还没发出去' }); continue }
        if (entry.status === 'sent') { skipped.push({ ...base, reason: '还没收到回复' }); continue }
        if (entry.status === 'failed') { skipped.push({ ...base, reason: '没发出去' }); continue }
        if (entry.status !== 'answered' && entry.status !== 'resolved') {
          skipped.push({ ...base, reason: '状态认不出：' + String(entry.status) })
          continue
        }
        if (base.value === '') { skipped.push({ ...base, reason: '回复里没有「新文：」' }); continue }
        const cellKey = base.sheet + '\u0000' + String(base.row) + ':' + String(base.col)
        const group = groups.get(cellKey)
        if (group === undefined) groups.set(cellKey, [base])
        else group.push(base)
      }
      for (const group of groups.values()) {
        const values = new Set(group.map(one => one.value))
        if (values.size > 1) {
          for (const one of group) skipped.push({ ...one, reason: '同一格有不同的新值（删掉其中一条再导出）' })
          continue
        }
        const first = group[0]
        edits.push({ id: first.id, ids: group.map(one => one.id), sheet: first.sheet, row: first.row, col: first.col, value: first.value, notes: group.map(one => one.note) })
      }
      return { edits, skipped }
    }

    /** 跳过清单.csv：列 `文件,工作表,单元格,原因,批注,新值`；UTF-8 带 BOM、CRLF、RFC 4180 转义；按工作表 → 行 → 列排。 */
    function xlsxSkipListCsv(fileName, skipped) {
      const cell = (value) => {
        const text = String(value === undefined || value === null ? '' : value)
        return /[",\r\n]/u.test(text) || /^\s|\s$/u.test(text) ? '"' + text.replace(/"/gu, '""') + '"' : text
      }
      const rows = (Array.isArray(skipped) ? skipped : []).slice().sort((a, b) => (
        String(a.sheet).localeCompare(String(b.sheet)) || (a.row - b.row) || (a.col - b.col)
      ))
      const out = [['文件', '工作表', '单元格', '原因', '批注', '新值'].join(',')]
      for (const one of rows) {
        const at = Number.isInteger(one.row) && Number.isInteger(one.col) ? cellLabel(one.row, one.col) : ''
        out.push([fileName, one.sheet, at, one.reason, one.note, one.value].map(cell).join(','))
      }
      return '﻿' + out.join('\r\n') + '\r\n'
    }

    /** `<原名去扩展> · 改后.xlsx` / `<原名去扩展> · 跳过清单.csv`；.xlsm 保留 .xlsm（带宏的包改成 .xlsx，Excel 会拒开）。 */
    function xlsxExportNames(fileName) {
      const raw = String(fileName === undefined || fileName === null ? '' : fileName)
      const base = raw.replace(/\.[^./\\]+$/u, '')
      const stem = base === '' ? '表格' : base
      const ext = /\.xlsm$/iu.test(raw) ? '.xlsm' : '.xlsx'
      return { xlsx: stem + ' · 改后' + ext, skip: stem + ' · 跳过清单.csv' }
    }

    /** 一句话汇总（面板提示）：写入/跳过数 + 前几条跳过原因——第二个文件被浏览器拦了也能在这里看到。 */
    function xlsxExportSummary(written, skipped) {
      const head = '改后.xlsx：写入 ' + String(written) + ' 格，跳过 ' + String(skipped.length) + ' 格'
      if (skipped.length === 0) return head
      const some = skipped.slice(0, 4).map(one => (
        (Number.isInteger(one.row) && Number.isInteger(one.col) ? cellLabel(one.row, one.col) : '?') + ' ' + one.reason
      ))
      return head + '（' + some.join('；') + (skipped.length > 4 ? '；…' : '') + '，全部见「跳过清单.csv」）'
    }

    /** 把一段字节存成本地文件（Blob + a.click，同 downloadText）。 */
    function downloadBytes(name, bytes, mime) {
      try {
        const blob = new Blob([bytes], { type: mime })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = name
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        setTimeout(() => URL.revokeObjectURL(url), 4000)
        return true
      } catch (error) {
        return false
      }
    }

    function base64ToBytes(text) {
      const raw = atob(String(text))
      const bytes = new Uint8Array(raw.length)
      for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i)
      return bytes
    }

    /**
     * 0.133.4 · 第 6 条：线程卡上的一句「导出时会怎样」——写与不写都说清原因，让因果可见。
     * 只对 xlsx 上的格子批注、且卡片对着的正是这份表格时给；否则 ''（卡片不显示这一行）。
     * 客户端能先看出来的都先判（状态 / 没新值 / 冲突 / 公式 / 合并 / 和原值一样）；
     * 日期格、原表没有这个格子只有宿主读原文件才知道，所以写的那句末尾注明「以导出时的检查为准」。
     */
    function cellExportVerdict(entry, doc, list) {
      if (entry === null || entry === undefined || doc === null || doc === undefined) return ''
      if (!isCellAnnotationOf(entry, typeof doc.key === 'string' ? doc.key : '')) return ''
      const isXlsx = doc.fileKind === 'xlsx' || /\.xls[xm]$/iu.test(String(doc.fileName || ''))
      if (!isXlsx) return ''
      const plan = planXlsxExport(list, doc)
      const loc = entry.locator
      const ref = cellLabel(loc.row, loc.col)
      const skip = plan.skipped.find(one => one.id === entry.id)
      if (skip !== undefined) {
        const hint = skip.reason === '回复里没有「新文：」' ? '（要写的话，请 AI 在回复最后单独写一行「新文：新值」）' : ''
        return '导出时会跳过 ' + ref + '：' + skip.reason + hint
      }
      const edit = plan.edits.find(one => one.ids.includes(entry.id))
      if (edit === undefined) return ''
      const sheets = doc.model !== null && doc.model !== undefined && Array.isArray(doc.model.sheets) ? doc.model.sheets : []
      const sheetName = typeof loc.sheet === 'string' ? loc.sheet : ''
      const sheet = sheetName === '' ? sheets[0] : sheets.find(one => one.name === sheetName)
      if (sheet !== undefined) {
        if (sheet.formulas !== undefined && sheet.formulas !== null && typeof sheet.formulas[ref] === 'string') {
          return '导出时会跳过 ' + ref + '：' + XLSX_SKIP_REASON.formula
        }
        const merged = (Array.isArray(sheet.merges) ? sheet.merges : []).some((range) => {
          const [a, b] = String(range).split(':')
          const from = parseCellRef(a)
          const to = parseCellRef(b === undefined ? a : b)
          if (from === null || to === null) return false
          const inside = loc.row >= from.row && loc.row <= to.row && loc.col >= from.col && loc.col <= to.col
          return inside && !(loc.row === from.row && loc.col === from.col)
        })
        if (merged) return '导出时会跳过 ' + ref + '：' + XLSX_SKIP_REASON.merged
        const now = Array.isArray(sheet.rows) && Array.isArray(sheet.rows[loc.row]) && sheet.rows[loc.row][loc.col] !== undefined
          ? String(sheet.rows[loc.row][loc.col]) : ''
        if (now === edit.value) return '导出时会跳过 ' + ref + '：' + XLSX_SKIP_REASON.same
      }
      return '导出改后.xlsx 时会写 ' + ref + ' → ' + edit.value + '（以导出时的检查为准）'
    }

    let xlsxExporting = false

    /**
     * 导出「改后.xlsx」：宿主只读原文件、回改好的字节；先下 xlsx，隔 300ms 再下跳过清单。
     * 自检不过 / 宿主报错：不下载任何 xlsx，只报原因。全程 try/catch，失败不影响面板。
     * @returns {Promise<string>} 给面板看的一句话
     */
    async function exportEditedXlsx(sessionId, doc) {
      if (xlsxExporting) return '正在导出，稍等'
      xlsxExporting = true
      runtime.skipList = null
      try {
        const fileName = doc !== null && doc !== undefined && typeof doc.fileName === 'string' ? doc.fileName : ''
        if (fileName === '' || typeof sessionId !== 'string' || sessionId === '') return '导出失败：不知道是哪份文件'
        const names = xlsxExportNames(fileName)
        const plan = planXlsxExport(itemsOf(sessionId), doc)
        const skipped = plan.skipped.slice()
        let written = 0
        if (plan.edits.length > 0) {
          const response = await fetch('/annotate-file/export-xlsx', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              sid: sessionId,
              path: fileName,
              edits: plan.edits.map(one => ({ id: one.id, sheet: one.sheet, row: one.row, col: one.col, value: one.value })),
            }),
          })
          const data = await response.json()
          if (data === null || data.ok !== true) {
            const why = data === null ? '' : String(data.reason === undefined ? '' : data.reason)
            const detail = data !== null && typeof data.detail === 'string' && data.detail !== '' ? '（' + data.detail + '）' : ''
            logLine('改后.xlsx 失败：' + why + detail)
            return why === 'write-check-failed'
              ? '没导出：写完自检不通过' + detail + '，没有生成文件，原表没动'
              : '没导出：' + (why === '' ? '未知原因' : why) + '，原表没动'
          }
          const byId = new Map(plan.edits.map(one => [one.id, one]))
          for (const one of Array.isArray(data.skipped) ? data.skipped : []) {
            const edit = byId.get(one.id)
            if (edit === undefined) continue
            const reason = XLSX_SKIP_REASON[one.reason] || String(one.reason)
            edit.ids.forEach((id, index) => skipped.push({
              id, sheet: edit.sheet, row: edit.row, col: edit.col, note: edit.notes[index], value: edit.value, reason,
            }))
          }
          written = Array.isArray(data.written) ? data.written.length : 0
          if (written > 0 && typeof data.data === 'string' && data.data !== '') {
            const ok = downloadBytes(names.xlsx, base64ToBytes(data.data), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            if (!ok) return '没导出：浏览器没让下载，原表没动'
          }
        }
        /* 0.133.9：跳过清单另存一份在内存里，面板提示上给「下载跳过清单」按钮——
           连着两次下载，浏览器可能拦掉第二个；拦了就让用户自己点一下（用户亲手点一般不会被拦）。 */
        let skipEntry = null
        if (skipped.length > 0) {
          const text = xlsxSkipListCsv(fileName, skipped)
          skipEntry = { name: names.skip, text, notice: '' }
          runtime.skipList = skipEntry
          if (written > 0) window.setTimeout(() => downloadText(names.skip, text, 'text/csv'), 300)
          else downloadText(names.skip, text, 'text/csv')
        }
        const message = written === 0
          ? '没有可写的格子，没生成改后.xlsx' + (skipped.length > 0 ? '；' + xlsxExportSummary(0, skipped).replace(/^改后\.xlsx：写入 0 格，/u, '') : '')
          : xlsxExportSummary(written, skipped)
        if (skipEntry !== null) skipEntry.notice = message
        return message
      } catch (error) {
        console.warn('[annotate] 改后.xlsx 导出失败', error)
        return '没导出：' + (error instanceof Error ? error.message : String(error)) + '，原表没动'
      } finally {
        xlsxExporting = false
      }
    }

    /** 文档「看过了」的标记：内容戳（编辑时间 + 块数）变了才算新内容。 */
    function docStampOf(doc) {
      if (doc === null || doc === undefined) return ''
      const at = typeof doc.editedAt === 'number' ? doc.editedAt : 0
      const count = Array.isArray(doc.blocks) ? doc.blocks.length : 0
      return String(at) + '|' + String(count)
    }

    /** 调试开关：本机 localStorage 里 `dsh-annotate/debug` = `1` 时才显示诊断数字。 */
    function debugTraceOn() {
      try {
        return window.localStorage.getItem('dsh-annotate/debug') === '1'
      } catch (error) {
        return false
      }
    }
    /** 当前文档的块（批注面板判断「原文还在不在」用同一份）。 */
    function docBlocksNow(sessionId) {
      /* 0.128.2：按会话取「这个会话自己那份」（runtime.docBySid），不再直接读全局 state.doc——
         两个会话的面板同时开着时，全局那份可能是别人的，卡片会误报「原文已改」。
         不传 sessionId 时保持旧行为（全局那份）。 */
      const doc = docForSession(sessionId)
      if (isFileDoc(doc)) return fileDocBlocks(doc)
      if (doc === null || doc === undefined || Array.isArray(doc.blocks) !== true) return []
      return doc.blocks
    }

    /** 0.128.2：某个会话当前的文档——先它自己那份（docBySid），再全局那份（必须属于它）；都不是就 null。 */
    function docForSession(sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return state.doc === undefined ? null : state.doc
      const own = runtime.docBySid[sessionId]
      if (own !== undefined && own !== null && docBelongsTo(own, sessionId)) return own
      if (state.doc !== null && state.doc !== undefined && docBelongsTo(state.doc, sessionId)) return state.doc
      return null
    }

    /* ---- 0.138 · A4f：「正在看哪一份历史版」按会话存（state.docViews[sid] = { key, text, title, sid }）----
       以前是全局一个 docPick + 一个 docView：在 X 会话里看着历史版切到 Y，Y 的围栏文档就不被采纳（被 X 的 pick 挡住）；
       别的会话来了新文档，又会把 X 正在看的历史版清掉。现在各看各的，读写都经过下面三个函数。 */

    /** 这个会话正在看的历史版快照；没在看就是 null。 */
    function docViewOf(sessionId) {
      const views = state === null || state === undefined ? null : state.docViews
      if (views === null || views === undefined || typeof sessionId !== 'string' || sessionId === '') return null
      const view = views[sessionId]
      return view === null || view === undefined ? null : view
    }

    /** 这个会话正在看的历史版的键；没在看就是空串。 */
    function pickOf(sessionId) {
      const view = docViewOf(sessionId)
      return view === null || typeof view.key !== 'string' ? '' : view.key
    }

    /** 改这个会话的历史版视图（view 为 null = 回到最新）要提交的那一小块 state；别的会话的不动。 */
    function viewPatch(sessionId, view) {
      const next = { ...(state === null || state === undefined || state.docViews === null || state.docViews === undefined ? {} : state.docViews) }
      if (typeof sessionId !== 'string' || sessionId === '') return { docViews: next }
      if (view === null || view === undefined) delete next[sessionId]
      else next[sessionId] = view
      return { docViews: next }
    }

    /**
     * 0.128.2 · 纯函数：结论写回只认「面板上正在看的那份」。
     * - 没传文档 / 文档不属于这个会话 → 拒绝；
     * - 这条批注记着自己挂在哪份（ref.fileKey，旧条目看 docKey），和眼前这份对不上 → 拒绝（文档已经换了）；
     * - 都对上 → 放行。
     * @returns {{ ok: true, doc: object } | { ok: false, hint: string }}
     */
    function writeBackDocFor(shownDoc, entry, sessionId) {
      if (shownDoc === null || shownDoc === undefined || typeof shownDoc.source !== 'string') {
        return { ok: false, hint: '当前没有打开的文档，没法写回' }
      }
      if (docBelongsTo(shownDoc, sessionId) !== true) {
        return { ok: false, hint: '这份文档不属于当前会话，写回取消' }
      }
      const one = entry === null || entry === undefined ? {} : entry
      const own = one.ref !== null && one.ref !== undefined && typeof one.ref.fileKey === 'string' && one.ref.fileKey !== ''
        ? one.ref.fileKey
        : (typeof one.docKey === 'string' ? one.docKey : '')
      const shownKey = typeof shownDoc.key === 'string' ? shownDoc.key : ''
      if (own !== '' && shownKey !== '' && own !== shownKey) {
        return { ok: false, hint: '这份文档已经换了，写回取消' }
      }
      return { ok: true, doc: shownDoc }
    }

    /** 整篇里是否还能找到这句原文（逐字，找不到再用模糊匹配兜一次）。 */
    function quoteInDocBlocks(blocks, quote) {
      const needle = String(quote === undefined || quote === null ? '' : quote).trim()
      if (needle === '') return false
      const list = Array.isArray(blocks) ? blocks : []
      for (const block of list) {
        const text = block === null || block === undefined ? '' : block.text
        /* 0.135：表格块先按「格之间 ` | `、行之间换行」的纯文本找（跨格、跨行、带行内格式的格子都认得出），
           再退回这个块的 text 找（解析后的块文本，不是 md 源码；0.135 的口径更正），两边任一命中都算还在。 */
        if (block !== null && block !== undefined && block.kind === 'table') {
          const plain = tablePlainText(block)
          if (plain !== '' && (plain.indexOf(needle) >= 0 || fuzzyQuoteInBlock(plain, needle) !== null)) return true
        }
        if (typeof text !== 'string' || text === '') continue
        if (text.indexOf(needle) >= 0) return true
        if (fuzzyQuoteInBlock(text, needle) !== null) return true
      }
      return false
    }

    /**
     * 给「改过几个字」的引文找区间：先逐字找，找不到就取引文与正文的**最长公共子串**当锚点，
     * 再把区间按引文长度展开。这样区间一定落在被改的那句上，不会把整段涂掉。
     * 返回 null 表示完全没有共同片段（真失效）。
     */
    function anchorSpanFor(text, quote) {
      const body = String(text === undefined || text === null ? '' : text)
      const needle = String(quote === undefined || quote === null ? '' : quote).trim()
      if (body === '' || needle === '') return null
      const at = body.indexOf(needle)
      if (at >= 0) return { from: at, to: at + needle.length, exact: true }
      /* 最长公共子串（引文里连续出现在正文中的那一段）：记录它在引文里的位置和正文里的位置。 */
      let bestLen = 0
      let bestInQuote = -1
      let bestInBody = -1
      for (let start = 0; start < needle.length; start += 1) {
        for (let length = needle.length - start; length > bestLen; length -= 1) {
          const piece = needle.slice(start, start + length)
          const hit = body.indexOf(piece)
          if (hit < 0) continue
          bestLen = length
          bestInQuote = start
          bestInBody = hit
          break
        }
      }
      if (bestLen < 2) return null
      /* 把区间从公共片段左右各补到引文长度：左边补回 bestInQuote 个字，右边补足剩下的。 */
      let from = bestInBody - bestInQuote
      if (from < 0) from = 0
      const to = Math.min(body.length, from + needle.length)
      return { from, to, exact: false }
    }

    /**
     * 「结论回写」的计划：把批注的回答写回文档。
     *   mode = 'replace'：用回答替换被批注的那句（改稿）
     *   mode = 'append' ：把那句所在段之后插入回答（补一段）
     * 纯函数，方便离线断言。返回 null 表示找不到那句原文。
     */
    function planWriteBack(source, quote, reply, mode, blockKind) {
      const text = String(source === undefined || source === null ? '' : source)
      const body = String(reply === undefined || reply === null ? '' : reply).trim()
      const needle = String(quote === undefined || quote === null ? '' : quote).trim()
      if (text === '' || body === '' || needle === '') return null
      /* 代码块 / 图卡 / 表格里不能写：往里插 `\n\n` 会把围栏或表格拆坏（子代理实测：
         代码块里插入后变成 ```js…R…``` 两个围栏）。 */
      if (blockKind === 'code' || blockKind === 'svg' || blockKind === 'table') return null
      /* 引文在全文出现多次时**拒绝**：光靠 quote 会改到第一处（子代理反例：
         `# 方案` 里有两句「默认用 J8」，标后一句却改了前一句）。 */
      const first = text.indexOf(needle)
      let anchor = null
      if (first >= 0) {
        if (text.indexOf(needle, first + 1) >= 0) return null
        anchor = { from: first, to: first + needle.length }
      } else {
        anchor = anchorSpanFor(text, needle)
        /* 模糊锚点要求至少重合一半，否则宁可拒绝也不乱改。 */
        if (anchor === null || (anchor.to - anchor.from) < Math.max(4, Math.ceil(needle.length / 2))) return null
        if (text.indexOf(text.slice(anchor.from, anchor.to), anchor.to) >= 0) return null
      }
      if (mode === 'append') {
        let end = text.indexOf('\n\n', anchor.to)
        if (end < 0) end = text.length
        return { text: text.slice(0, end) + '\n\n' + body + text.slice(end), from: anchor.from, to: anchor.to }
      }
      /* 替换时把**紧跟在引文后面的标点**一起吃掉：
         批注引文通常不带句号，只换到「：」就把「。」留在原地
         （2026-11-26 实测：回答以「：」结尾，拼出来是「：。」）。
         回答以**任何**标点结尾都算（冒号也一样）：否则「…重新定位：」+ 原句号
         又变成「：。」——这正是 0.102 没盖住的那种。 */
      let endAt = anchor.to
      const tail = text.slice(endAt, endAt + 1)
      const puncts = '。．.，,；;：:！!？?、'
      if (puncts.indexOf(tail) >= 0 && puncts.indexOf(body.slice(-1)) >= 0) endAt += 1
      return { text: text.slice(0, anchor.from) + body + text.slice(endAt), from: anchor.from, to: endAt }
    }

    /**
     * 把回答收拾成引用块：每行前面加 `> `，空行变成 `>`。
     * 追加进文档时用它，好处是「这是批注结论」和正文一眼可分，也不破坏原有段落结构。
     */
    function asBlockquote(reply) {
      const lines = String(reply === undefined || reply === null ? '' : reply).trim().split(/\r?\n/u)
      return lines.map(line => (line.trim() === '' ? '>' : '> ' + line)).join('\n')
    }

    /**
     * 按标题后缀给个类型图标（0.124.1 起分得更细）。
     * 用几何符号而不是 emoji：面板是等宽叠字环境，emoji 会跳字体、行高也不稳。
     */
    function typeIconOf(title) {
      const text = String(title === undefined || title === null ? '' : title)
      /* 表格：能看到格子 */
      if (/\.(xlsx|xls|csv|tsv)$/iu.test(text)) return '\u25A6'
      /* 幻灯片：两个叠起来的矩形 */
      if (/\.(pptx|ppt|key)$/iu.test(text)) return '\u25EB'
      /* Word / PDF：一页带折角 */
      if (/\.(docx|doc|pdf)$/iu.test(text)) return '\u25A5'
      /* 代码：比文档多一道斜杠，和 md 区分开 */
      if (/\.(js|mjs|cjs|ts|tsx|jsx|json|py|ps1|sh|bat|cmd|css|html|yml|yaml|toml|sql|go|rs|java|c|cc|cpp|h|hpp|lua|rb|php)$/iu.test(text)) return '\u2318'
      /* 纯文本 / 日志：几条横线 */
      if (/\.(txt|log|ini|cfg|conf|env)$/iu.test(text)) return '\u2261'
      /* 图片 */
      if (/\.(png|jpe?g|gif|webp|svg|bmp)$/iu.test(text)) return '\u25E7'
      return '\u25A4'
    }

    /** 存一段文本到本地文件（导出用；和下载 PNG 同一套 Blob + a.click）。 */
    function downloadText(name, text, mime) {
      try {
        const blob = new Blob([text], { type: mime + ';charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = name
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        setTimeout(() => URL.revokeObjectURL(url), 2000)
        return true
      } catch (error) {
        return false
      }
    }

    /* ---------------------------------------------------------------- 文档「谁说了算」判据 */
    /*
     * 三条路径都会想改 state.doc：聊天扫描（每 300ms）、文件刷新（每 3s）、本地编辑。
     * 以前刷新的闸门比较的是两套永不相等的东西——聊天块给 `blk12#0`，文件给 `file:…/x.md`
     * ——于是每 3 秒无条件切一枪，切完又写盘刷新 mtime，聊天侧再切回来：面板就来回跳。
     * 现在把判据抽成纯函数（离线可测），规则见下。
     */
    function shouldTakeFile(file, current, pick) {
      if (file === null || file === undefined || file.ok !== true) return false
      if (typeof file.text !== 'string' || file.text === '') return false
      if (pick !== '' && pick !== undefined) return false            /* 正在看历史版，别抢 */
      if (current === null || current === undefined) return true     /* 面板还空着：可以认领 */
      if (current.local === true) return false                       /* 手改过：等用户点「载入最新版」 */
      if (current.source === file.text) return false                 /* 内容一样：不产生切换 */
      if (typeof current.fileName === 'string' && current.fileName !== '') {
        return current.fileName === file.file                        /* 只认同一个文件的更新 */
      }
      return file.title === current.title                            /* 首次认领必须同名文档 */
    }

    /** 0.138 · A1：标题 / 文件名压成可比的样子（去 .md、Windows 非法字符换 -、压空白、掐 40 字、小写）——和宿主 safeSegment 的结果对得上。 */
    function docTitleNorm(raw) {
      return String(raw === undefined || raw === null ? '' : raw)
        .replace(/\.md$/iu, '')
        /* eslint-disable-next-line no-control-regex */
        .replace(/[\\/:*?"<>|\u0000-\u001f]/gu, '-')
        .replace(/\s+/gu, ' ')
        .replace(/^[.\s-]+/u, '')
        .replace(/[.\s-]+$/u, '')
        .trim()
        .slice(0, 40)
        .toLowerCase()
    }

    /** 0.138 · A1：聊天块的标题（第一个标题行，没有就第一行非空文字），和采纳时起文件名用的是同一个算法。 */
    function chatTitleOf(text) {
      const body = String(text === undefined || text === null ? '' : text)
      const heading = /^#{1,6}\s*(.+)$/mu.exec(body)
      const plain = body.split('\n').filter(line => line.trim() !== '')[0] || '未命名文档'
      return (heading === null ? plain : heading[1]).replace(/[*`]/gu, '').trim().slice(0, 40)
    }

    /**
     * 0.138 · A1：第一次可见扫描时，哪些聊天块算「历史」（之后永不采纳）。纯函数。
     * 以前：当时在聊天里的全算。于是「围栏已经在聊天里、面板才第一次扫描」（自动打开正是这样）的那份文档
     * 永远不被采纳、不落盘（2026-11-30 真机：会话目录不存在）。
     * 现在：最新那一块（foundKey）如果**磁盘上没有同名文件**，就不算历史——它还没落过盘，采纳它不会盖掉任何东西。
     * 磁盘上已有同名文件的仍算历史（那多半是旧会话：磁盘上那份可能被工具改得比聊天里新）。
     * diskItems 不是数组（清单没拿到）时保守处理：全算历史，和以前一样。
     */
    function chatBaselineKeys(list, foundKey, diskItems) {
      const keys = new Set()
      const entries = Array.isArray(list) ? list : []
      for (const item of entries) {
        if (item !== null && item !== undefined && typeof item.key === 'string') keys.add(item.key)
      }
      if (typeof foundKey !== 'string' || foundKey === '') return keys
      keys.add(foundKey)
      if (Array.isArray(diskItems) !== true) return keys
      const found = entries.find(item => item !== null && item !== undefined && item.key === foundKey)
      const title = docTitleNorm(found === undefined ? '' : (typeof found.title === 'string' && found.title !== '' ? found.title : chatTitleOf(found.text)))
      if (title === '') return keys
      const onDisk = diskItems.some(item => item !== null && item !== undefined
        && (docTitleNorm(item.title) === title || docTitleNorm(item.file) === title))
      if (onDisk !== true) keys.delete(foundKey)
      return keys
    }

    /**
     * 这次扫到的聊天文档该怎么处理：
     *   'wait'   —— 正文还在变（流式生成中），先别动，否则每个 tick 换一次 = 面板闪
     *   'update' —— 同一块的内容变长/定稿：就地更新，别新建
     *   'adopt'  —— 新块：认领
     *   'skip'   —— 不该动（看历史版 / 手改过 / 已采纳过）
     */
    function chatDocAction(scanText, lastText, stableTicks, chatKey, adopted, current, pick, historical) {
      if (typeof scanText !== 'string' || scanText === '') return 'skip'
      if (scanText !== lastText) return 'wait'                      /* 内容还在变 */
      if (stableTicks < 1) return 'wait'                            /* 至少要连两拍一样 */
      if (pick !== '' && pick !== undefined) return 'skip'
      if (current !== null && current !== undefined && current.local === true) return 'skip'
      /* 启动那一刻聊天里已经存在的块是**历史**：它们不是「刚生成的那份」，
         拿它们当当前文档就会把面板钉在几小时前的旧文档上（2026-11-27 用户报的"右边没变化"）。
         只有页面加载之后新出现的块才允许被采纳。 */
      if (historical === true) return 'skip'
      const sameKey = current !== null && current !== undefined
        && String(current.key === undefined ? '' : current.key) === String(chatKey === undefined ? '' : chatKey)
      if (sameKey) return current.source === scanText ? 'skip' : 'update'
      return adopted.has(chatKey) !== true ? 'adopt' : 'skip'
    }
    /**
     * 磁盘上的文件和面板里这份不一样（且本地没在编辑）就该重读。
     * 与「正在看历史版」无关——历史版是快照视图，不该挡住文件更新；
     * 也不看 title/fileName（重启后这两个字段可能没有），只看内容。
     */
    /**
     * 要不要把这份文档写回磁盘。
     * 规则：**只有本地改过（local）或还没有对应文件时才写**。
     * 从聊天采纳、从文件读回来的内容一律不写——它们是「别人写的」，写回去会把外部改动顶掉。
     */
    function shouldWriteDoc(doc, currentSid) {
      if (doc === null || doc === undefined) return false
      if (typeof doc.source !== 'string' || doc.source === '') return false
      if (typeof doc.sid !== 'string' || doc.sid === '') return false
      /* 0.136.5：知道「当前会话」时，doc.sid 和它对不上就一律不写（双保险；主修在 load 里「藏着的实例不扫聊天」）。
         不传 currentSid 的调用方（老测试、没有会话上下文的地方）行为不变。 */
      if (typeof currentSid === 'string' && currentSid !== '' && doc.sid !== currentSid) return false
      if (doc.local === true) return true
      /* 白名单：只有「本会话聊天里真的扫到的那份」才允许落盘（origin 由聊天采纳时打上）。
         从文档库 / 磁盘采纳来的一律不写 —— 那正是副本自己繁殖、并且写到别人目录的来源
         （2026-11-27，Claude 审计指出 shouldWriteDoc 用排除法默认 true）。 */
      if (doc.origin === 'chat') return true
      return false
    }
    function shouldReloadFile(file, current, docEditing) {
      if (file === null || file === undefined || file.ok !== true) return false
      if (typeof file.text !== 'string' || file.text === '') return false
      if (docEditing === true) return false
      if (current === null || current === undefined) return true
      if (current.local === true) return false
      return current.source !== file.text
    }

    /**
     * 0.138.1 · F2 · 纯函数：当前文档（文件键）和库里那条正文不一样时，要不要按库里的重建。
     * 以前只要不一样就按库里的来。可是库里那条只在「字节数和磁盘对不上」时才重取：工具把文件改成**一样长**的内容
     * （真机：V1 → V2）时，文件刷新把面板换成新的，库里还是旧的，这道护栏 300 毫秒后又把旧的换回来，每 4 秒一个来回。
     * 现在：两边都记着版本戳、而且库里那条更旧，就不拿它盖当前文档。
     */
    function librarySyncWins(cur, entry) {
      if (cur === null || cur === undefined || entry === null || entry === undefined) return false
      if (typeof entry.text !== 'string' || entry.text === '' || entry.text === cur.source) return false
      const curMtime = typeof cur.fileMtime === 'number' ? cur.fileMtime : 0
      const libMtime = typeof entry.mtime === 'number' ? entry.mtime : 0
      if (curMtime > 0 && libMtime > 0 && libMtime + 1 < curMtime) return false
      return true
    }

    /** 0.138.1 · F2 · 纯函数：库里这条记着的版本戳比磁盘清单上的旧（字节数一样也算过期）。没记过版本戳的老条目不算。 */
    function libStaleByMtime(entry, item) {
      if (entry === null || entry === undefined || item === null || item === undefined) return false
      const libMtime = typeof entry.mtime === 'number' ? entry.mtime : 0
      const diskMtime = Number(item.mtime) || 0
      return libMtime > 0 && diskMtime > libMtime + 1
    }

    function shouldAdopt(chatKey, adopted, current, pick) {
      if (chatKey === '' || chatKey === undefined) return false
      if (pick !== '' && pick !== undefined) return false
      if (current !== null && current !== undefined && current.local === true) return false
      return adopted.has(chatKey) !== true                           /* 同一个块只采纳一次 */
    }
    /** 面板空着时从磁盘认领本会话最新一份；认领不到就算了（别写空文档）。 */
    async function restoreDocFromFile(sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return false
      const one = await readDocFile(sessionId)
      if (one === null || one === undefined) return false
      const current = docForSession(sessionId)
      if (current !== null && current !== undefined && current.local === true) return false
      if (current !== null && current !== undefined && typeof current.source === 'string'
        && current.source !== '' && shouldTakeFile({ ok: true, file: one.key, title: one.title, text: one.source }, current, pickOf(sessionId)) !== true) {
        return false
      }
      runtime.docWhy = 'file-restore'
      putDoc(one)
      return true
    }
    /** 写一个会话的批注列表（立刻落盘）。 */
    function putItems(sessionId, list) {
      commit({ sessions: { ...state.sessions, [sessionId]: list } }, true)
    }

    function itemsOf(sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return []
      const list = state.sessions[sessionId]
      return Array.isArray(list) ? list : []
    }

    function makeId() {
      return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
    }

    function resolveTarget(input) {
      if (input === null || typeof input !== 'object') return { target: 'chat' }
      if (input.target === 'doc') {
        return {
          target: 'doc',
          path: typeof input.path === 'string' ? input.path : '对话文档',
          blockIndex: typeof input.blockIndex === 'number' ? input.blockIndex : 0,
          startChar: typeof input.startChar === 'number' ? input.startChar : 0,
          endChar: typeof input.endChar === 'number' ? input.endChar : 0,
          /* 0.115：表格单元格 / 纯文本的位置；不给就在 addAnnotation 里按 md 段落补一份。 */
          locator: sanitizeLocator(input.locator),
        }
      }
      if (input.target !== 'file') return { target: 'chat' }
      const path = normalizePath(input.path)
      if (path === null) return { target: 'chat' }
      return {
        target: 'file',
        path,
        absPath: typeof input.absPath === 'string' ? input.absPath : '',
        lineStart: typeof input.lineStart === 'number' ? input.lineStart : null,
        lineEnd: typeof input.lineEnd === 'number' ? input.lineEnd : null,
        prefix: typeof input.prefix === 'string' ? input.prefix : '',
        suffix: typeof input.suffix === 'string' ? input.suffix : '',
        dirty: input.dirty === true,
      }
    }

    function decideKind(input, resolved) {
      /* 不再在前端猜“这是提问还是改动”：聊天是只读的只能问，其余交给模型判断。 */
      if (resolved.target === 'chat') return { kind: 'question', downgraded: true }
      return { kind: 'auto', downgraded: false }
    }

    function addAnnotation(sessionId, input) {
      const resolved = resolveTarget(input)
      /* 重划：把已有那条指到新的原文上，不再新建一条。 */
      if (resolved.target === 'file' && typeof state.reanchorId === 'string' && state.reanchorId !== '') {
        const targetId = state.reanchorId
        const list = itemsOf(sessionId)
        const existing = list.find(entry => entry.id === targetId)
        if (existing !== undefined) {
          const patched = {
            ...existing,
            path: resolved.path,
            quote: storeQuote(input.quote, 'file'),
            anchorState: 'ok',
            /* 锚点字段整体覆盖：新选区没有行号就删掉旧的，免得「新路径 + 旧行号」。 */
            absPath: resolved.absPath,
            lineStart: resolved.lineStart,
            lineEnd: resolved.lineEnd,
            prefix: resolved.prefix,
            suffix: resolved.suffix,
          }
          if (resolved.absPath === '') delete patched.absPath
          if (resolved.lineStart === null) delete patched.lineStart
          if (resolved.lineEnd === null) delete patched.lineEnd
          if (resolved.prefix === '') delete patched.prefix
          if (resolved.suffix === '') delete patched.suffix
          if (resolved.dirty === true) patched.dirty = true
          else delete patched.dirty
          /* 用户在重划时顺手写的话不能丢，追加到线程里。 */
          const note = String(input.note === undefined || input.note === null ? '' : input.note).trim()
          if (note !== '' && note !== existing.note) {
            const thread = Array.isArray(existing.thread) ? existing.thread.slice() : []
            thread.push({ who: 'me', text: note, at: new Date().toISOString() })
            patched.thread = thread
          }
          putItems(sessionId, list.map(entry => (entry.id === targetId ? patched : entry)))
          commit({ reanchorId: '', reanchorHint: '' })
          return { item: patched, downgraded: false, reanchored: true }
        }
      }
      const decided = decideKind(input, resolved)
      const item = {
        id: makeId(),
        target: resolved.target,
        kind: decided.kind,
        status: 'queued',
        anchorState: resolved.target === 'chat'
          ? 'n/a'
          : (resolved.target === 'doc' || resolved.lineStart !== null ? 'ok' : 'unset'),
        quote: storeQuote(input.quote, resolved.target),
        note: String(input.note),
        createdAt: new Date().toISOString(),
      }
      if (resolved.target === 'doc') {
        item.path = resolved.path
        item.blockIndex = resolved.blockIndex
        item.startChar = resolved.startChar
        item.endChar = resolved.endChar
        /* 批注挂在哪一份文档上：看历史版时写它的 key 和标题，正文里只在那份上着色，发出去的也是那份的名字。 */
        const pickKey = pickOf(sessionId)
        const library = libOf(sessionId)
        /* 0.128.1：面板把「屏幕上正在看的那份」的 key 显式传进来（input.docKey）。
           0.121.2 起每个会话的面板读自己那份（runtime.docBySid），全局 state.doc 可能是另一个会话的文档；
           以前这里只认 state.doc.key，两个会话的面板同时开着时，批注存进去了却挂在别人的文档键上，
           抽屉和计数按「我这份」过滤 → 看起来「预批注没存上」（2026-11-29 实测）。 */
        const shownKey = typeof input.docKey === 'string' ? input.docKey : ''
        if (pickKey !== '' && library[pickKey] !== undefined && (shownKey === '' || shownKey === pickKey)) {
          item.docKey = pickKey
          if (typeof library[pickKey].title === 'string' && library[pickKey].title !== '') {
            item.path = library[pickKey].title
          }
        } else if (shownKey !== '') {
          item.docKey = shownKey
        } else if (state.doc !== null && typeof state.doc.key === 'string' && state.doc.key !== '') {
          item.docKey = state.doc.key
        }
        /* 0.115：新建批注一律写 ref + locator（与 docKey 并存一个版本）。 */
        item.ref = { sid: String(sessionId === undefined || sessionId === null ? '' : sessionId), fileKey: typeof item.docKey === 'string' ? item.docKey : '' }
        item.locator = resolved.locator !== null && resolved.locator !== undefined
          ? resolved.locator
          : { kind: 'md', blockIndex: resolved.blockIndex, startChar: resolved.startChar, endChar: resolved.endChar }
      }
      if (resolved.target === 'file') {
        item.path = resolved.path
        if (resolved.absPath !== '') item.absPath = resolved.absPath
        if (resolved.lineStart !== null) item.lineStart = resolved.lineStart
        if (resolved.lineEnd !== null) item.lineEnd = resolved.lineEnd
        if (resolved.prefix !== '') item.prefix = resolved.prefix
        if (resolved.suffix !== '') item.suffix = resolved.suffix
        if (resolved.dirty === true) item.dirty = true
      }
      if (decided.downgraded === true) item.downgraded = true
      item.thread = [{ who: 'me', text: String(input.note), at: item.createdAt }]
      putItems(sessionId, [...itemsOf(sessionId), item])
      return { item, downgraded: decided.downgraded }
    }

    /**
     * 0.124 · A3：把「没发出去」的批注放回待发送，下次点发送时会重新进批次。
     * 发送相关的记账字段（sentAt / sentBatch / slot / sentTail / failNote）一并清掉，
     * 否则下一次配对会拿旧的 sentTail 去认领别人的回复。
     */
    function resendAnnotation(sessionId, id) {
      const next = itemsOf(sessionId).map((entry) => {
        if (entry.id !== id) return entry
        const fresh = { ...entry, status: 'queued' }
        delete fresh.sentAt
        delete fresh.sentBatch
        delete fresh.slot
        delete fresh.sentTail
        delete fresh.failedAt
        delete fresh.failNote
        return fresh
      })
      putItems(sessionId, next)
    }

    function removeAnnotation(sessionId, id) {
      const list = itemsOf(sessionId)
      const index = list.findIndex(entry => entry.id === id)
      if (index < 0) return
      const removed = list[index]
      putItems(sessionId, list.filter(entry => entry.id !== id))
      commit({ undo: { sessionId, item: removed, index, at: Date.now() } })
    }

    function undoRemove() {
      const undo = state.undo
      if (undo === null) return
      const list = itemsOf(undo.sessionId).slice()
      const at = Math.min(undo.index, list.length)
      list.splice(at, 0, undo.item)
      putItems(undo.sessionId, list)
      commit({ undo: null })
    }

    function markStatus(sessionId, ids, status) {
      const target = new Set(ids)
      const next = itemsOf(sessionId).map(entry => (target.has(entry.id) ? { ...entry, status } : entry))
      putItems(sessionId, next)
    }

    /** 把一段话直接发到聊天（用于文档线程里的追问）。 */
    function sendChatText(text) {
      const actions = runtime.actions
      if (actions === null) return false
      try {
        const span = actions.captureInsertion()
        if (actions.insertText(text, span) !== true) actions.setDraft(text)
      } catch (error) {
        console.warn('[annotate] 追问写入输入框失败', error)
        return false
      }
      window.setTimeout(() => {
        try {
          actions.submit()
        } catch (error) {
          console.warn('[annotate] 追问发送失败', error)
        }
      }, 90)
      return true
    }

    /** 聊天流里的「正文段落」，按文档顺序；跳过思考块、工具行、状态脚注和文档围栏。 */
    function replyParagraphs(flow) {
      let nodes = []
      try {
        nodes = [...flow.querySelectorAll('p, li, h1, h2, h3, h4, pre')]
      } catch (error) {
        nodes = []
      }
      const out = []
      for (const node of nodes) {
        let noisy = false
        let element = node
        for (let depth = 0; depth < 6 && element !== null; depth += 1) {
          const cls = typeof element.className === 'string' ? element.className : ''
          if (/think|reason|status|usage|footer|meta|tool-call/i.test(cls)) {
            noisy = true
            break
          }
          element = element.parentElement
        }
        if (noisy) continue
        const text = node.textContent
        if (typeof text !== 'string' || text.trim() === '') continue
        const first = text.split('\n')[0].trim().toLowerCase()
        /* 文档围栏不是回复，别把整篇文档挂进线程卡。 */
        if (first === 'dsh-doc' || first === 'dsh-doc+') continue
        out.push({ node, text: text.trim() })
      }
      return out
    }

    /** 我发出去那条消息所在的最深元素：它之后的内容才算回复。 */
    /* 0.138 · B3：整段聊天的文字，250 毫秒内重复要就用同一份（一拍里会为好几条批注各找几次锚点）。 */
    const flowTextCache = { flow: null, text: '', at: 0 }
    function flowTextOf(flow) {
      const now = Date.now()
      if (flowTextCache.flow === flow && now - flowTextCache.at < 250) return flowTextCache.text
      flowTextCache.flow = flow
      flowTextCache.text = typeof flow.textContent === 'string' ? flow.textContent : ''
      flowTextCache.at = now
      return flowTextCache.text
    }

    /** 0.138 · B3：「已发送」等多久没等到回复、聊天里也找不到当时那条了，就不再等。 */
    const SENT_TIMEOUT_MS = 24 * 60 * 60 * 1000
    function sentExpired(entry, now) {
      const at = entry === null || entry === undefined ? NaN : Number(entry.sentAt)
      return Number.isFinite(at) && at > 0 && Number(now) - at > SENT_TIMEOUT_MS
    }

    /**
     * 0.138 · B9：用「末 12 个字」找到的锚点只在用户消息里才认。
     * 末 12 个字很容易重复——默认两个表情的发送行，末 12 个字正好是整段「 → 👍 对，就这么做」，所有同表情批注都一样；
     * 助手在回复里把这句话复述一遍，也会被当成锚点。认不出节点种类（宿主没标）时照旧放行。
     */
    function userAnchorOf(flow, shortTail) {
      const anchor = anchorOf(flow, shortTail)
      if (anchor === null) return null
      const kind = nodeKind(anchor)
      return kind === '' || USER_KINDS.indexOf(kind) >= 0 ? anchor : null
    }

    function anchorOf(flow, tail) {
      if (tail === '') return null
      /* 0.138 · B3：先对整段聊天判一次有没有这串字，没有就不用逐个元素扫了（以前每次都把每个元素的全文取一遍）。 */
      try {
        if (flowTextOf(flow).indexOf(tail) < 0) return null
      } catch (error) {
        return null
      }
      let all = []
      try {
        all = [...flow.querySelectorAll('*')]
      } catch (error) {
        return null
      }
      let found = null
      for (const element of all) {
        const text = element.textContent
        if (typeof text === 'string' && text.includes(tail)) found = element
      }
      return found
    }

    /** 某段文字属于哪种聊天节点（user / assistant-step / turn-tail / tool-call …）。 */
    function nodeKind(node) {
      if (node === null || node.closest === undefined) return ''
      const holder = node.closest('[data-chat-flow-kind]')
      if (holder === null) return ''
      return String(holder.getAttribute('data-chat-flow-kind') || '')
    }

    const USER_KINDS = ['user', 'steering', 'turn-trigger']

    /** 锚点之后、下一位用户消息之前，属于助理正文的段落。 */
    function paragraphsAfter(flow, anchor) {
      let boundary = null
      try {
        for (const holder of flow.querySelectorAll('[data-chat-flow-kind]')) {
          const kind = String(holder.getAttribute('data-chat-flow-kind') || '')
          if (USER_KINDS.indexOf(kind) < 0) continue
          if (anchor.contains(holder)) continue
          if ((anchor.compareDocumentPosition(holder) & 4) !== 4) continue
          boundary = holder
          break
        }
      } catch (error) {
        boundary = null
      }
      const strict = []
      const loose = []
      const blocked = ['turn-tail', 'tool-call', 'turn-process', 'command', 'manual-compaction',
        'model-retry', 'turn-error', 'turn-max-tokens', 'unknown-surface', 'compaction']
      for (const item of replyParagraphs(flow)) {
        if (anchor.contains(item.node)) continue
        if ((anchor.compareDocumentPosition(item.node) & 4) !== 4) continue
        if (boundary !== null && (boundary.compareDocumentPosition(item.node) & 4) === 4) break
        if (/(关于「[^」]*」的批注|@批注追问)/u.test(item.text)) break
        const kind = nodeKind(item.node)
        /* 只要助手正文：费用、耗时、工具、思考都是别的插件挂上来的节点。 */
        if (kind === 'assistant-step') {
          strict.push(item.text)
          continue
        }
        if (kind !== '' && blocked.indexOf(kind) >= 0) continue
        if (kind === '') loose.push(item.text)
      }
      return strict.length > 0 ? strict : loose
    }

    /** 把回报行洗成一句人话：去掉编号前缀和回执标记；只砍平台状态字样，不砍正文。 */
    function cleanReply(text) {
      let out = String(text)
      out = out.replace(/^\s*【[^】]{1,24}】\s*/u, '')
      out = out.replace(/^\s*已答\s*→?\s*/u, '').replace(/^\s*已改\s*[·:：]?\s*/u, '')
      const cut = /(运行中思考|深度求索中)/u.exec(out)
      if (cut !== null) out = out.slice(0, cut.index)
      /* 费用 / 耗时 / token 这类别的插件挂上来的脚注不是回复，整行丢掉。 */
      out = out.split('\n')
        .filter(line => !/(本论费用|费用\s*[≈:]|用时|已完成\s*[，,]?\s*用时|上下文|缓存|输入\s*\d|输出\s*\d|已按.{0,16}结算|单价为|每百万\s*Token|API\s*≈|Plan\s*≈|≈\s*[¥$])/u.test(line))
        .join('\n')
      out = out.replace(/[ \t]*(本论费用|已按.{0,16}结算|单价为|API\s*≈|Plan\s*≈)[^\n]*$/u, '')
      return out.replace(/[，,、\s]+$/u, '').replace(/[「」]+$/u, '').replace(/[ \t]+/gu, ' ').trim()
    }

    function markSent(sessionId, assignments, batchId, tail) {
      const slots = new Map(assignments.map(item => [item.id, item.slot]))
      const stamp = Date.now()
      const next = itemsOf(sessionId).map(entry => (
        slots.has(entry.id)
          /* sentTail 记在条目自己身上：队列会被裁掉，老批注要靠它才能配上回复。 */
          ? { ...entry, status: 'sent', sentAt: stamp, sentBatch: batchId, slot: slots.get(entry.id), sentTail: typeof tail === 'string' ? tail : (typeof entry.sentTail === 'string' ? entry.sentTail : '') }
          : entry
      ))
      putItems(sessionId, next)
    }

    /**
     * 临时回执桥：从聊天流里读回「【E1】已改 · …」这类回报行，把对应批注翻成 answered。
     * 正式的侧车（结构化回写）还没接，这条先让绿色能自动出现。
     */
    /**
     * 手动发送自愈：用户可能自己把批注那段话发出去（不是点「发送 N 条」），
     * 那样插件没机会标记已发送，条目会一直停在「待发送」。
     * 做法：把排队中的条目压成和发送时一行一样的文本，看聊天流里有没有；
     * 有就补记成已发送，并带上 sentTail，后面的回复照样能配对。
     * @param {string} sessionId 会话。
     * @param {Element} flow 聊天流根节点。
     * @returns {boolean} 有没有改动（改了要让调用方重新取一次列表）。
     */
    function adoptManuallySent(sessionId, flow) {
      let queued = []
      try {
        queued = itemsOf(sessionId).filter(entry => entry.status === 'queued')
      } catch (error) {
        return false
      }
      if (queued.length === 0) return false
      const text = typeof flow.textContent === 'string' ? flow.textContent : ''
      if (text === '') return false
      const adopt = []
      const next = itemsOf(sessionId).map((entry) => {
        if (entry.status !== 'queued') return entry
        const line = renderOneLine(entry)
        /* 必须整行命中（带「→」那种形状），只在别处出现过引文不算。 */
        if (line.indexOf('→') < 0 || text.indexOf(line) < 0) return entry
        const tail = line.slice(-24)
        const stamp = Date.now()
        adopt.push({ tail, entryId: entry.id, at: stamp })
        return { ...entry, status: 'sent', sentAt: stamp, sentBatch: '', slot: 0, sentTail: tail }
      })
      if (adopt.length === 0) return false
      putItems(sessionId, next)
      const tails = [
        ...(Array.isArray(state.sentTails) ? state.sentTails : []),
        ...adopt,
      ].slice(-replyTailLimit())
      commit({ sentTails: tails, sentTail: adopt[0].tail }, true)
      console.info('[annotate] 检测到手动发送的批注，已补记为已发送：' + String(adopt.length) + ' 条')
      return true
    }

    /** 这个锚点之后、下一条用户消息之前，有没有「回合失败」节点。返回失败种类或 null。 */
    function failureAfter(flow, anchor) {
      if (flow === null || flow === undefined || anchor === null || anchor === undefined) return null
      let boundary = null
      try {
        for (const holder of flow.querySelectorAll('[data-chat-flow-kind]')) {
          const kind = String(holder.getAttribute('data-chat-flow-kind') || '')
          if (USER_KINDS.indexOf(kind) < 0) continue
          if (anchor.contains(holder)) continue
          if ((anchor.compareDocumentPosition(holder) & 4) !== 4) continue
          boundary = holder
          break
        }
      } catch (error) {
        boundary = null
      }
      let found = null
      try {
        for (const node of flow.querySelectorAll('[data-chat-flow-kind="turn-error"], [data-chat-flow-kind="turn-max-tokens"]')) {
          if (anchor.contains(node)) continue
          if ((anchor.compareDocumentPosition(node) & 4) !== 4) continue
          if (boundary !== null && (boundary.compareDocumentPosition(node) & 4) === 4) break
          found = String(node.getAttribute('data-chat-flow-kind') || 'turn-error')
          break
        }
      } catch (error) {
        found = null
      }
      return found
    }

    /** 失败种类 → 卡片上那句人话。 */
    function failureNote(kind) {
      if (kind === 'turn-max-tokens') return '这一轮被长度上限截断了，没有得到回复。可以点「重发」。'
      if (kind === 'timeout') return '超过一天没等到回复，聊天里也找不到当时发出去的那条了。可以点「重发」。'
      return '这一轮出错了，没有得到回复。可以点「重发」。'
    }

    /**
     * 0.124 · A3：把「已发送但这一轮失败了」的批注标成 failed。
     * 只认「这条批注自己的锚点之后、下一条用户消息之前」的失败节点，避免把别人的错误算到它头上。
     * @returns {Map<string, string>} 批注 id → 失败种类
     */
    function failedSent(sessionId, flow, sent) {
      const out = new Map()
      if (flow === null || flow === undefined || Array.isArray(sent) !== true) return out
      for (const entry of sent) {
        const tail = typeof entry.sentTail === 'string' ? entry.sentTail : ''
        if (tail === '') continue
        let anchor = anchorOf(flow, tail)
        if (anchor === null && tail.length > 12) anchor = userAnchorOf(flow, tail.slice(-12))
        if (anchor === null) {
          /* 0.138 · B3：聊天里已经找不到当时发出去的那条，又过了一天：不再每 1.5 秒为它扫一遍，标成没等到（可以重发）。 */
          if (sentExpired(entry, Date.now())) out.set(entry.id, 'timeout')
          continue
        }
        const kind = failureAfter(flow, anchor)
        if (kind === null) continue
        out.set(entry.id, kind)
      }
      return out
    }

    /* ------------------------------------------------ 0.125 · A2：回复配对跨会话（切回即配） */

    /** 切进一个「有已发送、未回复批注」的会话后，额外补扫的时刻（毫秒）。
        配对要求连续两次读到同样的回复（防流式半句），所以至少两拍；1 秒内结束。 */
    const PAIR_BURST_MS = [300, 650, 1000]

    /**
     * 纯函数：哪些会话还有「已发送、等回复」的批注（待补配对清单）。
     * @param {Record<string, Array<{status?: string}>>} sessions state.sessions
     * @returns {string[]}
     */
    function sessionsAwaitingReply(sessions) {
      const out = []
      if (sessions === null || sessions === undefined || typeof sessions !== 'object') return out
      for (const [sid, list] of Object.entries(sessions)) {
        if (sid === '' || Array.isArray(list) !== true) continue
        if (list.some(entry => entry !== null && entry !== undefined && entry.status === 'sent')) out.push(sid)
      }
      return out
    }

    /**
     * 纯函数：这一拍给哪些会话跑配对。
     * 会话 id 只认两处来源：批注按钮 / 右键给的 active，顶栏按钮从页签 props 报上来的 docSid。
     * 两者不同就都跑：每个会话的锚点（sentTail）只会出现在它自己的聊天流里，跑别人的会话只会空转，不会配错。
     */
    function pairTargets(active, docSid) {
      /* 0.138 · B9：知道屏幕上是哪个会话（docSid）时**只跑它**。配对是拿批注去对屏幕上那一段聊天，
         拿别的会话的批注去对，只可能配错（以前两个都跑，靠「锚点不会重复」兜着，而末 12 个字其实很容易重复）。
         不知道（顶栏按钮还没报上来）才退回 active。 */
      if (typeof docSid === 'string' && docSid !== '') return [docSid]
      return typeof active === 'string' && active !== '' ? [active] : []
    }

    /**
     * 纯函数：要不要收下这次读到的回复。
     * 流式期间回复每拍都在变长，所以默认要连续两次读到同一份；回合已经结束（settled）就一次即收。
     */
    function acceptReply(previousSignature, signature, settled) {
      if (typeof signature !== 'string' || signature === '') return false
      if (settled === true) return true
      return previousSignature === signature
    }

    /** 回合尾巴的文字像不像「已经结束」（保守：认不出就当没结束，退回两次读）。 */
    function turnTailSettled(text) {
      const body = String(text === undefined || text === null ? '' : text)
      if (/(运行中|思考中|深度求索中|生成中|正在)/u.test(body)) return false
      return /(已完成|用时|耗时)/u.test(body)
    }

    /** 锚点之后、下一条用户消息之前，这一轮是不是已经收尾（有 turn-tail 且文字像结束）。 */
    function turnEndedAfter(flow, anchor) {
      if (flow === null || flow === undefined || anchor === null || anchor === undefined) return false
      let boundary = null
      try {
        for (const holder of flow.querySelectorAll('[data-chat-flow-kind]')) {
          const kind = String(holder.getAttribute('data-chat-flow-kind') || '')
          if (USER_KINDS.indexOf(kind) < 0) continue
          if (anchor.contains(holder)) continue
          if ((anchor.compareDocumentPosition(holder) & 4) !== 4) continue
          boundary = holder
          break
        }
        for (const node of flow.querySelectorAll('[data-chat-flow-kind="turn-tail"]')) {
          if (anchor.contains(node)) continue
          if ((anchor.compareDocumentPosition(node) & 4) !== 4) continue
          if (boundary !== null && (boundary.compareDocumentPosition(node) & 4) === 4) break
          if (turnTailSettled(node.textContent)) return true
        }
      } catch (error) {
        return false
      }
      return false
    }

    function reconcileReplies(sessionId) {
      const flow0 = document.querySelector('[data-chat-flow]')
      if (flow0 !== null) adoptManuallySent(sessionId, flow0)
      let sent = []
      try {
        sent = itemsOf(sessionId).filter(entry => entry.status === 'sent')
      } catch (error) {
        return
      }
      if (sent.length === 0) return
      const flow = flow0
      if (flow === null) return
      /* 0.124 · A3：这一轮失败了就把那批「已发送」标红（它们本来就等不到回复）。 */
      {
        const bad = failedSent(sessionId, flow, sent)
        if (bad.size > 0) {
          const nextFailed = itemsOf(sessionId).map((entry) => (
            bad.has(entry.id)
              ? { ...entry, status: 'failed', failedAt: Date.now(), failNote: failureNote(bad.get(entry.id)) }
              : entry
          ))
          putItems(sessionId, nextFailed)
          logLine('回合失败：' + String(bad.size) + ' 条批注标红')
          sent = itemsOf(sessionId).filter(entry => entry.status === 'sent')
          if (sent.length === 0) return
        }
      }
      /* 每条发出去的请求各留一个锚点：多批、追问同时在路上也不会互相覆盖。 */
      const queue = Array.isArray(state.sentTails) ? state.sentTails : []
      /* 队列只留最近几条（默认 4），更老的批注靠「条目自己记的 sentTail」补上 ——
         否则重启/多批之后，老的那几条永远配不上回复、永远蓝。 */
      const slots = queue.slice()
      const known = new Set()
      slots.forEach((slot) => {
        if (slot !== null && typeof slot === 'object' && typeof slot.tail === 'string') known.add(slot.tail)
      })
      sent
        .slice()
        .sort((a, b) => Number(b.sentAt === undefined ? 0 : b.sentAt) - Number(a.sentAt === undefined ? 0 : a.sentAt))
        .slice(0, 4)
        .forEach((entry) => {
          const tail = typeof entry.sentTail === 'string' ? entry.sentTail : ''
          if (tail === '' || known.has(tail)) return
          known.add(tail)
          slots.push({
            tail,
            batch: '',
            at: Number(entry.sentAt === undefined ? 0 : entry.sentAt),
            entryId: entry.id,
          })
        })
      if (slots.length === 0) return

      let chosen = null
      for (let position = slots.length - 1; position >= 0 && chosen === null; position -= 1) {
        const slot = slots[position]
        if (slot === null || typeof slot !== 'object' || typeof slot.tail !== 'string' || slot.tail === '') continue
        /* 长尾在渲染里可能被折行/压空白的改动弄丢，退一级用最后 12 个字再找一次。 */
        let anchor = anchorOf(flow, slot.tail)
        if (anchor === null && slot.tail.length > 12) anchor = userAnchorOf(flow, slot.tail.slice(-12))
        if (anchor === null) continue
        const parts = paragraphsAfter(flow, anchor)
        if (parts.length === 0) continue

        const batchId = typeof slot.batch === 'string' ? slot.batch : ''
        let batch = batchId === ''
          ? sent.slice().sort((a, b) => Number(b.sentAt === undefined ? 0 : b.sentAt) - Number(a.sentAt === undefined ? 0 : a.sentAt)).slice(0, 1)
          : sent
            .filter(entry => String(entry.sentBatch === undefined ? '' : entry.sentBatch) === batchId)
            .sort((a, b) => Number(a.slot === undefined ? 0 : a.slot) - Number(b.slot === undefined ? 0 : b.slot))
        /* 这条锚点是从「条目自己记的 sentTail」来的：直接认那一条，别再按批次扩散。 */
        if (slot.entryId !== undefined && slot.entryId !== null) {
          batch = sent.filter(entry => entry.id === slot.entryId)
        }
        /* 旧数据自愈：0.33.1 之前 sentBatch 存的是时间戳，而这条锚点的 at 也是发送那一刻的时间戳，
           两者只差几毫秒 —— 按时间就近认回来，别让已经发出去的批注永远蓝着。 */
        if (batch.length === 0 && batchId !== '') {
          const at = Number(slot.at)
          if (Number.isFinite(at) && at > 0) {
            batch = sent.filter((entry) => {
              const stamp = Number(entry.sentBatch)
              return Number.isFinite(stamp) && stamp > 0 && Math.abs(stamp - at) <= 500
            })
          }
        }
        if (batch.length === 0) continue

        const pairs = []
        if (batch.length === 1) {
          pairs.push({ entry: batch[0], text: parts.join('\n\n') })
        } else if (parts.length === batch.length) {
          batch.forEach((entry, index) => pairs.push({ entry, text: parts[index] }))
        } else {
          /* 条数对不上就不猜，保持蓝色 */
          continue
        }
        /* 流式回复会一轮轮变长：同一批必须连续两轮读到一模一样的内容才收，避免把半句定成答案。
           0.125 · A2：这一轮已经收尾（turn-tail 写着已完成/用时）就不用再等第二轮，当拍收。 */
        const signature = pairs.map(pair => pair.entry.id + ':' + pair.text).join('|')
        const slotKey = (batchId === '' ? 'follow' : batchId) + '@' + String(pairs[0] === undefined ? '' : pairs[0].entry.id)
        if (acceptReply(runtime.replySeen[slotKey], signature, turnEndedAfter(flow, anchor)) !== true) {
          runtime.replySeen[slotKey] = signature
          continue
        }
        chosen = { pairs, position, slotKey }
      }
      if (chosen === null) return

      const byId = new Map(chosen.pairs.map(pair => [pair.entry.id, pair.text]))
      const next = itemsOf(sessionId).map((entry) => {
        if (!byId.has(entry.id)) return entry
        const clean = cleanReply(byId.get(entry.id))
        if (clean === '') return entry
        const fresh = /新文[:：][ \t]*(.+)$/u.exec(clean)
        const thread = Array.isArray(entry.thread) ? entry.thread.slice() : []
        const last = thread[thread.length - 1]
        if (last === undefined || last.who !== 'ai' || last.text !== clean) {
          thread.push({ who: 'ai', text: clean, at: Date.now() })
        }
        const patch = { ...entry, status: 'answered', reply: clean, repliedAt: Date.now(), thread }
        /* 模型建议改原文时只记建议，绝不覆盖用来定位的引文。
           0.133：表格格子走自己那条（短值如 12 / 是 也收）；md 段落仍要求至少 4 个字，两条不共用。 */
        const isCell = entry.locator !== null && entry.locator !== undefined
          && (entry.locator.kind === 'cell' || (entry.locator.kind === 'md' && entry.locator.cell !== undefined && entry.locator.cell !== null))
        if (isCell) {
          const value = cellSuggestionOf(clean)
          if (value !== '') patch.suggested = value
        } else if (fresh !== null && fresh[1].trim().length >= 4) patch.suggested = fresh[1].trim()
        return patch
      })
      const changed = next.some((entry, index) => entry !== itemsOf(sessionId)[index])
      if (changed) putItems(sessionId, next)
      delete runtime.replySeen[chosen.slotKey]
      commit({ sentTails: queue.filter((entry, index) => index !== chosen.position) }, true)
    }

    function useStore() {
      const [, bump] = React.useState(0)
      React.useEffect(() => {
        let alive = true
        const listener = () => { if (alive) bump(value => value + 1) }
        subscribers.add(listener)
        return () => { alive = false; subscribers.delete(listener) }
      }, [])
      return state
    }

    /** 根作用域的侧栏拿不到 inputActions，由会话作用域的按钮把它挂过来。
     *  `target` 是文件选区的唯一接缝：谁采到「文件 + 行号 + 原文」谁就往这里写，
     *  AnnotateSurface 消费后立刻清空，绝不跨批次残留。 */
    const runtime = { actions: null, target: null, targetAt: 0, trace: '', ctx: null, replyScan: { refs: [], total: 0 }, replySeen: {}, lostCache: new Map(), autoOpen: {}, settingsForm: null, dockDispose: null, dockOn: null, docPurged: {}, diskSyncAt: {}, diskKnown: {}, chatBaseline: {}, settleLogged: {}, docBySid: {}, lastWrites: {}, skipList: null }

    function freshTarget() {
      if (runtime.target === null) return null
      if (Date.now() - runtime.targetAt > TARGET_TTL) {
        runtime.target = null
        return null
      }
      return runtime.target
    }

    function clearTarget() {
      runtime.target = null
      runtime.targetAt = 0
    }

    /* --------------------------------------------------------------- 发送拼装 */

    function sortForPayload(list) {
      const questions = list
        .filter(entry => entry.kind === 'question')
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
      const edits = list
        .filter(entry => entry.kind !== 'question')
        .sort((a, b) => {
          const pathA = a.path === undefined ? '' : a.path
          const pathB = b.path === undefined ? '' : b.path
          if (pathA !== pathB) return pathA < pathB ? -1 : 1
          const lineA = typeof a.lineStart === 'number' ? a.lineStart : 0
          const lineB = typeof b.lineStart === 'number' ? b.lineStart : 0
          if (lineA !== lineB) return lineA - lineB
          return String(a.createdAt).localeCompare(String(b.createdAt))
        })
      return { questions, edits }
    }

    function sizeOf(entry) {
      return clipQuote(entry.quote, QUOTE_IN_MSG_MAX).length + clipQuote(entry.note, NOTE_MAX).length + 60
    }

    function planBatches(list) {
      const { questions, edits } = sortForPayload(list)
      const batches = []
      let current = { questions: [], edits: [], chars: 0 }
      const flush = () => {
        if (current.questions.length + current.edits.length === 0) return
        batches.push(current)
        current = { questions: [], edits: [], chars: 0 }
      }
      const full = () => current.questions.length + current.edits.length >= MAX_ITEMS_PER_BATCH
      /* 问题先装箱：模型要"先答后改"，问题不该被改动的条目挤到第二批。 */
      for (const entry of questions) {
        const size = sizeOf(entry)
        if (full() || (current.chars + size > MAX_CHARS_PER_BATCH && current.chars > 0)) flush()
        current.questions.push(entry)
        current.chars += size
      }
      for (const entry of edits) {
        const size = sizeOf(entry)
        if (full() || current.chars + size > MAX_CHARS_PER_BATCH) flush()
        current.edits.push(entry)
        current.chars += size
      }
      flush()
      return batches
    }

    function renderQuote(raw) {
      const flat = String(raw === undefined || raw === null ? '' : raw)
        .replace(/\r\n?/gu, '\n')
        .replace(/\s*\n\s*/gu, '⏎')
        .trim()
      const text = flat.length > QUOTE_IN_MSG_MAX ? flat.slice(0, QUOTE_IN_MSG_MAX - 1) + '…' : flat
      return '「' + text + '」'
    }

    /** 一条批注压成一行：位置 + 原文 + 要求（不带编号，像人说话）。 */
    function renderOneLine(entry) {
      /* 0.115：表格单元格写成「文件名 · B3」，纯文本写成「文件名:行号」；md 段落仍是「第N段」。 */
      const loc = entry !== null && entry !== undefined && entry.target === 'doc' && entry.locator !== null
        && entry.locator !== undefined && typeof entry.locator === 'object' ? entry.locator : null
      if (loc !== null && (loc.kind === 'cell' || loc.kind === 'text')) {
        const name = typeof entry.path === 'string' && entry.path !== '' ? entry.path : '文件'
        const at = loc.kind === 'cell'
          ? name + ' · ' + (typeof loc.sheet === 'string' && loc.sheet !== '' ? loc.sheet + '!' : '') + cellLabel(loc.row, loc.col)
          : name + ':' + String(typeof loc.line === 'number' ? loc.line : 1)
        return `${at} ${renderQuote(entry.quote)} → ${clipQuote(entry.note, NOTE_MAX)}`
      }
      const where = entry.target === 'doc'
        ? `第${String((typeof entry.blockIndex === 'number' ? entry.blockIndex : 0) + 1)}段 `
        : (typeof entry.path === 'string'
          ? entry.path + (typeof entry.lineStart === 'number' ? ':' + String(entry.lineStart) : '') + ' '
          : '')
      return `${where}${renderQuote(entry.quote)} → ${clipQuote(entry.note, NOTE_MAX)}`
    }

    function buildPayload(batch, index, total) {
      const assignments = []
      const lines = []
      let counter = 0
      const all = [...batch.questions, ...batch.edits]
      for (const entry of all) {
        lines.push(renderOneLine(entry))
        assignments.push({ id: entry.id, slot: counter })
        counter += 1
      }
      /* 自动生成的那一行用引用块包起来：DSH 会把它渲染成小一号、灰色、带左边竖条，
         和用户自己写的正文一眼分开（用户 2026-11-25 提的）。 */
      const head = `关于「${typeof all[0].path === 'string' ? all[0].path : '对话文档'}」的批注`
        + (total > 1 ? ` · 第 ${index + 1}/${total} 批` : '')
      /* 0.133：有表格格子时多一行提示，让回复带上「新文：值」——「改后.xlsx」只认这一行，不从整段话里猜。
         放在标题下面（引用块里），不动消息末尾：配对锚点取的是末尾 24 个字。 */
      const hasCell = all.some(entry => entry !== null && entry !== undefined && entry.locator !== null
        && entry.locator !== undefined && typeof entry.locator === 'object'
        && (entry.locator.kind === 'cell' || (entry.locator.kind === 'md' && entry.locator.cell !== undefined && entry.locator.cell !== null)))
      const hint = hasCell ? ['> 表格格子要改值的，请在那条回复最后单独写一行「新文：新值」（只写值本身）'] : []
      return {
        text: ['> ' + head, ...hint, '', ...lines].join('\n'),
        assignments,
      }
    }
    let sending = false

    function deliver(pending, sessionId) {
      const actions = runtime.actions
      if (actions === null || pending.length === 0 || sending) {
        return { sent: 0, remaining: pending.length }
      }
      const batches = planBatches(pending)
      if (batches.length === 0) return { sent: 0, remaining: pending.length }
      const batch = batches[0]
      const index = state.batchSeq
      const total = index + batches.length
      /* 只有这次真的拆成多批时才标「第 N/M 批」；一次发一条就别把那串数字塞给用户看。
         批次号本身（index+1）照旧用于配对，只是标题上不显示。 */
      const split = batches.length > 1
      const built = buildPayload(batch, split ? index : 0, split ? total : 1)
      const ids = built.assignments.map(entry => entry.id)

      sending = true
      let written = false
      try {
        const span = actions.captureInsertion()
        written = actions.insertText(built.text, span)
      } catch (error) {
        console.warn('[annotate] 写入输入框失败', error)
        written = false
      }
      if (written !== true) {
        /* insertText 不通再试 setDraft；它返回 void，只能靠抛异常判断失败。 */
        try {
          actions.setDraft(built.text)
          written = true
        } catch (error) {
          console.warn('[annotate] 兜底写入也失败，放弃这次发送', error)
          written = false
        }
      }
      if (written !== true) {
        sending = false
        return { sent: 0, remaining: pending.length }
      }

      /* 批次号必须两边同一个值：markSent 记在条目的 sentBatch 上，锚点队列记在 slot.batch 上，
         reconcileReplies 就是靠它把「这一批的回复」对回「这一批的批注」——以前一边是时间戳、
         一边是 "1"，永远匹配不上，所以批注发出去就一直蓝着收不到回复。 */
      const batchId = String(index + 1)
      const tail = built.text.slice(-24)
      markSent(sessionId, built.assignments, batchId, tail)
      /* 记下这条消息的末尾几个字，作为以后从聊天流里切出回复的锚点（按批排队，不互相覆盖）。 */
      const tails = [
        ...(Array.isArray(state.sentTails) ? state.sentTails : []),
        { tail, batch: batchId, at: Date.now() },
      ].slice(-replyTailLimit())
      commit({ batchSeq: index + 1, sentTail: tail, sentTails: tails }, true)
      window.setTimeout(() => {
        try {
          actions.submit()
        } catch (error) {
          console.warn('[annotate] 提交失败，把状态退回待发送', error)
          markStatus(sessionId, ids, 'queued')
        } finally {
          sending = false
        }
      }, 90)
      return { sent: ids.length, remaining: pending.length - ids.length }
    }

    /** 批注内容预检：拦住"111"、快捷键、抄原文、界面文案这类无效输入，别让它白烧一个回合。 */
    function validateNote(note, quote) {
      const text = String(note === undefined || note === null ? '' : note).trim()
      if (text === '') return null
      if (/^(?:ctrl|cmd|alt|shift|win|meta)(?:\s*\+\s*[a-z0-9]+)+$/iu.test(text)) {
        return '这看起来是快捷键，不是批注内容——你可能把 Ctrl+Enter 打进来了'
      }
      if (/^[\s\d\p{P}\p{S}]+$/u.test(text)) {
        return '只有数字或符号，模型没法执行——补一句具体要改成什么'
      }
      if (UI_NOISE.includes(text)) {
        return '这看着是界面上的按钮文字，不是批注内容'
      }
      if (text.length < 2) return '太短了，至少写两个字'
      const origin = String(quote === undefined || quote === null ? '' : quote).trim()
      if (origin !== '' && text === origin) {
        return '和原文一字不差，这条没有可改的内容'
      }
      return null
    }

    /** 不再让用户选「要改 / 问一句」：从内容自己判断。 */
    function inferKind(note) {
      const text = String(note === undefined || note === null ? '' : note).trim()
      if (text === '') return 'edit'
      if (/[?？]\s*$/u.test(text)) return 'question'
      if (/(为什么|为啥|是不是|能不能|可不可以|是否|怎么|如何|会不会|要不要|有没有)/u.test(text)) {
        return 'question'
      }
      return 'edit'
    }

    /* ------------------------------------------------------------ 批注输入浮层 */

    function AnnotateSurface(props) {
      const { readText, dismiss, clearSelection, sessionId } = props
      const captured = React.useRef(null)
      if (captured.current === null) {
        const picked = freshTarget()
        let text = ''
        if (picked !== null) {
          text = picked.quote === undefined ? '' : String(picked.quote)
        } else {
          try {
            text = (readText() === null ? '' : readText()).replace(/\s+/g, ' ').trim()
          } catch (error) {
            text = ''
          }
        }
        captured.current = {
          target: picked,
          full: text,
          short: text.length > QUOTE_STORE_MAX ? text.slice(0, QUOTE_STORE_MAX) : text,
        }
      }
      const target = captured.current.target
      /* 聊天兜底（右键唤不出框时自己开的那条路）也是「有目标但只读」：它仍然是 target:'chat'。 */
      const onFile = target !== null && target.kind !== 'chat'
      const truncated = captured.current.full.length > captured.current.short.length
      const [note, setNote] = React.useState('')
      const [sayOpen, setSayOpen] = React.useState(false)
      /* 胶囊末尾「+」就地加表情：表情 / 含义两个小输入，加完写进 Config.reactions。 */
      const [sayAdd, setSayAdd] = React.useState(false)
      const [newEmoji, setNewEmoji] = React.useState('')
      const [newMeaning, setNewMeaning] = React.useState('')
      const areaRef = React.useRef(null)
      const sayScrollRef = React.useRef(null)

      React.useEffect(() => {
        const area = areaRef.current
        if (area !== null) area.focus()
      }, [])

      /* 表态胶囊比批注卡还宽时：滚轮直接横向拨它（React 的 onWheel 是被动监听，preventDefault 无效，所以自己挂）。
         加表情时那个滚动盒会卸载再装回来，所以跟着 sayAdd 重挂一次。 */
      React.useEffect(() => {
        const box = sayScrollRef.current
        if (box === null) return undefined
        const onWheel = (event) => {
          if (box.scrollWidth <= box.clientWidth + 1) return
          const delta = event.deltaY !== 0 ? event.deltaY : event.deltaX
          if (delta === 0) return
          event.preventDefault()
          box.scrollLeft += delta
        }
        box.addEventListener('wheel', onWheel, { passive: false })
        return () => box.removeEventListener('wheel', onWheel)
      }, [sayAdd])

      const addReaction = () => {
        const key = newEmoji.trim()
        const say = newMeaning.trim()
        if (key === '' || say === '') return
        const next = mergeReactionText(state.reactions, key, say)
        commit({ reactions: next }, true)
        writePluginConfig({ reactions: next })
        setNewEmoji('')
        setNewMeaning('')
        setSayAdd(false)
      }

      const kind = onFile ? inferKind(note) : 'question'
      const warning = validateNote(note, captured.current.short)
      const ready = note.trim().length > 0 && warning === null

      const submit = (andSend) => {
        if (!ready) return
        const payload = {
          kind,
          quote: captured.current.short,
          note: note.trim(),
        }
        if (onFile) {
          payload.target = target.kind === 'doc' ? 'doc' : 'file'
          payload.path = target.path
          if (target.kind === 'doc') {
            payload.blockIndex = target.blockIndex
            payload.startChar = target.startChar
            payload.endChar = target.endChar
            if (target.locator !== undefined && target.locator !== null) payload.locator = target.locator
            /* 0.128.1：面板告诉我们屏幕上是哪一份，批注就挂在那一份上。 */
            if (typeof target.docKey === 'string' && target.docKey !== '') payload.docKey = target.docKey
          } else {
            payload.absPath = target.absPath === undefined ? '' : target.absPath
            payload.lineStart = target.lineStart
            payload.lineEnd = target.lineEnd
            payload.prefix = target.prefix
            payload.suffix = target.suffix
            payload.dirty = target.dirty
          }
        } else {
          payload.target = 'chat'
        }
        const added = addAnnotation(sessionId, payload)
        clearTarget()
        try {
          clearSelection()
        } catch (error) {
          console.warn('[annotate] 清除选区失败', error)
        }
        dismiss()
        if (andSend === true) {
          const item = added === null || added === undefined ? null : added.item
          if (item !== null) {
            window.setTimeout(() => { deliver([item], sessionId) }, 140)
          }
        }
      }

      return h('div', { className: 'dsha-surface', role: 'dialog', 'aria-label': '添加批注' },
        /* 表态：单独一颗胶囊，贴在批注卡上沿的外面（不在卡里）；只放表情，不写「表态」两个字。
           表情比卡片宽时横向滚动，滚轮直接拨（见 sayScrollRef 的 wheel 监听）；末尾「+」就地加一个。 */
        h('div', { className: 'dsha-say-pill' },
          sayAdd
            ? h('div', { className: 'dsha-say-addrow' },
              h('input', {
                className: 'dsha-say-input dsha-say-emoji',
                value: newEmoji,
                placeholder: '表情',
                autoFocus: true,
                onChange: event => setNewEmoji(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addReaction()
                  } else if (event.key === 'Escape') {
                    event.preventDefault()
                    setSayAdd(false)
                  }
                },
              }),
              h('input', {
                className: 'dsha-say-input',
                value: newMeaning,
                placeholder: '含义，比如「就这么做」',
                onChange: event => setNewMeaning(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addReaction()
                  } else if (event.key === 'Escape') {
                    event.preventDefault()
                    setSayAdd(false)
                  }
                },
              }),
              h('button', {
                type: 'button',
                className: 'dsha-say-ok',
                title: '加进表情条（写进插件设置）',
                onClick: addReaction,
              }, '加'))
            : h('div', { className: 'dsha-say-scroll', ref: sayScrollRef },
              reactionList().map(reaction => h('button', {
                key: reaction.emoji,
                type: 'button',
                className: 'dsha-say-btn',
                title: reaction.meaning,
                onClick: () => {
                  setNote(previous => {
                    const head = String(previous).trim()
                    return (head === '' ? '' : head + ' ') + reaction.emoji + ' ' + reaction.meaning
                  })
                },
              }, reaction.emoji))),
          h('span', { className: 'dsha-say-sep' }),
          h('button', {
            type: 'button',
            className: 'dsha-say-add',
            title: sayAdd ? '收起' : '加一个自己的表情',
            onClick: () => setSayAdd(value => !value),
          }, sayAdd ? '×' : '+')),
        h('div', { className: 'dsha-quote', title: captured.current.full }, captured.current.short),
        onFile
          ? h('div', { className: 'dsha-path' }, target.path + (typeof target.lineStart === 'number' ? ':' + String(target.lineStart) : ''))
          : null,
        truncated ? h('div', { className: 'dsha-hint' }, '选区太长，只记前 ' + String(QUOTE_STORE_MAX) + ' 字') : null,
        onFile
          ? null
          : h('div', { className: 'dsha-warn' }, '聊天消息是只读的，这里只能问；要让我动文件，请到右边的文档或文件里划句。'),
        h('textarea', {
          ref: areaRef,
          className: 'dsha-textarea',
          rows: 3,
          value: note,
          placeholder: '写批注…（Enter 发送 · Shift+Enter 换行）',
          onChange: event => setNote(event.target.value),
          onKeyDown: event => {
            if (event.key === 'Enter' && event.shiftKey !== true && event.isComposing !== true) {
              event.preventDefault()
              submit(true)
            } else if (event.key === 'Escape') {
              event.preventDefault()
              dismiss()
            }
          },
        }),
        warning === null ? null : h('div', { className: 'dsha-warn' }, warning),
        h('div', { className: 'dsha-row' },
          h('span', { className: 'dsha-hint' }, '选中 ' + String(captured.current.short.length) + ' 字'),
          h('div', { className: 'dsha-spacer' }),
          /* 新批注这一版也要能听写：线程卡里有，浮层里没有的话第一次就得打字。 */
          h(MicButton, { value: note, onChange: setNote, targetRef: areaRef }),
          h(CopyButton, { text: captured.current.full })),
        /* 0.129 · UI ④：三颗按钮单独一行、拉开距离（用户反馈挨太近，两次点错）：
           「取消」在最左（无边框），右边「预批注」（次要）和「添加并发送」（主）。点击行为不变。 */
        h('div', { className: 'dsha-surface-actions' },
          h('button', { type: 'button', className: 'dsha-btn dsha-btn-ghost', onClick: () => dismiss() }, '取消'),
          h('div', { className: 'dsha-spacer' }),
          h('button', {
            type: 'button',
            className: 'dsha-btn dsha-btn-secondary',
            disabled: !ready,
            title: '只存着，不发送，回头在面板里一起发（适合通读长文档）',
            onClick: () => submit(false),
          }, '预批注'),
          h('button', {
            type: 'button',
            className: 'dsha-btn dsha-btn-primary',
            disabled: !ready,
            title: '加完立刻发出去（Enter）',
            onClick: () => submit(true),
          }, '添加并发送'),
        ),
      )
    }

    /* ---------------------------------------------------------------- 文档按钮 */

    /* 右键被插件接管后，系统菜单里的「复制」就没了 —— 这里补一颗。
       优先用 navigator.clipboard，权限/环境不允许时退到 textarea + execCommand。 */
    function copyText(text, done) {
      const mark = () => { try { done() } catch (error) { /* 忽略 */ } }
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard !== undefined
          && navigator !== null && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(text).then(mark).catch(() => legacyCopy(text, mark))
          return
        }
      } catch (error) {
        /* 落到 legacy */
      }
      legacyCopy(text, mark)
    }

    function legacyCopy(text, done) {
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.left = '-9999px'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        area.remove()
        if (ok === true) done()
      } catch (error) {
        /* 复制不了就算了，别让整个批注框挂掉 */
      }
    }

    function CopyButton(props) {
      const [done, setDone] = React.useState(false)
      const text = typeof props.text === 'string' ? props.text : ''
      return h('button', {
        type: 'button',
        className: 'dsha-btn',
        title: '复制选中的原文（右键被插件接管了，这里补上复制；Ctrl+C 也能用）',
        onClick: () => copyText(text, () => {
          setDone(true)
          window.setTimeout(() => setDone(false), 1400)
        }),
      }, done ? '已复制' : '复制')
    }
    function DocButton(props) {
      const store = useStore()
      /* 侧栏「文档」页签是常驻的：它拿到的 scope.sessionId 是**注册那一刻**的会话，
         切会话不会变，于是页签一直显示老会话的文档（2026-11-27 现场：显示 059068b6 的「技能三层机制」）。
         顶栏按钮挂在每个会话头部，切会话必重渲染 —— 让它把当前会话报上来，页签按这个跟随。 */
      /* 0.137.2：会话 id 先看 props.sessionId。这个槽位是 scope:'session'，宿主把 sessionId 直接放在 props 上
         （DSH 自带的定时任务按钮就是这么读的）；以前只看 props.scope.sessionId，那是空的，于是 docSid 从来没被报上来过
         （日志里一直是「取到sid=无」，docSid 一直是空的；0.137.2 真机确认 from=props）。 */
      const propSid = props !== null && props !== undefined && typeof props.sessionId === 'string' ? props.sessionId : ''
      const scopeSid = props !== null && props !== undefined && props.scope !== null && props.scope !== undefined
        && typeof props.scope.sessionId === 'string'
        ? props.scope.sessionId
        : ''
      const liveSid = propSid !== '' ? propSid : scopeSid
      const sidFrom = propSid !== '' ? 'props' : (scopeSid !== '' ? 'scope' : 'none')
      const buttonRef = React.useRef(null)
      React.useEffect(() => {
        /* 一次性诊断：顶栏按钮到底拿没拿到会话（拿到哪个槽位）。只记形状，不记内容。0.137.2 起记全部键名。 */
        if (runtime.docProbeOnce !== true) {
          runtime.docProbeOnce = true
          let keys = []
          try { keys = Object.keys(props === null || props === undefined ? {} : props) } catch (error) { keys = ['取不到'] }
          const scope = props !== null && props !== undefined && props.scope !== null && props.scope !== undefined
            ? Object.keys(props.scope).join(',') : '-'
          logLine('文档探针 [按钮] props键=' + keys.join('|') + ' scope键=' + scope + ' 取到sid=' + (liveSid === '' ? '无' : sessionTail(liveSid)) + ' 来源=' + sidFrom)
        }
        if (liveSid === '') return undefined
        /* 只有**正显示着**的那个会话头部的按钮才报（0.136.5 的教训：藏着的实例不许动全局状态）。
           切回一个早已挂着的会话时 effect 不会重跑，所以每秒再看一次自己是不是显示着。 */
        const report = () => {
          if (!elementShown(buttonRef.current)) return
          if (state.docSid === liveSid) return
          commit({ docSid: liveSid })
        }
        report()
        const timer = window.setInterval(report, 1000)
        return () => window.clearInterval(timer)
      }, [liveSid])
      /* 停靠模式下文档在右侧栏里，浮层不渲染 —— 这里把「看得见」按停靠算，
         否则按钮会一直亮提示点、tooltip 还写着「收起」。 */
      const docked = store.dockDocTab === true && store.docDetached !== true
      const open = store.docOpen === true || docked
      /* 「有文档、但面板没开」时给个提示点：模型写完文档常说「写在右边了」，
         关着面板的人不知道去哪找（2026-11-26 用户提的场景）。 */
      const hasDoc = store.doc !== null && store.doc !== undefined
      const stamp = docStampOf(store.doc)
      const unseen = hasDoc && stamp !== '' && String(store.docSeen === undefined ? '' : store.docSeen) !== stamp
      const attention = unseen && open !== true
      return h('button', {
        ref: buttonRef,
        type: 'button',
        className: attention ? 'dsha-btn dsha-btn-attn' : 'dsha-btn',
        title: docked ? '把右侧栏的「文档」页签推到前面' : (open ? '收起对话文档' : (hasDoc ? '这轮生成了文档，点开看' : '打开对话文档')),
        'aria-pressed': open ? 'true' : 'false',
        onClick: () => {
          /* 停靠模式：把右侧栏的页签推到前面（浮层此时不渲染，切 docOpen 等于点了个空）。
             否则：开关自己的窗口。 */
          if (store.dockDocTab === true) {
            openDocTab()
            return
          }
          commit({ docOpen: !open })
        },
      }, h('span', { className: 'dsha-ico' }, '\u25A4'), h('span', null, '文档'),
        attention ? h('span', { className: 'dsha-attn-dot', 'aria-hidden': 'true' }) : null)
    }

    /**
     * 顶栏小开关：聊天里那份 dsh-doc 原文块要不要收起来。
     * 默认收起（正文只在右侧面板看）；想看原文时点一下就行，选择记在本机。
     */
    function DocBlockToggle() {
      const store = useStore()
      const hidden = store.hideDocBlocks !== false
      return h('button', {
        type: 'button',
        className: 'dsha-btn',
        title: hidden ? '聊天里的文档原文已收起，点一下显示原文' : '聊天里显示文档原文，点一下收起',
        'aria-pressed': hidden ? 'true' : 'false',
        onClick: () => commit({ hideDocBlocks: !hidden }, true),
      }, h('span', { className: 'dsha-ico' }, hidden ? '\u25A3' : '\u25A1'),
        h('span', null, hidden ? '原文已收' : '显示原文'))
    }
    /* ------------------------------------------------------------ 聊天里的表情条 */

    /**
     * 聊天里划句也能表态：选中文字浮出一排表情，点一下就把这个表情的含义连同选中的句子发出去。
     *
     * 聊天消息是只读的，所以只发一条「关于这段话」的批注（target: chat），和右键批注同一条通道；
     * 回答照旧落在面板里那句话下面。
     */
    function ChatReactions() {
      const store = useStore()
      const [spot, setSpot] = React.useState(null)
      const list = reactionList()

      React.useEffect(() => {
        const inBar = node => node instanceof Element && node.closest('.dsha-emoji') !== null
        const onUp = (event) => {
          if (inBar(event.target)) return
          /* 等浏览器把选区定下来再量位置 */
          window.setTimeout(() => {
            const selection = window.getSelection()
            if (selection === null || selection.isCollapsed === true || selection.rangeCount === 0) {
              setSpot(null)
              return
            }
            const range = selection.getRangeAt(0)
            const node = range.startContainer.nodeType === 1
              ? range.startContainer
              : range.startContainer.parentElement
            const flow = node === null ? null : node.closest('[data-chat-flow]')
            if (flow === null) {
              setSpot(null)
              return
            }
            const text = clipQuote(selection.toString(), QUOTE_STORE_MAX)
            if (text === '') {
              setSpot(null)
              return
            }
            const rect = range.getBoundingClientRect()
            setSpot({
              x: rect.left + Math.min(Math.max(rect.width / 2, 0), 120),
              y: rect.top,
              quote: text,
            })
          }, 0)
        }
        const onDown = (event) => {
          if (inBar(event.target)) return
          setSpot(null)
        }
        const onScroll = () => setSpot(null)
        document.addEventListener('mouseup', onUp, true)
        document.addEventListener('pointerdown', onDown, true)
        window.addEventListener('scroll', onScroll, true)
        return () => {
          document.removeEventListener('mouseup', onUp, true)
          document.removeEventListener('pointerdown', onDown, true)
          window.removeEventListener('scroll', onScroll, true)
        }
      }, [])

      if (spot === null || list.length === 0) return null

      const sessionId = store.active
      const send = (reaction, how) => {
        if (sessionId === null || sessionId === undefined || sessionId === '') return
        /* 0.137：聊天里的表情条也认 insert（0.136.6 只接了文档里那条，这条的提示写着 Ctrl+点击放进输入框、实际却照样发送）。
           insert：只放进输入框，不建批注、不发送；下面的发送路径一个字没改。 */
        if (how === 'insert') {
          const ok = insertReactionLine(reaction, spot.quote)
          setSpot(null)
          try {
            const selection = window.getSelection()
            if (selection !== null) selection.removeAllRanges()
          } catch (error) { /* 清不掉选区不影响 */ }
          if (ok !== true) commit({ reanchorHint: '没能放进输入框（输入框不可用），这次什么都没做' })
          return
        }
        const added = addAnnotation(sessionId, {
          target: 'chat',
          quote: spot.quote,
          note: reaction.emoji + ' ' + reaction.meaning,
        })
        setSpot(null)
        try {
          const selection = window.getSelection()
          if (selection !== null) selection.removeAllRanges()
        } catch (error) {
          /* 清不掉选区也不挡发送 */
        }
        const item = added === null || added === undefined ? null : added.item
        if (item !== null) {
          window.setTimeout(() => { deliver([item], sessionId) }, 140)
        }
      }
      return h(EmojiBar, {
        left: Math.max(8, Math.min(spot.x, window.innerWidth - 320)),
        /* 让开 DSH 自带的那颗「引用」浮钮（它也在选区上方），撞一起就点不着了 */
        top: Math.max(8, spot.y - 92),
        onPick: send,
      })
    }

    /**
     * 划词后那一排表情：按钮 + 末尾一个「+」。
     *
     * 「+」展开一个小输入条（表情 + 含义），加完写进宿主配置（`reactions`），
     * 下次划词就多一个按钮 —— 不逼用户去设置页敲格式。
     */
    function EmojiBar(props) {
      useStore()
      const [adding, setAdding] = React.useState(false)
      const [emoji, setEmoji] = React.useState('')
      const [meaning, setMeaning] = React.useState('')
      const list = reactionList()
      const add = () => {
        const key = emoji.trim()
        const say = meaning.trim()
        if (key === '' || say === '') return
        const next = mergeReactionText(state.reactions, key, say)
        commit({ reactions: next }, true)
        writePluginConfig({ reactions: next })
        setAdding(false)
        setEmoji('')
        setMeaning('')
      }
      return h('div', {
        className: 'dsha-emoji',
        style: { left: String(props.left) + 'px', top: String(props.top) + 'px' },
      },
        adding
          ? h('div', { className: 'dsha-emoji-add' },
            h('input', {
              className: 'dsha-emoji-input dsha-emoji-emoji',
              value: emoji,
              placeholder: '表情',
              autoFocus: true,
              onChange: event => setEmoji(event.target.value),
            }),
            h('input', {
              className: 'dsha-emoji-input',
              value: meaning,
              placeholder: '含义，比如「就这么做」',
              onChange: event => setMeaning(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  add()
                } else if (event.key === 'Escape') {
                  event.preventDefault()
                  setAdding(false)
                }
              },
            }),
            h('button', { type: 'button', className: 'dsha-emoji-ok', onClick: add }, '加'))
          : null,
        list.map(reaction => h('button', {
          key: reaction.emoji,
          type: 'button',
          className: 'dsha-emoji-btn',
          title: reactionTitleOf(reaction.meaning, state.reactionAction),
          onClick: event => props.onPick(reaction, reactionHowOf(state.reactionAction, event)),
        }, reaction.emoji)),
        adding
          ? null
          : h('button', {
            type: 'button',
            className: 'dsha-emoji-btn dsha-emoji-more',
            title: '加一个自己的表情（含义会原样发给我）',
            onClick: () => setAdding(true),
          }, '+'))
    }

    /* ---------------------------------------------------------------- 标题栏按钮 */

    function AnnotateButton(props) {
      const store = useStore()
      const sessionId = props.sessionId
      const list = itemsOf(sessionId)
      const pending = list.filter(entry => entry.status === 'queued')

      const open = store.open === true && store.active === sessionId

      React.useEffect(() => {
        runtime.actions = props.inputActions === undefined ? null : props.inputActions
      }, [props.inputActions])

      React.useEffect(() => {
        if (state.active !== sessionId) commit({ active: sessionId })
      }, [sessionId])

      return h('button', {
        type: 'button',
        className: 'dsha-btn',
        title: open ? '收起批注' : '划句批注：选中一句话后右键',
        'aria-pressed': open ? 'true' : 'false',
        onClick: () => commit({ open: !open, active: sessionId }),
      },
        h('span', { className: 'dsha-ico' }, '\u270E'),
        /* 只留一个数：待发的在面板里写着，标题栏不必再挂个小方块（那个底色在这个上下文里是浅灰的，看着像白块） */
        h('span', null, list.length === 0 ? '批注' : '批注 ' + String(list.length)),
      )
    }

    /* ------------------------------------------------------------------ 侧栏面板 */

    const MIN_TOP = 46
    const MIN_W = 280
    const MIN_H = 200

    /** 界面上的按钮/提示文案，被误粘进输入框时不该当成批注发出去。 */
    const UI_NOISE = [
      '加完立刻发出去', '先攒着', '预批注', '直接批注', '要改', '问一句',
      '定位', '已回复', '删除', '清空', '关闭', '取消', '发送', '添加',
    ]

    /** 存下来的几何可能来自更小的窗口或误拖到屏外，渲染前一律夹回可视区。 */
    function clampGeometry(ui) {
      const w = Math.max(MIN_W, Math.min(ui.w, Math.max(MIN_W, window.innerWidth - 24)))
      const h = Math.max(MIN_H, Math.min(ui.h, Math.max(MIN_H, window.innerHeight - MIN_TOP - 12)))
      const x = Math.max(0, Math.min(ui.x, Math.max(0, window.innerWidth - w)))
      const y = Math.max(MIN_TOP, Math.min(ui.y, Math.max(MIN_TOP, window.innerHeight - h)))
      return { x, y, w, h }
    }

    /** 面板默认落在聊天列右侧、右侧栏左边，不再横在屏幕正中。 */
    function defaultGeometry() {
      const width = 380
      const height = Math.min(560, Math.max(320, window.innerHeight - 240))
      let x = Math.max(16, window.innerWidth - width - 24)
      try {
        const flow = document.querySelector('[data-chat-flow]')
        if (flow !== null) {
          const rect = flow.getBoundingClientRect()
          if (rect.width > 200) {
            x = Math.max(16, Math.min(rect.right - width - 10, window.innerWidth - width - 16))
          }
        }
      } catch (error) {
        /* 量不到就用视口兜底 */
      }
      return { x, y: 72, w: width, h: height }
    }

    function AnnotatePanel() {
      const store = useStore()

      /* 所有 hook 必须在早返回之前：否则开关面板时 hook 数量变化，React 会抛 #310（渲染更多 hook）。 */
      const [clearArm, setClearArm] = React.useState(null)
      /* 抽屉搜索词 + 卡片「展开全部」状态：都只是显示层，不影响发送集合。 */
      const [query, setQuery] = React.useState('')
      const [openCards, setOpenCards] = React.useState({})
      React.useEffect(() => {
        if (state.ui === null) commit({ ui: defaultGeometry() }, true)
      }, [])
      if (store.open !== true || store.active === null) return null

      const sessionId = store.active
      const geo = clampGeometry(store.ui === null ? defaultGeometry() : store.ui)



      const beginDrag = (event) => {
        if (event.button !== 0) return
        /* 按钮、输入框、文本域、下拉、可编辑区里按下去都不算「拖动标题栏」：
           以前只排除 button，输入框被 preventDefault 掉，光标进不去（点不了/打不了字）。 */
        if (event.target instanceof Element
          && event.target.closest('button, input, textarea, select, [contenteditable="true"]') !== null) return
        event.preventDefault()
        const base = { mx: event.clientX, my: event.clientY, x: geo.x, y: geo.y }
        /* 0.113：一帧最多提交一次几何（7.4）。 */
        const frame = rafGeom()
        setDragging(true)
        const move = (moving) => {
          /* 在窗口外松手时 pointerup 收不到，靠按键状态兜底解绑。 */
          if (moving.buttons === 0) {
            up()
            return
          }
          frame.push(() => commit({
            ui: {
              ...geo,
              x: Math.max(0, Math.min(base.x + (moving.clientX - base.mx), Math.max(0, window.innerWidth - geo.w))),
              /* 顶到窗口最上面时标题栏会被 DSH 自己的标题条抢走，所以留一条拖动余量。 */
              y: Math.max(MIN_TOP, Math.min(base.y + (moving.clientY - base.my), Math.max(MIN_TOP, window.innerHeight - geo.h))),
            },
          }))
        }
        const up = () => {
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
          window.removeEventListener('pointercancel', up)
          frame.flush()
          setDragging(false)
          persist()
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
      }

      /** mode: 'e' 调宽 / 's' 调高 / 'se' 一起 / 'w' 左边缘（改宽+移 x） / 'n' 上边缘（改高+移 y）。 */
      const beginResize = (event, mode) => {
        event.preventDefault()
        event.stopPropagation()
        const base = { mx: event.clientX, my: event.clientY, x: geo.x, y: geo.y, w: geo.w, h: geo.h }
        const frame = rafGeom()
        setDragging(true)
        const move = (moving) => {
          /* 同上：窗口外松手也要能解绑。 */
          if (moving.buttons === 0) {
            up()
            return
          }
          const dx = moving.clientX - base.mx
          const dy = moving.clientY - base.my
          let w = base.w
          let h = base.h
          let x = base.x
          let y = base.y

          if (mode === 'e' || mode === 'se') {
            w = Math.max(MIN_W, Math.min(base.w + dx, window.innerWidth - base.x - 8))
          } else if (mode === 'w') {
            w = Math.max(MIN_W, Math.min(base.w - dx, base.x + base.w))
            x = base.x + base.w - w
          }
          if (mode === 's' || mode === 'se') {
            h = Math.max(MIN_H, Math.min(base.h + dy, window.innerHeight - base.y - 8))
          } else if (mode === 'n') {
            h = Math.max(MIN_H, Math.min(base.h - dy, base.y + base.h - MIN_TOP))
            y = base.y + base.h - h
          }
          frame.push(() => commit({ ui: { x, y, w, h } }))
        }
        const up = () => {
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
          window.removeEventListener('pointercancel', up)
          frame.flush()
          setDragging(false)
          persist()
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
      }
      const list = itemsOf(sessionId)
      const pending = list.filter(entry => entry.status === 'queued')

      const picked = store.picked === undefined || store.picked === null ? {} : store.picked
      const chosen = pending.filter(entry => picked[entry.id] === true)
      const toSend = chosen.length > 0 ? chosen : pending
      const stale = store.undo !== null && Date.now() - store.undo.at < 10000
      /* 清空要连点两下，但计时只对当前会话有效：切走再点一下不该把别的会话清空。 */
      const armed = clearArm !== null && clearArm !== undefined
        && clearArm.sid === sessionId
        && Date.now() - clearArm.at <= 3000

      const send = () => {
        if (toSend.length === 0) return
        const result = deliver(toSend, sessionId)
        if (result.sent === 0) console.warn('[annotate] 没能把批注写进输入框')
        else commit({ picked: {} })
      }

      const dirtyCount = pending.filter(entry => entry.dirty === true).length
      const batchCount = toSend.length === 0 ? 0 : planBatches(toSend).length
      const firstBatchSize = Math.min(toSend.length, MAX_ITEMS_PER_BATCH)

      /* 只有「这个文件的编辑器正开着、却找不到引文」才算丢；文件没打开不算丢。
         结果缓存 800ms：拖动面板时每帧都会重渲染，别每帧去扫一遍编辑器 DOM。 */
      const fileInEditor = (entry) => {
        if (typeof entry.path !== 'string' || entry.path === '') return false
        try {
          return visibleEditors().some(element => editorPathOf(element) === entry.path)
        } catch (error) {
          return false
        }
      }

      const lostNow = (entry) => {
        /* 已经写回文档的批注：原句本来就被回答替换掉了，不该再报「原文找不到」。 */
        if (entry.status === 'resolved') return false
        const key = entry.id + '|' + String(entry.quote) + '|'
          + String(entry.lineStart) + '|' + String(entry.path)
          + '|' + String(state.doc === null || state.doc === undefined ? 0 : state.doc.editedAt)
          + '|' + String(docBlocksNow(sessionId).length)
        const now = Date.now()
        const cache = runtime.lostCache
        if (cache.size > 300) cache.clear()
        const hit = cache.get(entry.id)
        if (hit !== undefined && hit.key === key && now - hit.at < 800) return hit.value
        const value = entry.target === 'file'
          ? (fileInEditor(entry) && locateEntryQuote(entry) === null && previewRangeFor(entry) === null)
          /* 文档批注：整篇里都找不到这句原文，才算「失效」。
             以前只判定 file 目标，文档批注即使原文被改掉也一声不响（用户看到的
             就是「重启后高亮没了，也没人告诉我为什么」）。 */
          : (entry.target === 'doc' && docBlocksNow(sessionId).length > 0 && quoteInDocBlocks(docBlocksNow(sessionId), entry.quote) !== true)
        cache.set(entry.id, { key, at: now, value })
        return value
      }

      const card = (entry, index) => {
        const lost = lostNow(entry)
        const longText = String(entry.note === undefined ? '' : entry.note).length
          + String(entry.reply === undefined ? '' : entry.reply).length > 140
        const expanded = openCards[entry.id] === true
        return h('div', {
          key: entry.id,
          className: openCards[entry.id] === true ? 'dsha-card dsha-card-open' : 'dsha-card',
          'data-status': entry.status,
          'data-lost': lost ? '1' : '0',
        },
          h('div', { className: 'dsha-card-quote', title: entry.quote }, entry.quote),
          typeof entry.path === 'string'
            ? h('div', { className: 'dsha-path' }, entry.path + (typeof entry.lineStart === 'number' ? ':' + String(entry.lineStart) : ' : 无行号'))
            : null,
          h('div', { className: 'dsha-card-note' }, entry.note),
          typeof entry.reply === 'string' && entry.reply !== ''
            ? h('div', { className: 'dsha-reply', title: entry.reply }, entry.reply)
            : null,
          lost
            ? h('div', { className: 'dsha-warn' }, '原文找不到了：可以在编辑器里重新划一句，把这条指过去，也可以直接删掉。')
            : null,
          entry.status === 'failed'
            ? h('div', { className: 'dsha-fail' }, typeof entry.failNote === 'string' && entry.failNote !== '' ? entry.failNote : failureNote('turn-error'))
            : null,
          entry.downgraded === true
            ? h('div', { className: 'dsha-hint' }, '聊天消息只读，已按「问一句」发出')
            : null,
          h('div', { className: 'dsha-card-foot' },
            entry.status !== 'queued' ? null : h('input', {
              type: 'checkbox',
              className: 'dsha-pick',
              checked: picked[entry.id] === true,
              title: '勾上就只发勾选的',
              onChange: () => commit({
                picked: { ...picked, [entry.id]: picked[entry.id] !== true },
              }),
            }),
            /* 位置就是身份，不再编号 */
            h('span', { className: 'dsha-dot', 'data-status': entry.status }),
            h('span', { className: 'dsha-tag', 'data-kind': entry.kind },
              entry.kind === 'question' ? '问' : (entry.kind === 'auto' ? '批注' : '改')),
            h('div', { className: 'dsha-spacer' }),
            entry.target === 'file'
              ? h('button', {
                type: 'button',
                className: 'dsha-mini',
                title: '跳到文件里的这一句',
                onClick: () => jumpToEntry(entry),
              }, '定位')
              : null,
            entry.status === 'failed'
              ? h('button', {
                type: 'button',
                className: 'dsha-mini',
                'data-on': '1',
                title: '放回待发送，下次点「发送」时一起重新发出去',
                onClick: () => resendAnnotation(sessionId, entry.id),
              }, '重发')
              : null,
            lost
              ? h('button', {
                type: 'button',
                className: 'dsha-mini',
                title: '在编辑器里选一句新原文，把这条改指过去',
                onClick: () => commit({
                  reanchorId: entry.id,
                  reanchorHint: '在编辑器里选中新的句子，右键即可把这条改指过去',
                }),
              }, '重划')
              : null,
            h('button', {
              type: 'button',
              className: 'dsha-mini',
              onClick: () => removeAnnotation(sessionId, entry.id),
            }, '删除'),
          ),
        )
      }

      /* 分组口径：主对话 / 每份文档各一组 / 每个文件一组。
         以前只认 target==='file'，文档批注（target==='doc'）全掉进「对话」，
         想找没发出去的预批注得在混在一起的列表里翻。 */
      const docTitleOf = (docKey) => {
        const found = libEntryOf(sessionId, docKey)
        if (found !== null && found !== undefined && typeof found.title === 'string' && found.title.trim() !== '') {
          return '📄 ' + found.title.trim()
        }
        return '📄 文档'
      }
      const groupKeyOf = (entry) => {
        if (entry.target === 'doc') return docTitleOf(entry.docKey)
        if (entry.target === 'file' && typeof entry.path === 'string' && entry.path !== '') return '🗂 ' + entry.path
        return '💬 主对话'
      }
      const currentDoc = docForSession(sessionId)
      const currentDocKey = currentDoc !== null && currentDoc !== undefined && typeof currentDoc.key === 'string' ? currentDoc.key : ''
      const grouped = []
      {
        const byKey = new Map()
        /* 「只看未发」/「只看失效」：只影响显示，不影响 list 本身（发送集合、计数都按 list 算）。 */
        const onlyQueued = state.onlyQueued === true
        const onlyLost = state.onlyLost === true
        /* 0.133.5：「只看当前文档」——文档面板上正在看的那份（本会话的）；没有打开的文档时这个开关不起作用。 */
        const onlyDoc = state.onlyDoc === true && currentDocKey !== ''
        const needle = query.trim().toLowerCase()
        list.forEach((entry, index) => {
          if (onlyQueued && entry.status !== 'queued') return
          if (onlyLost && lostNow(entry) !== true) return
          if (onlyDoc && entryOnDoc(entry, currentDocKey) !== true) return
          /* 搜索：只过滤「显示」，list / pending / toSend 都不动（发送范围不跟搜索走）。
             0.133.5：追问 / 回复的整段对话（thread）也搜。 */
          if (needle !== '') {
            const talk = Array.isArray(entry.thread) ? entry.thread.map(msg => (msg !== null && msg !== undefined ? msg.text : '')) : []
            const hay = [entry.quote, entry.note, entry.reply, entry.path, entry.suggested, ...talk]
              .filter(text => typeof text === 'string').join('\n').toLowerCase()
            if (hay.indexOf(needle) < 0) return
          }
          const key = groupKeyOf(entry)
          if (!byKey.has(key)) byKey.set(key, [])
          byKey.get(key).push({ entry, index })
        })
        for (const [key, rows] of byKey) {
          /* 没发出去的排前面：找预批注不用滚。 */
          rows.sort((a, b) => {
            const left = a.entry.status === 'queued' ? 0 : 1
            const right = b.entry.status === 'queued' ? 0 : 1
            if (left !== right) return left - right
            return String(b.entry.createdAt === undefined ? '' : b.entry.createdAt)
              .localeCompare(String(a.entry.createdAt === undefined ? '' : a.entry.createdAt))
          })
          grouped.push({ key, rows })
        }
        /* 主对话永远排第一，其余按名字排，方便认。 */
        grouped.sort((a, b) => {
          const left = a.key.indexOf('主对话') >= 0 ? 0 : 1
          const right = b.key.indexOf('主对话') >= 0 ? 0 : 1
          if (left !== right) return left - right
          return a.key.localeCompare(b.key)
        })
      }

      /* 导出当前会话的全部批注（含 AI 回复）：Markdown 给人看，CSV 进表格。 */
      const exportAnnotations = (kind) => {
        try {
          const title = state.doc !== null && state.doc !== undefined && typeof state.doc.title === 'string'
            ? state.doc.title
            : '对话文档'
          const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/gu, '')
          if (kind === 'csv') {
            downloadText('批注-' + stamp + '.csv', annotationsToCsv(list), 'text/csv')
            return
          }
          downloadText('批注-' + stamp + '.md', annotationsToMarkdown(list, title), 'text/markdown')
        } catch (error) {
          /* 导出失败不影响面板 */
        }
      }

      const panel = h('div', {
        className: 'dsha-panel',
        role: 'complementary',
        'aria-label': '划句批注',
        style: {
          left: String(geo.x) + 'px',
          top: String(geo.y) + 'px',
          width: String(geo.w) + 'px',
          height: String(geo.h) + 'px',
          zIndex: 9999,
        },
      },
        h('div', {
          className: 'dsha-head',
          title: '拖动移动 · 双击复位',
          onPointerDown: beginDrag,
          onDoubleClick: (event) => {
            if (event.target instanceof Element
              && event.target.closest('input, button, textarea, select') !== null) return
            commit({ ui: defaultGeometry() }, true)
          },
        },
          h('span', { className: 'dsha-title' }, '划句批注'),
          h('input', {
            type: 'search',
            className: 'dsha-search',
            value: query,
            placeholder: '搜批注 / 回复 / 文件…',
            title: '只过滤显示，不影响要发送的批注',
            onChange: event => setQuery(event.target.value),
            onPointerDown: event => event.stopPropagation(),
            onDoubleClick: event => event.stopPropagation(),
          }),
          query.trim() === ''
            ? null
            : h('span', { className: 'dsha-hint' }, '命中 ' + String(grouped.reduce((sum, group) => sum + group.rows.length, 0))),
          pending.length > 0
            ? h('span', { className: 'dsha-count' },
              chosen.length > 0
                ? '已选 ' + String(chosen.length) + ' / 共 ' + String(pending.length)
                : String(pending.length) + ' 条待发')
            : null,
          h('div', { className: 'dsha-spacer' }),
          list.length === 0
            ? null
            : h('button', {
              type: 'button',
              className: 'dsha-mini',
              'data-on': state.onlyQueued === true ? '1' : '0',
              title: '只显示还没发出去的批注',
              onClick: () => commit({ onlyQueued: state.onlyQueued !== true }, true),
            }, state.onlyQueued === true ? '只看未发 ✓' : '只看未发'),
          list.length === 0
            ? null
            : h('button', {
              type: 'button',
              className: 'dsha-mini',
              'data-on': state.onlyLost === true ? '1' : '0',
              title: '只显示原文被改掉、定位不到的批注',
              onClick: () => commit({ onlyLost: state.onlyLost !== true }, true),
            }, state.onlyLost === true ? '只看失效 ✓' : '只看失效'),
          list.length === 0 || currentDocKey === ''
            ? null
            : h('button', {
              type: 'button',
              className: 'dsha-mini',
              'data-on': state.onlyDoc === true ? '1' : '0',
              title: '只显示挂在文档面板正在看的那份上的批注' + (currentDoc !== null && typeof currentDoc.title === 'string' && currentDoc.title !== '' ? '（' + currentDoc.title + '）' : ''),
              onClick: () => commit({ onlyDoc: state.onlyDoc !== true }, true),
            }, state.onlyDoc === true ? '当前文档 ✓' : '当前文档'),
          list.length === 0
            ? null
            : h('button', {
              type: 'button',
              className: 'dsha-mini',
              title: '把全部批注导出为 Markdown（含 AI 回复）',
              onClick: () => exportAnnotations('md'),
            }, '导出 .md'),
          list.length === 0
            ? null
            : h('button', {
              type: 'button',
              className: 'dsha-mini',
              title: '把全部批注导出为 CSV（可进 Excel）',
              onClick: () => exportAnnotations('csv'),
            }, '导出 .csv'),
          h('button', {
            type: 'button',
            className: 'dsha-mini',
            onClick: () => commit({ open: false }),
          }, '关闭'),
        ),
        store.reanchorHint === '' || store.reanchorHint === undefined
          ? null
          : h('div', { className: 'dsha-undo' },
            h('span', null, store.reanchorHint),
            h('button', {
              type: 'button',
              className: 'dsha-mini',
              onClick: () => commit({ reanchorId: '', reanchorHint: '' }),
            }, '取消'),
          ),
        stale ? h('div', { className: 'dsha-undo' },
          h('span', null, '已删除一条批注'),
          h('button', { type: 'button', className: 'dsha-mini', onClick: undoRemove }, '撤销'),
        ) : null,
        list.length === 0
          ? h('div', { className: 'dsha-empty' },
            '还没有批注。',
            h('br'),
            '在对话里用鼠标选中一句话，然后',
            h('strong', null, '右键'),
            '。',
            h('br'),
            h('span', { className: 'dsha-hint' },
              '工具卡、代码块和正在生成的内容不能批注。'),
          )
          : h('div', { className: 'dsha-body' },
            grouped.map((group) => {
              const open = store.collapsed[group.key] !== true
              const left = group.rows.filter(row => row.entry.status === 'queued').length
              return h('div', { className: 'dsha-group-wrap', key: group.key },
                h('button', {
                  type: 'button',
                  className: 'dsha-group',
                  title: group.key,
                  onClick: () => commit({
                    collapsed: { ...store.collapsed, [group.key]: open },
                  }),
                },
                  h('span', { className: 'dsha-caret' }, open ? '▾' : '▸'),
                  h('span', { className: 'dsha-group-name' }, group.key),
                  h('span', { className: 'dsha-group-count' }, String(group.rows.length)),
                  left > 0 ? h('span', { className: 'dsha-dot' }) : null,
                ),
                open
                  ? h('div', { className: 'dsha-group-body' },
                    group.rows.map(row => card(row.entry, row.index)))
                  : null,
              )
            }),
          ),
        dirtyCount > 0
          ? h('div', { className: 'dsha-warn' },
            h('span', null, '有 ' + String(dirtyCount) + ' 条所在的文件还没保存，先保存更稳。'),
            h('button', {
              type: 'button',
              className: 'dsha-mini',
              title: '只把已保存的那些发出去',
              onClick: () => {
                const safe = toSend.filter(entry => entry.dirty !== true)
                if (safe.length > 0) deliver(safe, sessionId)
              },
            }, '先发已保存的'))
          : null,
        h('div', { className: 'dsha-foot' },
          h('button', {
            type: 'button',
            className: 'dsha-btn dsha-btn-primary',
            disabled: toSend.length === 0,
            onClick: send,
          }, '发送 ' + String(firstBatchSize) + ' 条'),
          h('span', { className: 'dsha-hint' }, chosen.length > 0
            ? '只发勾选的'
            : (batchCount > 1 ? '先发第 1 批，剩下的再发' : '会先填进输入框再发送')),
          h('div', { className: 'dsha-spacer' }),
          list.length > 0 ? h('button', {
            type: 'button',
            className: 'dsha-btn',
            onClick: () => {
              if (armed !== true) {
                setClearArm({ sid: sessionId, at: Date.now() })
                window.setTimeout(() => setClearArm(null), 3200)
                return
              }
              setClearArm(null)
              putItems(sessionId, [])
            },
          }, armed ? '再点一次清空' : '清空') : null,
        ),
        h('div', {
          className: 'dsha-edge dsha-edge-n',
          title: '拖动调整高度',
          onPointerDown: event => beginResize(event, 'n'),
        }),
        h('div', {
          className: 'dsha-edge dsha-edge-w',
          title: '拖动调整宽度',
          onPointerDown: event => beginResize(event, 'w'),
        }),
        h('div', {
          className: 'dsha-edge dsha-edge-e',
          title: '拖动调整宽度',
          onPointerDown: event => beginResize(event, 'e'),
        }),
        h('div', {
          className: 'dsha-edge dsha-edge-s',
          title: '拖动调整高度',
          onPointerDown: event => beginResize(event, 's'),
        }),
        h('div', {
          className: 'dsha-grip',
          title: '拖动缩放（宽高一起）',
          onPointerDown: event => beginResize(event, 'se'),
        }),
      )
      return panel
    }

    /* ------------------------------------------- 右侧文件编辑器（CodeMirror 6） */
    /* 全部假设都集中在这一段；任何一条失效都只让"文件批注"降级，不影响聊天批注。 */

    function editorRootOf(target) {
      try {
        if (!(target instanceof Element)) return null
        return target.closest('.cm-editor')
      } catch (error) {
        return null
      }
    }

    /** 复刻 EditorView.findFromDOM：CM6 把 tile 挂在 .cm-content 的 cmTile 私有字段上。 */
    function viewOf(root) {
      try {
        const content = root.querySelector('.cm-content')
        if (content === null) return null
        const tile = content.cmTile
        if (tile === null || tile === undefined) return null
        if (tile.view !== undefined && tile.view !== null) return tile.view
        if (tile.root !== undefined && tile.root !== null) return tile.root.view || null
        return null
      } catch (error) {
        return null
      }
    }

    function selectionOf(root, view) {
      try {
        if (view !== null && view.state !== undefined) {
          const main = view.state.selection.main
          if (main.empty === true) return null
          const text = view.state.sliceDoc(main.from, main.to)
          if (String(text).trim() === '') return null
          return { text, from: main.from, to: main.to }
        }
        const selection = window.getSelection()
        if (selection === null || selection.isCollapsed === true) return null
        if (selection.anchorNode === null || selection.focusNode === null) return null
        if (!root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) return null
        const text = selection.toString()
        if (text.trim() === '') return null
        return { text, from: null, to: null }
      } catch (error) {
        return null
      }
    }

    function fileInfoOf(root) {
      try {
        const host = root.closest('[data-dsh-native-tab-host]')
          || root.closest('[data-dsh-better-sidebar]')
          || document.body
        let input = host.querySelector('input[class*="editorPathInput"]')
        if (input === null) {
          const candidates = Array.from(host.querySelectorAll('input[title]'))
            .filter(el => /^(?:[A-Za-z]:[\\/]|\/|\\\\)/u.test(el.title === undefined ? '' : el.title))
          if (candidates.length === 1) input = candidates[0]
        }
        if (input === null) return null
        const abs = input.title === undefined ? '' : input.title
        const rel = input.value === undefined ? '' : input.value
        if (abs === '') return null
        const posix = rel !== '' && rel !== abs ? rel.replace(/\\/gu, '/') : abs.replace(/\\/gu, '/')
        return { abs, rel, posixPath: posix, dirty: host.querySelector('[class*="dirtyDot"]') !== null }
      } catch (error) {
        return null
      }
    }

    function linesOf(view, from, to) {
      if (view === null || from === null) return {}
      try {
        const doc = view.state.doc
        let lineEnd = doc.lineAt(to).number
        if (to > from && doc.sliceString(to - 1, to) === '\n' && lineEnd > doc.lineAt(from).number) {
          lineEnd -= 1
        }
        return { lineStart: doc.lineAt(from).number, lineEnd }
      } catch (error) {
        return {}
      }
    }

    function contextOf(view, from, to) {
      if (view === null || from === null) return {}
      try {
        const doc = view.state.doc
        return {
          prefix: doc.sliceString(Math.max(0, from - 30), from),
          suffix: doc.sliceString(to, Math.min(doc.length, to + 30)),
        }
      } catch (error) {
        return {}
      }
    }

    /** 选区落在词中间时，向前后吸附到词边界；CJK 会扩到整串（受 24 字上限约束）。 */
    function snapRange(view, from, to) {
      try {
        const doc = view.state.doc
        const isWord = (ch) => ch !== '' && /[\p{L}\p{N}_]/u.test(ch)
        let a = from
        let b = to
        let guard = 24
        while (a > 0 && guard > 0) {
          if (!isWord(doc.sliceString(a - 1, a)) || !isWord(doc.sliceString(a, a + 1))) break
          a -= 1
          guard -= 1
        }
        guard = 24
        while (b < doc.length && guard > 0) {
          if (!isWord(doc.sliceString(b - 1, b)) || !isWord(doc.sliceString(b, b + 1))) break
          b += 1
          guard -= 1
        }
        if (a === from && b === to) return null
        return { text: doc.sliceString(a, b), from: a, to: b }
      } catch (error) {
        return null
      }
    }

    /** 右键落在右侧编辑器里且有选区时，把「文件 + 行号 + 原文」写进 runtime.target 并弹出浮层。 */
    function openFileSurface(root, event, trace) {
      const mark = typeof trace === 'function' ? trace : () => {}
      const view = viewOf(root)
      mark('3|view=' + (view === null ? 'null' : 'ok'))
      let picked = selectionOf(root, view)
      if (picked !== null && view !== null && picked.from !== null) {
        const snapped = snapRange(view, picked.from, picked.to)
        if (snapped !== null) {
          picked = snapped
          mark('3b|已吸附到词边界')
        }
      }
      if (picked === null) {
        commit({ debug: '在编辑器内，但没有选区（view=' + (view === null ? 'null' : 'ok') + '）' })
        mark('4|无选区|view=' + (view === null ? 'null' : 'ok'))
        return false
      }
      mark('5|选区=' + String(picked.text.length) + '字')
      const info = fileInfoOf(root)
      if (info === null) {
        commit({ debug: '有选区，但读不到文件路径（editorPathInput 没找到）' })
        mark('6|无路径')
        return false
      }
      mark('7|路径=' + info.posixPath)
      if (state.active === null) {
        commit({ debug: '有选区有路径，但没有活动会话' })
        mark('8|无会话')
        return false
      }
      const lines = linesOf(view, picked.from, picked.to)
      const context = contextOf(view, picked.from, picked.to)
      runtime.target = {
        kind: 'file',
        path: info.posixPath,
        absPath: info.abs,
        lineStart: typeof lines.lineStart === 'number' ? lines.lineStart : undefined,
        lineEnd: typeof lines.lineEnd === 'number' ? lines.lineEnd : undefined,
        prefix: context.prefix,
        suffix: context.suffix,
        quote: picked.text,
        dirty: info.dirty,
      }
      runtime.targetAt = Date.now()
      const x = Math.max(8, Math.min(event.clientX + 10, window.innerWidth - 380))
      /* 上边留 54：浮层顶上还挂着一颗表情胶囊，别让它顶出窗口。 */
      const y = Math.max(54, Math.min(event.clientY + 12, window.innerHeight - 280))
      commit({
        surface: { sessionId: state.active, x, y },
        debug: '已捕获 ' + info.posixPath + (typeof lines.lineStart === 'number' ? ':' + String(lines.lineStart) : '') + '（view=' + (view === null ? 'null' : 'ok') + '）',
      })
      mark('OK|' + info.posixPath + ':' + (typeof lines.lineStart === 'number' ? String(lines.lineStart) : '-'))
      return true
    }

    function installEditorHooks() {
      const describe = (target) => {
        try {
          if (!(target instanceof Element)) return '非元素'
          const cls = typeof target.className === 'string' && target.className !== ''
            ? '.' + target.className.split(/\s+/u)[0]
            : ''
          return target.tagName + cls
        } catch (error) {
          return '?'
        }
      }
      const onContextMenu = (event) => {
        /* 诊断已收尾：标题栏不再被改写（曾用 document.title 做外部可读的探针）。 */
        const trace = (mark) => {
          try { runtime.trace = String(mark).slice(0, 150) } catch (error) { /* 忽略 */ }
        }
        trace('0|进入监听|' + describe(event.target))
        let root = null
        try {
          root = editorRootOf(event.target)
        } catch (error) {
          root = null
        }
        if (root === null) {
          const preview = previewRootOf(event.target)
          if (preview === null) {
            commit({ debug: '右键@' + describe(event.target) + '（不在编辑器或预览内）' })
            trace('1|无编辑器容器|' + describe(event.target))
            return
          }
          let openedPreview = false
          try {
            openedPreview = openPreviewSurface(preview, event)
          } catch (error) {
            commit({ debug: '预览右键处理失败：' + String(error && error.message) })
            openedPreview = false
          }
          if (openedPreview) event.preventDefault()
          return
        }
        trace('2|找到编辑器')
        let opened = false
        try {
          opened = openFileSurface(root, event, trace)
        } catch (error) {
          commit({ debug: '编辑器右键处理失败：' + String(error && error.message) })
          trace('9|异常|' + String(error && error.message))
          opened = false
        }
        if (opened) event.preventDefault()
      }
      /**
       * 主对话里的兜底：DSH 自己的右键批注偶尔会把系统菜单吞掉却没开框（表现就是「右键没反应」）。
       *
       * 做法：先让 DSH 自己走完，等 60ms 再看 —— 已经有 .dsha-surface 说明它开框了，什么都不做；
       * 没有才自己开一个 target:'chat' 的。这里**不提前 preventDefault**：判不出来就把系统菜单放行。
       */
      const onChatContextMenu = (event) => {
        if (state.wideRightClick === false) return
        const target = event.target
        if (!(target instanceof Element)) return
        if (target.closest(MENU_SKIP_SELECTOR) !== null) return
        const flow = target.closest('[data-chat-flow]')
        if (flow === null) return
        const live = window.getSelection()
        if (live === null || live.isCollapsed === true || live.rangeCount === 0) return
        const range = live.getRangeAt(0)
        const startElement = range.startContainer.nodeType === 1
          ? range.startContainer
          : range.startContainer.parentElement
        if (startElement === null || !flow.contains(startElement)) return
        const quote = clipQuote(live.toString(), QUOTE_STORE_MAX)
        if (quote.length < 2) return
        const spot = spotForMouse(event)
        window.setTimeout(() => {
          /* 60ms 内 DSH 已经开了框，或用户点别处取消了选区 —— 都别再弹。 */
          try {
            if (document.querySelector('.dsha-surface') !== null) return
          } catch (error) {
            return
          }
          const still = window.getSelection()
          if (still === null || still.isCollapsed === true) return
          const sessionId = state.active
          if (sessionId === null || sessionId === undefined || sessionId === '') return
          runtime.target = { kind: 'chat', quote }
          runtime.targetAt = Date.now()
          commit({ surface: { sessionId, x: spot.x, y: spot.y }, debug: '主对话右键：自己开框' })
        }, 60)
      }
      document.addEventListener('contextmenu', onContextMenu, true)
      document.addEventListener('contextmenu', onChatContextMenu, true)
      return () => {
        document.removeEventListener('contextmenu', onContextMenu, true)
        document.removeEventListener('contextmenu', onChatContextMenu, true)
      }
    }

    /** 文件批注的浮层：位置由调用方（右键点）给，组件自己不算位置。 */
    function FileSurfaceHost() {
      const store = useStore()
      const surface = store.surface
      const hostRef = React.useRef(null)
      const close = () => {
        clearTarget()
        commit({ surface: null, docPending: null })
      }
      React.useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') close() }
        /* 点空白处就关掉：以前只能点右下角「关闭」，很别扭。 */
        const onDown = (event) => {
          const host = hostRef.current
          if (host === null) return
          if (event.target instanceof Node && host.contains(event.target)) return
          close()
        }
        document.addEventListener('keydown', onKey)
        const timer = window.setTimeout(() => {
          document.addEventListener('pointerdown', onDown, true)
        }, 0)
        return () => {
          document.removeEventListener('keydown', onKey)
          document.removeEventListener('pointerdown', onDown, true)
          window.clearTimeout(timer)
        }
      }, [surface])
      /* 贴着窗口底部开框时整张卡会被裁掉一截（全屏文档里最明显，窗口底 320px 的钳位挡不住）：
         装进来以后量一次真实高度，装不下就往上顶；还装不下就贴到顶。 */
      React.useEffect(() => {
        if (surface === null || surface === undefined) return
        const host = hostRef.current
        if (host === null) return
        const rect = host.getBoundingClientRect()
        if (rect.height <= 0) return
        if (rect.bottom <= window.innerHeight - 8) return
        /* 上边留 54 是给卡片顶上那颗表情胶囊的 */
        const nextY = Math.max(54, Math.min(surface.y, window.innerHeight - rect.height - 8))
        if (nextY === surface.y) return
        commit({ surface: { ...surface, y: nextY } })
      }, [surface])
      if (surface === null || surface === undefined) return null
      return h('div', {
        ref: hostRef,
        className: 'dsha-float',
        style: { left: String(surface.x) + 'px', top: String(surface.y) + 'px' },
      }, h(AnnotateSurface, {
        key: String(runtime.targetAt),
        readText: () => null,
        dismiss: close,
        clearSelection: () => {},
        sessionId: surface.sessionId,
        initialKind: surface.kind,
      }))
    }

    /* ------------------------------------------------- 编辑器内的常驻高亮 */
    /* 不 import CodeMirror、也不建 Decoration（另一个实例的类身份不兼容），
       改成用 view.coordsAtPos 算屏幕矩形，自己画一层 pointer-events:none 的覆盖层。 */

    const docCache = new WeakMap()

    function visibleEditors() {
      try {
        return [...document.querySelectorAll('.cm-editor')].filter(el => el.getClientRects().length > 0)
      } catch (error) {
        return []
      }
    }

    function docTextOf(view) {
      const cached = docCache.get(view)
      const length = view.state.doc.length
      if (cached !== undefined && cached.length === length) return cached.text
      const text = view.state.doc.toString()
      docCache.set(view, { length, text })
      return text
    }

    /** 一个编辑器当前打开的是哪个文件（工作区相对路径），读不到就是空串。 */
    function editorPathOf(element) {
      try {
        const info = fileInfoOf(element)
        return info === null ? '' : info.posixPath
      } catch (error) {
        return ''
      }
    }

    /* ---------------------------------------------------------- 预览模式适配 */
    /* 预览是渲染后的 HTML：没有 EditorView，但选区就是原生选区，高亮用 CSS Custom Highlight。 */

    function previewRootOf(target) {
      try {
        if (!(target instanceof Element)) return null
        return target.closest('[class*="editorMd"]')
      } catch (error) {
        return null
      }
    }

    function visiblePreviews() {
      try {
        /* 不能用 offsetParent：侧栏里有 position:fixed / transform 时它会一直是 null。 */
        return [...document.querySelectorAll('[class*="editorMd"]')]
          .filter(el => el.getClientRects().length > 0)
      } catch (error) {
        return []
      }
    }

    /** 把预览容器的文本节点拼成一条，再按引文取回 Range。跨元素也能命中。 */
    function rangeInPreview(root, quote) {
      if (typeof quote !== 'string' || quote === '') return null
      try {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null)
        const parts = []
        let total = 0
        let node = walker.nextNode()
        while (node !== null) {
          const text = node.nodeValue === null ? '' : node.nodeValue
          if (text !== '') {
            parts.push({ node, start: total, text })
            total += text.length
          }
          node = walker.nextNode()
        }
        if (parts.length === 0) return null
        const full = parts.map(part => part.text).join('')
        const at = full.indexOf(quote)
        if (at < 0) return null
        const end = at + quote.length
        let startNode = null
        let startOffset = 0
        let endNode = null
        let endOffset = 0
        for (const part of parts) {
          const from = part.start
          const to = part.start + part.text.length
          if (startNode === null && at >= from && at < to) {
            startNode = part.node
            startOffset = at - from
          }
          if (end > from && end <= to) {
            endNode = part.node
            endOffset = end - from
            break
          }
        }
        if (startNode === null || endNode === null) return null
        const range = document.createRange()
        range.setStart(startNode, startOffset)
        range.setEnd(endNode, endOffset)
        return range
      } catch (error) {
        return null
      }
    }

    const PREVIEW_NAMES = ['dsha-q', 'dsha-idle', 'dsha-a', 'dsha-b', 'dsha-ans']

    /** 预览里的常驻高亮：用 CSS Custom Highlight，真正的 Dom Range，能跨元素。 */
    function paintPreviewHighlights(entries) {
      try {
        if (typeof CSS === 'undefined' || CSS.highlights === undefined || typeof Highlight === 'undefined') {
          return
        }
        for (const name of PREVIEW_NAMES) CSS.highlights.delete(name)
        const buckets = new Map()
        for (const entry of entries) {
          const wantPath = typeof entry.path === 'string' ? entry.path : ''
          for (const root of visiblePreviews()) {
            const here = editorPathOf(root)
            if (wantPath !== '' && here !== '' && here !== wantPath) continue
            const range = rangeInPreview(root, entry.quote)
            if (range === null) continue
            let name = 'dsha-q'
            if (entry.status === 'sent') name = Math.floor(Date.now() / 600) % 2 === 0 ? 'dsha-a' : 'dsha-b'
            else if (entry.status === 'sent-idle') name = 'dsha-idle'
            else if (entry.status === 'answered') name = 'dsha-ans'
            if (!buckets.has(name)) buckets.set(name, [])
            buckets.get(name).push(range)
            break
          }
        }
        for (const [name, ranges] of buckets) CSS.highlights.set(name, new Highlight(...ranges))
      } catch (error) {
        /* 浏览器不支持就当没有高亮，不影响批注本身 */
      }
    }

    /** 精确引文找不到时的回锚候选：取首尾各 8 字（改过之后通常还能命中）。 */
    function anchorNeedles(quote) {
      const text = typeof quote === 'string' ? quote.trim() : ''
      if (text === '') return []
      const out = [text]
      if (text.length > 12) {
        out.push(text.slice(0, 8))
        out.push(text.slice(-8))
      }
      return out.filter(item => item.length >= 4)
    }

    /** 一条批注在哪个编辑器、哪一段字符上。优先用行号提示，其次全文唯一命中。 */
    /* 按「批注条目」去定位：文件类批注用（entry 里有 path/lineStart/quote）。
       以前这个函数也叫 locateQuote，被下面 3 参数那版同名覆盖，导致文件高亮、定位、丢失判定全部落空。
       现在改名为 locateEntryQuote，两个各司其职。 */
    /**
     * 最长公共子串：把 quote 对齐到 blockText 上，返回对齐到的区间。
     * 用于「原文被改了几个字」的情况——逐字对不上，但大部分还在。
     * @param {string} blockText 段落正文。
     * @param {string} quote 批注当时的原文。
     * @returns {{from: number, to: number, length: number} | null}
     */
    function bestCommonSpan(blockText, quote) {
      if (typeof blockText !== 'string' || typeof quote !== 'string') return null
      const n = blockText.length
      const m = quote.length
      if (n === 0 || m === 0 || n > 4000 || m > 400) return null
      let best = 0
      let bestEnd = 0
      let prev = new Uint16Array(m + 1)
      let cur = new Uint16Array(m + 1)
      for (let i = 1; i <= n; i += 1) {
        cur[0] = 0
        const code = blockText.charCodeAt(i - 1)
        for (let j = 1; j <= m; j += 1) {
          if (code === quote.charCodeAt(j - 1)) {
            const value = prev[j - 1] + 1
            cur[j] = value
            if (value > best) {
              best = value
              bestEnd = i
            }
          } else {
            cur[j] = 0
          }
        }
        const swap = prev
        prev = cur
        cur = swap
      }
      if (best === 0) return null
      return { from: bestEnd - best, to: bestEnd, length: best }
    }

    /**
     * 模糊认句：原文改了几个字之后，用公共子串把高亮重新对上。
     *
     * 只在**够长**（≥8 字）、**够像**（公共子串 ≥60%）且**在段里唯一**时才认，
     * 任一条件不满足就返回 null —— 宁可只留段右角标记，也不把高亮画到别的句子上。
     * @param {string} blockText 段落正文。
     * @param {string} quote 批注当时的原文。
     * @returns {{from: number, to: number, length: number} | null}
     */
    /**
     * 子序列对齐：quote 的字符有多少能在 block 里按顺序找到，以及覆盖到 block 的哪一段。
     * 这是「改了几个字」的正确度量——连续片段会碎掉，子序列不会。
     * @param {string} blockText 段落正文。
     * @param {string} quote 批注当时的原文。
     * @returns {{matched: number, first: number, last: number} | null}
     */
    function subsequenceStats(blockText, quote) {
      if (typeof blockText !== 'string' || typeof quote !== 'string') return null
      const n = blockText.length
      const m = quote.length
      if (n === 0 || m === 0 || n > 1200 || m > 200) return null
      /* 表大小 (m+1)*(n+1)：最多约 24 万格，Uint16 约 480KB，只在这种兜底路径上用。 */
      const width = n + 1
      const table = new Uint16Array((m + 1) * width)
      for (let i = 1; i <= m; i += 1) {
        const code = quote.charCodeAt(i - 1)
        const row = i * width
        const prevRow = (i - 1) * width
        for (let j = 1; j <= n; j += 1) {
          if (code === blockText.charCodeAt(j - 1)) {
            table[row + j] = table[prevRow + j - 1] + 1
          } else {
            const up = table[prevRow + j]
            const left = table[row + j - 1]
            table[row + j] = up > left ? up : left
          }
        }
      }
      const matched = table[m * width + n]
      if (matched === 0) return null
      /* 回溯出对齐到的首尾位置（只为了知道高亮大概落在哪儿）。 */
      let i = m
      let j = n
      let last = -1
      let first = -1
      while (i > 0 && j > 0) {
        if (quote.charCodeAt(i - 1) === blockText.charCodeAt(j - 1)) {
          if (last < 0) last = j - 1
          first = j - 1
          i -= 1
          j -= 1
          continue
        }
        const up = table[(i - 1) * width + j]
        const left = table[i * width + (j - 1)]
        if (up >= left) i -= 1
        else j -= 1
      }
      if (last < 0 || first < 0) return null
      return { matched, first, last }
    }

    /**
     * 把片段扩到整句边界：向前后找句读（。！？；：或换行），把整句都圈进去。
     * 否则「改了几个字」时只有没改的那半句有颜色，看着像高亮被截断。
     * @param {string} blockText 段落正文。
     * @param {{from: number, to: number}} span 已命中的片段。
     * @returns {{from: number, to: number, length: number}}
     */
    function expandToSentence(blockText, span) {
      if (typeof blockText !== 'string' || span === null || span === undefined) return span
      const isBreak = (char) => '。！？；：\n'.indexOf(char) >= 0
      let from = span.from
      while (from > 0 && isBreak(blockText.charAt(from - 1)) !== true) from -= 1
      let to = span.to
      while (to < blockText.length && isBreak(blockText.charAt(to)) !== true) to += 1
      if (to < blockText.length && blockText.charAt(to) !== '\n') to += 1
      /* 整段没有标点（很长）时别把整段都涂上，只留原来的片段。 */
      if (to - from > 200) return { from: span.from, to: span.to, length: span.to - span.from }
      return { from, to, length: to - from }
    }

    /**
     * @param {string} blockText 段落正文。
     * @param {string} quote 批注当时的原文。
     * @param {boolean} [lenient] 原段内用的宽松模式：段落已经确定，门槛可以放宽（短句改字也认得出）。
     * @returns {{from: number, to: number, length: number} | null}
     */
    function fuzzyQuoteInBlock(blockText, quote, lenient) {
      if (typeof blockText !== 'string' || typeof quote !== 'string') return null
      const wanted = quote.trim()
      const loose = lenient === true
      /* 短句（<8 字，比如只划了「一段一个框」）也要能认：宽松模式覆盖率 60%、片段 2 字；
         严格模式（跨段搬运用）覆盖率 80%、片段 3 字，且必须段内唯一。 */
      const shortMode = wanted.length < 8
      if (wanted.length < (loose === true ? 3 : 4)) return null
      /* 1) 覆盖率：原文的字符有多少还能按顺序找到，才算「同一句被改过」。 */
      const stats = subsequenceStats(blockText, wanted)
      if (stats === null) return null
      const minRatio = loose === true ? 0.6 : (shortMode === true ? 0.8 : 0.7)
      if (stats.matched / wanted.length < minRatio) return null
      /* 2) 要有一段连续片段；宽松模式 2 字就够，严格模式 3/6 字。 */
      const span = bestCommonSpan(blockText, wanted)
      if (span === null) return null
      const minSpan = loose === true ? 2 : (shortMode === true ? 3 : 6)
      if (span.length < Math.max(minSpan, Math.floor(wanted.length * (loose === true ? 0.2 : 0.3)))) return null
      if (loose !== true) {
        const piece = blockText.slice(span.from, span.to)
        const first = blockText.indexOf(piece)
        if (first !== span.from) return null
        if (blockText.indexOf(piece, first + 1) >= 0) return null
      }
      /* 3) 认出这一句之后扩到整句：改字前半句、后半句都算同一句，用户点到就开卡。 */
      return expandToSentence(blockText, span)
    }

    function locateEntryQuote(entry) {
      const wantPath = typeof entry.path === 'string' ? entry.path : ''
      const needles = anchorNeedles(entry.quote)
      if (needles.length === 0) return null
      for (const element of visibleEditors()) {
        /* 关键：必须对上文件。否则两个内容相近的文件会互相串高亮。 */
        const here = editorPathOf(element)
        if (wantPath !== '' && here !== '' && here !== wantPath) continue
        const view = viewOf(element)
        if (view === null) continue
        let text
        try {
          text = docTextOf(view)
        } catch (error) {
          continue
        }
        for (const needle of needles) {
          let at = -1
          if (typeof entry.lineStart === 'number' && entry.lineStart > 0) {
            try {
              const line = view.state.doc.line(Math.min(entry.lineStart, view.state.doc.lines))
              const candidate = text.indexOf(needle, line.from)
              if (candidate >= 0 && candidate <= line.to) at = candidate
            } catch (error) {
              at = -1
            }
          }
          if (at < 0) at = text.indexOf(needle)
          if (at >= 0) return { view, from: at, to: at + needle.length }
        }
      }
      return null
    }

    function rectsForRange(view, from, to) {
      const out = []
      try {
        const doc = view.state.doc
        let pos = from
        while (pos <= to) {
          const line = doc.lineAt(pos)
          const end = Math.min(to, line.to)
          const start = view.coordsAtPos(pos, 1)
          const stop = view.coordsAtPos(end, -1)
          if (start !== null && stop !== null && Math.abs(start.top - stop.top) < 3) {
            out.push({
              left: Math.min(start.left, stop.left),
              top: start.top,
              width: Math.max(2, Math.abs(stop.right - start.left)),
              height: Math.max(8, start.bottom - start.top),
            })
          }
          if (line.to >= to) break
          pos = line.to + 1
        }
      } catch (error) {
        /* 忽略单条的几何失败 */
      }
      return out
    }

    function previewRangeFor(entry) {
      const wantPath = typeof entry.path === 'string' ? entry.path : ''
      const needles = anchorNeedles(entry.quote)
      if (needles.length === 0) return null
      for (const root of visiblePreviews()) {
        const here = editorPathOf(root)
        if (wantPath !== '' && here !== '' && here !== wantPath) continue
        for (const needle of needles) {
          const range = rangeInPreview(root, needle)
          if (range !== null) return { range, root }
        }
      }
      return null
    }

    /** 把矩形裁到容器可视区内；完全在外面的直接丢掉，否则滚动后会留下漂在外面的色块。 */
    function clipRect(rect, bound) {
      const left = Math.max(rect.left, bound.left)
      const right = Math.min(rect.left + rect.width, bound.right)
      const top = Math.max(rect.top, bound.top)
      const bottom = Math.min(rect.top + rect.height, bound.bottom)
      if (right - left < 1 || bottom - top < 1) return null
      return { left, top, width: right - left, height: bottom - top }
    }

    function scrollToRange(range) {
      try {
        const element = range.startContainer.parentElement
        if (element !== null) element.scrollIntoView({ block: 'center', behavior: 'smooth' })
        const selection = window.getSelection()
        if (selection !== null) {
          selection.removeAllRanges()
          selection.addRange(range)
        }
      } catch (error) {
        /* 滚不动就算了，高亮还在 */
      }
    }

    /** 预览里右键：没有编辑器，用原生选区 + 文件路径就能建批注（没有行号）。 */
    function openPreviewSurface(root, event) {
      if (state.active === null) return false
      const selection = window.getSelection()
      if (selection === null || selection.isCollapsed === true || selection.rangeCount === 0) return false
      const text = selection.toString()
      if (text.trim() === '') return false
      const info = fileInfoOf(root)
      if (info === null) return false
      runtime.target = {
        kind: 'file',
        path: info.posixPath,
        absPath: info.abs,
        quote: text,
        dirty: info.dirty,
      }
      runtime.targetAt = Date.now()
      const x = Math.max(8, Math.min(event.clientX + 10, window.innerWidth - 380))
      /* 同上：留 54px 给浮层顶上那颗表情胶囊。 */
      const y = Math.max(54, Math.min(event.clientY + 12, window.innerHeight - 280))
      commit({ surface: { sessionId: state.active, x, y }, debug: '预览里捕获 ' + info.posixPath })
      return true
    }

    /** 点面板里的批注 → 先让右侧栏切到那个文件，再跳到那一句。 */
    function jumpToEntry(entry) {
      const settle = (tag) => {
        const hit = locateEntryQuote(entry)
        if (hit === null) {
          /* 预览模式没有 CodeMirror，改在渲染后的 DOM 里找。 */
          const range = previewRangeFor(entry)
          if (range !== null) {
            scrollToRange(range.range)
            commit({ debug: tag + '：预览里定位成功' })
            return true
          }
          commit({ debug: tag + '：没找到原文（编辑 ' + String(visibleEditors().length) + ' / 预览 ' + String(visiblePreviews().length) + '）' })
          return false
        }
        try {
          hit.view.dispatch({
            selection: { anchor: hit.from, head: hit.to },
            scrollIntoView: true,
          })
          hit.view.focus()
          commit({ debug: tag + '：定位成功' })
          return true
        } catch (error) {
          commit({ debug: tag + '：定位异常 ' + String(error && error.message) })
          return false
        }
      }

      /* 跨文件：文件没开就先把它的 tab 打开（走 openInSidebar → openTab）。 */
      try {
        const ctx = runtime.ctx
        const service = ctx === null ? null : ctx.get('betterSidebar')
        const target = typeof entry.absPath === 'string' && entry.absPath !== ''
          ? entry.absPath
          : entry.path
        const canOpen = service !== null && service !== undefined
          && (typeof service.openTab === 'function' || typeof service.openFile === 'function')
        if (!canOpen) {
          commit({ debug: '定位：拿不到 betterSidebar.openTab，只能文档内跳' })
          return settle('文档内')
        }
        if (typeof target !== 'string' || target === '') {
          commit({ debug: '定位：这条批注没存路径' })
          return settle('文档内')
        }
        commit({ debug: '定位：切到 ' + target })
        openInSidebar(target, typeof entry.lineStart === 'number' ? entry.lineStart : undefined)
        /* 切 tab 后编辑器可能还没布局，稍等再定位一次。 */
        window.setTimeout(() => settle('跨文件'), 320)
        return true
      } catch (error) {
        console.warn('[annotate] 跨文件跳转失败，退回文档内定位', error)
        commit({ debug: '定位：openFile 抛错 ' + String(error && error.message) })
      }
      return settle('文档内')
    }

    function HighlightLayer() {
      const store = useStore()
      const [boxes, setBoxes] = React.useState([])

      const sessionId = store.active
      const marks = sessionId === null
        ? []
        : itemsOf(sessionId).filter(entry => (
          entry.target === 'file'
          && typeof entry.path === 'string'
          && entry.status !== 'resolved'
        ))
      const markCount = marks.length
      /* 状态变化必须触发重算：只靠条数会漏掉「queued → sent」这一步，闪烁就不会开始。 */
      const signature = marks.map(entry => entry.id + ':' + entry.status).join('|')
      const marksRef = React.useRef(marks)
      marksRef.current = marks

      React.useEffect(() => {
        if (markCount === 0) {
          setBoxes([])
          return undefined
        }
        let frame
        /* 「已发送」只闪一阵子：没有回执信号时不能让它永远闪下去。 */
        const displayStatus = (entry) => {
          if (entry.status !== 'sent') return entry.status
          const at = typeof entry.sentAt === 'number' ? entry.sentAt : 0
          return at > 0 && Date.now() - at > 120000 ? 'sent-idle' : 'sent'
        }
        const paint = () => {
          frame = undefined
          const next = []
          for (const entry of marksRef.current) {
            const status = displayStatus(entry)
            const hit = locateEntryQuote(entry)
            if (hit !== null) {
              const bound = hit.view.dom.getBoundingClientRect()
              const rects = rectsForRange(hit.view, hit.from, hit.to)
              rects.forEach((rect, index) => {
                const clipped = clipRect(rect, bound)
                if (clipped === null) return
                next.push({ key: entry.id + ':' + String(index), status, ...clipped })
              })
              continue
            }
            /* 预览模式没有 CodeMirror：直接用 Range 的客户矩形，和编辑器共用这层覆盖。 */
            const previewHit = previewRangeFor(entry)
            if (previewHit === null) continue
            const previewBound = previewHit.root.getBoundingClientRect()
            let index = 0
            for (const rect of previewHit.range.getClientRects()) {
              const clipped = clipRect(
                { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
                previewBound,
              )
              if (clipped === null) continue
              next.push({ key: entry.id + ':p' + String(index), status, ...clipped })
              index += 1
            }
          }
          setBoxes(next)
        }
        const schedule = () => {
          if (frame === undefined) frame = window.requestAnimationFrame(paint)
        }
        schedule()
        window.addEventListener('scroll', schedule, true)
        window.addEventListener('resize', schedule)
        let tick = 0
        const interval = window.setInterval(() => {
          tick += 1
          schedule()
          if (tick % 10 === 0 && sessionId !== null) {
            try {
              reconcileReplies(sessionId)
            } catch (error) {
              /* 读不到聊天流就算了，下一轮再试 */
            }
          }
        }, 200)
        return () => {
          window.removeEventListener('scroll', schedule, true)
          window.removeEventListener('resize', schedule)
          window.clearInterval(interval)
          if (frame !== undefined) window.cancelAnimationFrame(frame)
        }
      }, [sessionId, markCount, signature])

      if (boxes.length === 0) return null
      return h('div', { className: 'dsha-marks', 'aria-hidden': 'true' },
        boxes.map(box => h('div', {
          key: box.key,
          className: 'dsha-mark',
          'data-status': box.status,
          style: {
            left: String(Math.round(box.left)) + 'px',
            top: String(Math.round(box.top)) + 'px',
            width: String(Math.round(box.width)) + 'px',
            height: String(Math.round(box.height)) + 'px',
          },
        })))
    }

    /* -------------------------------------------------------------------- 文档模式 */
    /* 文档是我们自己渲染的：偏移、高亮、选区全在自己的 DOM 里，不依赖 CodeMirror 或别的插件。 */

    const DOC_PATH = '对话文档'
    /* 文档栏上会显示它：一眼看出跑的是不是刚改的那份客户端。 */
    const PLUGIN_VERSION = '0.140.2'

    /** 在聊天流里找最新一份 ```dsh-doc 围栏（助手输出的文档）。 */
    /** 测量包一层（7.2）：真实实现在 scanDocBlocksRaw。 */
    function scanDocBlocks() {
      const t0 = perfNow()
      try {
        return scanDocBlocksRaw()
      } finally {
        perfAdd('scan', perfNow() - t0)
      }
    }
    function scanDocBlocksRaw() {
      try {
        const flow = document.querySelector('[data-chat-flow]')
        if (flow === null) return { found: null, foundKey: '', mode: 'full', list: [], classes: [], probe: '聊天流没找到' }
        const codes = [...flow.querySelectorAll('pre code')]
        const marksOf = (element) => {
          const out = []
          let node = element
          for (let depth = 0; depth < 4 && node !== null; depth += 1) {
            const cls = typeof node.className === 'string' ? node.className : ''
            const lang = node.getAttribute === undefined ? null : node.getAttribute('data-language')
            const dataLang = node.dataset === undefined ? undefined : node.dataset.language
            out.push([cls, lang, dataLang])
            node = node.parentElement
          }
          return out
        }
        /* 两种写法都认：围栏语言写成 dsh-doc / dsh-doc+（块里没有哨兵行），
           以及普通围栏、正文首行是哨兵。dsh-doc+ 表示「接着往下续写」。 */
        const docMode = (element) => {
          const chain = marksOf(element)
          const has = (token) => chain.some(([cls, lang, dataLang]) => (
            String(cls).includes(token)
            || String(lang) === token
            || String(dataLang) === token
          ))
          if (has('dsh-doc+')) return 'append'
          if (has('dsh-doc') || has('language-doc')) return 'full'
          return null
        }
        const classes = codes.slice(-8).map((element) => {
          const chain = marksOf(element)
          return chain.map(([cls, lang, dataLang]) => String(cls) + (lang === null ? '' : '{lang:' + String(lang) + '}') + (dataLang === undefined ? '' : '{d:' + String(dataLang) + '}')).join(' < ')
        })
        const probe = codes.length === 0
          ? '一个 pre code 都没有'
          : marksOf(codes[codes.length - 1]).map(([cls, lang]) => String(cls) + (lang === null ? '' : '/lang=' + String(lang))).join(' | ')
        /* 按对话顺序分组：一份整篇文档 + 跟在它后面的所有续写块 = 一份可查看的文档。 */
        const groups = []
        /* 同一节点里的第几份整篇 —— 键用它，**不用标题**。
           标题是流式长出来的（# 标 → # 标题 → …），拿标题当键 = 每拍一个新键：
           文档库堆十几条、批注记着的 docKey 对不上、高亮和段角标整批消失（角标 float 还会重排段落）。 */
        const perNode = new Map()
        let latest = null
        let latestKey = ''
        for (let index = 0; index < codes.length; index += 1) {
          const element = codes[index]
          const text = typeof element.textContent === 'string' ? element.textContent : ''
          if (text.trim() === '') continue
          const byClass = docMode(element)
          let mode = byClass
          let body = text
          if (mode === null) {
            /* 普通围栏：认首行哨兵，dsh-doc 是整篇，dsh-doc+ 是往后面续写。 */
            const lines = text.split('\n')
            const first = lines[0] === undefined ? '' : lines[0].trim().toLowerCase()
            if (first === 'dsh-doc') mode = 'full'
            else if (first === 'dsh-doc+') mode = 'append'
            if (mode !== null) body = lines.slice(1).join('\n')
          }
          if (mode === null) continue
          const holder = typeof element.closest === 'function'
            ? element.closest('[data-chat-node-key]')
            : null
          const base = holder === null || holder === undefined
            ? 'blk' + String(index)
            : String(holder.getAttribute('data-chat-node-key') || 'blk' + String(index))
          if (mode === 'full') {
            const ordinal = perNode.get(base) === undefined ? 0 : perNode.get(base)
            perNode.set(base, ordinal + 1)
            const key = base + '#' + String(ordinal)
            groups.push({ key, holder: base, source: body, appends: [] })
            latest = { body, mode, key }
            latestKey = key
            continue
          }
          /* 增量只能接到「同一个聊天节点里的上一份整篇」后面：否则第二份文档的第一段增量会挂到
             第一份屁股上 —— 正文在两份之间来回换，就是「两份互相闪」。 */
          const lastGroup = groups.length === 0 ? null : groups[groups.length - 1]
          if (lastGroup !== null && lastGroup.holder === base) {
            lastGroup.appends.push(body)
            latest = { body, mode, key: lastGroup.key }
            latestKey = lastGroup.key
          }
        }
        /* 这里**不做**「猜哪块是文档」的兜底：试过（首行是 # 标题、≥8 行、≥2 个标题、全流唯一），
           结果是在哨兵块被虚拟列表卸载的那几拍里，把别的 markdown 代码块猜成了文档、还顶掉了真文档。
           缺哨兵时改成由用户点「导入为文档」（见 DocPanel 的空状态），宁可多点一下，不许猜错。 */
        /* 哨兵缺失时的候选：最近一个「首行是 # 标题、≥8 行」的代码块。只报出来，绝不自动导入。 */
        let candidate = ''
        /* 只有「一份文档都没识别出来」时才去找候选：否则流式生成期间这个候选值每 300ms 都在变，
           setState 一拍一次、整块重渲染，正文看起来就在闪（这个坑踩过一次）。 */
        if (latest === null) {
          for (let index = codes.length - 1; index >= 0; index -= 1) {
            const text = typeof codes[index].textContent === 'string' ? codes[index].textContent : ''
            const lines = text.split('\n')
            if (lines.length < 8) continue
            if (/^#\s+/u.test(String(lines[0] === undefined ? '' : lines[0]).trim()) !== true) continue
            candidate = text
            break
          }
        }
        const list = groups.map((entry) => {
          const text = entry.appends.reduce((acc, part) => acc + (part === '' ? '' : '\n\n' + part), entry.source)
          const heading = /^#{1,6}\s*(.+)$/mu.exec(text)
          const plain = text.split('\n').filter(line => line.trim() !== '')[0] || '未命名文档'
          return {
            key: entry.key,
            title: (heading === null ? plain : heading[1]).replace(/[*`]/gu, '').trim().slice(0, 40),
            text,
          }
        })
        list.reverse()
        return {
          found: latest === null ? null : latest.body,
          /* foundKey 必须和 found 来自**同一份**：以前这里取「最后一个整篇组」，
             而 found 可能是一份增量，两者不同源 → 下面加载时的 key 守卫形同虚设。 */
          foundKey: latest === null ? '' : latestKey,
          mode: latest === null ? 'full' : latest.mode,
          list,
          classes,
          probe,
          candidate,
        }
      } catch (error) {
        return { found: null, foundKey: '', mode: 'full', list: [], classes: [], probe: String(error && error.message) }
      }
    }

    function findLatestDocBlock() {
      return scanDocBlocks().found
    }

    /** 把 markdown 行内语法解析成 runs（导入文档时用，保证 `**粗体**` 能正确上样式）。 */
    function parseInlineRuns(text) {
      const runs = []
      const pattern = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/u
      let rest = text
      while (rest !== '') {
        const matched = pattern.exec(rest)
        if (matched === null) {
          runs.push({ text: rest })
          break
        }
        if (matched.index > 0) runs.push({ text: rest.slice(0, matched.index) })
        const token = matched[0]
        let inner = token
        let style = {}
        if (token.startsWith('**')) {
          inner = token.slice(2, -2)
          style = { bold: true }
        } else if (token.startsWith('~~')) {
          inner = token.slice(2, -2)
          style = { strike: true }
        } else if (token.startsWith('`')) {
          inner = token.slice(1, -1)
          style = { code: true }
        } else if (token.startsWith('*')) {
          inner = token.slice(1, -1)
          style = { italic: true }
        } else {
          const link = /^\[([^\]]+)\]\(([^)]+)\)$/u.exec(token)
          if (link !== null) {
            inner = link[1]
            style = { href: link[2] }
          }
        }
        runs.push({ text: inner, ...style })
        rest = rest.slice(matched.index + token.length)
      }
      if (runs.length === 0) runs.push({ text: '' })
      return runs
    }

    function makeBlock(kind, raw) {
      const runs = parseInlineRuns(String(raw).trim())
      return { kind, text: runsText(runs), runs }
    }

    /** 编辑模式里保存时：把 contentEditable 的 DOM 解析回 runs，粗体、行内码、链接都保住。 */
    function runsFromDom(element) {
      const out = []
      const pushText = (text, style) => {
        if (text === '') return
        const run = { text, ...style }
        const last = out[out.length - 1]
        if (last !== undefined && RUN_KEYS.every(key => last[key] === run[key])) last.text += text
        else out.push(run)
      }
      const walk = (node, style) => {
        for (const child of node.childNodes) {
          if (child.nodeType === 3) {
            pushText(String(child.nodeValue === null ? '' : child.nodeValue), style)
            continue
          }
          if (child.nodeType !== 1) continue
          const tag = String(child.tagName || '').toLowerCase()
          if (tag === 'br') {
            pushText('\n', style)
            continue
          }
          const next = { ...style }
          if (tag === 'strong' || tag === 'b') next.bold = true
          if (tag === 'em' || tag === 'i') next.italic = true
          if (tag === 's' || tag === 'del' || tag === 'strike') next.strike = true
          if (tag === 'code') next.code = true
          if (tag === 'a') {
            const href = child.getAttribute === undefined ? null : child.getAttribute('href')
            if (typeof href === 'string') next.href = href
          }
          const inline = child.style
          if (inline !== undefined && inline !== null) {
            const weight = String(inline.fontWeight || '')
            if (weight === '700' || weight === 'bold') next.bold = true
            if (String(inline.fontStyle || '') === 'italic') next.italic = true
            if (String(inline.textDecoration || '').includes('line-through')) next.strike = true
            if (String(inline.color || '') !== '') next.color = String(inline.color)
            if (String(inline.fontFamily || '').includes('mono')) next.code = true
          }
          if (tag === 'div' || tag === 'p') {
            if (out.length > 0) pushText('\n', style)
            walk(child, style)
            continue
          }
          walk(child, next)
        }
      }
      walk(element, {})
      const tidy = out.map(run => ({ ...run, text: run.text.replace(/\u00a0/gu, ' ') }))
      const merged = []
      for (const run of tidy) {
        if (run.text === '') continue
        const last = merged[merged.length - 1]
        if (last !== undefined && RUN_KEYS.every(key => last[key] === run[key])) last.text += run.text
        else merged.push(run)
      }
      const text = merged.map(run => run.text).join('').replace(/\n+$/u, '').replace(/[ \t]+$/gu, '')
      if (text === '') return { text: '', runs: [{ text: '' }] }
      return { text, runs: merged }
    }

    /** runs → markdown，导出时用。 */
    function runsMarkdown(block) {
      const runs = runsOf(block)
      return runs.map((run) => {
        let text = run.text
        if (text === '') return ''
        if (run.code === true) text = '`' + text + '`'
        if (run.strike === true) text = '~~' + text + '~~'
        if (run.italic === true) text = '*' + text + '*'
        if (run.bold === true) text = '**' + text + '**'
        if (typeof run.href === 'string' && run.href !== '') text = '[' + text.replace(/\[/gu, '\\[') + '](' + run.href + ')'
        return text
      }).join('')
    }

    /** 相对时间，下拉里标版本新旧用。 */
    function whenText(at) {
      const ms = Date.now() - Number(at === undefined || at === null ? 0 : at)
      if (!Number.isFinite(ms) || ms < 0) return ''
      if (ms < 60000) return '刚刚'
      if (ms < 3600000) return String(Math.max(1, Math.round(ms / 60000))) + ' 分钟前'
      if (ms < 86400000) return String(Math.max(1, Math.round(ms / 3600000))) + ' 小时前'
      return String(Math.max(1, Math.round(ms / 86400000))) + ' 天前'
    }

    /** 整篇文档 + 文末批注清单，导出一份能带走的 markdown。 */
    function docToMarkdown(blocks, marks) {
      const lines = []
      for (const block of blocks) {
        const body = runsMarkdown(block)
        if (block.kind === 'h1') lines.push('# ' + body)
        else if (block.kind === 'h2') lines.push('## ' + body)
        else if (block.kind === 'h3') lines.push('### ' + body)
        else if (block.kind === 'h4') lines.push('#### ' + body)
        else if (block.kind === 'li') {
          const pad = ' '.repeat(Math.max(0, Math.min(6, Number(block.depth) || 0)) * 2)
          const box = block.task === undefined || block.task === null ? '' : (block.task === 'done' ? '[x] ' : '[ ] ')
          const dot = typeof block.num === 'number' ? String(block.num) + '. ' : '- '
          lines.push(pad + dot + box + body)
        }
        else if (block.kind === 'quote') lines.push('> ' + body)
        else if (block.kind === 'code') lines.push('```' + String(block.lang === undefined || block.lang === null || block.lang === 'svg' ? '' : block.lang) + '\n' + body + '\n```')
        else if (block.kind === 'hr') lines.push('---')
        else if (block.kind === 'svg') lines.push('```svg\n' + String(block.text) + '\n```')
        else if (block.kind === 'table') {
          const rows = tableRowsOf(block)
          const width = rows.reduce((most, row) => Math.max(most, row.length), 0)
          const cell = value => String(value === undefined ? '' : value).replace(/\|/gu, '\\\\|')
          const line = row => '| ' + Array.from({ length: width }, (_, at) => cell(row[at])).join(' | ') + ' |'
          /* 表格原样写回：表头 + 分隔行 + 数据行，导出的 md 能再被别处解析。 */
          const table = [line(rows[0] === undefined ? [] : rows[0]),
            '|' + Array.from({ length: width }, () => ' --- ').join('|') + '|'].concat(rows.slice(1).map(line))
          lines.push(table.join('\n'))
        }
        else lines.push(body)
        /* 列表项之间不留空行，其余块之间留一行 */
        if (block.kind !== 'li') lines.push('')
      }
      const list = (Array.isArray(marks) ? marks : [])
        .filter(entry => entry.status !== 'resolved')
        .slice()
        .sort((a, b) => Number(a.blockIndex === undefined ? 0 : a.blockIndex) - Number(b.blockIndex === undefined ? 0 : b.blockIndex))
      if (list.length > 0) {
        lines.push('---')
        lines.push('')
        lines.push('## 批注')
        lines.push('')
        for (const entry of list) {
          lines.push('> ' + String(entry.quote === undefined ? '' : entry.quote).replace(/\n/gu, ' '))
          lines.push('')
          lines.push('我：' + String(entry.note === undefined ? '' : entry.note))
          if (typeof entry.reply === 'string' && entry.reply !== '') {
            lines.push('')
            lines.push(entry.reply.replace(/\n/gu, '\n\n'))
          }
          lines.push('')
        }
      }
      return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
    }

    /** 极简 markdown：标题、列表、引用、代码块、段落；行内只处理 **粗体** 和 `代码`。 */
    /* ---------------------------------------------------------------- 图卡（```svg） */
    /* 模型直接写 SVG，不做 JSX 转译：插件零构建，引不进 Babel。
       这里只负责「过滤 + 显示 + 存成 PNG」，图里不跑任何脚本。 */

    /** 把一段 SVG 源码收拾成可安全渲染的样子；挡不住就明确拒绝，绝不半渲染。 */
    function sanitizeSvg(raw) {
      const text = String(raw === undefined || raw === null ? '' : raw)
      const start = text.search(/<svg\b/iu)
      const end = text.lastIndexOf('</svg>')
      if (start < 0 || end < 0 || end < start) return { ok: false, reason: '没有完整的 <svg>…</svg>' }
      let svg = text.slice(start, end + 6)
      svg = svg.replace(/<script\b[\s\S]*?<\/script\s*>/giu, '')
      svg = svg.replace(/<script\b[^>]*\/>/giu, '')
      svg = svg.replace(/<foreignObject\b[\s\S]*?<\/foreignObject\s*>/giu, '')
      svg = svg.replace(/<(image|iframe|embed|object)\b[\s\S]*?(<\/\1\s*>|\/>)/giu, '')
      svg = svg.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/giu, '')
      /* href 只留同文档锚点（渐变、箭头 marker 都靠 #id）；javascript: 与外链一律删。 */
      svg = svg.replace(/\s(?:xlink:href|href)\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/giu, '')
      svg = svg.replace(/url\(\s*['"]?(?:\w+:)?\/\/[^)]*\)/giu, 'none')
      if (!/xmlns\s*=/iu.test(svg)) svg = svg.replace(/<svg\b/iu, '<svg xmlns="http://www.w3.org/2000/svg"')
      if (svg.length > 200000) return { ok: false, reason: '图太大（超过 200KB）' }
      return { ok: true, svg }
    }

    /** 从 viewBox 取宽高比；取不到给 760×556（Claude 那批图的常见尺寸）。 */
    function svgSizeOf(svg) {
      const matched = /viewBox\s*=\s*["']\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([-\d.]+)[\s,]+([-\d.]+)/iu.exec(String(svg))
      if (matched !== null) {
        const w = Number(matched[3])
        const h = Number(matched[4])
        if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) return { w, h }
      }
      return { w: 760, h: 556 }
    }

    /** 图的名字：优先 aria-label，其次 title；都没有就叫「图」。 */
    function svgLabelOf(svg) {
      const text = String(svg)
      const aria = /aria-label\s*=\s*["']([^"']{1,80})["']/iu.exec(text)
      if (aria !== null) return aria[1]
      const title = /<title[^>]*>([^<]{1,80})<\/title>/iu.exec(text)
      if (title !== null) return title[1]
      return '图'
    }

    /** 文件名里不能有的字符换掉，留中文。 */
    function safeFileName(name) {
      const base = String(name === undefined || name === null ? '' : name)
        .replace(/[\\/:*?"<>|\s]+/gu, '-')
        .replace(/^-+|-+$/gu, '')
        .slice(0, 60)
      return base === '' ? 'figure' : base
    }

    /**
     * 把 SVG 存成 PNG：SVG → data URL → Image → canvas → Blob → 下载。
     * 不依赖任何第三方库；同源 data URL 不会污染 canvas。
     */
    function downloadSvgPng(svgText, name) {
      return new Promise((resolve) => {
        try {
          const size = svgSizeOf(svgText)
          const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(String(svgText))
          const image = new Image()
          image.onload = () => {
            try {
              const scale = 2
              const width = Math.max(1, Math.round(image.naturalWidth > 0 ? image.naturalWidth : size.w))
              const height = Math.max(1, Math.round(image.naturalHeight > 0 ? image.naturalHeight : size.h))
              const canvas = document.createElement('canvas')
              canvas.width = width * scale
              canvas.height = height * scale
              const paint = canvas.getContext('2d')
              if (paint === null) { resolve(false); return }
              /* 白底：网页深色主题下导出的图贴进 Word 也不会变成透明块。 */
              paint.fillStyle = '#ffffff'
              paint.fillRect(0, 0, canvas.width, canvas.height)
              paint.drawImage(image, 0, 0, canvas.width, canvas.height)
              canvas.toBlob((blob) => {
                if (blob === null) { resolve(false); return }
                const link = document.createElement('a')
                link.href = URL.createObjectURL(blob)
                link.download = safeFileName(name) + '.png'
                link.click()
                window.setTimeout(() => { try { URL.revokeObjectURL(link.href) } catch (error) { /* 忽略 */ } }, 4000)
                resolve(true)
              }, 'image/png')
            } catch (error) { resolve(false) }
          }
          image.onerror = () => resolve(false)
          image.src = url
        } catch (error) { resolve(false) }
      })
    }

    /** 图卡外壳：标题条 + 「下载 PNG」+ 图本身。 */
    function renderSvgFigure(block, index) {
      const clean = sanitizeSvg(block.text)
      if (clean.ok !== true) {
        return h('div', { key: 'b' + String(index), className: 'dsha-doc-p dsha-fig-bad', 'data-block': String(index) },
          '图块渲染不了：' + clean.reason)
      }
      const size = svgSizeOf(clean.svg)
      const label = svgLabelOf(clean.svg)
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clean.svg)
      return h('div', { key: 'b' + String(index), className: 'dsha-fig', 'data-block': String(index) },
        h('div', { className: 'dsha-fig-bar' },
          h('span', { className: 'dsha-fig-label', title: label }, label),
          h('button', {
            type: 'button',
            className: 'dsha-mini',
            title: '把这个图存成 PNG（白底、两倍分辨率）',
            onClick: () => { void downloadSvgPng(clean.svg, label) },
          }, '下载 PNG')),
        h('img', {
          className: 'dsha-fig-img',
          src,
          alt: label,
          draggable: false,
          style: { aspectRatio: String(size.w) + ' / ' + String(size.h) },
        }))
    }
    /* ---------------------------------------------------------------- 表格（GFM 管道表） */
    /**
     * 把 `|a|b|` 拆成 ['a','b']；两头的空管道丢掉，单元格里的空白 trim。
     * 状态机而不是 split('|')：`\|` 是转义的管道，反引号里的 `|`（如 `a|b`）也不算分隔，
     * 以前这两种都会把一行拆成 6、7 列（真实文档里就有）。
     */
    function splitTableRow(line) {
      const text = String(line).trim()
      const cells = []
      let cell = ''
      let inCode = false
      let escaped = false
      let started = false
      for (let at = 0; at < text.length; at += 1) {
        const ch = text[at]
        if (escaped) {
          cell += ch
          escaped = false
          continue
        }
        if (ch === '\\') {
          escaped = true
          continue
        }
        if (ch === '`') {
          inCode = !inCode
          cell += ch
          continue
        }
        if (ch === '|' && !inCode) {
          started = true
          cells.push(cell.trim())
          cell = ''
          continue
        }
        cell += ch
      }
      cells.push(cell.trim())
      /* `|a|b|` 这种首尾带管道的写法，两端会各多出一个空单元格。 */
      if (started && cells.length > 0 && cells[0] === '' && text.startsWith('|')) cells.shift()
      if (cells.length > 1 && cells[cells.length - 1] === '' && text.endsWith('|')) cells.pop()
      return cells
    }

    /** 表格的行：优先用解析时存下的 rows；旧存档只有 text 时按管道拆回来。 */
    function tableRowsOf(block) {
      if (block !== null && block !== undefined && Array.isArray(block.rows) && block.rows.length > 0) {
        return block.rows.filter(row => Array.isArray(row))
      }
      const text = String(block === null || block === undefined || block.text === undefined ? '' : block.text)
      const rows = []
      for (const line of text.split('\n')) {
        if (line.trim() === '') continue
        if (isTableDivider(line)) continue
        if (line.indexOf('|') < 0) continue
        rows.push(splitTableRow(line))
      }
      return rows
    }

    /* ---------------------------------------------------------------- 0.135 · md 表格可批注 */
    /*
     * 表格块的「纯文本」：各格的显示文字（去掉行内格式记号），格之间 ` | `、行之间换行，表头在前。
     * 正文行按表头宽度补齐 / 截断——和 renderBlock 画表格的规则一致。
     * 这一份是表格块的唯一口径：批注偏移（startChar / endChar）、引文、高亮、查找、失效判定、挪位全用它。
     * DOM 一侧（tableDomText / tablePointOffset）按同一规则从屏幕上的格子算，两边逐字一致。
     */
    const TABLE_CELL_SEP = ' | '
    const TABLE_ROW_SEP = '\n'

    /** 表格块的格子：[[{ text, runs, head }]]，行内格式按 parseInlineRuns 解析。 */
    function tableCellsOf(block) {
      const rows = tableRowsOf(block)
      if (rows.length === 0) return []
      const width = rows[0].length
      return rows.map((row, r) => Array.from({ length: width }, (_, c) => {
        const raw = row[c]
        const runs = parseInlineRuns(String(raw === undefined || raw === null ? '' : raw))
        return { text: runsText(runs), runs, head: r === 0 }
      }))
    }

    /** 表格块的纯文本（见上）。 */
    function tablePlainText(block) {
      return tableCellsOf(block).map(row => row.map(cell => cell.text).join(TABLE_CELL_SEP)).join(TABLE_ROW_SEP)
    }

    /** 任一块的「批注用纯文本」：表格块走 tablePlainText，其余照旧用 block.text。 */
    function blockTextOf(block) {
      if (block === null || block === undefined) return ''
      if (block.kind === 'table') return tablePlainText(block)
      return typeof block.text === 'string' ? block.text : ''
    }

    /**
     * 把块级区间 [from, to) 切到每一格：返回 [[{ start, ranges:[{ ...range, from, to }] }]]，
     * start 是这一格在 tablePlainText 里的起点，ranges 已换成格内偏移；分隔符上的部分自然落空。
     */
    function tableRangesByCell(cells, ranges) {
      const out = []
      let cursor = 0
      cells.forEach((row, r) => {
        const line = []
        row.forEach((cell, c) => {
          const start = cursor
          const end = start + cell.text.length
          const own = []
          for (const range of Array.isArray(ranges) ? ranges : []) {
            const from = Math.max(range.from, start)
            const to = Math.min(range.to, end)
            if (to > from) own.push({ ...range, from: from - start, to: to - start })
          }
          line.push({ start, ranges: own })
          cursor = end + (c < row.length - 1 ? TABLE_CELL_SEP.length : 0)
        })
        out.push(line)
        if (r < cells.length - 1) cursor += TABLE_ROW_SEP.length
      })
      return out
    }

    /** 屏幕上的表格（<table>）按同一规则拼出来的纯文本。 */
    function tableDomText(table) {
      return Array.from(table.rows).map(row => Array.from(row.cells).map(cell => String(cell.textContent || '')).join(TABLE_CELL_SEP)).join(TABLE_ROW_SEP)
    }

    /** DOM 里的一个点（node, offset）在 tableDomText 里的偏移：格内按文字数，格外（格与格之间）落到下一格的起点。 */
    function tablePointOffset(table, node, offset) {
      let acc = 0
      const rows = Array.from(table.rows)
      for (let r = 0; r < rows.length; r += 1) {
        const cells = Array.from(rows[r].cells)
        for (let c = 0; c < cells.length; c += 1) {
          const cell = cells[c]
          const whole = document.createRange()
          whole.selectNodeContents(cell)
          const where = whole.comparePoint(node, offset)
          if (where < 0) return acc
          if (where === 0) {
            const before = document.createRange()
            before.setStart(cell, 0)
            before.setEnd(node, offset)
            return acc + before.toString().length
          }
          acc += String(cell.textContent || '').length
          if (c < cells.length - 1) acc += TABLE_CELL_SEP.length
        }
        if (r < rows.length - 1) acc += TABLE_ROW_SEP.length
      }
      return acc
    }

    /** 这个块元素是不是表格块（外层 .dsha-doc-table-wrap 带 data-block-kind="table"），是就返回里面的 <table>。 */
    function tableOfBlockElement(blockElement) {
      if (blockElement === null || blockElement === undefined || typeof blockElement.getAttribute !== 'function') return null
      if (blockElement.getAttribute('data-block-kind') !== 'table') return null
      const table = blockElement.querySelector('table')
      return table === null || table === undefined ? null : table
    }

    /* ---------------------------------------------------------------- 0.136 · md 表格写回某一格 */

    /**
     * 选区 [start, end)（tablePlainText 口径）是不是整个落在同一格里：是就返回 { row, col }（row 从 0 起，表头是 0），否则 null。
     * 跨格的选区没有单一目标格，不能写回。按屏幕上每格的文字长度算，和 tablePointOffset 同一口径。
     */
    function tableCellAtOffsets(table, start, end) {
      if (!(end > start)) return null
      let cursor = 0
      const rows = Array.from(table.rows)
      for (let r = 0; r < rows.length; r += 1) {
        const cells = Array.from(rows[r].cells)
        for (let c = 0; c < cells.length; c += 1) {
          const length = String(cells[c].textContent || '').length
          if (start >= cursor && end <= cursor + length) return { row: r, col: c }
          cursor += length + (c < cells.length - 1 ? TABLE_CELL_SEP.length : 0)
        }
        if (r < rows.length - 1) cursor += TABLE_ROW_SEP.length
      }
      return null
    }

    /**
     * 0.137 · 点一下表情到底做什么：Ctrl / ⌘ + 点击永远是 insert；普通点击听配置 reactionAction（只认 'insert'，其余都是 send）。
     */
    function reactionHowOf(action, event) {
      if (event !== undefined && event !== null && (event.ctrlKey === true || event.metaKey === true)) return 'insert'
      return action === 'insert' ? 'insert' : 'send'
    }

    /** 0.137 · 表情按钮的提示：跟着配置写清「点击」和「Ctrl+点击」各做什么。 */
    function reactionTitleOf(meaning, action) {
      return action === 'insert'
        ? meaning + ' · 点击=放进输入框（不发送）；Ctrl+点击也一样'
        : meaning + ' · 点击=直接发送；Ctrl+点击=放进输入框（不发送）'
    }

    /** 0.136.6 · Ctrl+点击表情时放进输入框的那一行：「引文」 → 表情 含义（引文按发送行同一套 renderQuote 压成一行）。 */
    function reactionInsertLine(reaction, quote) {
      const emoji = reaction === null || reaction === undefined ? '' : String(reaction.emoji === undefined ? '' : reaction.emoji)
      const meaning = reaction === null || reaction === undefined ? '' : String(reaction.meaning === undefined ? '' : reaction.meaning)
      return renderQuote(quote) + ' → ' + emoji + ' ' + meaning
    }

    /** 0.136.6 · 把那一行插进聊天输入框（只 insertText，不 submit、不 setDraft）。返回是否写进去了。 */
    function insertReactionLine(reaction, quote) {
      const actions = runtime.actions
      if (actions === null || actions === undefined || typeof actions.insertText !== 'function') return false
      try {
        const span = typeof actions.captureInsertion === 'function' ? actions.captureInsertion() : undefined
        return actions.insertText(reactionInsertLine(reaction, quote), span) === true
      } catch (error) {
        return false
      }
    }

    /** 0.136.5 · 这个元素现在真的显示在屏幕上（有宽有高）。藏起来的面板实例（display:none / 0×0）返回 false。 */
    function elementShown(element) {
      try {
        if (element === null || element === undefined || typeof element.getBoundingClientRect !== 'function') return false
        const rect = element.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0
      } catch (error) {
        return false
      }
    }

    /** 0.136.3 · 把选区 [start, end) 两端落在分隔符上的字（空格、|、换行）修掉；修完为空就原样返回空区间。 */
    function trimTableSelection(full, start, end) {
      const text = String(full === undefined || full === null ? '' : full)
      let a = Math.max(0, start)
      let b = Math.min(text.length, end)
      const isSep = ch => ch === ' ' || ch === '|' || ch === '\n'
      while (a < b && isSep(text[a])) a += 1
      while (b > a && isSep(text[b - 1])) b -= 1
      return { start: a, end: b }
    }

    /** md 表格源码里一行的各格位置：[{ start, end }]（不含两边的管道），规则和 splitTableRow 一致（`\` 转义、反引号里的 | 不算）。 */
    function tableRowSegments(line) {
      const text = String(line)
      const pipes = []
      let inCode = false
      let escaped = false
      for (let at = 0; at < text.length; at += 1) {
        const ch = text[at]
        if (escaped) { escaped = false; continue }
        if (ch === '\\') { escaped = true; continue }
        if (ch === '`') { inCode = !inCode; continue }
        if (ch === '|' && !inCode) pipes.push(at)
      }
      const bounds = [-1, ...pipes, text.length]
      const segments = bounds.slice(0, -1).map((at, i) => ({ start: at + 1, end: bounds[i + 1] }))
      const trimmed = text.trim()
      if (pipes.length > 0 && trimmed.startsWith('|') && text.slice(segments[0].start, segments[0].end).trim() === '') segments.shift()
      if (segments.length > 1 && trimmed.endsWith('|') && text.slice(segments[segments.length - 1].start, segments[segments.length - 1].end).trim() === '') segments.pop()
      return segments
    }

    /** md 源码里每张表的行范围 [{ start, end }]（end 不含），判定规则照抄 parseMarkdownDoc（表格先于围栏判断，围栏里的不算）。 */
    function tableSourceRegions(lines) {
      const plain = lines.map(line => String(line).replace(/\r$/u, ''))
      const out = []
      let inCode = false
      for (let cursor = 0; cursor < plain.length; cursor += 1) {
        const line = plain[cursor]
        if (!inCode && line.indexOf('|') >= 0 && cursor + 1 < plain.length && isTableDivider(plain[cursor + 1])) {
          const start = cursor
          cursor += 2
          while (cursor < plain.length && plain[cursor].indexOf('|') >= 0 && plain[cursor].trim() !== '') cursor += 1
          out.push({ start, end: cursor })
          cursor -= 1
          continue
        }
        if (/^\s*```/u.test(line)) inCode = !inCode
      }
      return out
    }

    /**
     * 0.136 · 写回 md 表格的某一格（纯函数，只算不写）。
     * source：整份 md 源码；ordinal：这是文档里第几张表（从 0 起）；row / col：格坐标（表头是第 0 行，分隔行不算）；
     * value：要写的新值；expect：{ rows（屏幕上那个块的 rows）, quote（批注引文，可选） }。
     * 只改那一行里那一格的字（`\` `|` 反引号转义，前后空格照原样），其余字节一个不动；
     * 改完重新解析核对：块数、其它块、表格行列、其它格都必须和原来一样，否则放弃。
     * @returns {{ ok: true, source: string, line: number } | { ok: false, reason: string }}
     */
    function planTableCellWriteBack(source, ordinal, row, col, value, expect) {
      const fail = reason => ({ ok: false, reason })
      const text = String(source === undefined || source === null ? '' : source)
      const v = String(value === undefined || value === null ? '' : value).trim()
      if (v === '') return fail('新值是空的，没有可写的')
      if (/[\r\n]/u.test(v)) return fail('新值里有换行，表格的一格写不下')
      if (runsText(parseInlineRuns(v)) !== v) return fail('新值里有会被当成格式的符号（比如 ** 或 `），写回后显示会和新值不一样，所以不写')
      if (!Number.isInteger(ordinal) || ordinal < 0 || !Number.isInteger(row) || row < 0 || !Number.isInteger(col) || col < 0) return fail('格子坐标不对，不写')
      const lines = text.split('\n')
      const regions = tableSourceRegions(lines)
      const before = parseMarkdownDoc(text)
      const tables = before.filter(block => block.kind === 'table')
      if (regions.length !== tables.length || ordinal >= regions.length) return fail('在文档里找不到这张表（文档可能刚被改过），先重新打开再写')
      const region = regions[ordinal]
      const plain = lines.map(line => line.replace(/\r$/u, ''))
      const sourceRows = [plain[region.start], ...plain.slice(region.start + 2, region.end)].map(line => splitTableRow(line))
      const expectRows = expect !== null && expect !== undefined && Array.isArray(expect.rows) ? expect.rows : null
      if (JSON.stringify(sourceRows) !== JSON.stringify(tables[ordinal].rows)
        || (expectRows !== null && JSON.stringify(sourceRows) !== JSON.stringify(expectRows))) {
        return fail('这张表和屏幕上的对不上（文档可能刚被改过），不写')
      }
      if (row >= sourceRows.length) return fail('格子坐标越界（没有这一行），不写')
      const lineIndex = row === 0 ? region.start : region.start + 1 + row
      const raw = plain[lineIndex]
      const segments = tableRowSegments(raw)
      if (segments.length !== sourceRows[row].length) return fail('这一行的格子拆不准，不写')
      const width = sourceRows[0].length
      if (col >= width || col >= segments.length) return fail('格子坐标越界（没有这一列），不写')
      const oldCell = sourceRows[row][col]
      const shown = runsText(parseInlineRuns(oldCell))
      if (shown !== oldCell) return fail('这一格带行内格式（粗体 / 代码 / 链接等），写回会把格式清掉，所以不写；请在编辑器里改')
      const quote = expect !== null && expect !== undefined && typeof expect.quote === 'string' ? expect.quote.trim() : ''
      if (quote !== '' && shown.indexOf(quote) < 0) return fail('这一格的内容和批注时不一样了（找不到引文），不写；先重划再写')
      if (shown === v) return fail('新值和这一格现在的内容一样')
      const escaped = v.replace(/\\/gu, '\\\\').replace(/\|/gu, '\\|').replace(/`/gu, '\\`')
      const segment = segments[col]
      const content = raw.slice(segment.start, segment.end)
      const blank = content.trim() === ''
      const lead = blank ? ' ' : (content.match(/^\s*/u) || [''])[0]
      const trail = blank ? ' ' : (content.match(/\s*$/u) || [''])[0]
      const hadCr = lines[lineIndex].endsWith('\r')
      const nextLine = raw.slice(0, segment.start) + lead + escaped + trail + raw.slice(segment.end) + (hadCr ? '\r' : '')
      const nextLines = lines.slice()
      nextLines[lineIndex] = nextLine
      const nextSource = nextLines.join('\n')
      /* 改完重新解析：块数、其它块逐个相同；这张表行列不变、只有目标格变成新值。不符就放弃，原文不动。 */
      const after = parseMarkdownDoc(nextSource)
      const afterTables = after.filter(block => block.kind === 'table')
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
      let ok = after.length === before.length && afterTables.length === tables.length
      let seen = -1
      for (let i = 0; ok && i < before.length; i += 1) {
        if (before[i].kind === 'table') seen += 1
        if (before[i].kind === 'table' && seen === ordinal) {
          const a = before[i].rows
          const b = after[i].rows
          if (after[i].kind !== 'table' || !Array.isArray(b) || b.length !== a.length) { ok = false; break }
          for (let r = 0; ok && r < a.length; r += 1) {
            if (b[r].length !== a[r].length) { ok = false; break }
            for (let c = 0; c < a[r].length; c += 1) {
              const expected = r === row && c === col ? v : a[r][c]
              if (b[r][c] !== expected) { ok = false; break }
            }
          }
          continue
        }
        if (!same(before[i], after[i])) ok = false
      }
      if (!ok) return fail('写回后表格结构对不上（列数或别的格变了），已放弃，原文没动')
      return { ok: true, source: nextSource, line: lineIndex }
    }
    /** 是不是 |---|---| 这种分隔行（允许 :---: 对齐）。 */
    function isTableDivider(line) {
      const text = String(line).trim()
      if (text.indexOf('|') < 0) return false
      return /^\|?[\s:|-]+\|[\s:|-]*$/u.test(text) && text.indexOf('-') >= 0
    }
    function parseMarkdownDoc(source) {
      const lines = String(source).replace(/\r\n?/gu, '\n').split('\n')
      const blocks = []
      let inCode = false
      let codeLines = []
      let codeLang = ''
      for (let cursor = 0; cursor < lines.length; cursor += 1) {
        const line = lines[cursor]
        /* 表格：本行有管道 + 下一行是 |---| 分隔 ⇒ 从这里吃到第一个不像表格的行为止。 */
        if (!inCode && line.indexOf('|') >= 0 && cursor + 1 < lines.length && isTableDivider(lines[cursor + 1])) {
          const rows = [splitTableRow(line)]
          cursor += 2
          while (cursor < lines.length && lines[cursor].indexOf('|') >= 0 && lines[cursor].trim() !== '') {
            rows.push(splitTableRow(lines[cursor]))
            cursor += 1
          }
          cursor -= 1
          blocks.push({
            kind: 'table',
            rows,
            /* text 只用于查找/导出：每行用 | 连起来，和原文一一对应。 */
            text: rows.map(row => row.join(' | ')).join('\n'),
          })
          continue
        }
        if (/^\s*```/u.test(line)) {
          if (inCode) {
            /* ```svg 单独成「图卡」：内容不进代码块样式，交给 renderSvgFigure 画。 */
            blocks.push(codeLang === 'svg'
              ? { kind: 'svg', text: codeLines.join('\n') }
              : { kind: 'code', text: codeLines.join('\n'), lang: codeLang })
            codeLines = []
            inCode = false
            codeLang = ''
          } else {
            const info = /^\s*```+\s*([^\s`]*)/u.exec(line)
            codeLang = info === null ? '' : String(info[1]).toLowerCase()
            inCode = true
          }
          continue
        }
        if (inCode) {
          codeLines.push(line)
          continue
        }
        const heading = /^(#{1,6})\s+(.*)$/u.exec(line)
        if (heading !== null) {
          blocks.push(makeBlock('h' + String(heading[1].length), heading[2]))
          continue
        }
        const bullet = /^(\s*)[-*]\s+(.*)$/u.exec(line)
        if (bullet !== null) {
          /* 缩进 2 空格算一层：以前 2/4 空格全被抹平成同级。depth 只影响缩进，不进正文。 */
          const depth = Math.min(6, Math.floor(bullet[1].replace(/\t/gu, '  ').length / 2))
          /* GFM 任务列表：以前 `[ ]` 会原样留在正文里（显示成「• [ ] …」）。 */
          const task = /^\[([ xX])\]\s*(.*)$/u.exec(bullet[2])
          const base = task !== null ? { ...makeBlock('li', task[2]), task: task[1] === ' ' ? 'open' : 'done' } : makeBlock('li', bullet[2])
          blocks.push(depth > 0 ? { ...base, depth } : base)
          continue
        }
        const ordered = /^(\s*)(\d+)\.\s+(.*)$/u.exec(line)
        if (ordered !== null) {
          /* 编号只存字段，不拼回 text：拼回去会让已存批注的偏移整体错位。 */
          const depth = Math.min(6, Math.floor(ordered[1].replace(/\t/gu, '  ').length / 2))
          const item = { ...makeBlock('li', ordered[3]), num: Number(ordered[2]) }
          blocks.push(depth > 0 ? { ...item, depth } : item)
          continue
        }
        if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/u.test(line)) {
          /* 水平线：以前当成一段正文，正文里就显示一串 ---（HANDOFF 里 14 处）。 */
          blocks.push({ kind: 'hr', text: '' })
          continue
        }
        const quote = /^\s*>\s?(.*)$/u.exec(line)
        if (quote !== null) {
          blocks.push(makeBlock('quote', quote[1]))
          continue
        }
        if (line.trim() === '') continue
        blocks.push(makeBlock('p', line))
      }
      if (inCode) blocks.push(codeLang === 'svg' ? { kind: 'svg', text: codeLines.join('\n') } : { kind: 'code', text: codeLines.join('\n'), lang: codeLang })
      return blocks
    }

    /** 把一段文字切成带样式的片段，偏移与原文一一对应。 */
    function inlineSegments(text) {
      const segments = []
      const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/u
      let rest = text
      let offset = 0
      while (rest !== '') {
        const matched = pattern.exec(rest)
        if (matched === null) {
          segments.push({ text: rest, bold: false, code: false })
          break
        }
        if (matched.index > 0) {
          segments.push({ text: rest.slice(0, matched.index), bold: false, code: false })
          offset += matched.index
        }
        const token = matched[0]
        const inner = token.startsWith('**') ? token.slice(2, -2) : token.slice(1, -1)
        segments.push({ text: inner, bold: token.startsWith('**'), code: token.startsWith('`') })
        offset += token.length
        rest = rest.slice(matched.index + token.length)
      }
      return segments
    }

    /** 按批注区间切分片段，返回可直接渲染的 React 节点。 */
    function segmentsWithMarks(text, ranges) {
      const segments = inlineSegments(text)
      const out = []
      let cursor = 0
      for (const segment of segments) {
        const start = cursor
        const end = cursor + segment.text.length
        cursor = end
        let pieces = [{ from: start, to: end }]
        for (const range of ranges) {
          const nextPieces = []
          for (const piece of pieces) {
            if (range.to <= piece.from || range.from >= piece.to) {
              nextPieces.push(piece)
              continue
            }
            if (range.from > piece.from) nextPieces.push({ from: piece.from, to: range.from })
            nextPieces.push({
              from: Math.max(piece.from, range.from),
              to: Math.min(piece.to, range.to),
              mark: range.id,
              status: range.status,
              shifted: range.shifted === true,
            })
            if (range.to < piece.to) nextPieces.push({ from: range.to, to: piece.to })
          }
          pieces = nextPieces
        }
        for (const piece of pieces) {
          const slice = segment.text.slice(piece.from - start, piece.to - start)
          if (slice === '') continue
          out.push({
            key: String(out.length),
            text: slice,
            bold: segment.bold,
            code: segment.code,
            mark: piece.mark,
            status: piece.status,
            shifted: piece.shifted === true,
          })
        }
      }
      return out
    }

    /**
     * 右键落在这些地方属于「操作」而不是「文章」：不该弹批注框，右键要留给它们自己
     * （否则点「导出」、拖线程卡、改字号时右键也会跳出批注框，还顺手吞掉系统菜单）。
     */
    const MENU_SKIP_SELECTOR = 'button,input,textarea,select,option,a,.dsha-doc-bar,.dsha-doc-head,'
      + '.dsha-thread,.dsha-drawer,.dsha-find,.dsha-nav,.dsha-block-mark,.dsha-toolbar,.dsha-emoji,'
      + '[contenteditable="true"]'

    /** 段落的纯文本：右上角那个批注数标记（.dsha-block-mark）不是正文，量偏移时得剔掉。 */
    function blockPlainText(blockElement) {
      try {
        /* 0.135：表格块按「格之间 ` | `、行之间换行」拼，和 tablePlainText 同一口径。 */
        const table = tableOfBlockElement(blockElement)
        if (table !== null) return tableDomText(table)
        const copy = blockElement.cloneNode(true)
        for (const badge of copy.querySelectorAll('.dsha-block-mark')) badge.remove()
        return typeof copy.textContent === 'string' ? copy.textContent : ''
      } catch (error) {
        return ''
      }
    }

    /**
     * 选区拖到下一段时的退化：只认起点这一段，从起点截到块尾。
     * 以前这里直接返回 null，结果是「拖了半句话横跨两段 → 什么都没弹」，用户以为插件没反应。
     */
    function clipToBlockEnd(start, blockText) {
      const body = typeof blockText === 'string' ? blockText : ''
      const raw = typeof start === 'number' && Number.isFinite(start) ? start : 0
      const at = Math.max(0, Math.min(Math.floor(raw), body.length))
      const text = body.slice(at)
      return text.trim() === '' ? null : { start: at, end: body.length, text }
    }

    /**
     * 开框前的最后一道核对：文档每 300ms 会被重新加载，选区算出来的偏移可能已经挂在别的句子上。
     *
     * - 偏移处正好是这句话 → 直接用；
     * - 对不上就在这一段里反查，**唯一命中**才纠正（多处命中就放弃，宁可不弹也不挂错句子）；
     * - 找不到 → null，调用方放行，不 preventDefault。
     */
    function locateQuote(blockText, start, quote) {
      const body = typeof blockText === 'string' ? blockText : ''
      const word = typeof quote === 'string' ? quote : ''
      if (body === '' || word === '') return null
      const raw = typeof start === 'number' && Number.isFinite(start) ? Math.floor(start) : 0
      const at = Math.max(0, Math.min(raw, Math.max(0, body.length - word.length)))
      if (body.slice(at, at + word.length) === word) return { start: at, end: at + word.length }
      const found = body.indexOf(word)
      if (found < 0) return null
      if (body.indexOf(word, found + 1) >= 0) return null
      return { start: found, end: found + word.length }
    }

    /**
     * 「现在」正文里的段落：右键处理器注册在很久以前，闭包里的 doc 可能已经被刷新过好几次。
     * 所以每次都从 live state 里现取，历史版也按 docPick 现解析。
     */
    function liveDocBlocks(sessionId, pick) {
      const current = state === null || state === undefined ? null : state.doc
      if (typeof pick === 'string' && pick !== '') {
        const entry = state === null || state === undefined ? undefined : libEntryOf(sessionId, pick)
        return entry !== undefined && typeof entry.text === 'string' ? parseMarkdownDoc(entry.text) : []
      }
      if (current === null || current === undefined) return []
      const sid = current.sid
      if (typeof sid === 'string' && sid !== '' && sid !== sessionId) return []
      return Array.isArray(current.blocks) ? current.blocks : []
    }

    /**
     * 浮层位置：跟**鼠标**走，不跟选区起点。
     *
     * 用户是右键在哪个字上、框就该开在哪儿；贴着选区左上角会出现「我明明点的是这里，
     * 框却跑到那一句开头去了」的错位感（长段落里差一整行）。
     * 上边至少 54：卡片顶上还挂着一颗表情胶囊，不许顶出窗口。
     */
    function spotForMouse(event) {
      return {
        x: Math.max(8, Math.min(Math.round(event.clientX + 8), window.innerWidth - 380)),
        y: Math.max(54, Math.min(Math.round(event.clientY + 12), window.innerHeight - 320)),
      }
    }

    /**
     * 选区在某个块里的字符偏移（相对于该块的纯文本）。
     *
     * `allowCrossBlock` = 选区的终点跑到了下一段也认：只算起点这一段，截到块尾。
     * 老调用（选中工具条）保持原样：跨段就返回 null，那条路径没打算为跨段改行为。
     */
    function offsetsInBlock(blockElement, allowCrossBlock) {
      try {
        const selection = window.getSelection()
        if (selection === null || selection.isCollapsed === true || selection.rangeCount === 0) return null
        const range = selection.getRangeAt(0)
        if (!blockElement.contains(range.startContainer)) return null
        /* 从批注数标记上起手拖出来的「选区」不是正文，别拿它当引文。 */
        const startElement = range.startContainer.nodeType === 1
          ? range.startContainer
          : range.startContainer.parentElement
        if (startElement !== null && startElement.closest('.dsha-block-mark') !== null) return null
        /* 0.135：表格块——偏移按 tablePlainText 的口径算（格之间 ` | `、行之间换行），允许跨格；
           引文取同一口径的切片，不用 selection.toString()（浏览器会拼成制表符）。仍不跨块。 */
        const table = tableOfBlockElement(blockElement)
        if (table !== null) {
          const full = tableDomText(table)
          const start = tablePointOffset(table, range.startContainer, range.startOffset)
          if (!blockElement.contains(range.endContainer)) {
            if (allowCrossBlock !== true) return null
            return clipToBlockEnd(start, full)
          }
          const rawEnd = tablePointOffset(table, range.endContainer, range.endOffset)
          /* 0.136.3：两端落在格间分隔符（` | `、换行）上的字修掉再判格——短格子里拖选擦到边框，仍算单格；
             真跨两格（两边都选到了字）照旧判跨格。 */
          const trimmed = trimTableSelection(full, start, rawEnd)
          const text = full.slice(trimmed.start, trimmed.end)
          if (trimmed.end <= trimmed.start || text.trim() === '' || text.replace(/[\s|]/gu, '') === '') return null
          /* 0.136：整个选区落在同一格里才有 cell（写回某一格要用）；跨格是 null。 */
          return { start: trimmed.start, end: trimmed.end, text, cell: tableCellAtOffsets(table, trimmed.start, trimmed.end) }
        }
        const before = document.createRange()
        before.selectNodeContents(blockElement)
        before.setEnd(range.startContainer, range.startOffset)
        const start = before.toString().length
        if (blockElement.contains(range.endContainer)) {
          const text = selection.toString()
          if (text.trim() === '') return null
          return { start, end: start + text.length, text }
        }
        if (allowCrossBlock !== true) return null
        return clipToBlockEnd(start, blockPlainText(blockElement))
      } catch (error) {
        return null
      }
    }

    /** 线程卡缩放的最小尺寸：再小就装不下引文 + 输入框。 */
    const MIN_THREAD_W = 260
    const MIN_THREAD_H = 180

    /* ------------------------------------------------------------------ 听写 */

    /** 16k 单声道 PCM16 的 WAV 编码 —— DSH 的识别服务只吃这个格式。 */
    function encodeWav(samples, sampleRate) {
      const length = samples.length
      const buffer = new ArrayBuffer(44 + length * 2)
      const view = new DataView(buffer)
      const writeText = (offset, text) => {
        for (let index = 0; index < text.length; index += 1) {
          view.setUint8(offset + index, text.charCodeAt(index))
        }
      }
      writeText(0, 'RIFF')
      view.setUint32(4, 36 + length * 2, true)
      writeText(8, 'WAVE')
      writeText(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, 1, true)
      view.setUint32(24, sampleRate, true)
      view.setUint32(28, sampleRate * 2, true)
      view.setUint16(32, 2, true)
      view.setUint16(34, 16, true)
      writeText(36, 'data')
      view.setUint32(40, length * 2, true)
      let offset = 44
      for (let index = 0; index < length; index += 1) {
        const raw = samples[index]
        const value = raw < -1 ? -1 : (raw > 1 ? 1 : raw)
        view.setInt16(offset, value < 0 ? value * 0x8000 : value * 0x7fff, true)
        offset += 2
      }
      return new Uint8Array(buffer)
    }

    /** 任意采样率的单声道 → 16k（OfflineAudioContext 重采样）。 */
    async function toSixteenK(samples, sampleRate) {
      if (Math.round(sampleRate) === 16000) return samples
      const seconds = samples.length / sampleRate
      const length = Math.max(1, Math.round(seconds * 16000))
      const offline = new OfflineAudioContext(1, length, 16000)
      const render = offline.createBuffer(1, samples.length, sampleRate)
      render.copyToChannel(samples, 0)
      const source = offline.createBufferSource()
      source.buffer = render
      source.connect(offline.destination)
      source.start(0)
      const out = await offline.startRendering()
      return out.getChannelData(0)
    }

    function base64Of(bytes) {
      let binary = ''
      const step = 0x8000
      for (let index = 0; index < bytes.length; index += step) {
        binary += String.fromCharCode.apply(null, bytes.subarray(index, index + step))
      }
      return window.btoa(binary)
    }

    /** 合并所有分块，从第 from 个样本开始取一段（录音是边录边增长的）。 */
    function sliceFrom(chunks, from) {
      const total = chunks.reduce((sum, part) => sum + part.length, 0)
      const start = Math.max(0, Math.min(from, total))
      const out = new Float32Array(total - start)
      let offset = 0
      let index = 0
      for (const part of chunks) {
        const begin = index
        index += part.length
        if (index <= start) continue
        const skip = start > begin ? start - begin : 0
        out.set(part.subarray(skip), offset)
        offset += part.length - skip
      }
      return offset === out.length ? out : out.subarray(0, offset)
    }

    /** 一小段音频的响度（均方根）。用来判断「这段有没有人在说话」。 */
    function loudnessOf(samples) {
      if (samples.length === 0) return 0
      let sum = 0
      for (let index = 0; index < samples.length; index += 1) {
        const value = samples[index]
        sum += value * value
      }
      return Math.sqrt(sum / samples.length)
    }

    /**
     * 在一段的最后 `windowMs` 里找最安静的位置，用它当切点 —— 硬切在词中间会丢字，
     * 落在停顿处基本无损。
     */
    function quietCutOf(samples, sampleRate, windowMs) {
      const span = Math.max(1, Math.round(sampleRate * (windowMs / 1000)))
      const from = Math.max(0, samples.length - span)
      const step = Math.max(1, Math.round(sampleRate / 200))
      let bestAt = samples.length
      let best = Number.POSITIVE_INFINITY
      for (let index = from; index < samples.length - step; index += step) {
        let sum = 0
        for (let k = 0; k < step; k += 1) {
          const value = samples[index + k]
          sum += value * value
        }
        if (sum < best) {
          best = sum
          bestAt = index
        }
      }
      /* 太靠前就别切（切出来的那段没意义），退回整段。 */
      return bestAt < samples.length * 0.35 ? samples.length : bestAt
    }

    /**
     * 开一段录音，返回能停下来的句柄。
     *
     * 一次录完整段、停止后再整段识别（v0.35.0 试过每 1.5 秒切一段的「边录边出字」，
     * 用户反馈切得太碎，改回整段；分块那套辅助函数暂时留着，等做实时对话时再用）。
     */
    async function startRecording() {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      let context
      let source
      let node
      try {
        context = new AudioContext()
        source = context.createMediaStreamSource(stream)
      } catch (error) {
        /* 这一步失败时麦克风流已经开了：不关掉，系统里的红点会一直亮着，用户还以为在录。 */
        try { stream.getTracks().forEach(track => track.stop()) } catch (inner) { /* 已停 */ }
        throw error
      }
      /* ScriptProcessor 虽然过时，但不需要额外模块文件；只收数据，输出保持静音。
         它也可能抛（处理器个数/采样率不支持），同样要先把流关掉。 */
      try {
        node = context.createScriptProcessor(4096, 1, 1)
      } catch (error) {
        try { stream.getTracks().forEach(track => track.stop()) } catch (inner) { /* 已停 */ }
        try { context.close() } catch (inner) { /* 已关 */ }
        throw error
      }
      const rate = context.sampleRate
      const chunks = []
      node.onaudioprocess = (event) => {
        try {
          chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)))
        } catch (error) { /* 这一块丢了不影响整段 */ }
      }
      source.connect(node)
      node.connect(context.destination)
      return {
        rate,
        async stop() {
          try { node.disconnect() } catch (error) { /* 已断开 */ }
          try { source.disconnect() } catch (error) { /* 已断开 */ }
          try { stream.getTracks().forEach(track => track.stop()) } catch (error) { /* 已停 */ }
          const whole = sliceFrom(chunks, 0)
          try { await context.close() } catch (error) { /* 已关 */ }
          if (whole.length === 0) return null
          return encodeWav(await toSixteenK(whole, rate), 16000)
        },
      }
    }

    /**
     * 八向缩放的坐标计算（纯函数，可离线断言）。
     *
     * 东/南只改宽高；西/北要同时改 x/y，并把宽高反向补偿 —— 否则往左拖会变成「整块平移」。
     * @param {{dir: string, left: number, top: number, w: number, h: number}} info 开始拖时卡片的矩形。
     * @param {{x: number, y: number}} pointer 当前指针位置。
     * @param {{minW: number, minH: number, maxW: number, maxH: number, minY: number}} limits 边界。
     * @returns {{x: number, y: number, w: number, h: number}} 新的几何。
     */
    function resizeBox(info, pointer, limits) {
      const dir = String(info.dir)
      let left = info.left
      let top = info.top
      let w = info.w
      let h = info.h
      if (dir.indexOf('e') >= 0) w = pointer.x - info.left
      if (dir.indexOf('s') >= 0) h = pointer.y - info.top
      if (dir.indexOf('w') >= 0) {
        left = Math.min(pointer.x, info.left + info.w - limits.minW)
        w = info.left + info.w - left
      }
      if (dir.indexOf('n') >= 0) {
        top = Math.min(pointer.y, info.top + info.h - limits.minH)
        h = info.top + info.h - top
      }
      w = Math.max(limits.minW, Math.min(w, limits.maxW))
      h = Math.max(limits.minH, Math.min(h, limits.maxH))
      return {
        x: Math.max(0, Math.round(left)),
        y: Math.max(limits.minY, Math.round(top)),
        w: Math.round(w),
        h: Math.round(h),
      }
    }

    /** 把 WAV 交给宿主那条路由，拿回文字。 */
    async function transcribeWav(bytes) {
      const url = new URL('annotate/transcribe', document.baseURI).toString()
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: base64Of(bytes) }),
      })
      let body = null
      try { body = await response.json() } catch (error) { body = null }
      if (body === null || body.ok !== true) {
        const why = body === null
          ? 'HTTP ' + String(response.status)
          : String(body.message === undefined ? (body.reason === undefined ? 'unknown' : body.reason) : body.message)
        throw new Error(why)
      }
      return String(body.text === undefined ? '' : body.text)
    }

    /** 简笔麦克风。 */
    function micIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      },
        h('path', { d: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z' }),
        h('path', { d: 'M19 11a7 7 0 0 1-14 0' }),
        h('path', { d: 'M12 18v3' }))
    }

    /**
     * 听写按钮：点一下开始录，再点一下停止，整段送去识别后一次贴进输入框。
     *
     * 识别交给 DSH 自己的本地模型（宿主 `speechToText`），经 `/annotate/transcribe` 中转。
     * v0.35.0 试过「每 1.5 秒切一段、边录边出字」，用户反馈切得太碎，已改回整段识别；
     * 分块的辅助函数（sliceFrom / loudnessOf / quietCutOf）留着，做实时对话时还要用。
     */
    function MicButton(props) {
      const [state, setState] = React.useState('')
      const recRef = React.useRef(null)
      /* 把识别结果写进输入框：有选区就替换选区，没选区就接在末尾。 */
      const applyText = (text) => {
        const piece = String(text === undefined || text === null ? '' : text)
        if (piece === '') return
        const head = String(props.value === undefined || props.value === null ? '' : props.value)
        const area = props.targetRef === undefined || props.targetRef === null ? null : props.targetRef.current
        if (area !== null && typeof area.selectionStart === 'number') {
          const start = area.selectionStart
          const end = typeof area.selectionEnd === 'number' ? area.selectionEnd : start
          if (end > start) {
            if (typeof props.onChange === 'function') props.onChange(head.slice(0, start) + piece + head.slice(end))
            /* 光标停在插入的那段后面，接着说还能接上。 */
            const caret = start + piece.length
            window.setTimeout(() => {
              try {
                area.focus()
                area.setSelectionRange(caret, caret)
              } catch (error) { /* 输入框已经不在 */ }
            }, 0)
            return
          }
        }
        if (typeof props.onChange === 'function') props.onChange(head + piece)
      }
      React.useEffect(() => () => {
        const rec = recRef.current
        if (rec !== null) { rec.stop().catch(() => {}) }
      }, [])
      const busy = state === 'busy'
      const listening = state === 'rec'
      const toggle = async () => {
        if (busy) return
        if (listening) {
          const rec = recRef.current
          recRef.current = null
          if (rec === null) { setState(''); return }
          setState('busy')
          try {
            const wav = await rec.stop()
            const text = wav === null ? '' : await transcribeWav(wav)
            if (text !== '') {
              applyText(text)
              setState('')
            } else {
              setState('err:没听到内容')
            }
          } catch (error) {
            setState('err:' + String(error === null || error === undefined ? '识别失败' : (error.message || error)))
          }
          return
        }
        try {
          recRef.current = await startRecording()
          setState('rec')
        } catch (error) {
          const message = error === null || error === undefined ? '打不开麦克风' : String(error.message || error)
          setState('err:' + message)
        }
      }
      const failed = state.indexOf('err:') === 0
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', flex: 'none' } },
        h('button', {
          type: 'button',
          className: listening ? 'dsha-mic dsha-mic-on' : (busy ? 'dsha-mic dsha-mic-busy' : 'dsha-mic'),
          title: listening ? '说完点一下收尾（边说边出字）' : '听写：边说边出字',
          disabled: busy,
          onClick: toggle,
        }, listening ? h('span', { className: 'dsha-mic-dot' }) : micIcon()),
        failed
          ? h('span', { className: 'dsha-hint' }, '听写失败：' + state.slice(4).slice(0, 40))
          : null)
    }

    function ThreadCard(props) {
      const store = useStore()
      const sessionId = props.sessionId
      const entryId = props.entryId
      const [draft, setDraft] = React.useState('')
      /* ---- 拖动 / 缩放 / 夹回可视区（钩子必须在下面的 early return 之前） ---- */
      const boxRef = React.useRef(null)
      const dragRef = React.useRef(null)
      const threadAreaRef = React.useRef(null)
      const geo = state.docThread === null || state.docThread === undefined ? {} : state.docThread
      const boxW = Number(geo.w) > 0 ? Math.round(Number(geo.w)) : null
      const boxH = Number(geo.h) > 0 ? Math.round(Number(geo.h)) : null
      /* 用户定下的尺寸：只给「对话过的卡片」用（没有对话的卡片保持默认大小）。 */
      const talkRef = React.useRef(false)
      const writeBackAtRef = React.useRef(0)
      const [wbConfirm, setWbConfirm] = React.useState('')
      React.useEffect(() => {
        /* 0.113：线程卡的拖动/缩放也按帧合并（7.4）。 */
        const frame = rafGeom()
        const onMove = (event) => {
          const info = dragRef.current
          const current = state.docThread
          if (info === null || current === null || current === undefined) return
          /* 在窗口外松手收不到 pointerup：按“键已经松开”就地解绑，别让卡片粘着鼠标。 */
          if (event.buttons === 0) { dragRef.current = null; frame.flush(); setDragging(false); return }
          setDragging(true)
          if (info.mode === 'move') {
            const x = Math.max(8, Math.min(Math.round(event.clientX - info.dx), window.innerWidth - info.w - 8))
            const y = Math.max(42, Math.min(Math.round(event.clientY - info.dy), window.innerHeight - info.h - 8))
            frame.push(() => {
              const live = state.docThread
              if (live === null || live === undefined) return
              commit({ docThread: { ...live, x, y } })
            })
            return
          }
          /* 八向缩放：东/南改宽高，西/北同时改 x/y 并把宽高反向补偿。 */
          const next = resizeBox(
            { dir: info.dir, left: info.left, top: info.top, w: info.w, h: info.h },
            { x: event.clientX, y: event.clientY },
            {
              minW: MIN_THREAD_W,
              minH: MIN_THREAD_H,
              maxW: window.innerWidth - 16,
              maxH: window.innerHeight - 56,
              minY: 42,
            },
          )
          frame.push(() => {
            const live = state.docThread
            if (live === null || live === undefined) return
            commit({ docThread: { ...live, x: next.x, y: next.y, w: next.w, h: next.h } })
          })
        }
        const onUp = () => {
          const info = dragRef.current
          dragRef.current = null
          frame.flush()
          if (info !== null) setDragging(false)
          /* 只记尺寸，而且只从「对话过的卡片」上记：没对话过的卡片不覆盖你的偏好。 */
          if (info === null || info.mode !== 'resize' || talkRef.current !== true) return
          const geo = state.docThread
          if (geo === null || geo === undefined) return
          const w = Number(geo.w)
          const h = Number(geo.h)
          if (!(w > 0) || !(h > 0)) return
          commit({ docThreadBox: { w: Math.round(w), h: Math.round(h) } }, true)
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
        return () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onUp)
        }
      }, [])
      /* 卡片高度随内容变，靠估算夹不住：装进来量一次，露到窗口外就整体往回挪。 */
      React.useEffect(() => {
        const host = boxRef.current
        const current = state.docThread
        if (host === null || current === null || current === undefined) return
        const rect = host.getBoundingClientRect()
        if (rect.height <= 0) return
        const x = Math.max(8, Math.min(Number(current.x) || 0, Math.max(8, window.innerWidth - rect.width - 8)))
        const y = Math.max(42, Math.min(Number(current.y) || 0, Math.max(42, window.innerHeight - rect.height - 8)))
        if (x !== current.x || y !== current.y) commit({ docThread: { ...current, x, y } })
      })
      const beginMove = (event) => {
        if (event.button !== 0) return
        const target = event.target
        if (target instanceof Element && target.closest('button') !== null) return
        const host = boxRef.current
        if (host === null) return
        const rect = host.getBoundingClientRect()
        event.preventDefault()
        dragRef.current = {
          mode: 'move',
          dx: event.clientX - rect.left,
          dy: event.clientY - rect.top,
          w: rect.width,
          h: rect.height,
        }
      }
      const beginResize = (event, dir) => {
        if (event.button !== 0) return
        const host = boxRef.current
        if (host === null) return
        const rect = host.getBoundingClientRect()
        event.preventDefault()
        event.stopPropagation()
        dragRef.current = {
          mode: 'resize',
          dir: String(dir),
          left: rect.left,
          top: rect.top,
          w: rect.width,
          h: rect.height,
        }
      }
      const entry = itemsOf(sessionId).find(item => item.id === entryId)
      if (entry === undefined) return null
      const thread = Array.isArray(entry.thread) ? entry.thread : []
      /* 对话过的卡片才用你存下的尺寸；没对话过的保持默认大小。 */
      const hasTalk = thread.length > 0
      talkRef.current = hasTalk
      const saved = hasTalk && state.docThreadBox !== null && state.docThreadBox !== undefined
        ? state.docThreadBox
        : null
      const styleW = boxW !== null ? boxW : (saved !== null && Number(saved.w) > 0 ? Math.round(Number(saved.w)) : null)
      const styleH = boxH !== null ? boxH : (saved !== null && Number(saved.h) > 0 ? Math.round(Number(saved.h)) : null)
      const boxStyle = {
        ...props.style,
        ...(styleW === null ? {} : { width: String(styleW) + 'px' }),
        ...(styleH === null ? {} : { height: String(styleH) + 'px' }),
      }
      /* 结论回写：把回答写进文档（用户点按钮才执行；写完把这条标成已处理）。 */
      const writeBack = (target, mode) => {
        /* 0.128.2：只写回面板上正在看的那份（props.doc），不读全局 state.doc——
           两个会话的面板同时开着时，全局那份可能是别人的；写回会落盘，写错就改到另一个会话的文件。 */
        const decided = writeBackDocFor(props.doc, target, sessionId)
        if (decided.ok !== true) {
          commit({ reanchorHint: decided.hint })
          return
        }
        const doc = decided.doc
        /* 0.115：txt / 代码 / 表格是只读预览（caps.writeBack=false）。 */
        if (isFileDoc(doc)) {
          commit({ reanchorHint: '这类文件目前只读，不支持把结论写回' })
          return
        }
        /* 看历史版时不能写回：那会改「现在这份」，而你以为改的是眼前那份。 */
        if (pickOf(sessionId) !== '') {
          commit({ reanchorHint: '正在看历史版：先回到最新那份再写回' })
          return
        }
        /* 续写拼接（dsh-doc+）的内容只进了 blocks，不在 source 里，写回会对不上。 */
        if (Array.isArray(doc.appends) === true && doc.appends.length > 0) {
          commit({ reanchorHint: '这份文档是续写拼起来的，先在编辑器里另存一份再写回' })
          return
        }
        /* 连点保护：append 没有「已处理」状态兜底，1.2 秒内只认第一次。 */
        if (Date.now() - writeBackAtRef.current < 1200) return
        /* 0.136：md 表格写回某一格——只认带 cell 的批注，只写 AI 回复里「新文：」的值，只改那一格的字。
           任何一步对不上都只提示原因、不 putDoc（原文一个字节不动）。 */
        if (mode === 'cell') {
          const cell = target.locator !== null && target.locator !== undefined ? target.locator.cell : undefined
          if (cell === undefined || cell === null) {
            commit({ reanchorHint: '跨格批注没有单一目标格，不能写回' })
            return
          }
          const value = typeof target.suggested === 'string' ? target.suggested : ''
          if (value.trim() === '') {
            commit({ reanchorHint: '回复里没有「新文：」，没有可写的值' })
            return
          }
          const at = typeof target.blockIndex === 'number' ? target.blockIndex : -1
          const block = Array.isArray(doc.blocks) ? doc.blocks[at] : undefined
          if (block === undefined || block.kind !== 'table') {
            commit({ reanchorHint: '这条批注挂的已经不是表格了，不写' })
            return
          }
          const ordinal = doc.blocks.slice(0, at).filter(one => one !== null && one !== undefined && one.kind === 'table').length
          const plan = planTableCellWriteBack(doc.source, ordinal, cell.row, cell.col, value, { rows: block.rows, quote: target.quote })
          if (plan.ok !== true) {
            commit({ reanchorHint: plan.reason })
            return
          }
          writeBackAtRef.current = Date.now()
          const nextBlocks = parseMarkdownDoc(plan.source)
          putDoc({ ...doc, source: plan.source, blocks: nextBlocks, baseCount: nextBlocks.length, editedAt: Date.now(), local: true })
          if (sessionId !== null && sessionId !== undefined) {
            putItems(sessionId, itemsOf(sessionId).map(item => (item.id === target.id ? { ...item, status: 'resolved' } : item)))
          }
          props.onClose()
          commit({ reanchorHint: '已写回这一格（' + cellLabel(cell.row, cell.col) + '），这条批注标为已处理' })
          return
        }
        const blockIndex = typeof target.blockIndex === 'number' ? target.blockIndex : -1
        const kindOfBlock = Array.isArray(doc.blocks) === true && blockIndex >= 0 && doc.blocks[blockIndex] !== undefined
          ? doc.blocks[blockIndex].kind
          : undefined
        /* 追加时把回答变成引用块：正文能读，结论也一眼能认出来（用户 2026-11-26 定）。 */
        const replyForPlan = mode === 'append' ? asBlockquote(target.reply) : target.reply
        const plan = planWriteBack(doc.source, target.quote, replyForPlan, mode, kindOfBlock)
        if (plan === null) {
          commit({ reanchorHint: kindOfBlock === 'table' || kindOfBlock === 'code' || kindOfBlock === 'svg'
            ? '这句话在表格/代码块里，写回会破坏结构，先在正文里重划到普通段落'
            : '找不到这句原文（或它在全文里不止一处），先在正文里重划一次' })
          return
        }
        const planText = plan.text
        writeBackAtRef.current = Date.now()
        const nextBlocks = parseMarkdownDoc(planText)
        /* local: true —— 这是「用户在面板里做的编辑」，允许写盘（0.91 的写盘规则）。 */
        putDoc({
          ...doc,
          source: planText,
          blocks: nextBlocks,
          baseCount: nextBlocks.length,
          editedAt: Date.now(),
          local: true,
        })
        if (mode === 'replace' && sessionId !== null && sessionId !== undefined) {
          const list = itemsOf(sessionId).map((item) => (
            item.id === target.id ? { ...item, status: 'resolved' } : item
          ))
          putItems(sessionId, list)
          props.onClose()
        }
        commit({ reanchorHint: mode === 'replace' ? '已写回文档（这条批注标为已处理）' : '已在段后追加一段' })
      }

      const send = () => {
        const text = draft.trim()
        if (text === '') return
        /* 看历史版时，线程卡里的「所在块」要从那一版的原文解析，不能拿最新那份的段落。 */
        const blocks = (() => {
          if (pickOf(sessionId) !== '') {
            const entry = libEntryOf(sessionId, pickOf(sessionId))
            if (entry !== undefined && typeof entry.text === 'string') return parseMarkdownDoc(entry.text)
          }
          return state.doc === null ? [] : state.doc.blocks
        })()
        const index = typeof entry.blockIndex === 'number' ? entry.blockIndex : -1
        const block = blocks[index]
        /* 不附加任何回复格式要求：正常问答，配对靠锚点，不靠前缀。 */
        const payload = [
          '@批注追问',
          '引文：「' + entry.quote + '」',
          block === undefined ? '' : '所在块：' + clipQuote(block.text, 120),
          '追问：' + text,
        ].filter(line => line !== '').join('\n')
        if (!sendChatText(payload)) return
        const tails = [
          ...(Array.isArray(state.sentTails) ? state.sentTails : []),
          { tail: payload.slice(-24), batch: '', at: Date.now() },
        ].slice(-replyTailLimit())
        commit({ sentTails: tails })
        const nextThread = thread.concat([{ who: 'me', text, at: Date.now() }])
        putItems(sessionId, itemsOf(sessionId).map(item => (
          item.id === entryId
            ? { ...item, thread: nextThread, status: 'sent', sentAt: Date.now(), sentTail: payload.slice(-24) }
            : item
        )))
        setDraft('')
      }
      return h('div', {
        className: 'dsha-thread',
        ref: boxRef,
        style: boxStyle,
      },
        h('div', {
          className: 'dsha-thread-head',
          title: '拖动移动 · 双击复位大小',
          onPointerDown: beginMove,
          onDoubleClick: () => {
            const current = state.docThread
            if (current === null || current === undefined) return
            commit({ docThread: { ...current, w: null, h: null } })
          },
        },
          h('span', { className: 'dsha-thread-title' }, '批注'),
          h('div', { className: 'dsha-spacer' }),
          h('button', {
            type: 'button',
            className: 'dsha-mini dsha-close',
            title: '关闭这条批注',
            onClick: props.onClose,
          }, '×'),
        ),
        h('div', { className: 'dsha-thread-quote' }, entry.quote),
        h('div', { className: 'dsha-thread-list' },
          thread.map((msg, number) => h('div', {
            key: String(number),
            className: 'dsha-msg',
            'data-who': msg.who,
          },
            h('div', { className: 'dsha-msg-text' }, msg.text)))),
        /* 预批注（还没发出去）在这里给一个「发出」：右边点开一条批注就能直接发，
           不用再跑去左边的面板。 */
        /* 结论回写：把这条批注的回答写进文档。默认不动，用户点才写（0.100.0 起）。
           0.104：「追加到段后」是主按钮（不动原文，最安全），追加时自动变成引用块；
           「写回这段」会替换原句，降级为次要按钮并要二次确认。
           0.133.4：表格格子 / 纯文本文件上的批注不给这两个按钮（文件是只读预览，点了也只会被拒），
           xlsx 格子改为一句「导出时会写 D3 → 值 / 会跳过：原因」。 */
        (() => {
          const verdict = cellExportVerdict(entry, props.doc, itemsOf(sessionId))
          if (verdict === '') return null
          return h('div', { className: 'dsha-thread-send dsha-thread-export', 'data-write': verdict.indexOf('导出改后') === 0 ? '1' : '0' },
            h('span', { className: 'dsha-hint' }, verdict))
        })(),
        /* 0.135：md 表格块上的批注不走「追加到段后 / 写回这段」（planWriteBack 拒绝表格块）。
           0.136：带格坐标（整个选区在同一格里）、且 AI 回复里有「新文：值」的，可以「写回这一格」——只改那一格的字，点两次确认；
           跨格的、没有新值的，说明为什么不能写。 */
        entry.target === 'doc' && tableEntryOf(entry, screenDocOf(props))
          ? (() => {
            const cell = entry.locator !== null && entry.locator !== undefined ? entry.locator.cell : undefined
            const value = typeof entry.suggested === 'string' ? entry.suggested.trim() : ''
            if (cell === undefined || cell === null) {
              return h('div', { className: 'dsha-thread-send dsha-thread-table-note' },
                h('span', { className: 'dsha-hint' }, '跨格的表格批注只用来提问，没有单一目标格，不能写回'))
            }
            if (value === '') {
              return h('div', { className: 'dsha-thread-send dsha-thread-table-note' },
                h('span', { className: 'dsha-hint' }, '表格里的这一格（' + cellLabel(cell.row, cell.col) + '）：AI 回复里有「新文：值」时，可以写回这一格'))
            }
            /* 0.136.2：正在看的是「N 份 ▾」里切过来的那份（不是当前文档）：和段落一样只能看、不能写回，说清楚，不给按钮。 */
            if (props.doc === null || props.doc === undefined) {
              return h('div', { className: 'dsha-thread-send dsha-thread-table-note' },
                h('span', { className: 'dsha-hint' }, '现在看的是从「N 份 ▾」切过来的那份（不是当前文档），只能看、不能写回；新值「' + value + '」已记在这条批注上'))
            }
            return h('div', { className: 'dsha-thread-send dsha-thread-table-note' },
              h('span', { className: 'dsha-hint' }, wbConfirm === ''
                ? '把「' + value + '」写回 ' + cellLabel(cell.row, cell.col) + ' 这一格（只改这一格，别的字一个不动）'
                : wbConfirm),
              h('div', { className: 'dsha-spacer' }),
              h('button', {
                type: 'button',
                className: 'dsha-mini',
                title: '会改掉这一格原来的内容，先点一次确认',
                onClick: () => {
                  if (wbConfirm === '') {
                    setWbConfirm('会改掉 ' + cellLabel(cell.row, cell.col) + ' 原来的内容，再点一次确认')
                    window.setTimeout(() => setWbConfirm(''), 4000)
                    return
                  }
                  setWbConfirm('')
                  writeBack(entry, 'cell')
                },
              }, '写回这一格'))
          })()
          : null,
        entry.target === 'doc' && typeof entry.reply === 'string' && entry.reply.trim() !== ''
          && !(entry.locator !== null && entry.locator !== undefined && (entry.locator.kind === 'cell' || entry.locator.kind === 'text'))
          && !tableEntryOf(entry, screenDocOf(props))
          ? h('div', { className: 'dsha-thread-send' },
            h('span', { className: 'dsha-hint' }, wbConfirm === '' ? '回答可以写进文档' : wbConfirm),
            h('div', { className: 'dsha-spacer' }),
            h('button', {
              type: 'button',
              className: 'dsha-btn dsha-btn-primary',
              title: '把这段回答作为引用块，加在被批注那段之后（原句保留）',
              onClick: () => {
                setWbConfirm('')
                writeBack(entry, 'append')
              },
            }, '追加到段后'),
            h('button', {
              type: 'button',
              className: 'dsha-mini',
              title: '会替换掉被批注的原句，先点一次确认',
              onClick: () => {
                if (wbConfirm === '') {
                  setWbConfirm('替换会改掉原句，再点一次确认')
                  window.setTimeout(() => setWbConfirm(''), 4000)
                  return
                }
                setWbConfirm('')
                writeBack(entry, 'replace')
              },
            }, '写回这段'))
          : null,
        entry.status === 'queued'
          ? h('div', { className: 'dsha-thread-send' },
            h('span', { className: 'dsha-hint' }, '还没发出去'),
            h('div', { className: 'dsha-spacer' }),
            h('button', {
              type: 'button',
              className: 'dsha-btn dsha-btn-primary',
              title: '把这条批注发到输入框（和其他待发的一起按批发送）',
              onClick: () => {
                const result = deliver([entry], sessionId)
                /* deliver 返回 { sent, remaining }；写不进输入框就会是 0。 */
                if (result.sent === 0) commit({ reanchorHint: '没能写进输入框，试试左边面板的「发送」' })
                else commit({ reanchorHint: '' })
              },
            }, '发出这条'))
          : null,
        h('div', { className: 'dsha-thread-input' },
          h('textarea', {
            ref: threadAreaRef,
            className: 'dsha-textarea',
            rows: 1,
            value: draft,
            placeholder: '接着说…（Enter 发送）',
            onChange: event => setDraft(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter' && event.shiftKey !== true && event.isComposing !== true) {
                event.preventDefault()
                send()
              }
            },
          }),
          h(MicButton, { value: draft, onChange: setDraft, targetRef: threadAreaRef }),
          h('button', {
            type: 'button',
            className: 'dsha-btn dsha-btn-primary',
            disabled: draft.trim() === '',
            onClick: send,
          }, '发送')),
        h('div', { className: 'dsha-thread-grip', title: '拖动改大小', onPointerDown: event => beginResize(event, 'se') }),
        h('div', { className: 'dsha-thread-drag', 'data-dir': 'n', title: '拖动调整高度', onPointerDown: event => beginResize(event, 'n') }),
        h('div', { className: 'dsha-thread-drag', 'data-dir': 's', title: '拖动调整高度', onPointerDown: event => beginResize(event, 's') }),
        h('div', { className: 'dsha-thread-drag', 'data-dir': 'w', title: '拖动调整宽度', onPointerDown: event => beginResize(event, 'w') }),
        h('div', { className: 'dsha-thread-drag', 'data-dir': 'e', title: '拖动调整宽度', onPointerDown: event => beginResize(event, 'e') }),
        h('div', { className: 'dsha-thread-drag', 'data-dir': 'nw', title: '拖动调整宽高', onPointerDown: event => beginResize(event, 'nw') }),
        h('div', { className: 'dsha-thread-drag', 'data-dir': 'ne', title: '拖动调整宽高', onPointerDown: event => beginResize(event, 'ne') }),
        h('div', { className: 'dsha-thread-drag', 'data-dir': 'sw', title: '拖动调整宽高', onPointerDown: event => beginResize(event, 'sw') }),
        h('div', { className: 'dsha-thread-drag', 'data-dir': 'se', title: '拖动调整宽高', onPointerDown: event => beginResize(event, 'se') }),
      )
    }

    /** 字号只认 12–21 的整数；拿不到合法值就返回 null，让调用方保留原值。 */
    function clampFont(raw) {
      if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
      return Math.min(21, Math.max(12, Math.floor(raw)))
    }

    /** 回复锚点队列只留 1–4 条。 */
    function clampReplyWindow(raw) {
      if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
      return Math.min(4, Math.max(1, Math.floor(raw)))
    }

    /** 当前生效的锚点队列长度；设置页没给过值就是 4。 */
    function replyTailLimit() {
      const value = clampReplyWindow(state.keepReplyWindow)
      return value === null ? 4 : value
    }

    /** 打开文档。
     *  默认（dockDocTab 关）：开**我们自己的窗口**，不依赖任何第三方插件。
     *  打开 dockDocTab 时：优先停靠到 dsh-better-sidebar 的右侧栏页签；
     *  页签不可用（没装 / 没注册上 / 调不通）就**自动回落**到自己的窗口，绝不出现「点了没反应」。
     *  历史：0.106.0 之前无条件优先页签，side-bar 一重启页签注册就丢，
     *  只留下一个没有视图的空页签（占位文案「这类内容还没有可用的查看方式」）。 */
    function openDocTab() {
      if (state.dockDocTab === true) {
        try {
          const service = runtime.ctx === null ? null : runtime.ctx.get('betterSidebar')
          if (service !== null && service !== undefined && typeof service.openTab === 'function') {
            service.openTab({ type: 'dsh-annotate:doc', title: '文档' })
            return true
          }
        } catch (error) {
          /* 回落 */
        }
        /* 停靠模式但页签不可用（没装/注册失败）：临时当「拖出来」处理，窗口照常出现，
           不让用户看到"点了没反应"。 */
        /* 0.138 · A11：记下「页签这条路不通」，窗口宿主据此把窗口渲染出来。页签重新注册成功时会清掉。 */
        runtime.dockBroken = true
        commit({ docOpen: true })
        return true
      }
      commit({ docOpen: true })
      return true
    }

    /**
     * 把设置页/宿主配置同步进本地状态。
     *
     * 生效值的归属（别再加第三个来源）：
     * - autoOpenDoc：设置页显式写过 → 听设置页；否则文档下拉菜单点过 → 听本地；都没有 → 用配置默认。
     * - defaultFont：本地手动调过字号 → 本地优先；否则用配置默认。
     * - keepReplyWindow：只由配置决定。
     */
    function applyPluginConfig(snapshot) {
      if (snapshot === null || snapshot === undefined || snapshot.status !== 'ready') return
      const value = snapshot.value
      if (value === null || typeof value !== 'object') return
      const user = snapshot.user !== null && typeof snapshot.user === 'object' ? snapshot.user : {}
      const patch = {}
      if (user.autoOpenDoc !== undefined || state.autoDocLocal !== true) {
        patch.autoDoc = value.autoOpenDoc !== false
      }
      if (state.docFontLocal !== true) {
        const font = clampFont(value.defaultFont)
        if (font !== null) patch.docFont = font
      }
      const window = clampReplyWindow(value.keepReplyWindow)
      if (window !== null) patch.keepReplyWindow = window
      /* 表情条对照表：宿主里存的是原文，本地只存同一份字符串，改完立刻生效。 */
      if (typeof value.reactions === 'string' && value.reactions !== state.reactions) {
        patch.reactions = value.reactions
      }
      /* 0.137：点表情的默认动作只由配置决定（没配、配了别的值都当 send）。 */
      {
        const action = value.reactionAction === 'insert' ? 'insert' : 'send'
        if (action !== (state.reactionAction === 'insert' ? 'insert' : 'send')) patch.reactionAction = action
      }
      /* 右键唤出范围只由配置决定（没配就是宽模式）。 */
      if (typeof value.wideRightClick === 'boolean' && value.wideRightClick !== state.wideRightClick) {
        patch.wideRightClick = value.wideRightClick
      }
      /* 0.132：行内代码灰底——Config 显式设过就听 Config，没设过才听本地（见 resolveIdecGray）。 */
      {
        const gray = resolveIdecGray(value.codeGrayBg, user.codeGrayBg !== undefined, state.idecGray, state.idecGrayLocal === true)
        if (gray !== (state.idecGray !== false)) patch.idecGray = gray
      }
      /* 文档停靠：开着就把「文档」交给右侧栏页签，关着就用插件自己的窗口（默认关＝零依赖）。 */
      const dock = value.dockDocTab === true
      if (dock !== (state.dockDocTab === true)) {
        patch.dockDocTab = dock
      }
      let changed = false
      for (const key of Object.keys(patch)) {
        if (state[key] !== patch[key]) changed = true
      }
      if (changed) commit(patch)
    }

    /** 从客户端写回宿主配置（下拉菜单这类本地入口用；设置页自己走 form.mutate）。 */
    function writePluginConfig(patch) {
      const form = runtime.settingsForm
      if (form === null || form === undefined) return
      try {
        const snapshot = form.getSnapshot()
        if (snapshot.status !== 'ready' || snapshot.revision === undefined) return
        const ops = Object.keys(patch).map(key => ({ op: 'set', path: [key], value: patch[key] }))
        if (ops.length === 0) return
        const answer = form.mutate(ops, snapshot.revision)
        if (answer !== null && typeof answer === 'object' && typeof answer.catch === 'function') {
          answer.catch(() => { /* 写不进宿主就只改本地，不打断用户操作 */ })
        }
      } catch (error) {
        /* 没有设置服务（例如精简客户端）：只改本地 */
      }
    }

    /**
     * 聊天流里的文档围栏**不再折叠**（用户 2026-11-24：折起来只看到半行字，太难受）。
     * 函数留成空实现，调用点不用改；顺手把历史残留的 data-dsha-fold 标记清掉。
     */
    /**
     * 在聊天里给每份 dsh-doc 块挂一颗「📄 打开文档」胶囊。
     *
     * 模型写完文档通常只说一句「方案写在右边了」；文档栏没开时，用户在主对话里没有任何入口。
     * 这里直接注入一个按钮（不是折叠代码块，折叠会影响阅读原文档）：
     *   · 点它 = 打开右侧「文档」页签；
     *   · React 重渲染会把注入节点冲掉，所以每拍补一次；文本没变就不重写，避免闪。
     */
    /* 2026-11-26 决定（用户选「最稳妥」）：不再往 DSH 的聊天 DOM 里注入卡片、也不再隐藏原文。
       注入会被 React 重渲染冲掉、可能闪，还会让聊天里出现/消失文字。
       文档入口改成两条不会失败的：①文档出现时自动打开右侧「文档」页签（maybeOpenDocTab）
       ②会话顶部已有的「文档」「批注」按钮。 */
    /**
     * 把聊天里 `dsh-doc` 代码块**收起来**：正文只该在右侧文档面板里看。
     *
     * 这一版只做「隐藏」，**不新增节点、不绑事件**——之前那版注入卡片会被 React 重渲染冲掉、
     * 还可能闪，用户 2026-11-26 选了最稳的做法。隐藏只改 DSH 自己节点的 style，
     * 冲掉了下一拍再设一次，失败也无害（顶多原文又露出来）。
     */
    /* 只记得我们自己藏过谁：DSH 自己收起的代码块不能碰，否则放出来又收起 = 聊天里闪。 */
    /* 0.138 · A13：以前记在一个 WeakSet 里，而 WeakSet 不能遍历（Array.from 永远是空数组）——
       所以点「显示原文」时一个都放不出来。改成在节点上打标记，要放的时候按标记找。 */
    const DOC_HIDDEN_ATTR = 'data-dsha-hidden'
    /* 0.138 · B2：已经判定「不是文档围栏」的代码块。以前每 1.5 秒把聊天里每个代码块的全文取出来再按行切两遍，只为看第一行；
       现在第一行定了（有换行，或已经够长）的普通代码块只判一次。文档围栏很少，仍然每拍都看（它可能被改写成别的）。 */
    const plainFences = new WeakSet()

    /**
     * 把一段聊天流里的文档围栏藏起来（hide=true）或全放出来（hide=false）。只碰我们自己藏过的节点。
     * 只用 querySelectorAll / style / get|set|removeAttribute，传一个假的 flow 就能测。返回 { hidden, shown }。
     */
    function syncDocFences(flow, hide) {
      const out = { hidden: 0, shown: 0 }
      const marked = () => Array.from(flow.querySelectorAll('pre[' + DOC_HIDDEN_ATTR + '="1"]'))
      const reveal = (pre) => {
        pre.style.display = ''
        pre.removeAttribute(DOC_HIDDEN_ATTR)
        out.shown += 1
      }
      /* 开关关掉：只把我们藏过的放出来，然后什么都不做。 */
      if (hide !== true) {
        for (const pre of marked()) reveal(pre)
        return out
      }
      const seen = new Set()
      for (const code of Array.from(flow.querySelectorAll('pre code'))) {
        const pre = typeof code.closest === 'function' ? code.closest('pre') : null
        if (pre === null || pre === undefined) continue
        if (plainFences.has(code)) continue
        const raw = code.textContent
        const text = String(raw === undefined || raw === null ? '' : raw)
        const cut = text.indexOf('\n')
        const first = (cut < 0 ? text : text.slice(0, cut)).trim().toLowerCase()
        const classes = String(code.className === undefined ? '' : code.className) + ' '
          + String(pre.className === undefined ? '' : pre.className)
        const isDoc = classes.indexOf('dsh-doc') >= 0
          || classes.indexOf('language-doc') >= 0
          || first === 'dsh-doc'
          || first === 'dsh-doc+'
        if (isDoc !== true && (cut >= 0 || text.length >= 16)) plainFences.add(code)
        if (isDoc) {
          seen.add(pre)
          /* React 重渲染会把 style 冲掉：标记还在就再藏一次。 */
          if (pre.style.display !== 'none') pre.style.display = 'none'
          if (pre.getAttribute(DOC_HIDDEN_ATTR) !== '1') {
            pre.setAttribute(DOC_HIDDEN_ATTR, '1')
            out.hidden += 1
          }
        }
      }
      /* 不再是文档块（消息被改写过）才还原——只还原我们自己藏过的。 */
      for (const pre of marked()) {
        if (seen.has(pre) !== true) reveal(pre)
      }
      return out
    }

    /** 文档面板多久没「露面」就算没在显示（面板可见时每 100ms 记一次时间）。 */
    const PANEL_SEEN_MS = 2500

    /**
     * 0.138 · B16：这一拍要不要把聊天里的围栏藏起来（纯函数）。
     * 开关开着、**而且文档面板这会儿正显示着**才藏。以前只看开关：停靠模式下页签没开、自动打开又关着时，
     * 围栏被藏了、面板也没有、顶栏提示点在停靠模式下又不亮——文档哪儿都看不见。
     */
    function shouldHideFences(setting, panelShownAt, now) {
      if (setting !== true) return false
      return typeof panelShownAt === 'number' && Number(now) - panelShownAt < PANEL_SEEN_MS
    }

    function markDocLinks() {
      try {
        const flow = document.querySelector('[data-chat-flow]')
        if (flow === null) return
        syncDocFences(flow, shouldHideFences(state.hideDocBlocks !== false, runtime.panelShownAt, Date.now()))
      } catch (error) {
        /* 隐藏失败不影响任何功能 */
      }
    }
    /** 旧名字保留：外部每拍会调它，这里顺手补文档胶囊。 */
    function foldDocBlocks() {
      try {
        markDocLinks()
      } catch (error) {
        /* 忽略 */
      }
    }

    /** 这个会话里第一次出现对话文档时，自动把「文档」页签推出来（每个会话只做一次）。 */
    function maybeOpenDocTab(sessionId) {
      if (sessionId === null || sessionId === '') return
      if (state.autoDoc === false) return
      if (runtime.autoOpen[sessionId] === true) return
      const scan = scanDocBlocks()
      if (scan === null || scan.found === null) return
      runtime.autoOpen[sessionId] = true
      openDocTab()
    }

    /** 0.137.2 · 磁盘自动打开：多久对一次当前会话的文档清单。 */
    const DISK_WATCH_MS = 4000

    /**
     * 0.137.2 · 纯函数：这次清单里有哪些是「开始看着以后才出现」的 .md。
     * 第一次（baseline 为 null）只登记、不算新——切到一个早就有文档的会话时不该弹。
     * 返回 { baseline: Set, fresh: [文件名] }。
     */
    function diskWatchStep(baseline, items) {
      const files = []
      for (const item of Array.isArray(items) ? items : []) {
        const file = item === null || item === undefined || typeof item.file !== 'string' ? '' : item.file
        if (file.endsWith('.md')) files.push(file)
      }
      if (baseline === null || baseline === undefined) return { baseline: new Set(files), fresh: [] }
      const fresh = files.filter(file => !baseline.has(file))
      return { baseline: new Set([...baseline, ...files]), fresh }
    }

    /**
     * 0.137.2 · 纯函数：来了新文档以后开不开。
     * 'autoDoc-off' / 'already-opened' / 'no-new' / 'panel-open'（窗口已开着，记成开过、不再开）/ 'open'。
     */
    function diskAutoOpenVerdict(o) {
      if (o === null || o === undefined || o.autoDoc !== true) return 'autoDoc-off'
      if (o.alreadyOpened === true) return 'already-opened'
      if (!(Number(o.fresh) > 0)) return 'no-new'
      if (o.windowOpen === true) return 'panel-open'
      return 'open'
    }

    /**
     * 0.137.2 · 插件自己的 doc 工具写盘的文档，聊天里没有 dsh-doc 围栏，maybeOpenDocTab 扫不到（0.137.1 的诊断实测 found=null）。
     * 这里在 ReplyBridge（全窗口只有一个，不是按会话的页签实例）里，每 4 秒对一次**当前显示的会话**（docSid）的文档清单，
     * 看着以后才出现的新 .md → 按 autoOpenDoc 自动打开一次，和聊天那条路共用 runtime.autoOpen（每个会话只开一次）。
     */
    async function autoOpenFromDisk(sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return
      if (state.autoDoc === false || runtime.autoOpen[sessionId] === true) return
      const watch = runtime.diskWatch === undefined ? (runtime.diskWatch = {}) : runtime.diskWatch
      const cur = watch[sessionId] === undefined ? (watch[sessionId] = { baseline: null, at: 0, busy: false }) : watch[sessionId]
      const now = Date.now()
      if (cur.busy === true || now - cur.at < DISK_WATCH_MS) return
      cur.busy = true
      cur.at = now
      try {
        let listed = null
        try {
          listed = await fetchDocList(sessionId)
        } catch (error) {
          return
        }
        if (listed === null || listed === undefined || listed.ok !== true || Array.isArray(listed.items) !== true) return
        const step = diskWatchStep(cur.baseline, listed.items)
        cur.baseline = step.baseline
        if (step.fresh.length === 0) return
        /* 等清单回来的这段时间里切走了：这次不开（换回来时 baseline 已经记着这份，不会补弹）。 */
        if (state.docSid !== sessionId) return
        const verdict = diskAutoOpenVerdict({
          autoDoc: state.autoDoc !== false,
          alreadyOpened: runtime.autoOpen[sessionId] === true,
          fresh: step.fresh.length,
          windowOpen: state.dockDocTab !== true && state.docOpen === true,
        })
        if (verdict === 'open' || verdict === 'panel-open') runtime.autoOpen[sessionId] = true
        if (verdict === 'open') {
          try {
            openDocTab()
          } catch (error) {
            /* 开不出来就算了：已经记成开过，不会每 4 秒重试刷页签 */
          }
        }
      } finally {
        cur.busy = false
      }
    }

    /** 独立的后台回执循环：聊天流真的变了才扫，别每 1.5s 白逛一遍整棵 DOM。 */
    function ReplyBridge() {
      const store = useStore()

      const sessionId = store.active
      /* 0.125 · A2：顶栏按钮从页签 props 报上来的当前会话。active 只在动过批注按钮/右键时才换，
         切到别的会话不一定跟着变 —— 只看 active 的话，回到 A 时配对可能还在空跑 B。 */
      const liveSid = typeof store.docSid === 'string' ? store.docSid : ''
      React.useEffect(() => {
        if ((sessionId === null || sessionId === undefined || sessionId === '') && liveSid === '') return undefined
        const targets = pairTargets(sessionId, liveSid)
        const reconcileAll = () => {
          for (const sid of targets) {
            try {
              reconcileReplies(sid)
            } catch (error) {
              /* 下一轮再试 */
            }
          }
        }
        /* 切进来的会话在「待补配对清单」里：1 秒内补扫三拍，不等 1.5 秒的定时器
           （第一拍时聊天流可能还没挂上；配对要连续两次读到同一份回复，所以至少要两拍）。 */
        const awaiting = sessionsAwaitingReply(state.sessions)
        const burst = targets.some(sid => awaiting.indexOf(sid) >= 0)
          ? PAIR_BURST_MS.map(ms => window.setTimeout(reconcileAll, ms))
          : []
        if (burst.length > 0) logLine('配对补扫 [' + targets.map(sid => sessionTail(sid)).join(',') + '] 待回复会话 ' + String(awaiting.length) + ' 个')
        let dirty = true
        const markDirty = () => { dirty = true }
        /* 0.113：和文档扫描共用一个聊天流观察器（chatWatch），宿主换掉 [data-chat-flow] 时会自动重挂。 */
        const offChat = onChatMutation(markDirty)
        const hasActive = typeof sessionId === 'string' && sessionId !== ''
        const tick = () => {
          ensureChatWatch()
          /* 折叠不依赖脏标记：React 重渲染会把属性冲掉，干脆每拍都补一次。 */
          try {
            foldDocBlocks()
          } catch (error) {
            /* 忽略 */
          }
          if (dirty === true && hasActive) {
            dirty = false
            try {
              maybeOpenDocTab(sessionId)
            } catch (error) {
              /* 下一轮再试 */
            }
          }
          /* 0.137.2：工具写盘的新文档也要能自动打开（只看当前显示的会话 docSid）。 */
          void autoOpenFromDisk(liveSid)
          /* 0.138 · B8：之前因为「当前会话」对不上没写下去的本地改动，对上了就补写。 */
          try {
            retryHeldWrite()
          } catch (error) {
            /* 下一轮再试 */
          }
          /* 回执配对别跟脏标记绑死：聊天流的节点被换掉、或者锚点那一拍刚好没有变化，
             都会让批注「一直蓝着不收绿」。它自己会先判有没有待回复的批注，空跑很便宜。 */
          reconcileAll()
          /* 0.130.1 · ⑥ 探针：找到一次就永远不再跑；找不到什么都不写。 */
          try {
            idecProbeTick()
          } catch (error) {
            /* 探针失败不影响任何功能 */
          }
        }
        tick()
        const timer = window.setInterval(tick, 1500)
        /* 兜底：万一 MutationObserver 挂了，也每 8s 强制扫一次。 */
        const heartbeat = window.setInterval(markDirty, 8000)
        return () => {
          window.clearInterval(timer)
          window.clearInterval(heartbeat)
          offChat()
          for (const timer of burst) window.clearTimeout(timer)
        }
      }, [sessionId, liveSid])
      return null
    }

    /* 富文本片段模型：block.runs = [{ text, bold?, italic?, strike?, code?, href?, color? }]
       block.text 永远是 runs 拼起来的纯文本 —— 锚点仍然按字符偏移算，不受格式影响。 */
    const RUN_KEYS = ['bold', 'italic', 'strike', 'code', 'href', 'color']

    function runsOf(block) {
      if (Array.isArray(block.runs) && block.runs.length > 0) {
        return block.runs.map(run => ({ ...run, text: typeof run.text === 'string' ? run.text : '' }))
      }
      return [{ text: typeof block.text === 'string' ? block.text : '' }]
    }

    function runsText(runs) {
      return runs.map(run => run.text).join('')
    }

    function styleAt(runs, position, key) {
      let cursor = 0
      for (const run of runs) {
        const end = cursor + run.text.length
        if (position >= cursor && position < end) return run[key] === true
        cursor = end
      }
      return false
    }

    /** 在 [from,to) 上开关一个行内样式，返回合并后的 runs。 */
    function toggleRunStyle(runs, from, to, key, on) {
      const out = []
      let cursor = 0
      for (const run of runs) {
        const start = cursor
        const end = cursor + run.text.length
        cursor = end
        if (end <= from || start >= to) {
          out.push(run)
          continue
        }
        const a = Math.max(start, from) - start
        const b = Math.min(end, to) - start
        if (a > 0) out.push({ ...run, text: run.text.slice(0, a) })
        const middle = { ...run, text: run.text.slice(a, b) }
        if (on) middle[key] = true
        else delete middle[key]
        out.push(middle)
        if (b < run.text.length) out.push({ ...run, text: run.text.slice(b) })
      }
      const merged = []
      for (const run of out) {
        if (run.text === '') continue
        const last = merged[merged.length - 1]
        const same = last !== undefined && RUN_KEYS.every(styleKey => last[styleKey] === run[styleKey])
        if (same) last.text += run.text
        else merged.push({ ...run })
      }
      return merged
    }

    /** 把「run 边界 + 批注区间边界」合成一份片段表，一次渲染出行内样式和批注底色。 */
    function composePieces(block, ranges) {
      const runs = runsOf(block)
      const plain = runsText(runs)
      const cuts = new Set([0, plain.length])
      let cursor = 0
      for (const run of runs) {
        cursor += run.text.length
        cuts.add(cursor)
      }
      for (const range of ranges) {
        cuts.add(Math.max(0, Math.min(plain.length, range.from)))
        cuts.add(Math.max(0, Math.min(plain.length, range.to)))
      }
      const points = [...cuts].sort((a, b) => a - b)
      const pieces = []
      for (let index = 0; index < points.length - 1; index += 1) {
        const from = points[index]
        const to = points[index + 1]
        if (to <= from) continue
        let style = { bold: false, italic: false, strike: false, code: false, href: null, color: null }
        let offset = 0
        for (const run of runs) {
          const start = offset
          offset += run.text.length
          if (from >= start && from < offset) {
            style = {
              bold: run.bold === true,
              italic: run.italic === true,
              strike: run.strike === true,
              code: run.code === true,
              href: typeof run.href === 'string' ? run.href : null,
              color: typeof run.color === 'string' ? run.color : null,
            }
            break
          }
        }
        const range = ranges.find(item => from >= item.from && from < item.to)
        pieces.push({
          key: String(index),
          text: plain.slice(from, to),
          style,
          mark: range === undefined ? undefined : range.id,
          status: range === undefined ? undefined : range.status,
        })
      }
      return pieces
    }

    /** 侧栏页签：没放大时就是文档本体，放大后让位给窗口里那份。 */
    function DocTabHost(props) {
      const store = useStore()
      if (store.docWide === true) {
        return h('div', { className: 'dsha-doc-wide-hint' },
          h('span', null, '文档已放大到窗口里'),
          h('button', {
            type: 'button',
            className: 'dsha-mini',
            onClick: () => commit({ docWide: false }),
          }, '回到侧栏'))
      }
      /* 把槽位自带的 sessionId 传下去：文档页签是常驻的，只用 store.active 会拿到
         「上次操作批注的那个会话」——于是切到别的会话还能看到不属于它的文档。 */
      /* better-sidebar 的页签 props 是 { ctx, store, scope, tab, … }，**会话 id 在 scope.sessionId 上**。
         直接传下去：文档页签是常驻的，只靠 store.active 会拿到「上次操作批注的会话」，
         于是切到别的会话还能看见不属于它的文档。 */
      /* 0.112.4：宿主的「右侧栏页签」槽位是 scope:'session'，会话 id 会**直接挂在 props 上**
         （probe：props 里有 useSessions/useSessionStatus 这些按会话注入的 hooks）。
         以前只看 props.scope，那是空的 → 面板退回 store.active（上次右键的会话）→ 切会话不跟随。 */
      const sidCandidates = [
        props === null || props === undefined ? '' : props.sessionId,
        props === null || props === undefined || props.scope === null || props.scope === undefined ? '' : props.scope.sessionId,
      ]
      let liveSid = ''
      for (const one of sidCandidates) {
        if (typeof one === 'string' && one !== '') { liveSid = one; break }
      }
      if (runtime.docTabProbe !== true) {
        runtime.docTabProbe = true
        let all = []
        try { all = Object.keys(props === null || props === undefined ? {} : props) } catch (error) { all = ['取不到'] }
        logLine('文档页签 props全键=' + all.join('|') + ' 取到sid=' + (liveSid === '' ? '无' : sessionTail(liveSid)))
      }
      const scope = { sessionId: liveSid }
      return h(DocBoundary, null, h(DocPanel, { embedded: true, scope }))
    }

    /**
     * 浮层宿主：决定「文档窗口」要不要挂在 shell.overlay 上。
     * 停靠模式（dockDocTab）开着时窗口不再渲染 —— 文档在右侧栏里看；
     * 但用户点「⇱ 窗口」把它拖出来后（docDetached），窗口又回来。
     */
    /**
     * 0.138 · A11：右侧栏那个「文档」页签现在真的能用吗（纯函数）。
     * 要停靠（want）、页签注册成功（dockOn === true）、而且打开它没出过错（broken !== true）才算。
     */
    function dockTabWorking(want, dockOn, broken) {
      return want === true && dockOn === true && broken !== true
    }

    function DocOverlayHost() {
      const store = useStore()
      /* 停靠开着就绝不渲染窗口：曾经允许「拖出来」时两个实例并存，结果两个 DocPanel 抢同一份
         state.doc，面板每 300ms 在两份文档之间跳（2026-11-27 日志 984 行实锤）。 */
      /* 0.138 · A11：只有页签**真的能用**时才不渲染窗口。以前只看开关——better-sidebar 没装 / 没起来 / openTab 抛错时，
         openDocTab 回落去开窗口，而这里又不渲染窗口，于是点「文档」、/doctab、自动打开全都没反应。 */
      if (dockTabWorking(store.dockDocTab === true, runtime.dockOn, runtime.dockBroken)) return null
      return h(DocBoundary, null, h(DocPanel, { wide: true }))
    }

    /**
     * 文档面板的错误边界：面板一旦渲染抛错，宿主会把整个浮层判成「没在渲染」，
     * 界面上什么都不出现（side-bar 页签那边则显示一句「这类内容还没有可用的查看方式」）。
     * 这里把异常**写进文件**再吞掉，至少能查：
     *   POST /annotate-log → ${DSH_HOME}/annotate-client-debug.log
     */
    /* 错误边界必须继承 React.Component；断言脚本里的假 React 没有它，就退化成一个空类，
       这样纯函数测试照样能加载（真实宿主里 Component 一定在）。 */
    const BoundaryBase = React !== null && React !== undefined && typeof React.Component === 'function'
      ? React.Component
      : class { constructor(props) { this.props = props } setState() {} render() { return null } }
    class DocBoundary extends BoundaryBase {
      constructor(props) {
        super(props)
        this.state = { error: '' }
      }

      static getDerivedStateFromError(error) {
        return { error: String(error !== null && error !== undefined && error.message !== undefined ? error.message : error) }
      }

      componentDidCatch(error, info) {
        const text = '文档面板渲染失败：'
          + String(error !== null && error !== undefined && error.message !== undefined ? error.message : error)
          + '｜栈：' + String(info !== null && info !== undefined && info.componentStack !== undefined ? info.componentStack : '').replace(/\s+/g, ' ').slice(0, 600)
        try { commit({ reanchorHint: text }) } catch (warn) { /* 状态写不进去就只写日志 */ }
        try { console.error('[annotate]', text) } catch (warn) { /* 忽略 */ }
        try {
          fetch('/annotate-log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ at: new Date().toISOString(), text }),
          }).catch(() => {})
        } catch (warn) { /* 忽略 */ }
      }

      render() {
        if (this.state.error !== '') return null
        return this.props.children
      }
    }

    /* ------------------------------------------------ 0.115 · 非 md 文件的两种视图（DocPanel 只做派发） */

    /** 批注状态汇总：同一处有多条时，sent > answered > queued。 */
    function marksStatus(list) {
      if (list.some(entry => entry.status === 'sent')) return 'sent'
      if (list.some(entry => entry.status === 'answered')) return 'answered'
      return 'queued'
    }

    /** 非 md 文件的选区额外信息：路径写文件名、位置写 text locator（行号）。md 文档返回 null。 */
    function fileTargetExtra(doc, startChar, endChar) {
      if (isFileDoc(doc) !== true) return null
      const text = typeof doc.fileText === 'string' ? doc.fileText : ''
      return {
        path: typeof doc.fileName === 'string' && doc.fileName !== '' ? doc.fileName : DOC_PATH,
        locator: { kind: 'text', blockIndex: 0, startChar, endChar, line: lineAtOffset(text, startChar) },
      }
    }

    /** 纯文本 / 代码：等宽 <pre>，就是第 0 段（复用文档里现有的划句批注）。 */
    function PlainFileView(props) {
      const text = typeof props.text === 'string' ? props.text : ''
      const marks = Array.isArray(props.marks) ? props.marks : []
      const ranges = []
      for (const entry of marks) {
        const quote = typeof entry.quote === 'string' ? entry.quote : ''
        if (quote === '') continue
        let from = typeof entry.startChar === 'number' ? entry.startChar : -1
        if (from < 0 || text.slice(from, from + quote.length) !== quote) {
          const first = text.indexOf(quote)
          from = first >= 0 && text.indexOf(quote, first + 1) < 0 ? first : -1
        }
        if (from >= 0) ranges.push({ from, to: from + quote.length, id: entry.id, status: entry.status })
      }
      ranges.sort((a, b) => a.from - b.from)
      const pieces = []
      let cursor = 0
      for (const range of ranges) {
        if (range.from < cursor) continue
        if (range.from > cursor) pieces.push(text.slice(cursor, range.from))
        pieces.push(h('span', { key: 'm' + String(pieces.length), className: 'dsha-doc-span', 'data-mark': range.id, 'data-status': range.status }, text.slice(range.from, range.to)))
        cursor = range.to
      }
      if (cursor < text.length) pieces.push(text.slice(cursor))
      return h('pre', { className: 'dsha-file-pre', 'data-block': '0', 'data-file-kind': props.kind }, pieces)
    }

    const TABLE_PAGE_ROWS = 500

    /**
     * 表格视图（csv）：表头吸附，单元格 `data-cell="R:C"`（R/C 从 0 起，R=0 是表头行）。
     * 点单元格 → 复用现有批注气泡，locator = { kind:'cell', sheet:'', row, col }，引文 `B3: 值`。
     * 有批注的单元格右上角一个数字角标，点角标开线程卡（data-mark，由 DocPanel 的点击处理）。
     */
    /** 0.127 · UI ②：`B3` → { row:2, col:1 }（从 0 起）；坏输入 → null。和宿主 cellRefToRC 同一规则。 */
    function parseCellRef(ref) {
      const m = /^\$?([A-Z]{1,3})\$?(\d{1,7})$/u.exec(String(ref === undefined || ref === null ? '' : ref).trim().toUpperCase())
      if (m === null) return null
      let col = 0
      for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64)
      return { row: Number(m[2]) - 1, col: col - 1 }
    }

    /**
     * 0.127 · UI ②：合并单元格 → 渲染计划。
     * 宿主只在左上角留值、其余清空（P2），这里让左上角真的跨行跨列，被盖住的格子不画。
     * 区域裁到已显示的行（maxRow 之前）和列宽之内；跨不了（1×1）或重叠的区域忽略。
     * @returns {{ spans: Map<string, {rowSpan: number, colSpan: number}>, covered: Set<string> }}
     */
    function mergePlan(merges, maxRow, maxCol) {
      const spans = new Map()
      const covered = new Set()
      const rowLimit = Number.isFinite(maxRow) ? maxRow : 0
      const colLimit = Number.isFinite(maxCol) ? maxCol : 0
      for (const range of (Array.isArray(merges) ? merges : [])) {
        const parts = String(range).split(':')
        const from = parseCellRef(parts[0])
        const to = parseCellRef(parts[1] === undefined ? parts[0] : parts[1])
        if (from === null || to === null) continue
        const r0 = Math.min(from.row, to.row)
        const c0 = Math.min(from.col, to.col)
        /* 表头行（第 0 行）在 thead 里，rowSpan 跨不进 tbody：从表头起的合并只横向合并。 */
        const r1 = r0 === 0 ? 0 : Math.min(Math.max(from.row, to.row), rowLimit - 1)
        const c1 = Math.min(Math.max(from.col, to.col), colLimit - 1)
        if (r0 >= rowLimit || c0 >= colLimit || (r1 === r0 && c1 === c0)) continue
        const head = String(r0) + ':' + String(c0)
        let clash = covered.has(head) || spans.has(head)
        for (let r = r0; r <= r1 && !clash; r += 1) {
          for (let c = c0; c <= c1; c += 1) {
            const key = String(r) + ':' + String(c)
            if (covered.has(key) || (spans.has(key) && key !== head)) { clash = true; break }
          }
        }
        if (clash) continue
        spans.set(head, { rowSpan: r1 - r0 + 1, colSpan: c1 - c0 + 1 })
        for (let r = r0; r <= r1; r += 1) {
          for (let c = c0; c <= c1; c += 1) {
            if (r === r0 && c === c0) continue
            covered.add(String(r) + ':' + String(c))
          }
        }
      }
      return { spans, covered }
    }

    /** 0.138 · A10a：不是 UTF-8 的 csv 为什么不能改。 */
    const BAD_ENCODING_TIP = '这份 csv 不是 UTF-8 编码（多半是 Excel 存的 GBK），这里读出来的中文是乱码，写回会把它们永久写坏，所以只读。用 Excel 另存为「CSV UTF-8」后再打开就能改'

    function TableView(props) {
      const doc = props.doc
      const sessionId = props.sessionId
      /* 0.116：工作簿由 WorkbookView 直接传当前那张表的 rows；csv 仍从 doc.model.rows 取。 */
      const rows = Array.isArray(props.rows)
        ? props.rows
        : (doc !== null && doc !== undefined && doc.model !== undefined && doc.model !== null && Array.isArray(doc.model.rows)
          ? doc.model.rows
          : [])
      /* 0.116：工作簿里的一张表由 WorkbookView 传 sheet / formulas 进来；csv 两者都没有（sheet=''）。 */
      const sheet = typeof props.sheet === 'string' ? props.sheet : ''
      const formulas = props.formulas !== null && props.formulas !== undefined && typeof props.formulas === 'object' ? props.formulas : {}
      const [limit, setLimit] = React.useState(TABLE_PAGE_ROWS)
      const [selected, setSelected] = React.useState('')
      /* 0.117：双击单元格就地改值，提交后写回磁盘（csv 直接重写；xlsx 换 sheet xml 重新打包）。 */
      const [editor, setEditor] = React.useState(null)
      /* 0.117.1：状态这类列单击就弹出候选值，点一个直接换掉并写回（不用打字）。 */
      const [picker, setPicker] = React.useState(null)
      const [notice, setNotice] = React.useState('')
      const [saving, setSaving] = React.useState('')
      /* 0.133.1：候选值浮层点外面 / 按 Esc 就关（以前只有选中一个值才关，想关只能点一项，会把值改掉）。
         点另一个状态格不算「外面」：那格自己的 onClick 会换成新浮层。浮层里输入框的 Esc 留给输入框（退回列表）。 */
      const pickerOpen = picker !== null
      React.useEffect(() => {
        if (!pickerOpen) return undefined
        const onDown = (event) => {
          const target = event.target
          if (target instanceof Element
            && (target.closest('.dsha-cell-pick') !== null || target.closest('td[data-pickable="1"]') !== null)) return
          setPicker(null)
        }
        const onKey = (event) => {
          if (event.key !== 'Escape') return
          const target = event.target
          if (target instanceof Element && target.closest('.dsha-cell-pick input') !== null) return
          setPicker(null)
        }
        document.addEventListener('pointerdown', onDown, true)
        document.addEventListener('keydown', onKey, true)
        return () => {
          document.removeEventListener('pointerdown', onDown, true)
          document.removeEventListener('keydown', onKey, true)
        }
      }, [pickerOpen])
      const fileNameOfDoc = () => (doc !== null && doc !== undefined && typeof doc.fileName === 'string' ? doc.fileName : '')
      /* 列名像「状态」时给下拉，省得手打；否则自由输入。 */
      /** 状态值 → 色调（关键词优先；没见过的值按顺序取色，保证同值同色）。 */
      const toneOfStatus = (value) => {
        const text = String(value === undefined || value === null ? '' : value).trim()
        if (text === '') return ''
        if (/已完成|已入库|已下载|已替换|通过|完成|done|ok/iu.test(text)) return 'green'
        if (/进行中|在做|处理中|候选已找到|审核中|doing/iu.test(text)) return 'blue'
        if (/未开始|待办|待找|待核|待定|todo|pending/iu.test(text)) return 'gray'
        if (/需付费|付费|fail|失败|已取消|取消|error/iu.test(text)) return 'red'
        if (/自建|自做/iu.test(text)) return 'purple'
        if (/待核价格|待报价/iu.test(text)) return 'orange'
        const palette = ['blue', 'purple', 'green', 'orange', 'gray', 'red']
        let hash = 0
        for (const ch of text) hash = (hash + ch.codePointAt(0)) % 9973
        return palette[hash % palette.length]
      }
      const statusOptionsOf = (c) => {
        const head = Array.isArray(rows[0]) && rows[0][c] !== undefined ? String(rows[0][c]) : ''
        if (/状态|完成|进度|status/iu.test(head) !== true) return null
        const seen = new Set()
        /* 0.133.1：从第 2 行收（第 1 行是列名）；值和列名一样的也不收——以前列名「状态」混进选项、还排第一，
           想关浮层随手一点就把格子改成了「状态」（2026-11-29 实测写坏 D3）。 */
        rows.forEach((line, index) => {
          if (index === 0) return
          const one = Array.isArray(line) && line[c] !== undefined && line[c] !== null ? String(line[c]).trim() : ''
          if (one !== '' && one !== head.trim()) seen.add(one)
        })
        const options = [...seen]
        for (const extra of ['未开始', '进行中', '已完成', '已取消']) {
          if (options.includes(extra) !== true) options.push(extra)
        }
        return options.slice(0, 12)
      }
      /* 状态选项：预设（对齐 Notion Presets）+ 自己加的值 + 每个值的颜色 + 本地隐藏。 */
      const STATUS_PRESETS = [
        { name: '状态 Status', values: ['未开始', '进行中', '已完成', '已取消', '阻塞'] },
        { name: '优先级 Priority', values: ['高', '中', '低'] },
        { name: '是否 Yes / No', values: ['是', '否'] },
        { name: '审批 Approval', values: ['待审批', '已通过', '已驳回'] },
        { name: '健康度 Health', values: ['正常', '有风险', '阻塞'] },
        { name: '尺寸 Size', values: ['S', 'M', 'L', 'XL'] },
      ]
      const STATUS_TONES = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'magenta']
      const TONE_LABEL = { red: '红', orange: '橙', yellow: '黄', green: '绿', teal: '青', blue: '蓝', purple: '紫', magenta: '品红', gray: '灰' }
      /** 这一列的状态选项存哪儿：文件 + 工作表 + 列号（只存本地，不写进文件）。 */
      const optsKeyOf = (c) => 'dsha-status-opts/v1:'
        + String(doc !== null && doc !== undefined && doc.fileName ? doc.fileName : '') + '#' + sheet + '#' + String(c)
      const readOpts = (c) => {
        const empty = { custom: [], colors: {}, hidden: [] }
        try {
          const raw = window.localStorage.getItem(optsKeyOf(c))
          if (raw === null) return empty
          const one = JSON.parse(raw)
          if (one === null || typeof one !== 'object') return empty
          return {
            custom: Array.isArray(one.custom) ? one.custom.filter(v => typeof v === 'string' && v !== '') : [],
            colors: one.colors !== null && typeof one.colors === 'object' ? one.colors : {},
            hidden: Array.isArray(one.hidden) ? one.hidden.filter(v => typeof v === 'string') : [],
          }
        } catch (error) {
          return empty
        }
      }
      const writeOpts = (c, one) => {
        try {
          const next = { custom: one.custom.slice(0, 24), colors: one.colors, hidden: one.hidden.slice(0, 48) }
          window.localStorage.setItem(optsKeyOf(c), JSON.stringify(next))
        } catch (error) { /* 存不下不影响写回 */ }
      }
      /** 单元格用色：本地指定优先，其次按关键词。 */
      const toneForCell = (c, value) => {
        const one = readOpts(c)
        const text = String(value === undefined || value === null ? '' : value).trim()
        if (text !== '' && typeof one.colors[text] === 'string' && one.colors[text] !== '') return one.colors[text]
        return toneOfStatus(text)
      }
      /** 这一列能选的值：文件里已有的 + 自己加的 − 本地隐藏的。 */
      const optionsOfColumn = (c) => {
        const base = statusOptionsOf(c)
        if (base === null) return []
        const one = readOpts(c)
        const all = []
        /* 本地自己加的值里也可能存进过列名（选中即记入 custom）：一并滤掉。 */
        const head = Array.isArray(rows[0]) && rows[0][c] !== undefined ? String(rows[0][c]).trim() : ''
        for (const value of [...base, ...one.custom]) {
          if (value === '' || value === head || one.hidden.includes(value)) continue
          if (all.includes(value) !== true) all.push(value)
        }
        return all.slice(0, 18)
      }
      /* 0.133.3 · 1a：最近一次写回（只记这一次）：{ r, c, before, after, mtime }。提示条上给「撤销」。 */
      /* 0.133.7：这条记录放在会话级的 runtime.lastWrites 里（按 会话 + 文件键 + 工作表），
         不再只活在组件 state 里——以前切一下文档 / 工作表，TableView 一卸载，撤销就没了（2026-11-29 实测）。
         组件 state 只用来触发重渲染；真值以 runtime 为准。 */
      const writeKey = String(sessionId || '') + '|' + String(doc !== null && doc !== undefined && typeof doc.key === 'string' ? doc.key : '') + '|' + String(sheet || '')
      const [, setWriteTick] = React.useState(0)
      const lastWrite = runtime.lastWrites[writeKey] === undefined ? null : runtime.lastWrites[writeKey]
      const setLastWrite = (value) => {
        if (value === null) delete runtime.lastWrites[writeKey]
        else runtime.lastWrites[writeKey] = value
        setWriteTick(n => n + 1)
      }
      /* 写回成功后宿主回的新 mtime：文件重读回来之前就再改一格，用它当乐观锁的基准，别被自己上一次写判成 stale。 */
      const knownMtimeRef = React.useRef(0)
      const cellNow = (r, c) => (Array.isArray(rows[r]) && rows[r][c] !== undefined && rows[r][c] !== null ? String(rows[r][c]) : '')
      const commitCell = (r, c, value, undoOf) => {
        const fileName = fileNameOfDoc()
        if (fileName === '' || typeof sessionId !== 'string' || sessionId === '') return
        const undo = undoOf !== undefined && undoOf !== null
        const before = cellNow(r, c)
        const text = String(value === undefined || value === null ? '' : value)
        /* 值没变就不写盘（双击后直接点走、选回原值）：以前也会整份重写一遍。 */
        if (!undo && text === before) {
          setEditor(null)
          return
        }
        const docMtime = doc !== null && doc !== undefined && typeof doc.fileMtime === 'number' ? doc.fileMtime : 0
        /* 乐观锁：撤销用那次写回宿主回的 mtime（严格：之后谁动过文件都拒绝）；平常用已知最新的。
           0.133.3 前这里读的 mtime 字段 doc 上根本没有（叫 fileMtime），等于从没带过锁。 */
        const expect = undo ? undoOf.mtime : Math.max(docMtime, knownMtimeRef.current)
        setSaving(String(r) + ':' + String(c))
        setNotice('')
        void (async () => {
          try {
            const response = await fetch('/annotate-file/set', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                sid: sessionId, path: fileName, sheet,
                row: r, col: c, value: text,
                mtime: typeof expect === 'number' && expect > 0 ? expect : undefined,
              }),
            })
            const data = await response.json()
            if (data !== null && data.ok === true) {
              if (typeof data.mtime === 'number') knownMtimeRef.current = data.mtime
              if (undo) {
                setLastWrite(null)
                setNotice('已撤销 ' + cellLabel(r, c) + '：回到「' + text + '」')
              } else {
                setLastWrite({ r, c, before, after: text, mtime: typeof data.mtime === 'number' ? data.mtime : 0 })
                setNotice('已写回 ' + cellLabel(r, c) + '：' + text)
              }
              setEditor(null)
              if (typeof props.onChanged === 'function') props.onChanged()
            } else {
              const why = data === null ? '' : String(data.reason === undefined ? '' : data.reason)
              if (undo) {
                setLastWrite(null)
                setNotice(why === 'stale' ? '文件已变，撤销取消（' + cellLabel(r, c) + ' 没动）' : '没撤销：' + (why === '' ? '未知原因' : why))
              } else {
                setNotice(why === 'stale' ? '文件在别处被改过，先重新打开再改' : (why === 'bad-encoding' ? BAD_ENCODING_TIP : ('没写回：' + (why === '' ? '未知原因' : why))))
              }
            }
          } catch (error) {
            setNotice(undo ? '没撤销：连不上宿主' : '没写回：连不上宿主')
          } finally {
            setSaving('')
          }
        })()
      }
      /** 撤销最近那一次写回：只回那一格、写回之前的值；文件之后被改过（mtime 不对）就拒绝。 */
      const undoLastWrite = () => {
        if (lastWrite === null || saving !== '') return
        commitCell(lastWrite.r, lastWrite.c, lastWrite.before, lastWrite)
      }
      const byCell = new Map()
      for (const entry of (Array.isArray(props.marks) ? props.marks : [])) {
        const loc = entry.locator
        if (loc === null || loc === undefined || loc.kind !== 'cell') continue
        if ((typeof loc.sheet === 'string' ? loc.sheet : '') !== sheet) continue
        const key = String(loc.row) + ':' + String(loc.col)
        const list = byCell.get(key)
        if (list === undefined) byCell.set(key, [entry])
        else list.push(entry)
      }
      if (rows.length === 0) return h('div', { className: 'dsha-file-tip' }, '这个表格是空的。')
      const width = rows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0)
      const shown = Math.min(rows.length, limit + 1)
      /* 0.127 · UI ②：合并单元格真的跨行跨列（只算已显示的行；被盖住的格子不画）。
         放在 cellOf 之前：渲染路径里新加的 const 一律先定义后使用（0.120.0 白屏教训）。 */
      const plan = mergePlan(props.merges, shown, width)
      const openCell = (event, r, c) => {
        const target = event.target
        if (target instanceof Element && target.closest('[data-mark]') !== null) return
        if (typeof sessionId !== 'string' || sessionId === '') return
        /* 引文只放单元格的值：发出去那行已经是「文件名 · A2 「值」」，
           再把 A2 写进引文会变成「A2 「A2: 值」」（2026-11-28 实测）。 */
        const quote = cellValue(rows, r, c) === '' ? cellQuote(rows, r, c) : cellValue(rows, r, c)
        const rect = event.currentTarget.getBoundingClientRect()
        setSelected(String(r) + ':' + String(c))
        runtime.target = {
          kind: 'doc',
          path: typeof doc.fileName === 'string' && doc.fileName !== '' ? doc.fileName : DOC_PATH,
          blockIndex: 0,
          startChar: 0,
          endChar: quote.length,
          quote,
          locator: { kind: 'cell', sheet, row: r, col: c },
          /* 0.128.1：单元格批注挂在这份表格文件上（doc 是面板传进来的、屏幕上这份）。 */
          docKey: doc !== null && doc !== undefined && typeof doc.key === 'string' ? doc.key : '',
        }
        runtime.targetAt = Date.now()
        const spot = {
          sessionId,
          x: Math.max(8, Math.min(rect.left, window.innerWidth - 380)),
          y: Math.max(54, Math.min(rect.bottom + 6, window.innerHeight - 260)),
        }
        /* 先收起旧气泡再开新的：气泡在挂载那一刻抓 runtime.target，不重挂就还是上一格。 */
        commit({ surface: null, docToolbar: null, docPending: null })
        window.setTimeout(() => commit({ surface: spot }), 0)
      }
      const cellOf = (tag, r, c) => {
        const line = rows[r]
        const value = Array.isArray(line) && line[c] !== undefined ? String(line[c]) : ''
        const key = String(r) + ':' + String(c)
        const here = byCell.get(key)
        const newest = here === undefined ? null : here.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0]
        const formula = typeof formulas[cellLabel(r, c)] === 'string' ? formulas[cellLabel(r, c)] : ''
        const editing = editor !== null && editor.r === r && editor.c === c && formula === ''
        if (editing) {
          /* 0.129：表头那一行改的是列名，给普通输入框，不给状态下拉。 */
          const options = r > 0 ? statusOptionsOf(c) : null
          const stop = event => { event.stopPropagation() }
          return h(tag, {
            key: String(c),
            'data-cell': key,
            'data-editing': '1',
            onClick: stop,
            onContextMenu: stop,
          }, options === null
            ? h('input', {
              className: 'dsha-tv-edit',
              autoFocus: true,
              defaultValue: editor.value,
              onKeyDown: (event) => {
                if (event.key === 'Enter') { event.preventDefault(); commitCell(r, c, event.currentTarget.value) }
                if (event.key === 'Escape') { event.preventDefault(); setEditor(null) }
              },
              onBlur: event => commitCell(r, c, event.currentTarget.value),
            })
            : h('select', {
              className: 'dsha-tv-edit',
              autoFocus: true,
              defaultValue: editor.value,
              onChange: event => commitCell(r, c, event.currentTarget.value),
              onBlur: () => setEditor(null),
            }, options.map(one => h('option', { key: one, value: one }, one))))
        }
        /* 0.129 · UI ④：表头那一行（r=0）不是值，是列名：不画胶囊、不给 ▾、不弹候选值
           （以前表头的「状态」也画成一颗灰胶囊，点它还会弹候选值，选一个就把列名改掉了）。 */
        const statusCell = r > 0 && statusOptionsOf(c) !== null
        const tone = statusCell ? toneForCell(c, value) : ''
        /* 0.127 · UI ②：公式格没有缓存值（文件没在 Excel 里算过）时，用灰色等宽字显示公式本身，不再只剩一个 ƒ 像空格子。 */
        const cellBody = tone === ''
          ? (value === '' && formula !== '' ? h('span', { className: 'dsha-tv-ftext' }, formula) : value)
          : h('span', { className: 'dsha-chip', 'data-tone': tone }, value === '' ? '—' : value)
        const span = plan.spans.get(key)
        return h(tag, {
          key: String(c),
          'data-cell': key,
          colSpan: span === undefined || span.colSpan <= 1 ? undefined : span.colSpan,
          rowSpan: span === undefined || span.rowSpan <= 1 ? undefined : span.rowSpan,
          className: span === undefined ? undefined : 'dsha-tv-merged',
          'data-pickable': statusCell ? '1' : undefined,
          'data-on': selected === key ? '1' : undefined,
          /* 0.133.1：状态格的颜色交给胶囊，批注状态只看右上角数字角标——以前整格铺一层「已回复」绿，
             压在「进行中」蓝胶囊后面，看上去像值变了。别的格子照旧铺淡底。 */
          'data-status': here === undefined || statusCell ? undefined : marksStatus(here),
          title: cellLabel(r, c) + (formula === '' ? '' : ' · ' + formula + '（显示的是缓存值）') + ' · 左键选中，右键写批注',
          /* 左键：状态列弹候选值（点一下换掉）；其它列只选中。右键开批注框，双击改值。 */
          onClick: (event) => {
            setSelected(String(r) + ':' + String(c))
            /* 0.133.2：同一个状态格再点一下就收起（和常见下拉一致）；点另一格照旧换成那格的浮层。 */
            if (picker !== null && picker.r === r && picker.c === c) {
              setPicker(null)
              return
            }
            /* 只有状态列弹候选值（optionsOfColumn 对非状态列回 []，不是 null，以前普通格也会弹一个空浮层）。 */
            const quick = optionsOfColumn(c)
            if (r === 0 || statusCell !== true || formula !== '') return
            if (doc !== null && doc !== undefined && doc.badEncoding === true) return
            const rect = event.currentTarget.getBoundingClientRect()
            setPicker({ r, c, value: value, options: quick, x: rect.left, y: rect.bottom + 4 })
          },
          onDoubleClick: () => {
            if (formula !== '') return
            /* 0.138 · A10a：不是 UTF-8 的 csv 不开编辑框，说清楚原因。 */
            if (doc !== null && doc !== undefined && doc.badEncoding === true) {
              setNotice(BAD_ENCODING_TIP)
              return
            }
            setEditor({ r, c, value: value })
          },
          onContextMenu: event => {
            event.preventDefault()
            openCell(event, r, c)
          },
        },
          formula === '' ? null : h('span', { className: 'dsha-tv-fx', title: formula }, 'ƒ'),
          cellBody,
          statusCell ? h('span', { className: 'dsha-chip-caret', 'aria-hidden': 'true' }, '▾') : null,
          newest === null
            ? null
            : h('span', {
              className: 'dsha-tv-badge',
              'data-mark': newest.id,
              'data-status': marksStatus(here),
              title: String(here.length) + ' 条批注 · 点开看',
            }, String(here.length)))
      }
      const columns = []
      for (let c = 0; c < width; c += 1) columns.push(c)
      const cellsOf = (tag, r) => columns
        .filter(c => plan.covered.has(String(r) + ':' + String(c)) !== true)
        .map(c => cellOf(tag, r, c))
      const body = []
      for (let r = 1; r < shown; r += 1) {
        body.push(h('tr', { key: String(r) },
          h('td', { className: 'dsha-tv-rn' }, String(r + 1)),
          cellsOf('td', r)))
      }
      const truncated = typeof props.truncated === 'boolean'
        ? props.truncated
        : (doc.caps !== null && doc.caps !== undefined && doc.caps.truncated === true)
      /* 候选值浮层：点一个就换值并写回；点别处/按 Esc 关掉。 */
      const pickerNode = picker === null ? null : h('div', {
        className: 'dsha-cell-pick',
        style: { left: String(Math.max(8, picker.x)) + 'px', top: String(picker.y) + 'px' },
        onClick: event => event.stopPropagation(),
      },
      picker.mode === 'color'
        ? [
          h('div', { key: 'ct', className: 'dsha-pick-head' }, String(picker.option || '') + ' 的颜色'),
          h('div', { key: 'grid', className: 'dsha-pick-grid' },
            ['', ...STATUS_TONES].map(tone => h('button', {
              key: tone === '' ? 'auto' : tone,
              type: 'button',
              className: 'dsha-pick-swatch',
              title: tone === '' ? '自动（按含义）' : TONE_LABEL[tone],
              'data-tone': tone,
              'data-on': (readOpts(picker.c).colors[picker.option] || '') === tone ? '1' : '0',
              onClick: () => {
                const one = readOpts(picker.c)
                const colors = { ...one.colors }
                if (tone === '') delete colors[picker.option]
                else colors[picker.option] = tone
                writeOpts(picker.c, { ...one, colors })
                setPicker({ ...picker, mode: 'list' })
              },
            }, tone === '' ? '自动' : ''))),
          h('div', { key: 'csep', className: 'dsha-pick-sep' }),
          h('button', {
            key: 'del',
            type: 'button',
            className: 'dsha-pick-more dsha-pick-danger',
            onClick: () => {
              const one = readOpts(picker.c)
              const hidden = one.hidden.includes(picker.option) ? one.hidden : [...one.hidden, picker.option]
              writeOpts(picker.c, { ...one, hidden })
              setPicker({ ...picker, mode: 'list' })
            },
          }, '🗑 从候选里删除'),
          h('button', {
            key: 'cback',
            type: 'button',
            className: 'dsha-pick-more',
            onClick: () => setPicker({ ...picker, mode: 'list' }),
          }, '‹ 返回'),
        ]
        : picker.mode === 'presets'
          ? [
            h('div', { key: 'pt', className: 'dsha-pick-head' }, '预设'),
            ...STATUS_PRESETS.map(preset => h('button', {
              key: preset.name,
              type: 'button',
              className: 'dsha-pick-item',
              onClick: () => {
                const one = readOpts(picker.c)
                const custom = [...one.custom]
                for (const value of preset.values) if (custom.includes(value) !== true) custom.push(value)
                writeOpts(picker.c, { ...one, custom })
                setPicker({ ...picker, mode: 'list', options: optionsOfColumn(picker.c) })
              },
            },
            h('span', { className: 'dsha-pick-preset' }, preset.name),
            h('span', { className: 'dsha-pick-dots' },
              preset.values.slice(0, 4).map(value => h('span', { key: value, className: 'dsha-dot', 'data-tone': toneOfStatus(value) }))))),
            h('button', {
              key: 'back',
              type: 'button',
              className: 'dsha-pick-more',
              onClick: () => setPicker({ ...picker, mode: 'list' }),
            }, '‹ 返回'),
          ]
          : [
            ...picker.options.map(one => h('div', {
              key: one,
              className: 'dsha-pick-row' + (one === picker.value ? ' dsha-pick-item-on' : ''),
            },
            h('button', {
              type: 'button',
              className: 'dsha-pick-item dsha-pick-grow',
              onClick: () => {
                const opts = readOpts(picker.c)
                if (opts.custom.includes(one) !== true) writeOpts(picker.c, { ...opts, custom: [...opts.custom, one] })
                commitCell(picker.r, picker.c, one)
                setPicker(null)
              },
            },
            h('span', { className: 'dsha-chip', 'data-tone': toneForCell(picker.c, one) }, one === '' ? '（空）' : one),
            one === picker.value ? h('span', { className: 'dsha-pick-tick' }, '✓') : null),
            h('button', {
              type: 'button',
              className: 'dsha-pick-more-btn',
              title: '改颜色 / 删除',
              onClick: () => setPicker({ ...picker, mode: 'color', option: one }),
            }, '…'))),
            picker.mode === 'add'
              ? h('input', {
                key: 'add',
                className: 'dsha-tv-edit',
                autoFocus: true,
                placeholder: '新选项，回车添加',
                onKeyDown: (event) => {
                  if (event.key === 'Escape') { event.preventDefault(); setPicker({ ...picker, mode: 'list' }) }
                  if (event.key !== 'Enter') return
                  event.preventDefault()
                  const one = String(event.currentTarget.value || '').trim()
                  if (one === '') return
                  const opts = readOpts(picker.c)
                  if (opts.custom.includes(one) !== true) writeOpts(picker.c, { ...opts, custom: [...opts.custom, one] })
                  commitCell(picker.r, picker.c, one)
                  setPicker(null)
                },
              })
              : null,
            h('div', { key: 'sep', className: 'dsha-pick-sep' }),
            h('button', {
              key: 'add-btn',
              type: 'button',
              className: 'dsha-pick-more',
              onClick: () => setPicker({ ...picker, mode: 'add' }),
            }, '＋ 新选项'),
            h('button', {
              key: 'preset-btn',
              type: 'button',
              className: 'dsha-pick-more',
              onClick: () => setPicker({ ...picker, mode: 'presets' }),
            }, '预设 ›'),
          ])

      return h('div', { className: 'dsha-tv-wrap' },
        h('table', { className: 'dsha-tv' },
          h('thead', null,
            h('tr', null,
              h('th', { className: 'dsha-tv-rn' }, '1'),
              cellsOf('th', 0))),
          h('tbody', null, body)),
        h('div', { className: 'dsha-tv-foot' },
          String(rows.length) + ' 行 × ' + String(width) + ' 列'
          + (truncated ? '（超过 5000 行或 64 列，已截断）' : ''),
          shown < rows.length
            ? h('button', {
              type: 'button',
              className: 'dsha-mini',
              onClick: () => setLimit(value => value + TABLE_PAGE_ROWS),
            }, '再显示 ' + String(Math.min(TABLE_PAGE_ROWS, rows.length - shown)) + ' 行')
            : null),
        pickerNode,
        (saving === '' ? null : h('div', { className: 'dsha-tv-foot' }, '正在写回 ' + saving + '…')),
        (notice === '' ? null : h('div', { className: 'dsha-tv-foot' }, notice)),
        /* 0.133.7：撤销是独立的一行，不挂在 notice 上（notice 会被别的操作清空）；
           只要还有「上一次写回」就在，直到下一次写回或撤销掉。 */
        lastWrite !== null && saving === ''
          ? h('div', { className: 'dsha-tv-foot dsha-tv-undo-bar' },
            h('span', null, '上一次写回：' + cellLabel(lastWrite.r, lastWrite.c) + ' 「' + lastWrite.before + '」→「' + lastWrite.after + '」'),
            h('button', {
              type: 'button',
              className: 'dsha-mini dsha-tv-undo',
              title: '把 ' + cellLabel(lastWrite.r, lastWrite.c) + ' 改回「' + lastWrite.before + '」（只撤这一次；文件之后被改过就不撤）',
              onClick: undoLastWrite,
            }, '撤销'))
          : null)
    }

    /**
     * 0.116 · 工作簿视图（xlsx）：顶部工作表标签（多于 1 张才显示），切换只换 rows；
     * 单元格渲染与 openCell 全部复用 TableView，locator.sheet 写表名。
     * 每张表的批注数显示在标签上。
     */
    function WorkbookView(props) {
      const doc = props.doc
      const sheets = doc !== null && doc !== undefined && doc.model !== null && doc.model !== undefined && Array.isArray(doc.model.sheets)
        ? doc.model.sheets
        : []
      const [active, setActive] = React.useState(0)
      if (sheets.length === 0) return h('div', { className: 'dsha-file-tip' }, '这个工作簿里没有可读的工作表。')
      const index = Math.max(0, Math.min(active, sheets.length - 1))
      const current = sheets[index]
      const marks = Array.isArray(props.marks) ? props.marks : []
      const countOf = name => marks.filter(entry => entry.locator !== null && entry.locator !== undefined
        && entry.locator.kind === 'cell' && entry.locator.sheet === name).length
      return h('div', { className: 'dsha-wb' },
        sheets.length > 1
          ? h('div', { className: 'dsha-wb-tabs', role: 'tablist' },
            sheets.map((sheet, order) => {
              const count = countOf(sheet.name)
              return h('button', {
                key: String(order) + ':' + sheet.name,
                type: 'button',
                role: 'tab',
                className: 'dsha-wb-tab',
                'aria-selected': order === index ? 'true' : 'false',
                title: sheet.name + ' · ' + String(sheet.rows.length) + ' 行' + (count > 0 ? ' · ' + String(count) + ' 条批注' : ''),
                onClick: () => setActive(order),
              }, sheet.name, count > 0 ? h('span', { className: 'dsha-wb-count' }, String(count)) : null)
            }))
          : null,
        h(TableView, {
          /* key 带表名：切表时 TableView 的分页与选中状态重置，不把上一张表的选中格带过来。 */
          key: 'sheet:' + String(index) + ':' + current.name,
          doc,
          sessionId: props.sessionId,
          marks,
          sheet: current.name,
          formulas: current.formulas,
          merges: current.merges,
          truncated: current.truncated === true,
          rows: current.rows,
          onChanged: props.onChanged,
        }))
    }

    /** 非 md 文件的派发：表格 → TableView；工作簿 → WorkbookView；有正文 → 纯文本；其余 → 一句提示（不报错、不白屏）。 */
    function renderFileDoc(doc, sessionId, marks, onChanged) {
      if (doc.parseFailed === true) {
        return h('div', { className: 'dsha-file-tip' }, '「' + String(doc.fileName || doc.title || '') + '」这个表格解析不了（文件可能损坏，或是老的 .xls 格式）。')
      }
      if (doc.unsupported === true) {
        const label = { xlsx: 'Excel 表格', docx: 'Word 文档', pptx: '演示文稿', image: '图片' }[doc.fileKind] || '这种文件'
        return h('div', { className: 'dsha-file-tip' },
          '「' + String(doc.fileName || doc.title || '') + '」是' + label + '，暂不支持预览。')
      }
      if (doc.needsLoad === true && doc.model === undefined && doc.fileText === undefined) {
        return h('div', { className: 'dsha-file-tip' }, '正在读取「' + String(doc.fileName || '') + '」…')
      }
      if (doc.model !== null && doc.model !== undefined && doc.model.type === 'table') {
        return h(TableView, { doc, sessionId, marks, onChanged })
      }
      if (doc.model !== null && doc.model !== undefined && doc.model.type === 'workbook') {
        return h(WorkbookView, { key: 'wb:' + String(doc.key), doc, sessionId, marks, onChanged })
      }
      return h(PlainFileView, { text: doc.fileText, kind: doc.fileKind, marks })
    }

    /** 0.126 · UI ①：文档栏比这个窄，就把次要操作收进「⋯」（617px 的停靠页签刚好平铺得下）。 */
    const TOOLBAR_NARROW_PX = 560
    function toolbarIsNarrow(width) {
      const w = Number(width)
      return Number.isFinite(w) && w > 0 && w < TOOLBAR_NARROW_PX
    }

    /* ============ 0.139：可点清单（任务项的方框点一下，原文那一行的 [ ] / [x] 互换） ============ */

    /** 一行是不是任务项：`- [ ] …` / `* [x] …`（前面可以有缩进，x 大小写都认）。传进来的行不带行尾的 \r。 */
    const TASK_LINE = /^(\s*[-*]\s+\[)([ xX])(\]\s*)(.*)$/u

    /**
     * 纯函数：两次解析出来的块，是不是「只有第 index 块的完成态换了，别的一模一样」。
     * 这是勾选写回的硬规矩（和表格写回同一个思路）：改完重新解析一遍，对不上就一个字不写。
     */
    function taskOnlyChange(before, after, index) {
      if (Array.isArray(before) !== true || Array.isArray(after) !== true || before.length !== after.length) return false
      for (let i = 0; i < before.length; i += 1) {
        const a = before[i]
        const b = after[i]
        if (a === null || a === undefined || b === null || b === undefined) return false
        if (i !== index) {
          if (JSON.stringify(a) !== JSON.stringify(b)) return false
          continue
        }
        if (a.kind !== 'li' || b.kind !== 'li') return false
        if ((a.task !== 'open' && a.task !== 'done') || (b.task !== 'open' && b.task !== 'done') || a.task === b.task) return false
        if (JSON.stringify({ ...a, task: '' }) !== JSON.stringify({ ...b, task: '' })) return false
      }
      return true
    }

    /**
     * 纯函数：算出「把第 index 块这个任务项勾上 / 取消」之后的全文。
     * - 只换那一行方括号里的**一个字符**（空格 ↔ x）；别的行、行尾（\r\n 也好 \n 也好）、缩进、文末有没有换行，都原样；
     * - 不靠「数第几行」去找：把原文里状态对得上的任务行逐个试——换掉、重新解析、要求「只有第 index 块变了」，
     *   恰好一行满足才算数。代码块里长得像任务项的行、两条字面一样的任务项，都不会被错改；
     * - 读的时候 `[X]` 大写也认；写的时候一律写小写 `[x]`。
     * @returns {{ ok: true, source: string, blocks: object[], line: number, to: 'open'|'done' } | { ok: false, reason: string }}
     */
    function planTaskToggle(source, blocks, index, parse) {
      const parseDoc = typeof parse === 'function' ? parse : parseMarkdownDoc
      const text = typeof source === 'string' ? source : ''
      const list = Array.isArray(blocks) ? blocks : []
      const block = list[index]
      if (block === undefined || block === null || block.kind !== 'li' || (block.task !== 'open' && block.task !== 'done')) {
        return { ok: false, reason: '这一行已经不是任务项了（文档可能刚被改过），没有勾' }
      }
      /* 面板上的块必须就是这份原文解析出来的：续写拼接、编辑到一半这些情况对不上，就不碰。 */
      const base = parseDoc(text)
      if (JSON.stringify(base) !== JSON.stringify(list)) return { ok: false, reason: '面板上的内容和文件原文对不上（文档刚被改过，或还有没存好的编辑），这次没有勾；稍等面板刷新后再点' }
      const to = block.task === 'open' ? 'done' : 'open'
      const hits = []
      let start = 0
      let lineNo = 0
      while (start <= text.length) {
        const nl = text.indexOf('\n', start)
        const end = nl < 0 ? text.length : nl
        lineNo += 1
        const raw = text.slice(start, end)
        const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw
        const m = TASK_LINE.exec(line)
        if (m !== null && (m[2] === ' ') === (block.task === 'open')) {
          const at = start + m[1].length
          const next = text.slice(0, at) + (to === 'done' ? 'x' : ' ') + text.slice(at + 1)
          const parsed = parseDoc(next)
          if (taskOnlyChange(list, parsed, index)) hits.push({ source: next, blocks: parsed, line: lineNo })
          if (hits.length > 1) break
        }
        if (nl < 0) break
        start = nl + 1
      }
      if (hits.length !== 1) return { ok: false, reason: '在文件原文里找不到这一条任务项（文档可能刚被改过），没有勾' }
      return { ok: true, source: hits[0].source, blocks: hits[0].blocks, line: hits[0].line, to }
    }

    /** 把一份文档的全文发给宿主写盘，等结果回来（不重试、不提示；怎么处理由调用方定）。请求体和 writeDocFile 是同一套字段。 */
    async function postDocText(doc, text, expect) {
      let status = 0
      let data = null
      try {
        const key = typeof doc.key === 'string' ? doc.key : ''
        const slash = key.indexOf('file:') === 0 ? key.indexOf('/', 5) : -1
        const response = await fetch('/annotate-doc', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sid: doc.sid, title: typeof doc.title === 'string' ? doc.title : '', text,
            fileName: typeof doc.fileName === 'string' ? doc.fileName : '',
            tail: slash > 5 ? key.slice(5, slash) : '',
            ...(expect > 0 ? { mtime: expect } : {}),
          }),
        })
        status = response.status
        data = await response.json()
      } catch (error) {
        data = null
      }
      return { status, data }
    }

    /** 勾选的每种结果 → 给用户的一句话（纯函数；ok 不用说话，面板上看得见）。 */
    function taskToggleHint(kind, reason) {
      if (kind === 'history') return '正在看的不是当前这份（只读）：先点「回到最新」再勾'
      if (kind === 'not-current') return '这份不是本会话当前的文档，没有勾'
      if (kind === 'read-only') return '这类文件只读，不能勾'
      if (kind === 'appended') return '这份文档是续写拼起来的，原文对不上，不能直接勾'
      if (kind === 'editing') return '正在编辑：先点「完成」再勾'
      if (kind === 'busy') return '上一次勾选还在保存，稍等再点'
      if (kind === 'stale') return '没勾上：这份文件刚在别处被改过（比如 AI 用工具改了）。文件没有动；面板几秒内会换成最新内容，到时再点一次'
      if (kind === 'fail') return '没勾上：写盘失败（' + String(reason === undefined || reason === '' ? '未知原因' : reason) + '）。文件和面板都没有改'
      if (kind === 'plan') return String(reason)
      return ''
    }

    const TASK_DEPS = { parse: parseMarkdownDoc, post: postDocText, putDoc, commit, libEntryOf, libOf, libCommit, docForSession, pickOf }

    /**
     * 点了任务项的方框：先把新全文算出来、核过、**写盘成功以后**才改面板。任何一步不成都只提示、面板和文件都不动。
     * ctx = { sessionId, doc（面板上正画着的那份）, index（块序号）, viewing（是不是在看历史版）, editing }
     * 返回这次的结果种类（'ok' / 'history' / 'not-current' / 'read-only' / 'appended' / 'editing' / 'busy' / 'plan' / 'stale' / 'fail'），断言用。
     */
    async function taskToggleRun(ctx, deps) {
      const { sessionId, doc, index } = ctx
      const { parse, post, putDoc, commit, libEntryOf, libOf, libCommit, docForSession, pickOf } = deps === undefined || deps === null ? TASK_DEPS : deps
      const refuse = (kind, reason) => {
        try { logLine('勾选 没勾 [' + sessionTail(sessionId) + '] ' + kind + (reason === undefined ? '' : ' ' + String(reason))) } catch (error) { /* 忽略 */ }
        /* 0.139.3：提示要出现在**文档面板里**（docNotice，正文上方那一条）。以前只写 reanchorHint——它只画在批注面板里，
           批注面板没开时什么都看不到：真机上用户在只读视图里连点几下，每一下都被拒了，画面上却没有任何反应。 */
        const text = taskToggleHint(kind, reason)
        runtime.taskNotice = text
        commit({ reanchorHint: text, docNotice: text })
        return kind
      }
      /* 每次点击都留一行：真机上「点了没反应」时，靠它分清是没点中按钮，还是点中了但没勾成。 */
      try { logLine('勾选 点击 [' + sessionTail(sessionId) + '] 块=' + String(index)) } catch (error) { /* 忽略 */ }
      if (ctx.viewing === true || pickOf(sessionId) !== '') return refuse('history')
      if (ctx.editing === true) return refuse('editing')
      const current = docForSession(sessionId)
      /* 「画着的这份」就是本会话当前这份：同一个对象，或者键和原文都一样（全局那份和会话自己那份有时是两个对象、内容相同）。 */
      const sameNow = (one) => one !== null && one !== undefined && (one === doc || (one.key === doc.key && one.source === doc.source))
      if (doc === null || doc === undefined || typeof doc.sid !== 'string' || doc.sid !== sessionId || sameNow(current) !== true) return refuse('not-current')
      if (isFileDoc(doc)) return refuse('read-only')
      if (Array.isArray(doc.appends) === true && doc.appends.length > 0) return refuse('appended')
      if (runtime.taskBusy === undefined) runtime.taskBusy = {}
      if (runtime.taskBusy[sessionId] === true) return refuse('busy')
      const plan = planTaskToggle(doc.source, doc.blocks, index, parse)
      if (plan.ok !== true) return refuse('plan', plan.reason)
      const stampKey = sessionId + '|' + String(doc.key === undefined ? '' : doc.key)
      const expect = docExpectMtime(doc, runtime.docWrote === undefined ? 0 : runtime.docWrote[stampKey])
      runtime.taskBusy[sessionId] = true
      let sent = { status: 0, data: null }
      try {
        sent = await post(doc, plan.source, expect)
      } finally {
        runtime.taskBusy[sessionId] = false
      }
      const verdict = docWriteVerdict(sent.status, sent.data)
      if (verdict.kind !== 'ok') {
        return refuse(verdict.kind === 'stale' ? 'stale' : 'fail', verdict.reason)
      }
      /* 等写盘的这一会儿，面板上的文档被换掉了（文件刷新 / 换了一份）：文件已经按「我看到的那份 + 这一勾」写好了，
         面板就不由这里改了——它是文件键的话下一拍文件刷新会读到；不然提示一声。 */
      const mtime = sent.data !== null && typeof sent.data.mtime === 'number' && sent.data.mtime > 0 ? sent.data.mtime : 0
      try { logLine('勾选 写成 [' + sessionTail(sessionId) + '] 第 ' + String(plan.line) + ' 行 → ' + plan.to) } catch (error) { /* 忽略 */ }
      if (sameNow(docForSession(sessionId)) !== true) {
        /* 这里不记「我写成功的版本戳」：面板上那份没拿到这次的新原文，记了它下次写盘就会被当成「跟得上磁盘」，把这一勾盖回去。 */
        runtime.taskNotice = '已经勾上并存进文件；面板这会儿换了内容，稍后会显示最新的'
        commit({ reanchorHint: runtime.taskNotice, docNotice: runtime.taskNotice })
        return 'ok'
      }
      if (mtime > 0) {
        if (runtime.docWrote === undefined) runtime.docWrote = {}
        runtime.docWrote[stampKey] = mtime
      }
      const key = typeof doc.key === 'string' ? doc.key : ''
      const fileBacked = key.indexOf('file:') === 0
      /* 库里那条跟着换（0.138.1 的教训：只换面板不换库，「库对齐」会把旧的换回来）。 */
      const entry = key === '' ? undefined : libEntryOf(sessionId, key)
      if (entry !== undefined && entry !== null) {
        libCommit(sessionId, { ...libOf(sessionId), [key]: { ...entry, text: plan.source, ...(mtime > 0 ? { mtime } : {}) } })
      }
      /* 这次勾上了：上一次「没勾上」的那句提示还挂在面板上的话，撤掉。 */
      if (typeof runtime.taskNotice === 'string' && runtime.taskNotice !== '' && state.docNotice === runtime.taskNotice) commit({ docNotice: '' })
      runtime.taskNotice = ''
      runtime.docWhy = 'task-toggle'
      putDoc({
        ...doc,
        source: plan.source,
        blocks: plan.blocks,
        baseCount: plan.blocks.length,
        ...(mtime > 0 ? { fileMtime: mtime } : {}),
        /* 文件键的文档：磁盘和面板现在一致，不标成「本地改过」——标了它就不再跟着磁盘变（AI 接着改清单，面板要跟得上）。
           聊天键的文档（还没对上文件）：标成本地改过，不然下一拍又被聊天里那块原文盖回去。 */
        ...(fileBacked ? {} : { local: true, editedAt: Date.now() }),
      })
      return 'ok'
    }

    /* ============ 0.138 · B10：文档面板的三段核心逻辑（从 DocPanel 的 effect 里搬出来，函数体原样） ============
       ctx  = 这个面板实例自己的东西：{ sessionId, startedAt, bodyRef, setClasses, setProbe, setCandidate, alive, lastFoundText }
              （Esc 那个只要 { bodyRef, wide }）；
       deps = 会碰 DOM / 网络 / 全局状态的那些函数，不传就用 PANEL_DEPS（真的那套）。断言里传假的。 */
    const PANEL_DEPS = {
      scanDocBlocks, elementShown, putDoc, libCommit, commit, scheduleDocFile,
      sendDocDiag, purgeMissingDocs, syncDocsFromDisk, restoreDocFromFile, refreshDocFile,
      hasCellPick: () => document.querySelector('.dsha-cell-pick') !== null,
      isElement: value => typeof Element === 'function' && value instanceof Element,
    }

    /** 扫聊天里的文档围栏：入库、建基线、采纳 / 更新当前文档。 */
    function panelLoad(ctx, deps) {
      const { sessionId, startedAt, bodyRef, setClasses, setProbe, setCandidate } = ctx
      const { scanDocBlocks, elementShown, putDoc, libCommit, commit, scheduleDocFile } = deps === undefined || deps === null ? PANEL_DEPS : deps
      if (ctx.alive !== true) return
      /* 0.138 · A4d：先看自己看不看得见，再扫聊天（以前先扫再判，藏着的实例每拍白扫一遍聊天 DOM）。 */
      const scan = elementShown(bodyRef.current) ? scanDocBlocks() : null
      /* 0.136.5：**看不见的面板实例不许拿聊天区当自己的**。scanDocBlocks 扫的是屏幕上那一个聊天区（document 级的 [data-chat-flow]），
         而 DSH 的侧栏会为去过的会话各留一个文档页签实例（藏起来、框是 0×0，但轮询照跑）。
         藏着的那个（会话 B）扫到屏幕上会话 A 的聊天，就把 A 的 dsh-doc 记进 B 的文档库、按 sid=B 采纳，再落盘到 B 的目录——
         这就是「同一份文档在三个会话目录里各有一份、字节相同」（2026-11-29 sha 实证）。
         所以：正文框没尺寸（藏着）就整段跳过：不记基线、不入库、不采纳；等它真被切到前台、看得见了再扫。 */
      if (scan === null) return
      {
        const foundNow = typeof scan.found === 'string' ? scan.found : ''
        if (foundNow !== ctx.lastFoundText) {
          ctx.lastFoundText = foundNow
          if (foundNow !== '') scanState.streamingUntil = Date.now() + SCAN.STREAM_HOLD_MS
        }
      }
      /* 这三个值只在「空状态」那一屏才会被渲染。正文有了还每拍 setState，
         等于每拍整面板重渲染一次（生成期间正好每拍命中），纯浪费。 */
      const docNow = docForSession(sessionId)
      if (docNow === null || docNow === undefined
        || (Array.isArray(docNow.blocks) && docNow.blocks.length === 0)) {
        setClasses(previous => (previous.join('|') === scan.classes.join('|') ? previous : scan.classes))
        setProbe(previous => (previous === scan.probe ? previous : scan.probe))
        setCandidate(previous => (previous === scan.candidate ? previous : String(scan.candidate === undefined ? '' : scan.candidate)))
      }
      /* 0.113.2：第一次扫描时记下「本来就存在的聊天块」，它们算历史，不许被采纳成当前文档。 */
      /* 0.138 · A1：建基线要先知道磁盘上有哪些文档（见 chatBaselineKeys），所以等第一次磁盘清单回来再建；
         清单 3 秒还没回来（宿主不通）就按老规矩全算历史。基线没建好之前不采纳（下面有一道 return）。 */
      try {
        if (runtime.chatBaseline[sessionId] === undefined) {
          const diskReady = runtime.diskKnown[sessionId] === true
          if (diskReady || Date.now() - startedAt >= 3000) {
            runtime.chatBaseline[sessionId] = chatBaselineKeys(scan.list, scan.foundKey,
              diskReady && runtime.diskItems !== undefined ? runtime.diskItems[sessionId] : null)
          }
        }
      } catch (error) { /* 忽略 */ }
      /* 扫描到的每一份都进文档库（增量合并，只有真变了才写盘）。 */
      const scanned = Array.isArray(scan.list) ? scan.list : []
      if (scanned.length > 0) {
        /* schema 3：只写本会话自己的桶。键撞了也只会撞到本会话自己的条目，
           不可能再把别的会话的文档「改名」到这里（0.111 之前全局键 + 覆盖 sid 就是这样串的）。 */
        const nextLibrary = { ...libOf(sessionId) }
        let dirty = false
        /* 只在本会话确实是当前会话、且切进来已满 900ms 时入库：切会话那一两拍 DOM 可能还是旧会话的。 */
        /* 只按「挂载后 900ms」判断：切会话的瞬间聊天区 DOM 可能还是上一个会话的，先别入库。
           以前还要求 runtime.lastSid === sessionId，而 lastSid 只有右键批注才更新，
           于是从不右键的会话永远不入库（2026-11-27）。 */
        const settled = Date.now() - startedAt >= 900
        for (const entry of scanned) {
          if (settled !== true) continue
          const prev = nextLibrary[entry.key]
          if (prev !== undefined && prev.text === entry.text && prev.title === entry.title) {
            /* 内容没变：只补「可信」标记。 */
            if (prev.trusted !== true) { nextLibrary[entry.key] = { ...prev, trusted: true }; dirty = true }
            continue
          }
          nextLibrary[entry.key] = {
            title: entry.title,
            text: entry.text,
            at: Date.now(),
            sid: sessionId,
            trusted: true,
          }
          dirty = true
        }
        if (dirty) libCommit(sessionId, nextLibrary)
      }
      /* 已经在看的这份如果还没入库（旧数据、块被折叠掉了），用存下来的原文补一条。 */
      const active = docForSession(sessionId)
      if (active !== null && typeof active.source === 'string' && active.source !== '') {
        const activeKey = typeof active.key === 'string' && active.key !== '' ? active.key : 'saved'
        const currentLibrary = libOf(sessionId)
        /* 只给「确实属于本会话」的文档补条目；别的会话的不碰（tick 会先把它放下）。 */
        if (docBelongsTo(active, sessionId) && currentLibrary[activeKey] === undefined) {
          const raw = [active.source]
            .concat((Array.isArray(active.appends) ? active.appends : []).map(part => part.src))
            .join('\n\n')
          const heading = /^#{1,6}\s*(.+)$/mu.exec(raw)
          const firstLine = raw.split('\n').filter(line => line.trim() !== '')[0] || '未命名文档'
          libCommit(sessionId, {
            ...currentLibrary,
            [activeKey]: {
              title: (heading === null ? firstLine : heading[1]).replace(/[*`]/gu, '').trim().slice(0, 40),
              text: raw,
              at: Date.now(),
              sid: sessionId,
              /* 本会话聊天采纳 / 本地编辑 / 文件来的才算可信；其它来源先不显示在库列表里。 */
              trusted: active.origin === 'chat' || active.local === true || String(activeKey).indexOf('file:') === 0,
            },
          }, undefined, true)
        }
      }
      /* 正在本地编辑时不要覆盖用户的手改；其余时候跟聊天里的最新一版对齐。 */
      if (scan.found === null || state.docEditing === true) return
      /* 0.138 · A1：基线还没建好（在等磁盘清单）就先不采纳，下一拍再来。 */
      if (runtime.chatBaseline[sessionId] === undefined) return
      /* 0.138 · A2：拿「本会话自己的当前文档」来比。以前拿全局 state.doc——那是别的会话手改过的文档时，这里会直接 return，本会话的聊天文档就采纳不了。 */
      const current = docForSession(sessionId)
      /* 续写：只换末尾追加的那几段，正文和他已经批注过的段落一个字节都不动。 */
      if (scan.mode === 'append' && current !== null && Array.isArray(current.blocks)) {
        /* 续写要归属到它自己那份文档：别把 A 的续写贴到 B 身上（B 的在文档库里更新）。 */
        const currentKey = typeof current.key === 'string' ? current.key : ''
        if (currentKey !== '' && scan.foundKey !== '' && currentKey !== scan.foundKey) return
        const limit = Number.isFinite(current.baseCount)
          ? Math.max(0, Math.min(current.baseCount, current.blocks.length))
          : current.blocks.length
        const head = current.blocks.slice(0, limit)
        const appends = Array.isArray(current.appends) ? current.appends.slice() : []
        const last = appends[appends.length - 1]
        let changed = true
        if (last !== undefined && last.src === scan.found) {
          changed = false
        } else if (last !== undefined && last.src !== '' && scan.found.startsWith(last.src)) {
          /* 同一段正在流式长出来：原地换掉，别叠成两份。 */
          appends[appends.length - 1] = { src: scan.found }
        } else {
          appends.push({ src: scan.found })
        }
        if (!changed) return
        const blocks = head.concat(...appends.map(part => parseMarkdownDoc(part.src)))
        putDoc({
          ...current,
          key: typeof current.key === 'string' && current.key !== '' ? current.key : (scan.foundKey || 'saved'),
          sid: typeof current.sid === 'string' ? current.sid : sessionId,
          blocks,
          baseCount: limit,
          appends,
          editedAt: Date.now(),
        })
        return
      }
      /* 扫不到 dsh-doc 块（滚远了 / 被折叠了）就到此为止：以前这里会拿 null 解析出一份空文档，
         和「从文档库认领」互相覆盖，看起来就是文档框在闪。 */
      if (typeof scan.found !== 'string' || scan.found === '') return
      /* 本地改过就先不覆盖，等用户点「载入最新版」。 */
      if (current !== null && current.local === true) return
      if (current !== null && current.source === scan.found) {
        /* 内容相同就到此为止。以前这里会把 sid 改写成当前会话（“聊天里摆着同一份，认领过来”），
           那等于用“内容像”当归属证据 —— 别的会话的文档就这样被永久偷过来（2026-11-27 修）。
           归属只认两件事：文件键的目录尾巴、本会话聊天里扫到并在库里的 trusted 标记。 */
        /* 0.138 · A1：当前这份是「从库里采纳的快照」（origin library），而它正是聊天里这一块、这块又不算历史：
           补成 chat 来源，它才会落盘。以前停在 library 来源，永远不写盘。连两拍内容一样才动（别把流式的半截落下去）。 */
        const sameBlock = docBelongsTo(current, sessionId) && current.origin === 'library'
          && String(current.key === undefined ? '' : current.key) === String(scan.foundKey || 'saved')
        const baseKeys = runtime.chatBaseline[sessionId]
        if (sameBlock !== true || baseKeys === undefined || baseKeys.has(current.key) || pickOf(sessionId) !== '') return
        if (scan.found !== chatSeenText) {
          chatSeenText = scan.found
          chatSeenTicks = 0
          return
        }
        chatSeenTicks += 1
        const promoted = { ...current, origin: 'chat', title: typeof current.title === 'string' && current.title !== '' ? current.title : chatTitleOf(scan.found) }
        adoptedSetOf(sessionId).add(current.key)
        docChatTouchedAt = Date.now()
        commit({ doc: promoted })
        runtime.docBySid[sessionId] = promoted
        scheduleDocFile(promoted)
        return
      }
      /* 流式生成期间内容每拍都在变：等它连续两拍不变才动，否则面板会一直闪（2026-11-26 的现场）。 */
      const chatKey = scan.foundKey || 'saved'
      if (scan.found !== chatSeenText) {
        chatSeenText = scan.found
        chatSeenTicks = 0
        return
      }
      chatSeenTicks += 1
      const baseline = runtime.chatBaseline[sessionId]
      const historical = baseline !== undefined && typeof chatKey === 'string' && baseline.has(chatKey)
      const action = chatDocAction(scan.found, chatSeenText, chatSeenTicks, chatKey, adoptedSetOf(sessionId), current, pickOf(sessionId), historical)
      if (action === 'wait' || action === 'skip') return
      const heading = /^#{1,6}\s*(.+)$/mu.exec(scan.found)
      const plain = scan.found.split('\n').filter(line => line.trim() !== '')[0] || '未命名文档'
      const fullBlocks = parseMarkdownDoc(scan.found)
      docChatTouchedAt = Date.now()
      docSwitchCount += 1
      if (action === 'update') {
        /* 同一块定稿/变长：就地更新内容，保留 key 与标题，不新建文档。 */
        /* 0.138 · A1：从库里采纳来的那份没有 title，这里补上——落盘按它起文件名，缺了宿主只能拿正文首行猜。 */
        putDoc({ ...current, blocks: fullBlocks, baseCount: fullBlocks.length, source: scan.found, editedAt: Date.now(), origin: 'chat',
          title: typeof current.title === 'string' && current.title !== '' ? current.title : chatTitleOf(scan.found) })
        return
      }
      adoptedSetOf(sessionId).add(chatKey)
      runtime.docWhy = 'chat-adopt'
      putDoc({
        id: 'main',
        sid: sessionId,
        origin: 'chat',
        key: chatKey,
        /* title 必须给：落盘按它起文件名，缺了就只能拿正文首行猜，同一份内容会被写成好几个文件。 */
        title: (heading === null ? plain : heading[1]).replace(/[*`]/gu, '').trim().slice(0, 40),
        blocks: fullBlocks,
        baseCount: fullBlocks.length,
        appends: [],
        source: scan.found,
        editedAt: Date.now(),
      })
    }

    /* 聊天的 DOM 是虚拟列表：往上滚远了，dsh-doc 那个代码块就不在文档流里了，扫不到。
       这时别让文档栏变成「还没有文档」—— 本会话在文档库里存着的那份就是它，拿出来接着用。 */
    function panelAdoptFromLibrary(ctx, deps) {
      const { sessionId } = ctx
      const { putDoc } = deps === undefined || deps === null ? PANEL_DEPS : deps
      /* schema 3：只看本会话的桶。下面两道过滤保留作双保险（桶里本来就只有本会话的键）。 */
      const lib = libOf(sessionId)
      /* 只认「属于本会话」的条目：file:<本会话尾巴>/... 或聊天键（不以 file: 开头）。
         以前只按 entry.sid 过滤，而 sid 被双实例时期写串过，别的会话目录的文件也能混进来 →
         面板在几份文档之间轮流跳（2026-11-27 日志实锤）。 */
      const ownTail = 'file:' + sessionTail(sessionId) + '/'
      const mine = Object.keys(lib)
        .map(key => [key, lib[key]])
        .filter(([key, entry]) => entry !== null && entry !== undefined
          && entry.sid === sessionId && entry.trusted !== false && typeof entry.text === 'string' && entry.text !== '')
        .filter(([key]) => String(key).indexOf('file:') !== 0 || String(key).indexOf(ownTail) === 0)
        .sort((a, b) => Number(b[1].at === undefined ? 0 : b[1].at) - Number(a[1].at === undefined ? 0 : a[1].at))
      /* 正在翻历史版就完全不插手（「选中的那份没了就回最新」由另一个 effect 负责，
         这里再判一次会让刚点下的那份闪一下就没：两个地方都在改 docPick）。 */
      const pick = pickOf(sessionId)
      if (pick !== '') return
      if (state.docEditing === true) return
      if (mine.length === 0) return
      /* 只补「真的空着」：以前用 sid 判 stale，sid 一对不上就每拍从库里挑「最新一份」，
         而库里的 at 会被刷新 → 几份轮流当最新 → 面板每 300ms 跳一次
         （2026-11-27 日志实锤：677 次切换来源都是 library）。 */
      /* 0.122：这个面板已经有「自己的」当前文档了，就不再采纳。
         两个会话的面板各看各的，谁也不去改全局 state.doc —— 这是不让日志刷屏、
         也不让批注跟着乱挂的关键。 */
      const own = runtime.docBySid[sessionId]
      if (own !== undefined && own !== null && docBelongsTo(own, sessionId)) return
      const currentDoc = state.doc
      if (currentDoc !== null && currentDoc !== undefined) {
        /* 别的会话正占着全局文档，不要去抢（否则两个面板互相覆盖）。 */
        if (typeof currentDoc.sid === 'string' && currentDoc.sid !== '' && currentDoc.sid !== sessionId) return
        if (currentDoc.sid === sessionId) return              /* 本会话已有文档：库不插手 */
        const currentKey = String(currentDoc.key === undefined ? '' : currentDoc.key)
        const mineKeys = new Set(mine.map(([k]) => k))
        if (mineKeys.has(currentKey)) return                  /* 当前这份就是本会话库里的：库不插手 */
      }
      const [key, entry] = mine[0]
      runtime.docWhy = 'library'
      const blocks = parseMarkdownDoc(entry.text)
      const libName = String(key).indexOf('file:') === 0 && String(key).indexOf('/', 5) > 0
        ? String(key).slice(String(key).indexOf('/', 5) + 1)
        : ''
      putDoc({
        id: 'main',
        sid: sessionId,
        key,
        fileName: libName,
        fileMtime: typeof entry.mtime === 'number' ? entry.mtime : 0,
        blocks,
        baseCount: blocks.length,
        appends: [],
        source: entry.text,
        editedAt: Date.now(),
        /* 从库采纳：shouldWriteDoc 的白名单不含它，绝不落盘。 */
        origin: 'library',
      })
    }

    /** 面板的一拍：藏着就不跑；否则 磁盘同步 → 扫聊天 → 从库里兜底 → 库对齐 → 文件刷新。 */
    function panelTick(ctx, deps) {
      const { sessionId, bodyRef } = ctx
      const { elementShown, sendDocDiag, purgeMissingDocs, syncDocsFromDisk, restoreDocFromFile, refreshDocFile, putDoc, commit } = deps === undefined || deps === null ? PANEL_DEPS : deps
      /* 0.138 · A4：**藏着的实例整拍不跑**。0.136.5 只挡了 load() 里那一段，其余照跑：每 4 秒打一次清单、
         拿全局文档的文件名去问自己的目录、新文件来了清掉别的会话正在看的历史版……这些都是藏着的实例在改全局状态。
         现在看不见就什么都不做；重新看得见的那一拍由 beat 立刻补扫（panelBeat 的 'resume'）。 */
      if (!elementShown(bodyRef.current)) return
      /* 0.112.9：**删掉这里原来的会话守卫**。它用 runtime.lastSid（只有用户右键批注过才会更新）
         和当前会话比，不相等就直接返回 —— 结果在这个会话里没右键过时，整个文档轮询一次都不跑，
         磁盘同步、库采纳、文件刷新全部停摆（2026-11-27 用户报「新写的文档永远不出现」的真凶）。
         单实例现在由 docBelongsTo + 按会话分桶保证，不需要这层守卫。 */
      runtime.docWhy = ''
      /* 首次加载本会话文档前写两行诊断（每个会话一次，不带正文）。 */
      sendDocDiag(sessionId)
      /* 磁盘上已经不存在的文档，不要把本地库里的残影继续显示出来。 */
      void purgeMissingDocs(sessionId)
      /* 工具直接写盘的新文档：并进库；不是首次同步的话顺手切过去。 */
      void syncDocsFromDisk(sessionId)
      /* 面板里这份如果属于别的会话（按文件目录判），先放下：本会话的文档要么从聊天进来，
         要么从文档库 / 磁盘恢复。否则就会出现「这个会话的文档在别的会话窗口里」。 */
      if (state.doc !== null && state.doc !== undefined) {
        /* 与渲染用同一个判据（docBelongsTo），不会出现「显示判 A、轮询判 B」。 */
        const mine = docBelongsTo(state.doc, sessionId)
        const other = state.doc !== null && typeof state.doc.sid === 'string' && state.doc.sid !== '' && state.doc.sid !== sessionId
        /* 0.121.2：**别的会话的文档不在这里清空**。以前两个会话的面板同时开着时，
           各自把对方的文档判成「不是我的」并清空，于是全局 state.doc 每秒被改几次（换文档日志刷屏）。
           现在：属于别的会话就放着（那个面板自己用），只清「连 sid 都没有」的残留。 */
        if (!mine && other !== true) commit({ doc: null, ...viewPatch(sessionId, null) })
      }
      panelLoad(ctx, deps)
      panelAdoptFromLibrary(ctx, deps)
      /* 通用护栏（0.113.6）：当前文档是「文件键」时，正文必须和库里那条一致。
         不一致就按库里的重建 —— 修过库、换了文件、或者当初存错正文，都在这里对齐。
         只处理 file: 键：聊天键在流式生成时正文会持续变，不能按库覆盖。 */
      {
        const cur = docForSession(sessionId)
        const curKey = cur !== null && cur !== undefined && typeof cur.key === 'string' ? cur.key : ''
        if (curKey.indexOf('file:') === 0 && cur.local !== true) {
          const entry = libEntryOf(sessionId, curKey)
          /* 0.138.1 · F2：库里那条比当前文档旧就不盖（librarySyncWins）。 */
          if (librarySyncWins(cur, entry)) {
            const freshBlocks = parseMarkdownDoc(entry.text)
            runtime.docWhy = 'library-sync'
            putDoc({
              ...cur,
              blocks: freshBlocks,
              baseCount: freshBlocks.length,
              source: entry.text,
              title: entry.title || cur.title,
              /* 0.138 · A3：正文换成库里那版，版本戳也要跟着换（库条目记着读它时的 mtime）。 */
              fileMtime: typeof entry.mtime === 'number' && entry.mtime > 0 ? entry.mtime : cur.fileMtime,
            })
          }
        }
      }
      /* 聊天里扫不到、库里也没有 → 最后才试磁盘上的文件（方案 B′）。 */
      if (docForSession(sessionId) === null) restoreDocFromFile(sessionId)
      else refreshDocFile(sessionId)
    }

    /** Esc 逐层关，一次只关一层（0.133.6）；只有看得见的实例处理（0.138 · A5）。 */
    function panelEscape(event, ctx, deps) {
      const { bodyRef, wide } = ctx
      const { elementShown, commit, hasCellPick, isElement } = deps === undefined || deps === null ? PANEL_DEPS : deps
      if (event.key !== 'Escape' || event.defaultPrevented) return
      /* 0.138 · A5：只有看得见的那个实例处理。以前每个实例（含藏着的）都挂着这个监听，各关一层——去过几个会话，一次 Esc 就连关几层。 */
      if (!elementShown(bodyRef.current)) return
      if (hasCellPick()) return
      if (state.surface !== null && state.surface !== undefined) return
      if (state.docPending !== null && state.docPending !== undefined) return
      const target = event.target
      const inThread = isElement(target) && target.closest('.dsha-thread') !== null
      if (isElement(target) && !inThread && target.closest('input, textarea, select, [contenteditable="true"]') !== null) return
      /* 0.138 · A5：关掉一层就把这次按键吃掉（stopImmediatePropagation），别的监听不再接着关下一层。 */
      const closeLayer = (patch) => {
        try { event.stopImmediatePropagation() } catch (error) { /* 忽略 */ }
        commit(patch)
      }
      if (state.docToolbar !== null && state.docToolbar !== undefined) {
        closeLayer({ docToolbar: null })
        return
      }
      if (state.docThread !== null && state.docThread !== undefined) {
        closeLayer({ docThread: null })
        return
      }
      if (state.docDrawer === true) {
        closeLayer({ docDrawer: false })
        return
      }
      if (state.docOpen === true || state.docDetached === true) {
        closeLayer({ docOpen: false, docDetached: false })
        return
      }
      if (wide && state.docWide === true) closeLayer({ docWide: false })
    }

    function DocPanel(props) {
      const embedded = props !== null && props !== undefined && props.embedded === true
      const wide = props !== null && props !== undefined && props.wide === true
      const store = useStore()
      const [classes, setClasses] = React.useState([])
      const [probe, setProbe] = React.useState('')
      const [candidate, setCandidate] = React.useState('')
      const [navOpen, setNavOpen] = React.useState(false)
      /* 0.138 · B15：「从其它会话导入文档」的清单；null = 没在挑。{ rows: [{ folder, file, bytes, exists, on }], busy } */
      const [rescue, setRescue] = React.useState(null)
      const open = embedded || store.docOpen === true || (wide && store.docWide === true)

      /* 面板真的开着、并且显示的就是当前这份 → 记「看过」，顶栏提示点随之熄灭。 */
      React.useEffect(() => {
        if (open !== true) return
        const stamp = docStampOf(store.doc)
        if (stamp === '') return
        if (String(store.docSeen === undefined ? '' : store.docSeen) === stamp) return
        commit({ docSeen: stamp }, true)
      }, [open, store.doc, store.docSeen])

      /* 会话 id 优先级：页签给的 scope.sessionId（真实当前会话）→ 显式 props.sessionId → store.active。
         store.active 是「上次动过批注的会话」，拿它当当前会话会让这一页串到别的会话去。 */
      const scopeId = props !== null && props !== undefined && props.scope !== null && props.scope !== undefined
        && typeof props.scope.sessionId === 'string'
        ? props.scope.sessionId
        : ''
      /* store.docSid = 顶栏「文档」按钮报上来的**当前会话**（切会话就会更新），比页签自己的
         scope.sessionId 可靠：页签是常驻的，scope 停在注册那一刻（2026-11-27）。 */
      const liveSid = typeof store.docSid === 'string' ? store.docSid : ''
      React.useEffect(() => {
        /* 0.138 · A18：sid 印这个实例自己的会话；顶栏报上来的当前会话另起一个字段 docSid。
           以前 liveSid 优先——0.137.2 之前它永远是空的所以一直印对，之后就印成了别的会话。 */
        const ownSid = scopeId !== '' ? scopeId : (liveSid !== '' ? liveSid : String(store.active === null || store.active === undefined ? '' : store.active))
        const mine = store.docs !== null && store.docs !== undefined && ownSid !== '' ? (store.docs[ownSid] || {}) : {}
        logLine('文档面板挂载 kind=' + (embedded === true ? '页签' : (wide === true ? '窗口' : '其它'))
          + ' 来源=' + (scopeId !== '' ? '页签scope' : (liveSid !== '' ? 'docSid' : 'active'))
          + ' sid=' + sessionTail(ownSid) + ' docSid=' + (liveSid === '' ? '-' : sessionTail(liveSid))
          + ' 我的库=' + String(Object.keys(mine).length) + ' 份'
          + ' 全库=' + String(store.docs === null || store.docs === undefined ? 0 : Object.keys(store.docs).length) + '个会话')
      }, [embedded, wide])
      const sessionId = scopeId !== ''
        ? scopeId
        : (liveSid !== ''
          ? liveSid
          : (props !== null && props !== undefined && typeof props.sessionId === 'string' && props.sessionId !== ''
            ? props.sessionId
            : store.active))
      /* 文档按会话隔离：有条目 sid 的只给它自己那个会话看；没有 sid 的老数据，
         第一次在某个会话里显示时就认领给那个会话（只认领一次，别处不再串）。 */
      /* 归属按「文件目录的会话尾巴」判，不只信 sid —— sid 被双实例时期写串过，
         于是别的会话的文档也能盖着「本会话」的章显示出来（用户 2026-11-27 报的现象）。 */
      const ownTail = 'file:' + sessionTail(sessionId) + '/'
      const docKeyRaw = store.doc !== null && store.doc !== undefined && typeof store.doc.key === 'string' ? store.doc.key : ''
      const docSession = store.doc !== null && store.doc !== undefined ? store.doc.sid : undefined
      /* 归属只有两种合法证据：
         ① 文件键 file:<tail>/… 的 tail === 本会话尾巴；
         ② 聊天键（不以 file: 开头）必须显式带本会话 sid。
         以前对「没有 sid 的老数据」放行，结果这种文档在每个会话里都会显示。 */
      /* 0.112：两条证据合成一个纯函数 docBelongsTo（sid 一致；文件键再要求目录尾巴一致）。 */
      const docKeyMine = docBelongsTo(store.doc, sessionId)
      void docKeyRaw
      void docSession
      /* 0.121.2：全局 state.doc 属于别的会话时，退回「我这个会话自己的那份」。 */
      const ownDoc = runtime.docBySid[sessionId] === undefined ? null : runtime.docBySid[sessionId]
      const docStored = docKeyMine
        ? store.doc
        : (ownDoc !== null && docBelongsTo(ownDoc, sessionId) ? ownDoc : null)
      const editing = store.docEditing === true && pickOf(sessionId) === ''
      const fontSize = typeof store.docFont === 'number' ? store.docFont : 15
      const pick = pickOf(sessionId)
      /* 只读本会话的桶（schema 3）：别的会话的文档结构上就不在这里。 */
      const library = store.docs !== null && store.docs !== undefined && typeof sessionId === 'string'
        && store.docs[sessionId] !== undefined && store.docs[sessionId] !== null
        ? store.docs[sessionId]
        : EMPTY_LIB
      /* 见过的文档都留在库里：聊天流里滚出去、折叠掉的也算，切回来还能看。按会话分开列。 */
      const docs = React.useMemo(() => dedupeDocList(Object.entries(library)
        .map(([key, value]) => ({ key, title: value.title, text: value.text, at: value.at, sid: value.sid, trusted: value.trusted }))
        /* 只列本会话的：没有 sid 的老条目一律不列；不可信的（归属没被本会话聊天确认过）也不列。 */
        .filter(entry => entry.sid === sessionId && entry.trusted !== false)
        /* 同一条尾巴规则：file:<别的会话>/… 的老条目不再列到本会话里。 */
        .filter(entry => String(entry.key).indexOf('file:') !== 0
          || String(entry.key).indexOf('file:' + sessionTail(sessionId) + '/') === 0)
        .sort((a, b) => b.at - a.at)
        ), [library, sessionId])
      /* 0.115：本会话目录里的非 md 文件（txt / 代码 / csv / 不支持的类型），列在文档清单下面。
         只读清单、不进文档库：库与写穿规则只管 Markdown（第 2 节那十条不动）。 */
      const [extraFiles, setExtraFiles] = React.useState([])
      /* 0.140.2：「其它文件」的清单没拿到时的原因（拿到了就是空串）。 */
      const [extraFail, setExtraFail] = React.useState('')
      /* 0.116：表格文件的「导出」是个下拉（批注.csv / 改后.xlsx）；md 文档仍是一键复制。 */
      const [exportOpen, setExportOpen] = React.useState(false)
      /* 0.126 · UI ①：工具栏窄了（< TOOLBAR_NARROW_PX）就把 A-/A+/放大/重生成 收进「⋯」，
         不再把每个按钮挤成一字一行。用 ResizeObserver 量宽度（不用 container query：
         它的 contain 会让工具栏变成独立层叠上下文，下拉可能被正文盖住）。 */
      const barRef = React.useRef(null)
      /* 0.128.1：屏幕上正在看的那份文档（及其 key）。在下面 activeDocKey 算出来之后每次渲染写入；
         右键 / 工具条 / 表态这些长寿命处理器从这里取，不读全局 state.doc（可能是别的会话的）。 */
      const shownKeyRef = React.useRef('')
      const shownDocRef = React.useRef(null)
      const [barNarrow, setBarNarrow] = React.useState(false)
      const [moreOpen, setMoreOpen] = React.useState(false)
      React.useEffect(() => {
        if (!open) return undefined
        const bar = barRef.current
        if (bar === null || bar === undefined || typeof window.ResizeObserver !== 'function') return undefined
        const measure = () => {
          const narrow = toolbarIsNarrow(bar.clientWidth)
          setBarNarrow(previous => (previous === narrow ? previous : narrow))
        }
        measure()
        const observer = new window.ResizeObserver(measure)
        observer.observe(bar)
        return () => observer.disconnect()
      }, [open])
      /* 「⋯」菜单：点外面就关。 */
      React.useEffect(() => {
        if (moreOpen !== true) return undefined
        const onDown = (event) => {
          const target = event.target
          if (target instanceof Element && target.closest('.dsha-tb-more') !== null) return
          setMoreOpen(false)
        }
        const timer = window.setTimeout(() => document.addEventListener('pointerdown', onDown, true), 0)
        return () => {
          window.clearTimeout(timer)
          document.removeEventListener('pointerdown', onDown, true)
        }
      }, [moreOpen])
      React.useEffect(() => {
        if (!open || typeof sessionId !== 'string' || sessionId === '') return undefined
        let alive = true
        void (async () => {
          let got = { items: [], fail: '连不上宿主' }
          try {
            got = extraFilesOf(await fetch('/annotate-file/list?sid=' + encodeURIComponent(sessionId)).then(response => response.json()))
          } catch (error) {
            got = { items: [], fail: '连不上宿主（' + String(error && error.message ? error.message : error) + '）' }
          }
          if (!alive) return
          setExtraFiles(got.items)
          setExtraFail(got.fail)
          /* 0.140.2：没拿到就记一行；每次打开下拉也记一行里面有什么——「那一段到底画没画」不用再靠截图猜。 */
          try {
            if (got.fail !== '') logLine('其它文件 取清单失败 [' + sessionTail(sessionId) + '] ' + got.fail)
            if (navOpen) logLine('清单 打开 [' + sessionTail(sessionId) + '] 文档 ' + String(groups.length) + ' 组 / ' + String(docs.length) + ' 条，其它文件 ' + (got.fail !== '' ? '没拿到' : String(got.items.length) + ' 个'))
          } catch (error) { /* 忽略 */ }
        })()
        return () => { alive = false }
      }, [open, sessionId, navOpen])
      /* 0.115：localStorage 里只存了非 md 文件的「名字」（正文太大不存），面板打开时按名字重读一次。 */
      const needsLoadKey = store.doc !== null && store.doc !== undefined && isFileDoc(store.doc) && store.doc.needsLoad === true
        && store.doc.model === undefined && store.doc.fileText === undefined && store.doc.sid === sessionId
        ? String(store.doc.fileName || '')
        : ''
      React.useEffect(() => {
        if (!open || needsLoadKey === '') return
        void openSessionFile(sessionId, needsLoadKey)
      }, [open, needsLoadKey, sessionId])
      /* pick 为空 = 跟着聊天走（最新那份）；否则只读查看历史某一份。 */
      /* 兜底：state.doc 的 sid 过期（宿主重启/会话重建换过 id），但本会话文档库里明明存着它 ——
         直接拿库里的那份显示。虚拟列表把 dsh-doc 块卸掉之后，文档栏就是靠这条不空着。 */
      const docFallback = React.useMemo(() => {
        if (docStored !== null) return null
        const mine = Object.keys(library)
          .map(key => [key, library[key]])
          .filter(([, entry]) => entry !== null && entry !== undefined
            && entry.sid === sessionId && entry.trusted !== false
            && typeof entry.text === 'string' && entry.text !== '')
          .sort((a, b) => Number(b[1].at === undefined ? 0 : b[1].at) - Number(a[1].at === undefined ? 0 : a[1].at))
        if (mine.length === 0) return null
        const blocks = parseMarkdownDoc(mine[0][1].text)
        return {
          id: 'main',
          sid: sessionId,
          key: mine[0][0],
          blocks,
          baseCount: blocks.length,
          appends: [],
          source: mine[0][1].text,
          editedAt: 0,
        }
      }, [docStored, library, sessionId])
      const doc = docStored !== null ? docStored : docFallback
      /* 看历史版时用「选中那一刻的快照」，不再每拍去库里找（找不到就会弹回最新，就是那个闪）。 */
      /* 历史版快照也按会话隔离：A 会话里点开的历史版，切到 B 不能继续显示（快照带 sid，对不上就当没有）。 */
      const snapshot = docViewOf(sessionId)
      const viewing = snapshot !== null && typeof snapshot.text === 'string'
        ? snapshot
        : (pick === '' ? null : (docs.find(entry => entry.key === pick) || null))
      const viewText = viewing === null ? '' : viewing.text
      const viewBlocks = React.useMemo(
        () => (viewText === '' ? [] : parseMarkdownDoc(viewText)),
        [viewText],
      )
      const drawerOpen = store.docDrawer === true
      const [flash, setFlash] = React.useState('')
      const [openGroup, setOpenGroup] = React.useState('')
      /* 0.139：刚点下去、还在等写盘的那个任务项（块序号；没有就是 -1）。按下去那一刻方框就变淡，写完再变成 ✓ / ☐。 */
      const [taskBusyAt, setTaskBusyAt] = React.useState(-1)
      /* 同一个标题的多份合并成一组，展开才看到历史版。 */
      const groups = React.useMemo(() => {
        const map = new Map()
        for (const entry of docs) {
          const name = String(entry.title === undefined || entry.title === '' ? '未命名文档' : entry.title)
          const group = map.get(name)
          if (group === undefined) map.set(name, { title: name, versions: [entry] })
          else group.versions.push(entry)
        }
        const list = [...map.values()]
        for (const group of list) group.versions.sort((a, b) => b.at - a.at)
        list.sort((a, b) => b.versions[0].at - a.versions[0].at)
        return list
      }, [docs])

      /* 选中的那份被新的聊天内容替换掉了就自动回到最新，别卡在空白上。 */
      React.useEffect(() => {
        if (!open) return
        if (pick === '' || docs.length === 0) return
        if (docViewOf(sessionId) !== null && typeof docViewOf(sessionId).text === 'string') return
        if (docs.some(entry => entry.key === pick)) return
        commit(viewPatch(sessionId, null), true)
      }, [open, pick, docs])

      /* 两种窗口（放大 / 浮动）共用一套几何：都能拖标题栏移动、拖四面八向改大小。 */
      const fitBox = (box, base, minW, minH) => {
        if (box === null || box === undefined) return base
        const w = Math.max(minW, Math.min(Number.isFinite(box.w) ? box.w : base.w, window.innerWidth - 8))
        const h = Math.max(minH, Math.min(Number.isFinite(box.h) ? box.h : base.h, window.innerHeight - 8))
        const x = Number.isFinite(box.x) ? box.x : base.x
        const y = Number.isFinite(box.y) ? box.y : base.y
        return {
          x: Math.max(-60, Math.min(x, Math.max(0, window.innerWidth - w - 8))),
          y: Math.max(48, Math.min(y, Math.max(48, window.innerHeight - 80))),
          w,
          h,
        }
      }

      const wideBox = React.useMemo(() => fitBox(store.docWideBox, {
        x: Math.round((window.innerWidth - Math.min(1440, window.innerWidth * 0.96)) / 2),
        y: 72,
        w: Math.min(1440, Math.round(window.innerWidth * 0.96)),
        h: Math.round(window.innerHeight - 150),
      }, 420, 320), [store.docWideBox])

      const floatBox = React.useMemo(() => fitBox(store.docFloatBox, {
        x: Math.round(window.innerWidth - Math.min(700, window.innerWidth * 0.44) - 24),
        y: 72,
        w: Math.min(700, Math.round(window.innerWidth * 0.44)),
        h: Math.round(window.innerHeight * 0.72),
      }, 380, 280), [store.docFloatBox])

      const docBox = wide ? wideBox : (embedded ? null : floatBox)
      const saveBox = (next) => commit(wide ? { docWideBox: next } : { docFloatBox: next })

      const startBoxMove = (event) => {
        if (embedded || event.button !== 0) return
        const target = event.target
        if (target instanceof Element && target.closest('button') !== null) return
        event.preventDefault()
        event.stopPropagation()
        const start = { mx: event.clientX, my: event.clientY, box: docBox }
        const frame = rafGeom()
        setDragging(true)
        const move = (moving) => {
          if (moving.buttons === 0) { up(); return }
          frame.push(() => saveBox({
            ...start.box,
            x: Math.max(-60, Math.min(start.box.x + (moving.clientX - start.mx), Math.max(0, window.innerWidth - start.box.w - 8))),
            y: Math.max(48, Math.min(start.box.y + (moving.clientY - start.my), Math.max(48, window.innerHeight - 80))),
          }))
        }
        const up = () => {
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
          window.removeEventListener('pointercancel', up)
          frame.flush()
          setDragging(false)
          persist()
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
      }

      /** mode: n / s / e / w / ne / nw / se / sw —— 四面八向都能拉。 */
      const startBoxResize = (event, mode) => {
        event.preventDefault()
        event.stopPropagation()
        const start = { mx: event.clientX, my: event.clientY, box: docBox }
        const frame = rafGeom()
        setDragging(true)
        const move = (moving) => {
          if (moving.buttons === 0) { up(); return }
          const dx = moving.clientX - start.mx
          const dy = moving.clientY - start.my
          let x = start.box.x
          let y = start.box.y
          let w = start.box.w
          let h = start.box.h
          if (mode.indexOf('e') >= 0) w = Math.max(380, start.box.w + dx)
          if (mode.indexOf('s') >= 0) h = Math.max(260, start.box.h + dy)
          if (mode.indexOf('w') >= 0) {
            w = Math.max(380, start.box.w - dx)
            x = start.box.x + (start.box.w - w)
          }
          if (mode.indexOf('n') >= 0) {
            h = Math.max(260, start.box.h - dy)
            y = Math.max(48, start.box.y + (start.box.h - h))
          }
          frame.push(() => saveBox({ x, y, w, h }))
        }
        const up = () => {
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
          window.removeEventListener('pointercancel', up)
          frame.flush()
          setDragging(false)
          persist()
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
      }

      /* 抽屉宽度也能拖（左边一条热区），宽度存盘。 */
      const drawerW = typeof store.docDrawerW === 'number' ? store.docDrawerW : 340
      const startDrawerResize = (event) => {
        event.preventDefault()
        event.stopPropagation()
        const start = { mx: event.clientX, w: drawerW }
        const frame = rafGeom()
        setDragging(true)
        const move = (moving) => {
          if (moving.buttons === 0) { up(); return }
          const max = Math.min(760, Math.round(window.innerWidth * 0.7))
          const next = Math.max(260, Math.min(start.w + (start.mx - moving.clientX), max))
          frame.push(() => commit({ docDrawerW: next }))
        }
        const up = () => {
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
          window.removeEventListener('pointercancel', up)
          frame.flush()
          setDragging(false)
          persist()
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
      }

      /* Esc 逐层关，一次只关一层（0.133.6 · 第 3 条）：
         最里层（表格候选值浮层 / 批注框 / 单元格编辑框 / 查找框这类自己管 Esc 的输入框）→ 划句工具条 → 线程卡 → 抽屉 → 文档窗 → 放大。
         这个监听挂在 document 的捕获阶段，比里层自己的监听先跑，所以碰到里层还开着就直接让出，不抢着关外层。 */
      React.useEffect(() => {
        if (!open) return undefined
        const onKey = (event) => panelEscape(event, { bodyRef, wide })
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [open, wide])


      /* 0.133.6 · 第 3 条：抽屉一打开，焦点落到第一条，↑↓ 就能走、Enter 打开线程卡（行上的 onKeyDown）。 */
      React.useEffect(() => {
        if (state.docDrawer !== true) return undefined
        const timer = window.setTimeout(() => {
          const first = document.querySelector('.dsha-drawer [data-drawer-row="1"]')
          if (first instanceof HTMLElement) first.focus({ preventScroll: true })
        }, 0)
        return () => window.clearTimeout(timer)
      }, [state.docDrawer])

      /* 抽屉：点外面就关（点「批注 N」按钮让它自己开关）。 */
      React.useEffect(() => {
        if (state.docDrawer !== true) return undefined
        const onDown = (event) => {
          const target = event.target
          if (target instanceof Element) {
            if (target.closest('.dsha-drawer') !== null) return
            /* 开关按钮自己负责收放；放行它，否则会出现“先关再开”。 */
            if (target.closest('[data-dsha-drawer-toggle]') !== null) return
            const button = target.closest('button')
            if (button !== null && String(button.textContent || '').indexOf('批注 ') === 0) return
          }
          commit({ docDrawer: false })
        }
        const timer = window.setTimeout(() => document.addEventListener('pointerdown', onDown, true), 0)
        return () => {
          window.clearTimeout(timer)
          document.removeEventListener('pointerdown', onDown, true)
        }
      }, [state.docDrawer])

      /* 切到别的会话才清空「已采纳的聊天块」。
         以前这段写在渲染体里：sessionId 是由 props.scope / props.sessionId / store.active 三处拼出来的，
         两次渲染之间一变就会清空，于是聊天块每拍都能重新采纳 → 每拍写盘 + 重渲染 = 闪（2026-11-26）。 */
      /* 采纳记录已按会话分开存（adoptedSetOf），这里不再需要清空。 */
      React.useEffect(() => {
        if (!open) return undefined
        let alive = true
        /* 这个 effect 按 [open, sessionId] 重建：startedAt 就是「切进这个会话」的时刻。 */
        const startedAt = Date.now()
        /* 流式判定（7.3）用的「上一拍扫到的正文」现在记在 panelCtx.lastFoundText 里。 */
        /* 0.138 · B10：load / adoptFromLibrary / tick 的函数体搬到了组件外面（panelLoad / panelAdoptFromLibrary / panelTick），
           依赖从参数进来——断言不用再从源码里按文字切，直接调真函数、塞假的依赖。这里只剩接线。 */
        const panelCtx = { sessionId, startedAt, bodyRef, setClasses, setProbe, setCandidate, alive: true, lastFoundText: '' }
        const tick = () => panelTick(panelCtx)
        if (runtime.settleLogged[sessionId] !== true) {
          runtime.settleLogged[sessionId] = true
          const cur = state.doc
          const list = dedupeDocList(Object.entries(libOf(sessionId))
            .map(([key, value]) => ({ key, title: value.title, at: value.at, sid: value.sid, trusted: value.trusted }))
            .filter(entry => entry.sid === sessionId && entry.trusted !== false)
            .sort((a, b) => b.at - a.at))
          logLine('落定 [' + sessionTail(sessionId) + '] doc=' + (cur === null || cur === undefined ? '(空)' : String(cur.key || '') + ' (' + String(cur.title || '') + ')') + ' pick=' + String(pickOf(sessionId) || '-') + ' 列表首=' + (list.length === 0 ? '-' : String(list[0].key || '')))
        }
        /* 0.113 · 事件驱动（设计书 7.3）：100ms 一拍只做一次廉价判断，真扫（tick）由 shouldScanNow 决定。
           以前固定 300ms 整套跑一遍（扫 DOM + 合库 + 对磁盘），空闲时也一样（基线约 3.3 次/秒）。 */
        const runTick = () => {
          const t0 = perfNow()
          try {
            tick()
          } finally {
            perfAdd('tick', perfNow() - t0)
          }
        }
        let lastScanAt = 0
        let wasShown = false
        const beat = () => {
          if (!alive) return
          const verdict = panelBeat(elementShown(bodyRef.current), wasShown)
          wasShown = verdict !== 'hidden'
          if (verdict === 'hidden') return
          /* 0.138 · B16：记下「面板这会儿显示着」，藏不藏聊天里的围栏看它。 */
          runtime.panelShownAt = Date.now()
          perf.cur.beat += 1
          perf.cur.sid = sessionId
          ensureChatWatch()
          const now = Date.now()
          /* 工具写盘的新文件靠 /annotate-doc/list 对账（坑 #6）：到 4 秒就算脏，保证 4 秒内出现。 */
          const diskAt = runtime.diskSyncAt[sessionId]
          const diskDue = diskAt === undefined || now - diskAt >= SCAN.DISK_MS
          const go = shouldScanNow({
            mode: scanState.mode,
            dirty: scanState.dirty === true || diskDue,
            now,
            lastScanAt,
            idleMs: SCAN.IDLE_MS,
            streamingUntil: scanState.streamingUntil,
            minGapMs: SCAN.MIN_GAP_MS,
          })
          if (go !== true && verdict !== 'resume') return
          scanState.dirty = false
          lastScanAt = now
          runTick()
        }
        /* 切会话 / 打开面板：effect 重建，立刻扫一次。 */
        perf.cur.sid = sessionId
        ensureChatWatch()
        scanState.dirty = false
        lastScanAt = Date.now()
        runTick()
        wasShown = elementShown(bodyRef.current)
        const timer = window.setInterval(beat, SCAN.BEAT_MS)
        const onFocus = () => markScanDirty('focus')
        window.addEventListener('focus', onFocus)
        return () => {
          alive = false
          panelCtx.alive = false
          window.clearInterval(timer)
          window.removeEventListener('focus', onFocus)
        }
        /* 依赖里必须有 sessionId：文档页签是常驻的（embedded = open 恒 true），
           少了它切会话后这个 effect 永远不重建，之后每拍都用旧会话 id 写 docLibrary / doc.sid。 */
      }, [open, sessionId])

      const bodyRef = React.useRef(null)
      /* 每个 DocPanel 实例一个短 id（0.136.4 起；0.136.6 起是修复的一部分，不是诊断）：docToolbar.owner 记下是哪个实例设的工具条，
         「不在我的正文里」时只清自己设的——DSH 侧栏会为去过的会话各留一个藏着的页签实例，不这样它会清掉可见实例的工具条。 */
      const instanceRef = React.useRef('')
      if (instanceRef.current === '') instanceRef.current = Math.random().toString(36).slice(2, 6)
      const rootRef = React.useRef(null)
      /* 正文在流式生成时会每 300ms 长一点，整套重排会把滚动位置挤掉 —— 看起来就是「正文在抖」。
         注意：**不能每帧都纠正滚动位置**，否则用户往上翻永远滚不上去（会被一直拽回底部）。
         规则：只在正文长度真的变了时纠正一次；用用户最后一次的滚动位置为准；贴着底部才跟着底部走。 */
      const scrollKeep = React.useRef({ top: -1, stick: false })
      React.useEffect(() => {
        if (!open) return undefined
        const body = bodyRef.current
        if (body === null) return undefined
        const keep = scrollKeep.current
        keep.top = body.scrollTop
        keep.stick = body.scrollTop + body.clientHeight >= body.scrollHeight - 48
        const remember = () => {
          const live = bodyRef.current
          if (live === null) return
          keep.top = live.scrollTop
          keep.stick = live.scrollTop + live.clientHeight >= live.scrollHeight - 48
        }
        body.addEventListener('scroll', remember, { passive: true })
        return () => body.removeEventListener('scroll', remember)
      }, [open])
      /* 只在「段数」变化时纠正一次滚动位置；段内长字不动（那一份交给浏览器锚定）。
         注意：这里直接从 store 取块，不能用下面才定义的 blocks（会撞上 TDZ，整个面板会白屏报错）。 */
      const docSig = React.useMemo(() => {
        const current = store.doc
        const list = current === null || current === undefined || Array.isArray(current.blocks) !== true
          ? []
          : current.blocks
        return String(list.length)
      }, [store.doc])
      React.useLayoutEffect(() => {
        const body = bodyRef.current
        if (body === null) return
        const keep = scrollKeep.current
        if (keep.top < 0) {
          keep.top = body.scrollTop
          keep.stick = body.scrollTop + body.clientHeight >= body.scrollHeight - 48
          return
        }
        /* 非贴底 = 用户正在往回翻：一个字都不写。
           把旧像素值写回去正是「文字上下跳 / 被拽回底部」的来源，交还给浏览器自己的滚动锚定。 */
        if (keep.stick !== true) return
        const target = body.scrollHeight - body.clientHeight
        if (Math.abs(body.scrollTop - target) <= 2) return
        body.scrollTop = target
      }, [docSig])
      /* 没有 sid 的文档不再“认领给当前会话”——那正是串会话的来源（2026-11-27）。直接放下。 */
      React.useEffect(() => {
        if (!open || sessionId === null || sessionId === '') return
        const current = state.doc
        if (current === null || current === undefined) return
        if (typeof current.sid === 'string' && current.sid !== '') return
        commit({ doc: null }, true)
      }, [open, sessionId, store.doc])

      React.useEffect(() => {
        if (!open) return undefined
        const onContextMenu = (event) => {
          const body = bodyRef.current
          const target = event.target
          if (body === null || !(target instanceof Element) || !body.contains(target)) return
          /* 面板里的按钮 / 输入框 / 线程卡 / 抽屉 / 查找条上是「操作」，不是「文章」：右键留给它们自己。 */
          if (target.closest(MENU_SKIP_SELECTOR) !== null) return
          /* 右键点在已经标好的句子（蓝的/绿的）上：和左键一样开批注详情。
             用户是用右键建的批注，回头也会惯性右键点它 —— 别让他觉得「右键没反应」。
             只有当前没有活选区时才这么做：有选区说明他就是要新建一条。 */
          /* 「右键唤出批注框」关掉之后，文档里的右键一律不额外开东西：
             不开新建框、也不开批注详情（详情用左键点，照样能开）。 */
          const wideMode = state.wideRightClick !== false
          const marked = target.closest('[data-mark]')
          if (wideMode && marked !== null) {
            const markId = marked.getAttribute('data-mark')
            const liveSel = window.getSelection()
            const hasSelection = liveSel !== null && liveSel.isCollapsed !== true && liveSel.rangeCount > 0
            if (markId !== null && markId.indexOf('__') !== 0 && !hasSelection) {
              event.preventDefault()
              const markRect = marked.getBoundingClientRect()
              commit({
                docThread: {
                  entryId: markId,
                  x: Math.max(8, Math.min(markRect.left, window.innerWidth - 360)),
                  y: Math.max(48, Math.min(markRect.bottom + 8, window.innerHeight - 260)),
                },
              })
              return
            }
          }
          if (sessionId === null || sessionId === '') return
          /* 关掉宽模式就回到旧行为：只认「鼠标划中的那句话，且起终点在同一段里」。 */
          const live = window.getSelection()
          const liveRange = live !== null && live.rangeCount > 0 && live.isCollapsed !== true
            ? live.getRangeAt(0)
            : null
          let blockElement = null
          let picked = null
          let range = liveRange
          if (liveRange !== null) {
            const liveNode = liveRange.startContainer.nodeType === 1
              ? liveRange.startContainer
              : liveRange.startContainer.parentElement
            blockElement = liveNode === null ? null : liveNode.closest('[data-block]')
            if (blockElement !== null && !body.contains(blockElement)) blockElement = null
            if (blockElement !== null) picked = offsetsInBlock(blockElement, wideMode)
          }
          /* 宽模式兜底：右键常把选区点没了（跟在选区外一像素就塌）。这时用「刚划完那一刻」记下的选区
             —— 它和浮层上的工具条同源，工具条还在屏幕上就说明用户仍指着那句话。 */
          if (picked === null && wideMode) {
            const bar = state.docToolbar
            const fresh = bar !== null && bar !== undefined && typeof bar.quote === 'string'
              && Date.now() - (Number.isFinite(bar.at) ? bar.at : 0) < TARGET_TTL
            const element = fresh ? body.querySelector('[data-block="' + String(bar.blockIndex) + '"]') : null
            if (element !== null) {
              blockElement = element
              picked = { start: bar.startChar, end: bar.endChar, text: bar.quote }
              range = null
            }
          }
          /* 最后再试鼠标底下那一段：选区起点不在任何 [data-block] 里时（整段被选中）还救得回来。 */
          if (picked === null) {
            const under = target.closest('[data-block]')
            const underPicked = under === null ? null : offsetsInBlock(under, wideMode)
            if (underPicked !== null) {
              blockElement = under
              picked = underPicked
              range = liveRange
            }
          }
          if (picked === null || blockElement === null) return
          const index = Number(blockElement.getAttribute('data-block'))
          const blockIndex = Number.isFinite(index) ? index : 0
          /* 核对「现在」这一段的正文：**直接拿屏幕上的这一段**，不要再去 state.doc / 文档库里按会话查 ——
             文档 sid 过期时（宿主重启换过 id、或面板在用文档库兜底显示），那边查出来是空的，
             于是 locateQuote 失败、右键就什么都不弹。用 DOM 里的原文，永远和用户看到的一致。 */
          const onScreen = blockPlainText(blockElement)
          const stored = liveDocBlocks(sessionId, pickOf(sessionId))[blockIndex]
          const blockText = onScreen !== '' ? onScreen : (stored === undefined ? '' : stored.text)
          const located = locateQuote(blockText, picked.start, picked.text)
          if (located === null) return
          event.preventDefault()
          runtime.target = {
            kind: 'doc',
            path: DOC_PATH,
            blockIndex,
            startChar: located.start,
            endChar: located.end,
            quote: picked.text,
            /* 0.115：txt / 代码文件写文件名 + 行号（md 文档这里是 null，什么都不加）。
               0.128.1：取屏幕上这份（shownDocRef），不读全局 state.doc。 */
            ...(fileTargetExtra(shownDocRef.current, located.start, located.end) || {}),
            /* 0.136：md 表格格内批注带格坐标——按核对后的偏移重算，不直接用选区那一刻的。 */
            ...(tableOfBlockElement(blockElement) === null ? {} : mdCellLocator(blockIndex, located.start, located.end,
              tableCellAtOffsets(tableOfBlockElement(blockElement), located.start, located.end))),
            docKey: shownKeyRef.current,
          }
          runtime.targetAt = Date.now()
          const spot = spotForMouse(event)
          commit({
            surface: { sessionId, x: spot.x, y: spot.y },
            docPending: { blockIndex, startChar: located.start, endChar: located.end },
            debug: '文档里捕获第 ' + String(blockIndex) + ' 块（' + (wideMode ? '宽' : '窄') + '）',
          })
        }
        document.addEventListener('contextmenu', onContextMenu, true)
        return () => document.removeEventListener('contextmenu', onContextMenu, true)
      }, [open, sessionId])

      React.useEffect(() => {
        if (!open) return undefined
        const onUp = () => {
          window.setTimeout(() => {
            const body = bodyRef.current
            if (body === null) return
            const selection = window.getSelection()
            if (selection === null || selection.isCollapsed === true || selection.rangeCount === 0) {
              if (state.docToolbar !== null) commit({ docToolbar: null })
              return
            }
            const range = selection.getRangeAt(0)
            const anchor = range.startContainer.nodeType === 1
              ? range.startContainer
              : range.startContainer.parentElement
            const blockElement = anchor === null ? null : anchor.closest('[data-block]')
            if (blockElement === null || !body.contains(blockElement)) {
              /* 0.136.6：**只清自己设的工具条**。DSH 侧栏会为去过的会话各留一个文档页签实例，每个都在 document 上挂着 mouseup；
                 选区不在我这个实例的正文里时，以前一律清掉——藏着的那个实例就把可见实例刚设的工具条清了，屏幕上什么都不出
                 （0.136.4 诊断实锤：clear by=yzg9 owner=btg9 reason=not-in-my-body）。现在别的实例设的不碰。 */
              const bar = state.docToolbar
              if (bar !== null && bar !== undefined && bar.owner !== undefined && bar.owner !== instanceRef.current) return
              if (bar !== null && bar !== undefined) commit({ docToolbar: null })
              return
            }
            const picked = offsetsInBlock(blockElement)
            if (picked === null) {
              if (state.docToolbar !== null) commit({ docToolbar: null })
              return
            }
            const rect = range.getBoundingClientRect()
            const index = Number(blockElement.getAttribute('data-block'))
            commit({
              docToolbar: {
                blockIndex: Number.isFinite(index) ? index : 0,
                startChar: picked.start,
                endChar: picked.end,
                quote: picked.text,
                /* 0.136：md 表格格内选区的格坐标（跨格 / 非表格为 null）。 */
                cell: picked.cell !== undefined && picked.cell !== null ? picked.cell : null,
                x: rect.left,
                y: rect.top,
                /* 时间戳：右键把选区点没了时，用它判断这个选区还算不算「刚划的」 */
                at: Date.now(),
                /* 哪个面板实例设的：「不在我的正文里」时只清自己设的（0.136.6 的修复要用）。 */
                owner: instanceRef.current,
              },
              /* 重新划词就把上一张线程卡收起来 */
              docThread: null,
            })
          }, 0)
        }
        document.addEventListener('mouseup', onUp, true)
        return () => document.removeEventListener('mouseup', onUp, true)
      }, [open])

      /* 线程卡：点卡片外面就关（点另一条批注除外，那是要换一张卡）。 */
      React.useEffect(() => {
        if (state.docThread === null || state.docThread === undefined) return undefined
        const onDown = (event) => {
          const target = event.target
          if (target instanceof Element) {
            if (target.closest('.dsha-thread') !== null) return
            if (target.closest('[data-mark]') !== null) return
          }
          commit({ docThread: null })
        }
        const timer = window.setTimeout(() => {
          document.addEventListener('pointerdown', onDown, true)
        }, 0)
        return () => {
          window.clearTimeout(timer)
          document.removeEventListener('pointerdown', onDown, true)
        }
      }, [state.docThread])

      /** 给选中区间开关一个行内样式（粗/斜/删/行内码）。 */
      const applyInline = (key) => {
        const bar = state.docToolbar
        if (bar === null || bar === undefined || doc === null) return
        const block = doc.blocks[bar.blockIndex]
        /* 0.135 · A6（硬规矩）：表格块一律不改。按 runs 改样式会把整张表压成一行纯文本，而且 local:true 会写盘。
           工具条上的按钮已经藏了，这里再挡一层：任何路径调到这里都不许动表格。 */
        if (block === undefined || block.kind === 'table') return
        const runs = runsOf(block)
        const covered = styleAt(runs, bar.startChar, key) && styleAt(runs, Math.max(bar.startChar, bar.endChar - 1), key)
        const next = toggleRunStyle(runs, bar.startChar, bar.endChar, key, covered !== true)
        const blocks = doc.blocks.map((item, position) => (
          position === bar.blockIndex ? { ...item, runs: next, text: runsText(next) } : item
        ))
        putDoc({ ...doc, blocks, editedAt: Date.now(), local: true })
      }

      /** 改某一段的块级样式（正文档 H1/H2/H3）——这就是「文字大小」的正确粒度。 */
      const applyBlockKind = (kind) => {
        const bar = state.docToolbar
        if (bar === null || bar === undefined || doc === null) return
        /* 0.135 · A6（硬规矩）：表格块不许改块级样式（会把表格改成段落并写盘）。 */
        const target = doc.blocks[bar.blockIndex]
        if (target === undefined || target.kind === 'table') return
        const blocks = doc.blocks.map((item, position) => (
          position === bar.blockIndex ? { ...item, kind } : item
        ))
        putDoc({ ...doc, blocks, editedAt: Date.now(), local: true })
      }

      const currentKind = (() => {
        const bar = state.docToolbar
        if (bar === null || bar === undefined || doc === null) return ''
        const block = doc.blocks[bar.blockIndex]
        return block === undefined ? '' : block.kind
      })()

      const openFromToolbar = (kind) => {        const bar = state.docToolbar
        if (bar === null || sessionId === null) return
        runtime.target = {
          kind: 'doc',
          path: DOC_PATH,
          blockIndex: bar.blockIndex,
          startChar: bar.startChar,
          endChar: bar.endChar,
          quote: bar.quote,
          ...(fileTargetExtra(shownDocRef.current, bar.startChar, bar.endChar) || {}),
          ...mdCellLocator(bar.blockIndex, bar.startChar, bar.endChar, bar.cell),
          docKey: shownKeyRef.current,
        }
        runtime.targetAt = Date.now()
        try {
          const selection = window.getSelection()
          if (selection !== null) selection.removeAllRanges()
        } catch (error) {
          /* 忽略 */
        }
        commit({
          surface: { sessionId, x: Math.max(8, Math.min(bar.x, window.innerWidth - 380)), y: Math.max(48, bar.y - 8), kind },
          docPending: { blockIndex: bar.blockIndex, startChar: bar.startChar, endChar: bar.endChar },
          docToolbar: null,
        })
      }

      /**
       * 表情条：点一下就是「用这句话表个态」，不弹输入框、不用再点发送。
       *
       * 走的是同一套批注通道（addAnnotation + deliver），所以回答会落在这句话旁边的批注里，
       * 和写了一段话的批注一模一样 —— 不再多造一条只有表情的平行通道。
       */
      const reactTo = (reaction, how) => {
        const bar = state.docToolbar
        if (bar === null || bar === undefined || sessionId === null || sessionId === '') return
        /* 0.136.6：Ctrl / ⌘ + 点击 = 只把「引文 → 表情 含义」那一行放进聊天输入框，**不发送、不建批注、不追踪回复、不高亮**（DSH 侧定的 (b)）。
           走槽位给的 inputActions.insertText（和发送批注同一个公开接口，只是不 submit）；写不进去就提示，不退到 setDraft（那会盖掉输入框里已有的字）。
           普通点击照旧走下面原来的发送路径，一个字都没改。 */
        if (how === 'insert') {
          const ok = insertReactionLine(reaction, bar.quote)
          try {
            const selection = window.getSelection()
            if (selection !== null) selection.removeAllRanges()
          } catch (error) { /* 清不掉选区不影响 */ }
          commit({ docToolbar: null, reanchorHint: ok ? '已放进输入框（没发送，也不记成批注）' : '没能放进输入框（输入框不可用），这次什么都没做' })
          return
        }
        const added = addAnnotation(sessionId, {
          target: 'doc',
          path: DOC_PATH,
          blockIndex: bar.blockIndex,
          startChar: bar.startChar,
          endChar: bar.endChar,
          quote: bar.quote,
          note: reaction.emoji + ' ' + reaction.meaning,
          ...(fileTargetExtra(shownDocRef.current, bar.startChar, bar.endChar) || {}),
          ...mdCellLocator(bar.blockIndex, bar.startChar, bar.endChar, bar.cell),
          docKey: shownKeyRef.current,
        })
        try {
          const selection = window.getSelection()
          if (selection !== null) selection.removeAllRanges()
        } catch (error) {
          /* 清不掉选区也不挡发送 */
        }
        commit({ docToolbar: null })
        const item = added === null || added === undefined ? null : added.item
        if (item !== null) {
          window.setTimeout(() => { deliver([item], sessionId) }, 140)
        }
      }

      /* 文档内查找：命中位置按「块序号 + 字符区间」算，渲染时当成一种特殊高亮。
         注意：这个 useMemo 必须放在下面那句 `if (!open) return null` 之前，否则 hook 数量随开关变化会崩。 */
      const findOpen = store.docFindOpen === true
      const findText = typeof store.docFind === 'string' ? store.docFind : ''
      const findAt = typeof store.docFindAt === 'number' ? store.docFindAt : 0
      const findHits = React.useMemo(() => {
        const query = findText.trim().toLowerCase()
        if (!findOpen || query === '') return []
        const source = viewing === null ? (store.doc === null ? [] : store.doc.blocks) : viewBlocks
        const out = []
        source.forEach((block, index) => {
          /* 0.135：表格块按 tablePlainText 找，命中区间才能画在对的格子上。 */
          const text = blockTextOf(block)
          const lower = text.toLowerCase()
          let from = lower.indexOf(query)
          while (from >= 0) {
            out.push({ blockIndex: index, from, to: from + query.length })
            from = lower.indexOf(query, from + query.length)
          }
        })
        return out
      }, [findOpen, findText, viewing === null ? '' : viewing.key, viewBlocks, store.doc])

      const blocks = doc === null ? [] : doc.blocks
      /* 正在看的那份文档的标识：历史版只显示属于它的批注，最新那份只显示它的（以及没有标识的旧数据）。 */
      const activeDocKey = viewing !== null
        ? viewing.key
        : (doc !== null && typeof doc.key === 'string' ? doc.key : '')
      /* 0.128.1：右键 / 工具条 / 表态这几个处理器是在 effect 里注册的长寿命闭包，
         直接读 activeDocKey / doc 会拿到旧值；全局 state.doc 又可能是别的会话的文档。
         所以每次渲染把「屏幕上这份」写进 ref（ref 本身在组件顶部声明），处理器从 ref 取。 */
      shownKeyRef.current = activeDocKey
      shownDocRef.current = doc
      /* 当前文档里能找到这句原文吗（用于「批注记在旧文档键上」的兜底）。 */
      /* 这句原文在当前文档里出现几次：0 / 1 / 多次。短于 8 字的一律当 0（避免「一句话」这种误挂）。 */
      const quoteHits = (quote) => {
        if (typeof quote !== 'string' || quote.length < 8) return 0
        let hits = 0
        for (const block of blocks) {
          if (typeof block.text !== 'string') continue
          let at = block.text.indexOf(quote)
          while (at >= 0) { hits += 1; at = block.text.indexOf(quote, at + 1) }
        }
        return hits
      }
      const marks = sessionId === null
        ? []
        : itemsOf(sessionId).filter((entry) => {
          if (entry.target !== 'doc' || entry.status === 'resolved') return false
          if (typeof entry.docKey === 'string' && entry.docKey !== '') {
            if (entry.docKey === activeDocKey) return true
            /* 文档从「聊天代码块」换成「磁盘文件」后键会变，旧批注的 docKey 对不上，
               于是整批从面板里消失。只要这句原文还在这份文档里，就当它是这份的。 */
            if (viewing !== null) return false
            /* 兜底只在「键族变了」时认（聊天块 ↔ 磁盘文件），并且要求引文够长且只出现一次。
               以前只比文字：另一份文档的「一句话」批注会挂到任何含这三个字的文档上。 */
            const entryIsFile = String(entry.docKey).indexOf('file:') === 0
            const activeIsFile = String(activeDocKey).indexOf('file:') === 0
            if (entryIsFile === activeIsFile) return false
            return quoteHits(entry.quote) === 1
          }
          return viewing === null
        })

      const marksSorted = marks.slice().sort((a, b) => (
        Number(a.blockIndex === undefined ? 0 : a.blockIndex) - Number(b.blockIndex === undefined ? 0 : b.blockIndex)
      ))

      const scrollToHit = (hit) => {
        const body = bodyRef.current
        if (body === null || hit === undefined || hit === null) return
        const element = body.querySelector('[data-block="' + String(hit.blockIndex) + '"]')
        if (element !== null) element.scrollIntoView({ block: 'center' })
      }

      /* 段落增删会移动后续段落的序号，批注的 blockIndex 必须跟着挪，否则全部错位。 */
      const shiftDocMarks = (fromIndex, delta, dropIndex) => {
        if (sessionId === null) return
        const key = doc !== null && typeof doc.key === 'string' ? doc.key : ''
        let changed = false
        const next = itemsOf(sessionId).map((entry) => {
          if (entry.target !== 'doc') return entry
          if (typeof entry.docKey === 'string' && entry.docKey !== '' && entry.docKey !== key) return entry
          if (typeof entry.blockIndex !== 'number') return entry
          if (dropIndex !== undefined && entry.blockIndex === dropIndex) {
            changed = true
            return { ...entry, status: 'resolved', resolvedAt: Date.now() }
          }
          if (entry.blockIndex > fromIndex) {
            changed = true
            return { ...entry, blockIndex: Math.max(0, entry.blockIndex + delta) }
          }
          return entry
        })
        if (changed) putItems(sessionId, next)
      }

      const insertBlockAfter = (index) => {
        if (doc === null) return
        const current = doc.blocks[index]
        const kind = current !== undefined && current.kind === 'li' ? 'li' : 'p'
        const fresh = { kind, text: '新的一段', runs: [{ text: '新的一段' }] }
        const blocks2 = doc.blocks.slice(0, index + 1).concat([fresh], doc.blocks.slice(index + 1))
        putDoc({ ...doc, blocks: blocks2, editedAt: Date.now(), local: true })
        shiftDocMarks(index, 1)
      }

      const dropBlock = (index) => {
        if (doc === null || doc.blocks.length <= 1) return
        putDoc({
          ...doc,
          blocks: doc.blocks.filter((item, position) => position !== index),
          editedAt: Date.now(),
          local: true,
        })
        shiftDocMarks(index, -1, index)
      }

      /** 从总览点一条：滚到那一句，再在它旁边开线程卡。 */
      const openThreadFor = (entry) => {
        const body = bodyRef.current
        const index = Number(entry.blockIndex === undefined ? 0 : entry.blockIndex)
        const target = body === null ? null : body.querySelector('[data-block="' + String(index) + '"]')
        if (target !== null) target.scrollIntoView({ block: 'center' })
        const rect = target === null ? null : target.getBoundingClientRect()
        commit({
          docDrawer: false,
          docThread: {
            entryId: entry.id,
            x: rect === null
              ? Math.max(8, window.innerWidth - 400)
              : Math.max(8, Math.min(rect.left, window.innerWidth - 360)),
            y: rect === null
              ? 120
              : Math.max(48, Math.min(rect.top + 16, window.innerHeight - 260)),
          },
        })
      }

      /** 段落右上角的批注标记：有几条、什么状态；点它打开对应线程。 */
      /* 0.139：点任务项的方框。逻辑都在组件外面的 taskToggleRun 里，这里只把「面板上正画着的那份」递过去。 */
      const toggleTask = (index) => {
        setTaskBusyAt(index)
        const done = () => setTaskBusyAt(-1)
        taskToggleRun({ sessionId, doc, index, viewing: viewing !== null, editing }).then(done, done)
      }
      const kidsOf = (block, index, children) => {
        const inBlock = placedMarks.filter(entry => entry.blockIndex === index)
        if (inBlock.length === 0) return children
        const status = inBlock.some(entry => entry.status === 'sent')
          ? 'sent'
          : (inBlock.some(entry => entry.status === 'answered') ? 'answered' : 'queued')
        const newest = inBlock.slice().sort((a, b) => (
          String(b.createdAt).localeCompare(String(a.createdAt))
        ))[0]
        /* 这一段里有「原文被改掉、定位不到」的批注：角标标橙，和卡片上的橙红一致。
           正文里已经没有可上色的文字（引文不在），所以只能标在段落上。 */
        const lostCount = inBlock.filter(entry => entry.target === 'doc'
          && quoteInDocBlocks(isFileDoc(doc) ? fileDocBlocks(doc) : blocks, entry.quote) !== true).length
        return [
          ...children,
          h('span', {
            key: 'mark',
            className: 'dsha-block-mark',
            'data-status': status,
            'data-lost': lostCount > 0 ? '1' : undefined,
            title: String(inBlock.length) + ' 条批注'
              + (lostCount > 0 ? '（' + String(lostCount) + ' 条原文已改，定位失效）' : '')
              + ' · 点开看',
            onClick: (event) => {
              event.stopPropagation()
              const rect = event.currentTarget.getBoundingClientRect()
              commit({
                docThread: {
                  entryId: newest.id,
                  x: Math.max(8, Math.min(rect.left - 300, window.innerWidth - 360)),
                  y: Math.max(48, Math.min(rect.bottom + 8, window.innerHeight - 260)),
                },
              })
            },
          }, String(inBlock.length)),
        ]
      }

      /* 段号错位（整篇重导、消息删掉再重发）时，原句可能被切到了**别的段**：
         先在全文里找唯一命中，找到了就把高亮画到那一段去 —— 这样删消息重发也不会让高亮消失。 */
      const relocated = React.useMemo(() => {
        const out = new Map()
        /* 看历史版时不搬：那时显示的不是 blocks 这份，搬过去只会搬错。 */
        if (viewing !== null) return out
        /* 0.135：表格块用 tablePlainText（和偏移同一口径）。 */
        const texts = blocks.map(block => blockTextOf(block))
        if (texts.length === 0 || !Array.isArray(marks)) return out
        marks.forEach((entry) => {
          const quote = typeof entry.quote === 'string' ? entry.quote : ''
          if (quote === '') return
          const from = typeof entry.startChar === 'number' ? entry.startChar : 0
          const to = typeof entry.endChar === 'number' ? entry.endChar : 0
          const own = texts[entry.blockIndex]
          /* 自己那段里偏移就对得上，不用搬。 */
          if (typeof own === 'string' && own.slice(from, to) === quote) return
          if (typeof own === 'string' && own.indexOf(quote) >= 0) return
          /* 原段里能宽松认出（改了几个字）也不搬：段落已知，别去全局找更像的句子。 */
          if (typeof own === 'string' && fuzzyQuoteInBlock(own, quote, true) !== null) return
          let hitBlock = -1
          let hitAt = -1
          let hits = 0
          texts.forEach((text, order) => {
            let at = text.indexOf(quote)
            while (at >= 0) {
              hits += 1
              hitBlock = order
              hitAt = at
              at = text.indexOf(quote, at + 1)
            }
          })
          if (hits === 1) {
            out.set(entry.id, { blockIndex: hitBlock, from: hitAt, to: hitAt + quote.length })
            return
          }
          /* 逐字找不到（原文被改过）：跨段比模糊相似度，唯一最佳且够像才搬。 */
          if (hits > 1) return
          let bestBlock = -1
          let bestSpan = null
          let bestRatio = 0
          let tie = false
          /* 短句（只划了几个字）也能搬，但要求：覆盖率 ≥80% 且全库只有一段命得中。 */
          const shortQuote = quote.trim().length < 8
          let matchedBlocks = 0
          texts.forEach((text, order) => {
            const span = fuzzyQuoteInBlock(text, quote)
            if (span === null) return
            matchedBlocks += 1
            const ratio = span.length / quote.trim().length
            if (ratio > bestRatio) {
              bestRatio = ratio
              bestSpan = span
              bestBlock = order
              tie = false
            } else if (ratio === bestRatio) {
              tie = true
            }
          })
          if (bestSpan === null || tie) return
          if (shortQuote === true && (bestRatio < 0.8 || matchedBlocks !== 1)) return
          out.set(entry.id, { blockIndex: bestBlock, from: bestSpan.from, to: bestSpan.to })
        })
        return out
      }, [marks, blocks, viewing])

      /* 搬过的位置**写回存储**：以前只在内存里搬，刷新一次又回到错位状态，
         用户看到的现象就是「隔天回来高亮全没了」。这里有三个护栏：
         ① 只有真的搬动了才写；② 同一批只写一次（签名比对）；③ 400ms 防抖。 */
      const relocatedSavedRef = React.useRef('')
      React.useEffect(() => {
        if (sessionId === null || relocated.size === 0) return undefined
        const signature = [...relocated.keys()].sort().join(',') + '|' + String(blocks.length)
        if (relocatedSavedRef.current === signature) return undefined
        const timer = window.setTimeout(() => {
          relocatedSavedRef.current = signature
          try {
            const current = itemsOf(sessionId)
            let changed = false
            const next = current.map((entry) => {
              const moved = relocated.get(entry.id)
              if (moved === undefined) return entry
              if (entry.target !== 'doc') return entry
              if (entry.blockIndex === moved.blockIndex && entry.startChar === moved.from && entry.endChar === moved.to) return entry
              changed = true
              /* 只补空值，绝不把别的文档的批注改写成当前文档 —— 改写了就永久污染，重启也带着。 */
              return { ...entry, blockIndex: moved.blockIndex, startChar: moved.from, endChar: moved.to, docKey: (typeof entry.docKey === 'string' && entry.docKey !== '') ? entry.docKey : activeDocKey }
            })
            if (changed) putItems(sessionId, next)
          } catch (error) {
            /* 写回失败不影响显示，下一轮再试 */
          }
        }, 400)
        return () => window.clearTimeout(timer)
      }, [relocated, blocks, sessionId, activeDocKey])

      /* 搬过的批注用一个「修正了位置」的列表：高亮、段尾标记、点击都要用同一份，
         否则会出现「绿点画在旧段上、句子点不进批注卡」这种自相矛盾的状态。 */
      const placedMarks = React.useMemo(() => {
        if (relocated.size === 0) return marks
        return marks.map((entry) => {
          const moved = relocated.get(entry.id)
          if (moved === undefined) return entry
          return { ...entry, blockIndex: moved.blockIndex, startChar: moved.from, endChar: moved.to }
        })
      }, [marks, relocated])

      /* ⚠ 早退必须在这个组件的**所有** hook 之后。
         以前它放在上面（relocated / useRef / useEffect / placedMarks 之前），
         面板一打开 hook 数量就比上一次多，React 抛 #310
         （Rendered more hooks than during the previous render），
         整个组件被宿主当成「渲染失败」吞掉 —— 界面上就是点了「文档」什么都不出现，
         槽位里 annotate-doc 显示 active:false（2026-11-26 实机定位到）。 */
      if (!open) return null

      /* 单块兜底：某一块（新语法/旧存档）渲染抛错时只显示一行提示，
         不让整块面板被 slot 边界替换成空白（0.72 就是这么整片白掉的）。 */
      const renderBlockSafe = (block, index, plain) => {
        try {
          return renderBlock(block, index, plain)
        } catch (error) {
          const message = String(error === null || error === undefined ? '' : (error.message === undefined ? error : error.message))
          return h('div', {
            key: 'b' + String(index),
            className: 'dsha-doc-p dsha-fig-bad',
            'data-block': String(index),
            title: message,
          }, '这一段渲染失败（' + String(block === null || block === undefined ? '?' : block.kind) + '）：' + message.slice(0, 80))
        }
      }

      const renderBlock = (block, index, plain) => {
        const readOnly = plain === true
        /* 图卡没有可批注的文字，直接画；编辑模式下也一样（不能把 SVG 当正文改）。 */
        if (block.kind === 'svg') return renderSvgFigure(block, index)
        /* 水平线是空元素：React 不允许它带 children（error #137），所以单独早返回。 */
        if (block.kind === 'hr') {
          return h('hr', { key: 'b' + String(index), className: 'dsha-doc-hr', 'data-block': String(index) })
        }
        /* 0.135：表格块参与批注——偏移、引文、高亮都按 tablePlainText 的口径（格之间 ` | `、行之间换行）。
           空表格（拆不出行）照旧退回一段纯文本，不带 data-block，不能批注。 */
        const isTable = block.kind === 'table'
        if (isTable && tableRowsOf(block).length === 0) return h('div', { key: 'b' + String(index), className: 'dsha-doc-p' }, String(block.text === undefined ? '' : block.text))
        const blockText = blockTextOf(block)
        /* 高亮前先核对原句：整篇重导、编辑改字之后旧的偏移会挂到别的句子上。
           对不上就在这一段里反查，唯一命中才纠正；多处命中或找不到就不画区间（段右角标记还在）。 */
        const ranges = (readOnly || editing) ? [] : placedMarks
          .filter(entry => entry.blockIndex === index)
          .map((entry) => {
            const quote = typeof entry.quote === 'string' ? entry.quote : ''
            let from = typeof entry.startChar === 'number' ? entry.startChar : 0
            let to = typeof entry.endChar === 'number' ? entry.endChar : 0
            let shifted = false
            if (quote !== '' && blockText.slice(from, to) !== quote) {
              const at = blockText.indexOf(quote)
              if (at >= 0 && blockText.indexOf(quote, at + 1) < 0) {
                from = at
                to = at + quote.length
                shifted = true
              } else {
                /* 逐字对不上：用「最长公共子串」当锚点，把区间落在被改的那句上
                   （以前用模糊匹配的原始跨度，常常长一倍，整段都被涂橙——2026-11-26 用户反馈）。 */
                const anchored = anchorSpanFor(blockText, quote)
                if (anchored !== null) {
                  from = anchored.from
                  to = anchored.to
                  shifted = true
                } else {
                  const moved = relocated.get(entry.id)
                  if (moved === undefined || moved.blockIndex !== index) return null
                  const widths = Math.max(quote.trim().length, 1)
                  return {
                    id: entry.id,
                    from: moved.from,
                    to: Math.min(blockText.length, moved.from + widths),
                    status: entry.status,
                    shifted: true,
                  }
                }
              }
            }
            return { id: entry.id, from, to, status: entry.status, shifted }
          })
          .filter(item => item !== null)
        const pending = store.docPending
        if (!readOnly && pending !== null && pending !== undefined && pending.blockIndex === index) {
          ranges.push({
            id: '__pending__',
            from: pending.startChar,
            to: pending.endChar,
            status: 'pending',
          })
        }
        /* 查找命中：当成第三种高亮叠上去（搜索框打开时）。 */
        if (!editing && findHits.length > 0) {
          findHits.forEach((hit, order) => {
            if (hit.blockIndex !== index) return
            ranges.push({
              id: '__find' + String(order),
              from: hit.from,
              to: hit.to,
              status: order === findAt ? 'find-on' : 'find',
            })
          })
        }
        const pieces = isTable ? [] : composePieces(block, ranges)
        /* 「这段文字被改过」按**区间表**判定，不再依赖 piece.shifted 透传：
           只要某条批注在这个块里的 from/to 与它记录的偏移不一致（或它落进了模糊匹配分支），
           就算改过 —— 这是最后一道保险，前面几层任何一层丢了标记都能兜住。 */
        const shiftedIds = new Set()
        for (const range of ranges) {
          if (range.shifted === true) {
            shiftedIds.add(range.id)
            continue
          }
          const owner = placedMarks.find(entry => entry.id === range.id)
          if (owner === undefined) continue
          const quote = typeof owner.quote === 'string' ? owner.quote : ''
          const storedFrom = typeof owner.startChar === 'number' ? owner.startChar : 0
          const storedTo = typeof owner.endChar === 'number' ? owner.endChar : 0
          if (quote !== '' && (range.from !== storedFrom || range.to !== storedTo)) shiftedIds.add(range.id)
        }
        const pieceNode = (piece) => {
          const style = {
            fontWeight: piece.style.bold ? 700 : undefined,
            fontStyle: piece.style.italic ? 'italic' : undefined,
            textDecoration: [piece.style.strike ? 'line-through' : '', piece.style.href === null ? '' : 'underline']
              .filter(part => part !== '').join(' ') || undefined,
            color: piece.style.color === null ? undefined : piece.style.color,
            fontFamily: piece.style.code ? 'ui-monospace,Consolas,monospace' : undefined,
            background: piece.style.code ? 'var(--dsha-code-bg, rgba(127,127,127,.18))' : undefined,
            borderRadius: piece.style.code ? 'var(--dsha-code-radius, 3px)' : undefined,
            padding: piece.style.code ? '1px 2px' : undefined,
          }
          const content = piece.style.href === null
            ? piece.text
            : h('a', {
              href: piece.style.href,
              target: '_blank',
              rel: 'noreferrer',
              style: { color: 'var(--dsw-alias-brand-primary, #8aa0ff)', textDecoration: 'underline' },
              onClick: event => event.preventDefault(),
            }, piece.text)
          const shifted = piece.shifted === true || (piece.mark !== undefined && shiftedIds.has(piece.mark))
          if (piece.mark === undefined) return h('span', { key: piece.key, style }, content)
          /* 位置是「认回来的」→ 橙色底用**内联样式**直接压过去：
             CSS 里靠 [data-shifted] 覆盖 [data-status] 一旦顺序或特异性不对就失效（0.93 实测还是绿）。 */
          /* 橙色用 0.95 那一档：用户实测「刚才那个颜色刚好」，0.96 调深了反而过了。 */
          const marked = shifted === true
            ? {
              ...style,
              background: 'rgba(255,170,90,.34)',
              boxShadow: 'inset 0 -2px 0 rgba(255,140,50,.95)',
              borderRadius: '3px',
            }
            : style
          return h('span', {
            key: piece.key,
            className: 'dsha-doc-span',
            'data-status': piece.status,
            'data-shifted': shifted === true ? '1' : undefined,
            'data-mark': piece.mark,
            /* 0.130.1：高亮能点开线程卡，但以前看不出来能点——给个提示。 */
            title: piece.mark === undefined || piece.mark === null || piece.mark === '__pending__' ? undefined : '点开看这条批注',
            style: marked,
          }, content)
        }
        const children = pieces.map(pieceNode)
        /* 0.135：表格——把块级区间切到每一格，每格用自己的 runs 切片、复用同一个 pieceNode 画高亮；
           外层带 data-block（拖选 / 右键能定位到块）+ data-block-kind="table"（offsetsInBlock / blockPlainText 按表格口径算），角标照旧挂在块尾。 */
        if (isTable) {
          const cells = tableCellsOf(block)
          const byCell = tableRangesByCell(cells, ranges)
          const cellNode = (cell, r, c) => h(cell.head ? 'th' : 'td', { key: String(c) },
            composePieces({ runs: cell.runs, text: cell.text }, byCell[r][c].ranges).map(pieceNode))
          const tableEl = h('table', { key: 'table', className: 'dsha-doc-table' },
            h('thead', null, h('tr', null, cells[0].map((cell, c) => cellNode(cell, 0, c)))),
            h('tbody', null, cells.slice(1).map((row, i) => h('tr', { key: String(i) }, row.map((cell, c) => cellNode(cell, i + 1, c))))))
          return h('div', { key: 'b' + String(index), className: 'dsha-doc-table-wrap', 'data-block': String(index), 'data-block-kind': 'table' },
            kidsOf(block, index, [tableEl]))
        }
        const tag = block.kind === 'h1' ? 'h1'
          : block.kind === 'h2' ? 'h2'
            : block.kind === 'h3' ? 'h3'
              : block.kind === 'h4' ? 'h4'
                : block.kind === 'h5' ? 'h5'
                  : block.kind === 'h6' ? 'h6'
                    : block.kind === 'li' ? 'li'
                        : block.kind === 'quote' ? 'blockquote'
                          : block.kind === 'code' ? 'pre' : 'p'
        if (editing && !readOnly) {
          return h(React.Fragment, { key: 'b' + String(index) },
            h(tag, {
              'data-block': String(index),
              className: 'dsha-doc-' + block.kind + ' dsha-doc-editable',
              contentEditable: true,
              suppressContentEditableWarning: true,
              onBlur: (event) => {
                /* 从 DOM 解析回 runs：粗体、行内码、链接在编辑后仍然保留。 */
                const parsed = runsFromDom(event.currentTarget)
                if (parsed.text.trim() === '' || parsed.text === block.text || doc === null) return
                putDoc({
                  ...doc,
                  blocks: doc.blocks.map((item, position) => (
                    position === index
                      ? { ...item, text: parsed.text, runs: parsed.runs }
                      : item
                  )),
                  editedAt: Date.now(),
                  local: true,
                })
              },
            }, children),
            h('div', { className: 'dsha-blk-tools' },
              h('button', {
                type: 'button',
                title: '在这一段后面插一段',
                onClick: () => insertBlockAfter(index),
              }, '＋ 插一段'),
              h('button', {
                type: 'button',
                title: '删掉这一段（连带这一段的批注）',
                onClick: () => dropBlock(index),
              }, '删掉这段')))
        }
        /* 列表的编号 / 方框 / 层级都用 data-* + CSS 伪元素画：
           塞进正文（以前任务项的 ✓ 就是这么干的）会让 DOM 文本比 block.text 多一个字，
           划句偏移就整体错一格。 */
        const liAttrs = {}
        if (block.kind === 'li') {
          if (typeof block.num === 'number') liAttrs['data-num'] = String(block.num)
          if (block.task === 'open' || block.task === 'done') liAttrs['data-task'] = block.task
          if (typeof block.depth === 'number' && block.depth > 0) liAttrs['data-depth'] = String(block.depth)
        }
        if (block.kind === 'code' && typeof block.lang === 'string' && block.lang !== '') liAttrs['data-lang'] = block.lang
        /* 段落级橙色标记已撤：用户实测「整段发橙」观感不好，失效只靠右上角角标表达。 */
        const staleAttrs = {}
        /* 0.139：任务项的方框是个能点的按钮，排在这一行的最前面。里面没有文字（符号用 CSS 画），所以这一行的 DOM 文本
           还是 block.text，划句偏移不变；按钮自己不可选、按下时不动现有选区，行里的字照常能划。历史版里也画，点了会提示不能勾。 */
        const taskBox = block.kind === 'li' && (block.task === 'open' || block.task === 'done')
          ? h('button', {
            key: 'task',
            type: 'button',
            className: 'dsha-task-box',
            'data-dsha-task': String(index),
            'data-state': block.task,
            'data-busy': taskBusyAt === index && readOnly !== true ? '1' : undefined,
            'data-readonly': readOnly === true ? '1' : undefined,
            'aria-pressed': block.task === 'done' ? 'true' : 'false',
            'aria-label': block.task === 'done' ? '已完成，点一下改回未完成' : '未完成，点一下记为完成',
            title: readOnly === true ? '只读视图里不能勾：先点上面的「回到最新」' : (block.task === 'done' ? '已完成 · 点一下改回未完成' : '点一下记为完成'),
            onMouseDown: (event) => { event.preventDefault(); event.stopPropagation() },
            onMouseUp: (event) => { event.stopPropagation() },
            onClick: (event) => { event.preventDefault(); event.stopPropagation(); toggleTask(index) },
          })
          : null
        if (taskBox !== null) liAttrs['data-task-box'] = '1'
        const lineKids = taskBox === null ? children : [taskBox, ...children]
        if (readOnly) {
          return h(tag, { key: 'v' + String(index), className: 'dsha-doc-' + block.kind, ...liAttrs, ...staleAttrs }, lineKids)
        }
        return h(tag, { key: 'b' + String(index), 'data-block': String(index), className: 'dsha-doc-' + block.kind, ...liAttrs, ...staleAttrs }, kidsOf(block, index, lineKids))
      }

      return h('div', {
        className: embedded ? 'dsha-doc dsha-doc-embedded' : (wide ? 'dsha-doc dsha-doc-wide' : 'dsha-doc'),
        role: 'dialog',        'aria-label': '对话文档',
        ref: rootRef,
        style: docBox === null
          ? { '--dsha-doc-size': String(fontSize) + 'px' }
          : {
            '--dsha-doc-size': String(fontSize) + 'px',
            left: String(docBox.x) + 'px',
            top: String(docBox.y) + 'px',
            width: String(docBox.w) + 'px',
            height: String(docBox.h) + 'px',
          },
      },
        embedded
          ? null
          : h('div', {
            className: 'dsha-doc-head',
            onPointerDown: startBoxMove,
          },
            /* 关闭放左边：右边是窗口自己的最小化/关闭，也会抢走点击 */
            h('button', {
              type: 'button',
              className: 'dsha-mini dsha-mini-on',
              title: '关掉这个面板（Esc）',
              /* 以前只关一把锁：浮层是用 docOpen 打开的，点「收起」却去关 docWide，所以点了没反应。
                 现在三把都关（含"从侧栏拖出来"的临时标记）。 */
              onClick: () => commit({ docOpen: false, docWide: false, docDetached: false }),
            }, wide ? '‹ 收起' : '关闭'),
            h('span', { className: 'dsha-title' }, '对话文档'),
            h('span', { className: 'dsha-hint' }, marks.length > 0 ? String(marks.length) + ' 条批注' : '暂无批注'),
            /* 反向出口：窗口开着但停靠关着时，给一颗「⇥ 停靠」，不用去设置页里翻。 */
            (wide && store.dockDocTab !== true)
              ? h('button', {
                  type: 'button',
                  className: 'dsha-mini dsha-mini-on',
                  title: '把文档放回右侧栏（等价于在设置里打开「文档停靠在右侧栏」；没装 dsh-better-sidebar 时会还回到窗口）',
                  onClick: () => {
                    try { writePluginConfig({ dockDocTab: true }) } catch (error) { /* 宿主没接就只改本地 */ }
                    commit({ dockDocTab: true, docOpen: false, docWide: false, docDetached: false })
                  },
                }, '⇥ 停靠')
              : null,
            h('div', { className: 'dsha-spacer' }),
            wide ? h('span', { className: 'dsha-hint' }, '拖标题栏移动 · 拖边角改大小') : null,
          ),
        h('div', {
          className: 'dsha-doc-bar',
          ref: barRef,
          'data-narrow': barNarrow ? '1' : undefined,
        },
          h('div', { className: 'dsha-doc-bar-inner' },
          embedded
            ? h('button', {
                type: 'button',
                className: 'dsha-mini dsha-mini-on',
                title: '把文档拖出来：变成可以拖动、拉边的独立窗口（不影响停靠设置）',
                /* 「拖出来」= 关掉停靠设置 + 开独立窗口：保证只有一份在跑。 */
                onClick: () => {
                  try { writePluginConfig({ dockDocTab: false }) } catch (error) { /* 宿主没接就只改本地 */ }
                  commit({ dockDocTab: false, docOpen: true, docDetached: false })
                },
              }, '⇱ 窗口')
            : null,
          h('div', { className: 'dsha-nav' },
            h('button', {
              type: 'button',
              className: navOpen ? 'dsha-mini dsha-mini-on' : 'dsha-mini',
              title: '这个对话里的所有文档',
              onClick: () => setNavOpen(value => !value),
            },
              /* 文件名并进按钮内部：整条（份数 + 文件名 + ▾）都可点，打开同一个下拉。 */
              h('span', { className: 'dsha-doc-count' }, String(docs.length + extraFiles.length) + ' 份'),
              (doc === null || doc === undefined ? '' : fileNameOfKey(doc.key)) === ''
                ? null
                : h('span', { className: 'dsha-doc-file' }, fileNameOfKey(doc.key)),
              h('span', { className: 'dsha-doc-caret' }, '▾')),
            /* 左侧那个「✎ 批注」按钮在聊天标题栏，常被别的层盖住点不动；
               这里再给一个入口，位置在文档栏，肯定点得到。 */
            h('button', {
              type: 'button',
              className: 'dsha-mini',
              title: '开/关这份文档的批注列表（只算文档上的批注）',
              /* 抽屉从 top:40 铺到底，会盖住文档栏这一行，所以按钮自己抬到抽屉之上。 */
              style: { position: 'relative', zIndex: 96 },
              /* 标记：抽屉的「点外面就关」要放行这个按钮，否则先关再开 = 怎么都关不掉。 */
              'data-dsha-drawer-toggle': '1',
              onClick: () => commit({ docDrawer: state.docDrawer === true ? false : true }),
            }, '✎ 批注 ' + String(marks.length)),
            /* 0.140：「等你检查 N」——眼前这份文档里那一节还有几项没勾（只读视图里数的是眼前那一份）。没有那一节就不画。
               点一下跳到那一节（用户自己点的才跳；内容变了不会自己滚）。 */
            (() => {
              const pending = reviewPending(viewing === null ? blocks : viewBlocks)
              const badge = reviewBadge(pending)
              if (badge === null) return null
              return h('button', {
                type: 'button',
                className: 'dsha-review-badge',
                'data-open': pending.open === 0 ? '0' : '1',
                title: badge.title,
                onClick: () => {
                  try {
                    const body = bodyRef.current
                    const target = body === null || body === undefined ? null
                      : (viewing === null ? body.querySelector('[data-block="' + String(pending.at) + '"]') : body.querySelectorAll('h1,h2,h3,h4,h5,h6')[viewBlocks.slice(0, pending.at).filter(one => /^h[1-6]$/u.test(String(one.kind))).length])
                    if (target !== null && target !== undefined) target.scrollIntoView({ block: 'start', behavior: 'smooth' })
                  } catch (error) { /* 跳不过去就算了 */ }
                },
              }, badge.text)
            })(),
            navOpen
              ? h('div', { className: 'dsha-nav-menu' },
                /* 0.126 · UI ①b：分节标题（文档 / 其它文件 / 设置），一眼看出下拉里有几类东西。 */
                h('div', { key: 'lbl-docs', className: 'dsha-nav-label' }, '本会话文档', h('span', { className: 'dsha-nav-label-n' }, String(groups.length))),
                groups.map((group) => {
                  const newest = group.versions[0]
                  /* 0.138.1：「这一行是不是面板正显示的那份」跟着面板走（navCurrentKey），不再认「按时间排第一的那条」。 */
                  const currentKey = navCurrentKey(doc, docs)
                  const active = (pick === '' && newest.key === currentKey)
                    || group.versions.some(entry => entry.key === pick)
                  const expanded = openGroup === group.title && group.versions.length > 1
                  return h('div', { key: group.title, className: 'dsha-nav-group' },
                    h('div', {
                      className: 'dsha-nav-item',
                      'data-on': active ? '1' : '0',
                      onClick: () => {
                        /* 0.115：正看着 txt/csv 时点「最新」那份 md，要把文件视图放下，由库兜底显示最新 md。 */
                        const leaveFile = isFileDoc(state.doc) ? { doc: null } : {}
                        const snapshot = viewPatch(sessionId, { key: newest.key, text: newest.text, title: group.title, sid: sessionId })
                        /* 0.139.3：清单里每点一下留一行——面板是怎么进只读视图的，以前日志里看不出来。 */
                        try { logLine('清单 点开 [' + sessionTail(sessionId) + '] ' + String(newest.key) + ' → ' + (navRowAction(newest.key, currentKey) === 'current' ? '就是当前这份' : (state.docEditing !== true && navRowFile(newest.key, sessionId) !== '' ? '打开文件' : '只读显示'))) } catch (error) { /* 忽略 */ }
                        const openFile = navRowAction(newest.key, currentKey) === 'current' || state.docEditing === true ? '' : navRowFile(newest.key, sessionId)
                        if (navRowAction(newest.key, currentKey) === 'current') {
                          commit({ ...viewPatch(sessionId, null), ...leaveFile }, true)
                        } else if (openFile !== '') {
                          /* 0.139.3：点的是本会话目录里的另一份 md 文件 → 真的打开它（成为当前文档：能勾清单、能改、跟着磁盘变）。
                             以前是只读显示库里存的那份——用户点开另一份清单去勾方框，每一下都被「只读」拒掉。
                             文件读不到（被挪走了）就退回只读显示库里那份，openSessionFile 会在面板上说明原因。 */
                          openSessionFile(sessionId, openFile).then((ok) => { if (ok !== true) commit(snapshot, true) }, () => commit(snapshot, true))
                        } else {
                          commit(snapshot, true)
                        }
                        setNavOpen(false)
                      },
                    },
                      group.versions.length > 1
                        ? h('span', {
                          className: 'dsha-nav-caret',
                          title: '展开历史版本',
                          onClick: (event) => {
                            event.stopPropagation()
                            setOpenGroup(expanded ? '' : group.title)
                          },
                        }, expanded ? '▾' : '▸')
                        : null,
                      h('span', { className: 'dsha-nav-ico' }, typeIconOf(group.title)),
                      h('span', null, group.title),
                      group.versions.length > 1
                        ? h('span', { className: 'dsha-nav-meta' }, String(group.versions.length) + ' 版')
                        : null,
                      newest.key === currentKey
                        ? h('span', { className: 'dsha-nav-badge' }, doc === null || doc === undefined || isFileDoc(doc) ? '最新' : '当前')
                        : null),
                    expanded
                      ? group.versions.map((entry, number) => h('div', {
                        key: entry.key,
                        className: 'dsha-nav-item',
                        'data-version': '1',
                        'data-on': pick === entry.key ? '1' : '0',
                        onClick: () => {
                          /* 选历史版时把正文一起快照下来：轮询重导、库条目被替换都不会把它弹走。
                             以前只记 key，下一拍库里对不上就自动回最新，表现是「闪一下又跳回来」。 */
                          try { logLine('清单 点开 [' + sessionTail(sessionId) + '] ' + String(entry.key) + ' → 只读显示（历史版本）') } catch (error) { /* 忽略 */ }
                          commit(viewPatch(sessionId, { key: entry.key, text: entry.text, title: group.title, sid: sessionId }), true)
                          setNavOpen(false)
                        },
                      },
                        h('span', null, '第 ' + String(group.versions.length - number) + ' 版 · ' + whenText(entry.at)),
                        number === 0
                          ? h('span', { className: 'dsha-nav-badge' }, '最新')
                          : null))
                      : null)
                }),
                /* 0.115：本会话目录里的其它文件（txt / 代码 / csv；xlsx 等列出来但提示暂不支持预览）。 */
                /* 0.140.2：清单没拿到 → 这一段照样画出来，说明原因（以前整段不画，像是没有这个功能）。 */
                extraFail === ''
                  ? null
                  : h('div', { key: 'sep-files-fail', className: 'dsha-nav-sep' }),
                extraFail === ''
                  ? null
                  : h('div', { key: 'lbl-files-fail', className: 'dsha-nav-label' }, '其它文件'),
                extraFail === ''
                  ? null
                  : h('div', { key: 'files-fail', className: 'dsha-nav-item', role: 'status', title: extraFail, style: { cursor: 'default' } },
                    h('span', null, '没读到其它文件的清单（' + extraFail + '）。关掉再打开这个下拉会重试')),
                extraFiles.length === 0
                  ? null
                  : h('div', { key: 'sep-files', className: 'dsha-nav-sep' }),
                extraFiles.length === 0
                  ? null
                  : h('div', { key: 'lbl-files', className: 'dsha-nav-label' }, '其它文件', h('span', { className: 'dsha-nav-label-n' }, String(extraFiles.length))),
                extraFiles.map(item => h('div', {
                  key: 'f:' + item.file,
                  className: 'dsha-nav-item',
                  'data-on': doc !== null && doc !== undefined && doc.key === 'file:' + sessionTail(sessionId) + '/' + item.file ? '1' : '0',
                  title: item.supported ? '打开 ' + item.file : item.file + '（暂不支持预览）',
                  onClick: () => {
                    void openSessionFile(sessionId, item.file)
                    setNavOpen(false)
                  },
                },
                  h('span', { className: 'dsha-nav-ico' }, typeIconOf(item.file)),
                  h('span', null, item.file),
                  item.supported
                    ? null
                    : h('span', { className: 'dsha-nav-meta' }, '不支持预览'))),
                /* ---- 分割线：上面是文档列表，下面是设置项（0.105 按用户要求分开） ---- */
                h('div', { key: 'sep-list', className: 'dsha-nav-sep' }),
                h('div', { key: 'lbl-set', className: 'dsha-nav-label' }, '设置'),
                h('div', {
                  key: 'auto-doc',
                  className: 'dsha-nav-item',
                  title: '这个会话第一次出现文档时，自动把「文档」页签推出来',
                  onClick: () => {
                    const next = store.autoDoc === false
                    commit({ autoDoc: next, autoDocLocal: true }, true)
                    writePluginConfig({ autoOpenDoc: next })
                  },
                },
                  h('span', null, '文档出现时自动打开'),
                  h('span', { className: 'dsha-nav-meta', 'data-on': store.autoDoc === false ? '0' : '1' },
                    store.autoDoc === false ? '关' : '开')),
                /* 0.131 · ⑥：better-sidebar 编辑器预览里的行内代码用中性灰底（和本插件正文一致）。只存本地；
                   待宿主：能重启那轮补 Config 同名字段，Config 优先。 */
                h('div', {
                  key: 'idec-gray',
                  className: 'dsha-nav-item',
                  title: '把右侧编辑器（better-sidebar）预览里的行内代码统一成和这里一样的中性灰底；关掉就恢复它自己的配色',
                  onClick: () => {
                    /* 0.132：本地改 + 同步写进 Config（codeGrayBg），两边不会打架；宿主没接就只改本地。 */
                    const next = store.idecGray === false
                    commit({ idecGray: next, idecGrayLocal: true }, true)
                    writePluginConfig({ codeGrayBg: next })
                  },
                },
                  h('span', null, '编辑器预览的行内代码用灰底'),
                  h('span', { className: 'dsha-nav-meta', 'data-on': store.idecGray === false ? '0' : '1' },
                    store.idecGray === false ? '关' : '开')),
                h('div', {
                  key: 'doc-dir',
                  className: 'dsha-nav-item',
                  title: '文档落在哪里：默认是 ${DSH_HOME}/annotate-docs/<会话尾8位>/；点这里用资源管理器打开',
                  onClick: () => {
                    try {
                      void fetch('/annotate-doc/open', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({}),
                      }).catch(() => {})
                    } catch (error) { /* 打不开就算了 */ }
                    setNavOpen(false)
                  },
                },
                  h('span', null, '文档目录'),
                  h('span', { className: 'dsha-nav-meta' }, '默认 ▸')),
                h('div', {
                  key: 'open-editor',
                  className: 'dsha-nav-item',
                  title: '用右侧的编辑器（better-sidebar）打开这份文档，直接改字；改完面板会自动跟上',
                  onClick: () => {
                    void (async () => {
                      try {
                        const one = await fetch('/annotate-doc/latest?sid=' + encodeURIComponent(sessionId)).then(response => response.json())
                        if (one === null || one.ok !== true || typeof one.path !== 'string' || one.path === '') return
                        openInSidebar(one.path)
                      } catch (error) { /* 打不开就算了 */ }
                    })()
                    setNavOpen(false)
                  },
                }, '在编辑器里打开'),
                /* 0.138 · B15：从其它会话导入——**先列清单，挑了再拷**。以前一点就把所有别的会话目录里的 .md 全拷进来。 */
                rescue === null
                  ? h('div', {
                    key: 'rescue',
                    className: 'dsha-nav-item',
                    title: '会话 id 变化（重启/续话）后，旧目录里的文档会看不到；点这里列出其它会话目录里的 .md，勾选要的再导入（只增不删、同名不覆盖）',
                    onClick: () => {
                      void (async () => {
                        let data = null
                        try {
                          data = await fetch('/annotate-doc/rescue-list?sid=' + encodeURIComponent(sessionId)).then(response => response.json())
                        } catch (error) {
                          data = null
                        }
                        const rows = rescueRows(data)
                        if (rows === null) {
                          window.alert('列不出来：连不上宿主，或宿主还没重载到 0.138')
                          return
                        }
                        if (rows.length === 0) {
                          window.alert('其它会话目录里没有文档可以导入。')
                          return
                        }
                        setRescue({ rows, busy: false })
                      })()
                    },
                  }, '从其它会话导入文档…')
                  : h('div', { key: 'rescue-box', className: 'dsha-nav-rescue', onClick: event => event.stopPropagation() },
                    h('div', { className: 'dsha-nav-label' }, '勾选要导入的文档', h('span', { className: 'dsha-nav-label-n' }, String(rescue.rows.filter(row => row.on === true).length) + ' / ' + String(rescue.rows.length))),
                    rescue.rows.map((row, index) => h('label', {
                      key: row.folder + '/' + row.file,
                      className: 'dsha-nav-item',
                      title: row.exists === true ? '本会话已经有同名文件，导入时会跳过（不覆盖）' : '来自会话目录 ' + row.folder,
                    },
                      h('input', {
                        type: 'checkbox',
                        checked: row.on === true,
                        disabled: row.exists === true || rescue.busy === true,
                        onChange: event => setRescue({ ...rescue, rows: rescue.rows.map((one, at) => (at === index ? { ...one, on: event.target.checked } : one)) }),
                      }),
                      h('span', null, row.file),
                      h('span', { className: 'dsha-nav-meta' }, row.exists === true ? '已有同名' : row.folder))),
                    h('div', { className: 'dsha-nav-item', style: { cursor: 'default' } },
                      h('div', { className: 'dsha-nav-chips' },
                        h('button', {
                          type: 'button',
                          className: 'dsha-mini',
                          disabled: rescue.busy === true || rescue.rows.some(row => row.on === true) !== true,
                          onClick: () => {
                            const picks = rescuePicks(rescue.rows)
                            if (picks.length === 0) return
                            setRescue({ ...rescue, busy: true })
                            void (async () => {
                              let data = null
                              try {
                                data = await fetch('/annotate-doc/rescue', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ sid: sessionId, picks }),
                                }).then(response => response.json())
                              } catch (error) {
                                data = null
                              }
                              setRescue(null)
                              setNavOpen(false)
                              if (data !== null && data.ok === true) {
                                runtime.listCache = {}
                                markScanDirty('rescue')
                                commit({ reanchorHint: '已导入 ' + String(data.copied) + ' 份文档' + (Number(data.skipped) > 0 ? '，同名跳过 ' + String(data.skipped) + ' 份' : '') + (Number(data.failed) > 0 ? '，' + String(data.failed) + ' 份没拷成' : '') })
                              } else {
                                window.alert('没导入成功：' + String(data === null ? '连不上宿主' : data.reason || '未知原因'))
                              }
                            })()
                          },
                        }, '导入选中的'),
                        h('button', { type: 'button', className: 'dsha-mini', disabled: rescue.busy === true, onClick: () => setRescue(null) }, '取消')))),
                /* ---- 分割线：设置项 与 整理（会删东西的三项合成一行小按钮） ---- */
                h('div', { key: 'sep-tidy', className: 'dsha-nav-sep' }),
                h('div', {
                  key: 'tidy-row',
                  className: 'dsha-nav-item',
                  style: { cursor: 'default' },
                  title: '整理：只清显示（不动磁盘，几秒后会重新读回来）/ 把本会话的文档文件挪进回收目录 / 查哪些会话已经不在了',
                },
                  h('span', null, '整理'),
                  h('div', { className: 'dsha-nav-chips' },
                    h('button', {
                      type: 'button',
                      className: 'dsha-mini',
                      title: '只清空本会话的文档列表（磁盘文件留着，几秒后会从磁盘重新读回来）',
                      onClick: (event) => {
                        event.stopPropagation()
                        /* 清空本会话自己的桶；别的会话的桶不受影响。 */
                        docFileTried.delete(sessionId)
                        libCommit(sessionId, {}, { doc: null, ...viewPatch(sessionId, null) }, true)
                        restoreDocFromFile(sessionId)
                        setNavOpen(false)
                      },
                    }, '只清显示'),
                    h('button', {
                      type: 'button',
                      className: 'dsha-mini',
                      /* 0.121.1：以前这里直接删盘（不可恢复）。现在要用户再确认一次，
                         而且发送确认串——旧版宿主会忽略它继续删，所以**必须先重启**再用。 */
                      title: '把这个会话在磁盘上的文档文件挪进回收目录（可在 _trash 找回），并清空显示',
                      onClick: (event) => {
                        event.stopPropagation()
                        const sure = window.confirm('把本会话的文档文件挪进回收目录？\n\n会清空右侧面板列表，文件可在 annotate-docs\\_trash 里找回。')
                        if (sure !== true) return
                        setNavOpen(false)
                        /* 0.138 · A12：真的去挪（宿主的 tidy：整个会话文件夹改名进 _trash，只挪不删，要带确认串）。
                           0.121.1 起这里只清本地列表、文件原地不动，提示却说挪进了回收目录；而且 4 秒后磁盘同步又把它们全读回来。 */
                        void (async () => {
                          let data = null
                          try {
                            data = await fetch('/annotate-doc/tidy', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ sid: sessionId, confirm: 'MOVE-TO-TRASH' }),
                            }).then(response => response.json())
                          } catch (error) {
                            data = null
                          }
                          const verdict = tidyVerdict(data)
                          if (verdict.ok !== true) {
                            window.alert(verdict.text)
                            return
                          }
                          /* 文件挪走了才清本地的：清空本会话自己的桶；别的会话的桶不受影响。 */
                          docFileTried.delete(sessionId)
                          delete runtime.docBySid[sessionId]
                          runtime.listCache = {}
                          libCommit(sessionId, {}, { doc: docBelongsTo(state.doc, sessionId) ? null : state.doc, ...viewPatch(sessionId, null), reanchorHint: verdict.text }, true)
                        })()
                      },
                    }, '删本会话'),
                    h('button', {
                      type: 'button',
                      className: 'dsha-mini',
                      title: '查一下文档目录里有哪些会话在 DSH 里已经找不到了（只列出来，不删、不挪）',
                      onClick: (event) => {
                        event.stopPropagation()
                        void (async () => {
                          try {
                            const listed = await fetch('/annotate-doc/sessions').then(response => response.json())
                            if (listed === null || listed.ok !== true || Array.isArray(listed.sessions) !== true) return
                            /* 0.121.1：**不再自动删任何目录**。以前这里把「DSH 里已不存在的会话」的文档目录
                               整个删掉（不可恢复），一次误操作就没了整目录（2026-11-28 事故）。
                               现在只统计并提示，删不删由用户去文件管理器决定。 */
                            const orphans = listed.sessions.filter(item => item.present === false)
                            window.alert('有 ' + String(orphans.length) + ' 个会话的文档目录已经找不到对应会话：\n\n'
                              + orphans.slice(0, 10).map(item => String(item.folder)).join('\n')
                              + '\n\n插件不再自动删除它们。要清理请自己到 annotate-docs 目录里处理。')
                          } catch (error) { /* 扫不了就算了 */ }
                        })()
                        setNavOpen(false)
                      },
                    }, '查已删会话'))),
                h('div', { className: 'dsha-nav-foot' },
                  'v' + PLUGIN_VERSION + ' · ' + String(blocks.length) + ' 段 · 字号 ' + String(fontSize)
                  + (debugTraceOn() !== true || docSwitchCount === 0 ? '' : ' · 切 ' + String(docSwitchCount))))
              : null),
          /* 字号放在左边：右边缘是侧栏的拖拽热区，点了会被吞掉。
             0.126 · UI ①：A-/A+/放大/重生成 是「次要操作」：宽的时候平铺，窄的时候收进「⋯」（同一份动作，两处渲染）。 */
          (() => {
            const secondary = [
              { key: 'font-', label: 'A-', title: '字小一点', run: () => commit({ docFont: Math.max(12, fontSize - 1), docFontLocal: true }, true) },
              { key: 'font+', label: 'A+', title: '字大一点', run: () => commit({ docFont: Math.min(21, fontSize + 1), docFontLocal: true }, true) },
              { key: 'wide', label: wide ? '收起' : '放大', title: '铺满窗口读，Esc 收起', run: () => commit({ docWide: !wide }) },
              viewing === null
                ? {
                  key: 'regen',
                  label: '重生成',
                  title: '把已定结论合成一份新文档（会替换正文）',
                  run: () => {
                    sendChatText([
                      '请按已定批注更新文档：用 dsh-doc 围栏发一版整篇新文档。',
                      '已经定下来的批注要落进正文，还没定的保持原样。',
                    ].join(''))
                  },
                }
                : null,
            ].filter(item => item !== null)
            return [
              h('span', { key: 'tb-div-1', className: 'dsha-tb-div', 'aria-hidden': 'true' }),
              barNarrow
                ? h('div', { key: 'tb-more', className: 'dsha-tb-more' },
                  h('button', {
                    type: 'button',
                    className: moreOpen ? 'dsha-mini dsha-mini-on' : 'dsha-mini',
                    title: '更多：字号、放大、重生成',
                    'aria-haspopup': 'menu',
                    'aria-expanded': moreOpen ? 'true' : 'false',
                    onClick: () => setMoreOpen(value => !value),
                  }, '⋯'),
                  moreOpen
                    ? h('div', { className: 'dsha-tb-menu', role: 'menu' },
                      secondary.map(item => h('button', {
                        key: item.key,
                        type: 'button',
                        role: 'menuitem',
                        className: 'dsha-mini',
                        title: item.title,
                        onClick: () => {
                          item.run()
                          /* 字号连点时菜单别关；其余点完就收。 */
                          if (item.key !== 'font-' && item.key !== 'font+') setMoreOpen(false)
                        },
                      }, item.label)))
                    : null)
                : h('span', { key: 'tb-sec', className: 'dsha-tb-sec' },
                  secondary.filter(item => item.key !== 'regen').map(item => h('button', {
                    key: item.key,
                    type: 'button',
                    className: 'dsha-mini',
                    title: item.title,
                    onClick: item.run,
                  }, item.label))),
              h('span', { key: 'tb-div-2', className: 'dsha-tb-div', 'aria-hidden': 'true' }),
            ]
          })(),
          marksSorted.length > 0
            ? h('button', {
              type: 'button',
              className: drawerOpen ? 'dsha-mini dsha-mini-on' : 'dsha-mini',
              title: '按正文顺序列出全部批注',
              onClick: () => commit({ docDrawer: !drawerOpen }),
            }, '批注 ' + String(marksSorted.length))
            : null,
          h('button', {
            type: 'button',
            className: findOpen ? 'dsha-mini dsha-mini-on' : 'dsha-mini',
            title: '在文档里查找（Enter 下一个，Shift+Enter 上一个）',
            onClick: () => commit({ docFindOpen: !findOpen, docFindAt: 0 }),
          }, '查找'),
          (viewing === null && isFileDoc(doc) && doc.model !== null && doc.model !== undefined
            && (doc.model.type === 'table' || doc.model.type === 'workbook'))
            ? (() => {
              const cellCount = itemsOf(sessionId).filter(entry => isCellAnnotationOf(entry, doc.key)).length
              return h('div', { className: 'dsha-export-wrap' },
                h('button', {
                  type: 'button',
                  className: exportOpen ? 'dsha-mini dsha-mini-on' : 'dsha-mini',
                  title: '导出这份表格上的批注',
                  onClick: () => setExportOpen(value => !value),
                }, '导出 ▾'),
                exportOpen
                  ? h('div', { className: 'dsha-export-menu', role: 'menu' },
                    h('button', {
                      type: 'button',
                      className: 'dsha-mini',
                      disabled: cellCount === 0,
                      title: cellCount === 0 ? '这份表格上还没有单元格批注' : '列：文件 / 工作表 / 单元格 / 值 / 批注 / 状态 / 回复（UTF-8 带 BOM，Excel 可直接打开）',
                      onClick: () => {
                        const ok = downloadText(cellExportName(doc.fileName), cellAnnotationsToCsv(itemsOf(sessionId), doc), 'text/csv')
                        setFlash(ok ? '已导出 ' + String(cellCount) + ' 条' : '导出失败')
                        window.setTimeout(() => setFlash(''), 1600)
                        setExportOpen(false)
                      },
                    }, '批注.csv（' + String(cellCount) + ' 条）'),
                    doc.fileKind === 'xlsx' || /\.xlsx$/iu.test(String(doc.fileName || ''))
                      ? (() => {
                        const ready = planXlsxExport(itemsOf(sessionId), doc).edits.length
                        return h('button', {
                          type: 'button',
                          className: 'dsha-mini',
                          disabled: cellCount === 0,
                          title: cellCount === 0
                            ? '这份表格上还没有单元格批注'
                            : '把「已回复且带新文：」的格子写进一份新文件（原表不动）；写不了的另出一份跳过清单.csv',
                          onClick: () => {
                            setExportOpen(false)
                            const shown = doc
                            void exportEditedXlsx(sessionId, shown).then((message) => {
                              commit({ docNotice: message })
                            }, (error) => {
                              commit({ docNotice: '没导出：' + String(error) + '，原表没动' })
                            })
                          },
                        }, '原名 · 改后.xlsx（可写 ' + String(ready) + ' 格）')
                      })()
                      : null)
                  : null)
            })()
            : h('button', {
            type: 'button',
            className: 'dsha-mini',
            title: '复制整篇（含文末批注）为 Markdown',
            onClick: () => {
              const text = docToMarkdown(viewing === null ? blocks : viewBlocks, marksSorted)
              try {
                void navigator.clipboard.writeText(text)
                setFlash('已复制')
              } catch (error) {
                setFlash('复制失败')
              }
              window.setTimeout(() => setFlash(''), 1600)
            },
          }, '导出'),
          flash === '' ? null : h('span', { className: 'dsha-flash' }, flash),
          viewing === null ? null : h('span', { className: 'dsha-hint' }, '只读 · 不是最新那份'),
          viewing === null
            ? h('button', {
              type: 'button',
              className: editing ? 'dsha-mini dsha-mini-on' : 'dsha-mini',
              onClick: () => commit({ docEditing: !editing }),
            }, editing ? '完成' : '编辑')
            : h('button', {
              type: 'button',
              /* 0.139.3：刚在只读视图里点过方框被拒（面板上正挂着那句提示）→ 把这颗按钮点亮，告诉用户出口在这儿。 */
              className: store.docNotice === taskToggleHint('history') ? 'dsha-mini dsha-mini-on' : 'dsha-mini',
              onClick: () => commit({ ...viewPatch(sessionId, null), ...(store.docNotice === taskToggleHint('history') ? { docNotice: '' } : {}) }, true),
            }, '回到最新'),
          viewing === null && editing
            ? h('span', { className: 'dsha-hint' }, '点进段落改字，失焦即保存')
            : null,
          viewing === null && doc !== null && doc.local === true
            ? h('button', {
              type: 'button',
              className: 'dsha-mini',
              title: '用助手最新一版覆盖你本地的改动',
              onClick: () => putDoc({ ...doc, local: false }),
            }, '载入新版')
            : null,
          /* 重生成：宽的时候留在原位（最右一颗），窄的时候进「⋯」。 */
          viewing === null && barNarrow !== true
            ? h('button', {
              type: 'button',
              className: 'dsha-mini',
              title: '把已定结论合成一份新文档（会替换正文）',
              onClick: () => {
                sendChatText([
                  '请按已定批注更新文档：用 dsh-doc 围栏发一版整篇新文档。',
                  '已经定下来的批注要落进正文，还没定的保持原样。',
                ].join(''))
              },
            }, '重生成')
            : null,
          /* 放大放在左边：栏的右段是侧栏拖拽热区，点不到 */
          h('div', { className: 'dsha-spacer' }),
          )),
        findOpen
          ? h('div', { className: 'dsha-find' },
            h('input', {
              type: 'text',
              value: findText,
              placeholder: '在文档里查找…',
              autoFocus: true,
              onChange: event => commit({ docFind: event.target.value, docFindAt: 0 }),
              onKeyDown: (event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  if (findHits.length === 0) return
                  const next = (findAt + (event.shiftKey === true ? -1 : 1) + findHits.length) % findHits.length
                  commit({ docFindAt: next })
                  scrollToHit(findHits[next])
                } else if (event.key === 'Escape') {
                  commit({ docFind: '', docFindAt: 0 })
                }
              },
            }),
            h('span', { className: 'dsha-hint' },
              findHits.length === 0
                ? (findText === '' ? '' : '没找到')
                : String(findAt + 1) + ' / ' + String(findHits.length)),
            h('button', {
              type: 'button',
              className: 'dsha-mini',
              disabled: findHits.length === 0,
              onClick: () => {
                if (findHits.length === 0) return
                const next = (findAt - 1 + findHits.length) % findHits.length
                commit({ docFindAt: next })
                scrollToHit(findHits[next])
              },
            }, '‹'),
            h('button', {
              type: 'button',
              className: 'dsha-mini',
              disabled: findHits.length === 0,
              onClick: () => {
                if (findHits.length === 0) return
                const next = (findAt + 1) % findHits.length
                commit({ docFindAt: next })
                scrollToHit(findHits[next])
              },
            }, '›'),
            h('button', {
              type: 'button',
              className: 'dsha-mini dsha-close',
              title: '关掉查找',
              onClick: () => commit({ docFind: '', docFindAt: 0 }),
            }, '×'))
          : null,
        h('div', {
          className: 'dsha-doc-body',
          ref: bodyRef,
          onClick: (event) => {
            const target = event.target
            if (!(target instanceof Element)) return
            const span = target.closest('[data-mark]')
            if (span === null) return
            const id = span.getAttribute('data-mark')
            if (id === null || id === '__pending__') return
            const rect = span.getBoundingClientRect()
            commit({
              docThread: {
                entryId: id,
                x: Math.max(8, Math.min(rect.left, window.innerWidth - 360)),
                y: Math.max(48, Math.min(rect.bottom + 8, window.innerHeight - 260)),
              },
            })
          },
        },
          h('div', { className: 'dsha-doc-inner' },
            /* 0.115：打开文件失败（越界 409 / 找不到 / 太大）时的一句提示。 */
            typeof store.docNotice === 'string' && store.docNotice !== ''
              ? h('div', { className: 'dsha-file-notice', role: 'status' },
                h('span', null, store.docNotice),
                /* 0.133.9：这条提示是「改后.xlsx」导出的结果、且有跳过的格子 → 给一个手动下载跳过清单的按钮。 */
                runtime.skipList !== null && runtime.skipList !== undefined && runtime.skipList.notice !== '' && runtime.skipList.notice === store.docNotice
                  ? h('button', {
                    type: 'button',
                    className: 'dsha-mini',
                    title: '浏览器没下载第二个文件时，点这里再下一次：' + runtime.skipList.name,
                    onClick: () => {
                      const one = runtime.skipList
                      if (one !== null && one !== undefined) downloadText(one.name, one.text, 'text/csv')
                    },
                  }, '下载跳过清单')
                  : null,
                h('button', { type: 'button', className: 'dsha-mini', onClick: () => commit({ docNotice: '' }) }, '×'))
              : null,
            /* 0.115 派发：blocks 有内容 → Markdown（下面原有的循环，一行没动）；
               非 md 文件 → 表格 TableView / 纯文本 <pre> / 不支持预览的提示。 */
            (viewing === null && isFileDoc(doc))
              ? renderFileDoc(doc, sessionId, marks, () => {
        /* 写完一个格子就重读这份文件，让面板显示磁盘上的真值（不靠前端猜）。 */
        const name = doc !== null && doc !== undefined && typeof doc.fileName === 'string' ? doc.fileName : ''
        if (name !== '') void openSessionFile(sessionId, name)
      })
              : (viewing === null ? blocks : viewBlocks).length === 0
              ? h('div', { className: 'dsha-empty' },
                viewing === null ? '还没有文档。' : '这份文档是空的。',
                h('br'),
                '让助手用 ```dsh-doc 围栏输出一份文档，这里就会显示它。',
                h('br'),
                '整篇重发用 dsh-doc，接着往下写用 dsh-doc+。',
                classes.length === 0
                  ? null
                  : h('div', { className: 'dsha-debug', style: { marginTop: '10px', maxWidth: '100%' } },
                    '扫到 ' + String(classes.length) + ' 个代码块：' + probe),
                /* 常见坑：助手把哨兵写进围栏语言位（```dsh-doc），DSH 把语言吞掉，插件认不出来。
                   这时给一个明确的按钮，让人自己点一下导入 —— 不猜，只提示。 */
                candidate === ''
                  ? null
                  : h('div', { style: { marginTop: '12px' } },
                    h('button', {
                      type: 'button',
                      className: 'dsha-btn dsha-btn-primary',
                      onClick: () => {
                        const blocks = parseMarkdownDoc(candidate)
                        putDoc({
                          id: 'main',
                          sid: sessionId,
                          key: 'manual' + String(Date.now()),
                          blocks,
                          baseCount: blocks.length,
                          appends: [],
                          source: candidate,
                          editedAt: Date.now(),
                        })
                      },
                    }, '把聊天里那个像文档的代码块导入为文档')))
              : (viewing === null ? blocks : viewBlocks).map((block, index) => renderBlockSafe(block, index, false)))),
        docBox === null
          ? null
          : ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(name => h('div', {
            key: 'grip-' + name,
            className: 'dsha-doc-grip dsha-doc-grip-' + name,
            onPointerDown: event => startBoxResize(event, name),
          })),
        drawerOpen
          ? h('div', { className: 'dsha-drawer', style: { width: String(drawerW) + 'px' } },
            h('div', { className: 'dsha-drawer-grip', onPointerDown: startDrawerResize }),
            h('div', { className: 'dsha-drawer-head' },
              /* 「收起」放左边：右边贴着 DSH 自己的最小化/关闭，放右边点不到（和文档标题栏一个道理） */
              h('button', {
                type: 'button',
                className: 'dsha-mini',
                onClick: () => commit({ docDrawer: false }),
              }, '收起 ›'),
              /* 0.128 · UI ③：标题 + 数字小胶囊（和左侧批注面板的 .dsha-count 同一个样子）。 */
              h('span', { className: 'dsha-drawer-title' }, '批注'),
              h('span', { className: 'dsha-count' }, String(marksSorted.length)),
              h('div', { className: 'dsha-spacer' })),
            h('div', { className: 'dsha-drawer-list' },
              marksSorted.length === 0
                /* 0.128 · UI ③：空态两行——说清楚「没有」和「怎么加」。 */
                ? h('div', { className: 'dsha-drawer-empty' },
                  h('div', { className: 'dsha-drawer-empty-title' }, '这份文档还没有批注'),
                  h('div', { className: 'dsha-drawer-empty-hint' }, '在正文里选中一句话，点浮出的「批注」或右键，就能写下第一条。'))
                : marksSorted.map(entry => h('div', {
                  key: entry.id,
                  className: 'dsha-drawer-row',
                  'data-status': entry.status,
                  /* 0.133.6：可聚焦，↑↓ 在条目间走、Enter / 空格打开线程卡。 */
                  'data-drawer-row': '1',
                  tabIndex: 0,
                  role: 'button',
                  onClick: () => openThreadFor(entry),
                  onKeyDown: (event) => {
                    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                      event.preventDefault()
                      const list = event.currentTarget.parentElement
                      const rows = list === null ? [] : Array.from(list.querySelectorAll('[data-drawer-row="1"]'))
                      const at = rows.indexOf(event.currentTarget)
                      const next = rows[Math.max(0, Math.min(rows.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1)))]
                      if (next instanceof HTMLElement) {
                        next.focus({ preventScroll: true })
                        next.scrollIntoView({ block: 'nearest' })
                      }
                    } else if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      openThreadFor(entry)
                    }
                  },
                },
                  h('div', { className: 'dsha-drawer-quote' }, String(entry.quote === undefined ? '' : entry.quote)),
                  h('div', { className: 'dsha-drawer-say' },
                    typeof entry.reply === 'string' && entry.reply !== '' ? entry.reply : String(entry.note === undefined ? '' : entry.note)),
                  /* 0.128 · UI ③：状态从一个光秃秃的圆点变成「圆点 + 字」（待发送 / 已发送 / 已回复 / 没发出去）。 */
                  h('div', { className: 'dsha-drawer-meta' },
                    h('span', { className: 'dsha-dot', 'data-status': entry.status }),
                    h('span', { className: 'dsha-drawer-status' }, statusLabelOf(entry.status)))))))
          : null,
        state.docToolbar === null || state.docToolbar === undefined
          ? null
          : h(EmojiBar, {
            left: Math.max(8, Math.min(state.docToolbar.x, window.innerWidth - 320)),
            top: Math.max(8, state.docToolbar.y - 84),
            onPick: reactTo,
          }),
        state.docToolbar === null || state.docToolbar === undefined
          ? null
          : h('div', {
            className: 'dsha-toolbar',
            /* 坐标：docToolbar.x / y 是选区 getBoundingClientRect 的 CSS 像素、相对窗口（不是屏幕物理像素）；工具条是 position:fixed，直接按它摆。 */
            style: {
              left: String(Math.max(8, Math.min(state.docToolbar.x, window.innerWidth - 240))) + 'px',
              top: String(Math.max(8, state.docToolbar.y - 46)) + 'px',
            },
          },
            h('button', { type: 'button', className: 'dsha-tb dsha-tb-primary', onClick: () => openFromToolbar('edit') }, '批注'),
            /* 看历史版时只给批注和复制：改样式会写到最新那份身上。
               0.135：表格块上也只给批注和复制（格式按钮会把表格改坏）。 */
            viewing === null && currentKind !== 'table' ? h('span', { className: 'dsha-tb-sep' }) : null,
            viewing === null && currentKind !== 'table'
              ? h('div', { className: 'dsha-tb-group' },
                [['bold', 'B'], ['italic', 'I'], ['strike', 'S'], ['code', '<>']].map(([key, label]) => h('button', {
                  key,
                  type: 'button',
                  className: 'dsha-tb dsha-tb-small',
                  title: { bold: '粗体', italic: '斜体', strike: '删除线', code: '行内代码' }[key],
                  onClick: () => applyInline(key),
                }, label)))
              : null,
            viewing === null && currentKind !== 'table' ? h('span', { className: 'dsha-tb-sep' }) : null,
            viewing === null && currentKind !== 'table'
              ? h('div', { className: 'dsha-tb-group' },
                [['p', '正文'], ['h1', 'H1'], ['h2', 'H2'], ['h3', 'H3']].map(([kind, label]) => h('button', {
                  key: kind,
                  type: 'button',
                  className: 'dsha-tb dsha-tb-small',
                  'data-on': currentKind === kind ? '1' : '0',
                  onClick: () => applyBlockKind(kind),
                }, label)))
              : null,
            h('span', { className: 'dsha-tb-sep' }),
            h('button', {
              type: 'button',
              className: 'dsha-tb',
              title: '复制选中的文字',
              onClick: () => {
                const bar = state.docToolbar
                if (bar !== null && bar !== undefined) {
                  try {
                    void navigator.clipboard.writeText(bar.quote)
                  } catch (error) {
                    /* 剪贴板不可用就静默 */
                  }
                }
                commit({ docToolbar: null })
              },
            }, '复制')),
        state.docThread === null || state.docThread === undefined
          ? null
          : h(ThreadCard, {
            sessionId,
            /* 0.128.2：结论写回只认面板上正在看的这份（看历史版时不给，写回本来就会拒绝）。 */
            doc: viewing === null ? doc : null,
            /* 0.136.2：屏幕上正在显示的那份（在「N 份 ▾」里切过来看的那份，或当前文档）。
               只用来认「这条批注挂在表格上」；写回仍只认上面的 doc（看切过来的那份时它是 null，写回会被拒）。
               以前只传 doc，切过来看时它是 null → 认不出表格批注 → 卡片落到「追加到段后 / 写回这段」（真机实测）。 */
            screenDoc: viewing === null ? doc : { key: viewing.key, blocks: viewBlocks, viewOnly: true },
            entryId: state.docThread.entryId,
            onClose: () => commit({ docThread: null }),
            style: { left: String(state.docThread.x) + 'px', top: String(state.docThread.y) + 'px' },
          }),
      )
    }

    /* ---------------------------------------------------------------- 设置页 */

    /** 设置页的一行：左边标题 + 一句解释，右边控件。 */
    function SettingsRow(props) {
      return h('div', { className: 'dsha-set-row' },
        h('div', { className: 'dsha-set-main' },
          h('div', { className: 'dsha-set-label' }, props.label),
          h('div', { className: 'dsha-set-desc' }, props.desc)),
        h('div', { className: 'dsha-set-ctl' }, props.children))
    }

    /**
     * `plugins.row.config` 的表单：键 `dsh-annotate#annotate`。
     *
     * 只改草稿，点保存时把三个字段一次 mutate 进去；返回 false 说明被别处改过/越界，
     * 页面会重新读取，不假装保存成功。
     */
    function AnnotateSettings(props) {
      const form = props.form === undefined || props.form === null ? null : props.form
      const snapshot = form === null ? null : form.state
      const [draft, setDraft] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [note, setNote] = React.useState('')
      const [newEmoji, setNewEmoji] = React.useState('')
      const [newMeaning, setNewMeaning] = React.useState('')
      /* 只跟 revision 变：保存成功后宿主会推一份新快照，草稿要跟上。 */
      const revisionKey = snapshot === null ? 'none' : String(snapshot.status) + ':' + String(snapshot.revision)
      React.useEffect(() => {
        if (snapshot === null || snapshot.status !== 'ready') return
        const value = snapshot.value
        if (value === null || typeof value !== 'object') return
        const font = clampFont(value.defaultFont)
        const window = clampReplyWindow(value.keepReplyWindow)
        setDraft({
          autoOpenDoc: value.autoOpenDoc !== false,
          defaultFont: String(font === null ? 15 : font),
          keepReplyWindow: String(window === null ? 4 : window),
          docDir: typeof value.docDir === 'string' ? value.docDir : '',
          reactions: typeof value.reactions === 'string' ? value.reactions : '',
          /* 0.137：宿主没重载时 Config 里没有这个字段——那时不显示、也不写（写一个宿主不认识的键可能被整张表拒掉）。 */
          reactionAction: value.reactionAction === 'insert' ? 'insert' : 'send',
          reactionActionKnown: typeof value.reactionAction === 'string',
          /* 宿主还没重载时这个字段可能不存在（旧 Config）：界面上按默认「开」显示，别显示成关。 */
          wideRightClick: value.wideRightClick !== false,
          dockDocTab: value.dockDocTab === true,
          /* 0.132：显示的是「实际生效」的值（Config 没设过时就是本地那个），不是 Config 的默认值；
             codeGrayBgTouched 记这一页上有没有动过它——没动过、Config 也没设过，保存时就不写，免得把本地的选择盖掉。 */
          codeGrayBg: resolveIdecGray(value.codeGrayBg,
            snapshot.user !== null && typeof snapshot.user === 'object' && snapshot.user.codeGrayBg !== undefined,
            state.idecGray, state.idecGrayLocal === true),
          codeGrayBgTouched: false,
        })
      }, [revisionKey])

      if (props.view === 'summary') return '文档自动打开、文档停靠右侧栏、默认字号、回复锚点队列长度、右键唤出范围、行内代码灰底、划句表情、点表情的默认动作。'
      if (form === null) {
        return h('div', { className: 'dsha-set-note' }, '没有拿到配置表单：请从「插件」页打开这个插件的这一行再进「配置」。')
      }
      if (snapshot !== null && snapshot.status === 'unavailable') {
        return h('div', { className: 'dsha-set-note' }, '宿主没有提供这个插件的配置（客户端精简版？）。')
      }
      if (draft === null) {
        return h('div', { className: 'dsha-set-note' }, '正在读取配置…')
      }

      const disabled = busy || snapshot === null || snapshot.writable === false || snapshot.revision === undefined
      const edit = (key, value) => setDraft({ ...draft, [key]: value })
      /* 改表情 / 改含义 / 拨开关都是同一个动作：整张表重算，压回 `表情=含义` 文本。 */
      const setReactionRow = (index, patch) => {
        const rows = reactionRows(draft.reactions)
        const next = rows.map((row, at) => (at === index ? { ...row, ...patch } : row))
        edit('reactions', reactionText(next.filter(row => String(row.emoji).trim() !== '' && String(row.meaning).trim() !== '')))
      }
      const addReaction = () => {
        const key = newEmoji.trim()
        const say = newMeaning.trim()
        if (key === '' || say === '') {
          setNote('自定义表情要同时填表情和含义。')
          return
        }
        edit('reactions', mergeReactionText(draft.reactions, key, say))
        setNewEmoji('')
        setNewMeaning('')
        setNote('')
      }
      const save = async () => {
        if (disabled) return
        setBusy(true)
        setNote('正在保存…')
        try {
          /* 数字框里存的是原始文本：保存这一刻才钳到合法区间。 */
          const font = clampFont(Number(draft.defaultFont))
          const window = clampReplyWindow(Number(draft.keepReplyWindow))
          const ok = await form.mutate([
            { op: 'set', path: ['autoOpenDoc'], value: draft.autoOpenDoc },
            { op: 'set', path: ['docDir'], value: String(draft.docDir === undefined ? '' : draft.docDir).trim() },
            { op: 'set', path: ['defaultFont'], value: font === null ? 15 : font },
            { op: 'set', path: ['keepReplyWindow'], value: window === null ? 4 : window },
            { op: 'set', path: ['wideRightClick'], value: draft.wideRightClick !== false },
            { op: 'set', path: ['dockDocTab'], value: draft.dockDocTab === true },
            { op: 'set', path: ['reactions'], value: draft.reactions },
            ...(draft.reactionActionKnown === true ? [{ op: 'set', path: ['reactionAction'], value: draft.reactionAction === 'insert' ? 'insert' : 'send' }] : []),
            /* 0.132：只有这一页上动过、或 Config 里本来就设过，才写 codeGrayBg。 */
            ...((draft.codeGrayBgTouched === true
              || (snapshot.user !== null && typeof snapshot.user === 'object' && snapshot.user.codeGrayBg !== undefined))
              ? [{ op: 'set', path: ['codeGrayBg'], value: draft.codeGrayBg !== false }]
              : []),
          ], snapshot.revision)
          setNote(ok ? '已保存，下一次操作起生效。' : '保存被拒绝：配置已在别处改过，已重新读取。')
        } catch (error) {
          setNote('保存失败：' + (error !== null && error !== undefined && error.message !== undefined ? error.message : String(error)))
        }
        setBusy(false)
      }

      return h('div', { className: 'dsha-settings' },
        h(SettingsRow, {
          label: '文档出现时自动打开',
          desc: '这个会话第一次出现文档时，自动把右侧的「文档」页签推出来；关掉后只在点「文档」时才打开。',
        },
          h('input', {
            type: 'checkbox',
            className: 'dsha-set-switch',
            checked: draft.autoOpenDoc,
            disabled,
            onChange: event => edit('autoOpenDoc', event.target.checked),
          })),
        h(SettingsRow, {
          label: '文档存放目录',
          desc: '留空＝${DSH_HOME}/annotate-docs（一会话一个文件夹）。填了就以这里为根；改完只影响之后落盘的文档，已经写好的文件不会搬家。',
        },
          h('input', {
            type: 'text',
            className: 'dsha-set-input',
            style: { width: '260px' },
            placeholder: '留空使用默认目录',
            value: draft.docDir,
            disabled,
            onChange: event => edit('docDir', event.target.value),
          })),
        h(SettingsRow, {
          label: '默认字号',
          desc: '文档默认用多大字号（12–21）。文档栏里用 A-/A+ 手动调过之后，以本地那次为准。',
        },
          h('input', {
            type: 'number',
            className: 'dsha-set-input',
            min: 12,
            max: 21,
            step: 1,
            value: draft.defaultFont,
            disabled,
            onChange: event => edit('defaultFont', event.target.value),
          })),
        h(SettingsRow, {
          label: '回复锚点队列长度',
          desc: '同时有多批批注在等回复时，记住最近几条消息的末尾用来配对（1–4）。一般不用改。',
        },
          h('input', {
            type: 'number',
            className: 'dsha-set-input',
            min: 1,
            max: 4,
            step: 1,
            value: draft.keepReplyWindow,
            disabled,
            onChange: event => edit('keepReplyWindow', event.target.value),
          })),
        h(SettingsRow, {
          label: '右键唤出批注框',
          desc: '开着：在文档正文里右键就能开批注框（用刚划的那句；鼠标还在文章里、选区被右键点没了也认）。关掉：必须先用鼠标划中一句话再右键，且起终点要在同一段里。',
        },
          h('input', {
            type: 'checkbox',
            className: 'dsha-set-switch',
            checked: draft.wideRightClick !== false,
            disabled,
            title: '关掉后右键只在「划中的那句话」上开框，其余位置把系统菜单还给你',
            onChange: event => edit('wideRightClick', event.target.checked),
          })),
        /* 0.132：行内代码灰底（与「N 份 ▾ → 设置」里那一行是同一个开关；这里存的是 Config codeGrayBg）。 */
        h(SettingsRow, {
          label: '行内代码用统一的灰底',
          desc: '编辑器预览（better-sidebar）与文档正文里的行内代码用同一种中性灰底。关掉就回到 DSH 原样。和文档下拉「设置」里那一行是同一个开关。',
        },
          h('input', {
            type: 'checkbox',
            className: 'dsha-set-switch',
            checked: draft.codeGrayBg !== false,
            disabled,
            title: '对应配置项 codeGrayBg',
            /* 一次 setDraft 写两个字段：连着调两次 edit 时第二次会拿旧草稿把第一次的改动盖掉。 */
            onChange: event => setDraft({ ...draft, codeGrayBg: event.target.checked, codeGrayBgTouched: true }),
          })),
        h('div', { className: 'dsha-set-row' },
          h('div', { className: 'dsha-set-main' },
            h('div', { className: 'dsha-set-label' }, '文档停靠在右侧栏'),
              h('div', { className: 'dsha-set-desc' }, '开：文档开成 dsh-better-sidebar 右侧栏里的「文档」页签（要装那个插件）。关：文档开成插件自己的窗口，可拖动、八向拉伸。页签用不了时自动回落到窗口，不会点了没反应。'),
            ),
            h('input', {
              type: 'checkbox',
              className: 'dsha-set-switch',
              checked: draft.dockDocTab === true,
              disabled,
              title: '需要 dsh-better-sidebar；不装也能用，会自动用插件自己的窗口',
              onChange: event => edit('dockDocTab', event.target.checked),
            })),
          /* 0.137：点表情的默认动作（Config reactionAction）。宿主没重载、Config 里还没有这个字段时不显示。 */
          draft.reactionActionKnown === true
            ? h(SettingsRow, {
              label: '点表情只放进输入框',
              desc: '开：点划句工具条上的表情，只把「引文 → 表情 含义」放进聊天输入框，不发送、不记成批注。关：点表情直接发送（默认）。不论开关，Ctrl / ⌘ + 点击都是放进输入框。',
            },
              h('input', {
                type: 'checkbox',
                className: 'dsha-set-switch',
                checked: draft.reactionAction === 'insert',
                disabled,
                title: '对应配置项 reactionAction（send / insert）',
                onChange: event => edit('reactionAction', event.target.checked ? 'insert' : 'send'),
              }))
            : null,
          h('div', { className: 'dsha-set-row' },
            h('div', { className: 'dsha-set-main' },
            h('div', { className: 'dsha-set-label' }, '划句表情'),
            h('div', { className: 'dsha-set-desc' }, '文档和聊天里选中文字后浮出的一排。每一行三件：表情、这个表情代表什么意思、开关（开着才出现在表情条上）。点某种表情会把它的含义连同你选中的句子一起发给我。'),
            h('div', { className: 'dsha-set-reacts' },
              reactionRows(draft.reactions).map((row, index) => h('div', { className: 'dsha-set-react', key: String(index) },
                h('input', {
                  className: 'dsha-set-input dsha-set-emoji',
                  defaultValue: row.emoji,
                  disabled,
                  title: '表情本身，可以直接改',
                  onBlur: event => setReactionRow(index, { emoji: event.target.value.trim().slice(0, 8) }),
                  onKeyDown: (event) => { if (event.key === 'Enter') event.target.blur() },
                }),
                h('input', {
                  className: 'dsha-set-meaning',
                  defaultValue: row.meaning,
                  disabled,
                  title: '这个表情代表的意思，会原样发给我',
                  onBlur: event => setReactionRow(index, { meaning: event.target.value.trim().slice(0, 60) }),
                  onKeyDown: (event) => { if (event.key === 'Enter') event.target.blur() },
                }),
                h('input', {
                  type: 'checkbox',
                  className: 'dsha-set-switch',
                  checked: row.on !== false,
                  disabled,
                  title: row.on === false ? '关着：不显示在表情条上' : '开着：显示在表情条上',
                  onChange: event => setReactionRow(index, { on: event.target.checked }),
                }))),
              h('div', { className: 'dsha-set-react' },
                h('input', {
                  className: 'dsha-set-input dsha-set-emoji',
                  value: newEmoji,
                  placeholder: '表情',
                  disabled,
                  onChange: event => setNewEmoji(event.target.value),
                }),
                h('input', {
                  className: 'dsha-set-meaning',
                  value: newMeaning,
                  placeholder: '含义，比如「就这么做」',
                  disabled,
                  onChange: event => setNewMeaning(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      addReaction()
                    }
                  },
                }),
                h('button', {
                  type: 'button',
                  className: 'dsha-mini',
                  disabled,
                  title: '加一个自己的表情',
                  onClick: addReaction,
                }, '+ 加'))))),
        h(SettingsRow, {
          label: '版本',
          desc: '当前加载的插件版本（只读），和 package.json 一致。',
        },
          h('input', {
            className: 'dsha-set-input dsha-set-ver',
            value: PLUGIN_VERSION,
            disabled: true,
            readOnly: true,
          })),
        h('div', { className: 'dsha-set-actions' },
          h('button', {
            type: 'button',
            className: 'dsha-btn dsha-btn-primary',
            disabled,
            onClick: () => { void save() },
          }, busy ? '保存中…' : '保存'),
          h('span', { className: 'dsha-set-note' }, note !== '' ? note : '改完点保存；写进 profile，重启也在。')))
    }

    /* -------------------------------------------------------------------- 插件 */

    return {
      name: PLUGIN_NAME,
      inject: ['slots', 'locale', 'uiConversation'],
      /** 只读测试出口：给离线脚本验证拼装逻辑用，运行时没人调它。 */
      __test: {
        buildPayload, planBatches, addAnnotation, clipQuote, normalizePath,
        migrateItem, readState, resolveTarget, decideKind, parseReactions, demoteChatTrust, freshDiskDocs, healDiskKeys, dedupeDocList, textBytes, needsTextRefresh,
        parseReactionRows, reactionRows, reactionText, mergeReactionText,
        locateQuote, bestCommonSpan, subsequenceStats, expandToSentence, fuzzyQuoteInBlock, clipToBlockEnd, menuSkipSelector: MENU_SKIP_SELECTOR,
        sanitizeSvg, svgSizeOf, svgLabelOf, safeFileName, parseMarkdownDoc, docToMarkdown,
        shouldTakeFile, shouldAdopt, chatDocAction, annotationsToMarkdown, annotationsToCsv, typeIconOf, quoteInDocBlocks, docStampOf, anchorSpanFor, planWriteBack, asBlockquote, shouldReloadFile, shouldWriteDoc, tableRowsOf, splitTableRow, isTableDivider,
        encodeWav, resizeBox,
        shouldScanNow, perfLine, perfBlank, spliceLegacy, rafGeom, scanTuning: SCAN,
        migrateDocLibrary, sanitizeDocs, keyFitsSession, fileKeyTail, docBelongsTo, trimBucket, trimDocs, docDiagLines, sidBrief,
        /* 0.115 · P1 */
        sanitizeRef, sanitizeLocator, colLetters, cellLabel, cellQuote, cellValue, lineAtOffset, renderOneLine,
        fileKindOfName, isFileDoc, fileDocOf, fileOpenNotice, docForStorage, fileDocBlocks, docFingerprint, fileTargetExtra,
        /* 0.116 · P2 */
        cellAnnotationsToCsv, cellExportName, isCellAnnotationOf,
        cellSuggestionOf, planXlsxExport, xlsxSkipListCsv, xlsxExportNames, xlsxExportSummary, XLSX_SKIP_REASON, exportEditedXlsx, cellExportVerdict, entryOnDoc,
        runtimeOf: () => runtime,
        composePieces, parseInlineRuns, screenDocOf, trimTableSelection, elementShown, reactionInsertLine, insertReactionLine, reactionHowOf, reactionTitleOf, diskWatchStep, diskAutoOpenVerdict, navCurrentKey, navRowAction, navRowFile, extraFilesOf, librarySyncWins, libStaleByMtime, taskCountsText, fileRefreshWhy, reviewPending, reviewBadge, reviewGrowth, reviewNoticeText, reviewWatch, taskOnlyChange, planTaskToggle, taskToggleHint, taskToggleRun, postDocText, TASK_DEPS, docExpectMtime, docWriteVerdict, docWriteHint, docTitleNorm, chatTitleOf, chatBaselineKeys, sessionTail, docViewOf, pickOf, viewPatch, panelBeat, syncDocFences, dockTabWorking, shouldHideFences, tidyVerdict, panelLoad, panelAdoptFromLibrary, panelTick, panelEscape, PANEL_DEPS, sentExpired, trimDocsToBudget, rescueRows, rescuePicks, failureNote, flowTextOf, userAnchorOf, anchorOf, failedSent, fetchDocList, retryHeldWrite, scheduleDocFile, planTableCellWriteBack, tableRowSegments, tableSourceRegions, tableCellAtOffsets, mdCellLocator, tableCellsOf, tablePlainText, blockTextOf, tableRangesByCell, tableDomText, tablePointOffset, tableOfBlockElement, tableEntryOf, TABLE_CELL_SEP, TABLE_ROW_SEP,
        /* 0.120.1：把表格视图也暴露出来，测试里直接渲染一次，防止再出现「辅助函数定义晚于渲染路径」的白屏。 */
        TableView, WorkbookView,
        /* 0.127 · UI ② */
        parseCellRef, mergePlan,
        /* 0.128 · UI ③ */
        statusLabelOf,
        /* 0.128.2 */
        writeBackDocFor, docForSession, docBlocksNow,
        /* 0.129 · UI ④ 冒烟 */
        AnnotateSurfaceView: AnnotateSurface,
        /* 0.130.1 · ⑥ 探针 */
        probeDescribe, probeLine, hasVisibleBackground, looksLikeCodePill, classLooksLikePreview,
        /* 0.131 · UI ⑥ */
        idecOverrideCss, idecOverrideWanted, installIdecOverride,
        /* 0.132 */
        resolveIdecGray, applyPluginConfig, AnnotateSettings,
        /* 0.126 · UI ① 冒烟：整块文档面板（工具栏在里面） */
        DocPanel, toolbarIsNarrow, toolbarNarrowPx: TOOLBAR_NARROW_PX,
        /* 0.124 · A3：失败回合标红的判据与文案 */
        failureAfter, failureNote, failedSent, resendAnnotation,
        /* 0.125 · A2 */
        sessionsAwaitingReply, pairTargets, acceptReply, turnTailSettled, pairBurstMs: PAIR_BURST_MS,
        libOf: (sid) => libOf(sid),
        stateOf: () => state,
      },
      apply(ctx) {
        runtime.ctx = ctx

        ctx.effect(() => installStyles(), 'annotate: styles')
        /* 0.131 · UI ⑥：better-sidebar 编辑器预览的行内代码灰底（本地开关，默认开）。 */
        ctx.effect(() => installIdecOverride(), 'annotate: 编辑器预览行内代码灰底')
        /* 0.113 · 窗口缩放期间挂 data-dsha-resizing（7.4）。 */
        ctx.effect(() => installResizeMarker(), 'annotate: 缩放标记')
        /* 0.113 · 性能账（7.2）：每 10 秒一行写进 /annotate-log；附只读调试口与扫描模式开关（7.3 A/B）。 */
        ctx.effect(() => {
          /* 0.138 · B5：性能行一分钟一条（以前 10 秒一条，日志里一多半是它）。 */
          const timer = window.setInterval(perfFlush, 60000)
          window.__dshaPerf = () => {
            const cur = perf.cur
            return {
              mode: scanMode(),
              current: JSON.parse(JSON.stringify(cur)),
              last: perf.last === null ? null : JSON.parse(JSON.stringify(perf.last)),
              lastLine: perf.last === null ? '' : perfLine(perf.last, scanMode(), sessionTail(perf.last.sid)),
            }
          }
          window.__dshaScanMode = (mode) => {
            if (mode === 'poll' || mode === 'event') {
              scanState.mode = mode
              markScanDirty('mode')
            }
            return scanState.mode
          }
          return () => {
            window.clearInterval(timer)
            try { delete window.__dshaPerf } catch (error) { window.__dshaPerf = undefined }
            try { delete window.__dshaScanMode } catch (error) { window.__dshaScanMode = undefined }
            if (chatWatch.observer !== null) {
              try { chatWatch.observer.disconnect() } catch (error) { /* 忽略 */ }
              chatWatch.observer = null
              chatWatch.el = null
            }
          }
        }, 'annotate: 性能账')

        try {
          ctx.effect(() => ctx.uiConversation.interactions.register({
            id: 'annotate',
            onInteraction(request) {
              if (request.trigger !== 'contextmenu') return
              const text = request.readText()
              if (text === null || text.trim() === '') return
              request.preventDefault()
              clearTarget()
              if (state.active !== request.sessionId) commit({ active: request.sessionId })
              request.open()
            },
          }), 'annotate: 右键手势')
        } catch (error) {
          console.error('[annotate] 手势注册失败，右键批注不可用', error)
        }

        ctx.slots.inject('conversation.chat.text-interaction', () => ctx.slots.register({
          name: 'conversation.chat.text-interaction',
          key: 'annotate',
        }, AnnotateSurface))

        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'annotate',
          order: 80,
        }, AnnotateButton))

        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'annotate-doc-button',
          order: 79,
        }, DocButton))
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'annotate-doc-hide-toggle',
          order: 78,
        }, DocBlockToggle))


        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'annotate-panel',
          order: 80,
        }, AnnotatePanel))

        ctx.effect(() => installEditorHooks(), 'annotate: 侧栏编辑器右键')

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'annotate-float',
          order: 81,
        }, FileSurfaceHost))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'annotate-marks',
          order: 79,
        }, HighlightLayer))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'annotate-doc',
          order: 82,
        }, DocOverlayHost))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'annotate-reply-bridge',
          order: 78,
        }, ReplyBridge))

        /* 设置页：插件 → 本行 → 配置（键是 <包名>#<行 id>）。 */
        ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
          name: 'plugins.row.config',
          key: PLUGIN_NAME + '#annotate',
          order: 30,
        }, AnnotateSettings))

        /* 把宿主配置同步进本地状态：autoOpenDoc / defaultFont / keepReplyWindow。 */
        ctx.inject(['configForms'], (scope) => {
          try {
            const form = scope.configForms.get('annotate')
            runtime.settingsForm = form
            const sync = () => { applyPluginConfig(form.getSnapshot()) }
            scope.effect(() => form.subscribe(sync), 'annotate: 配置同步')
            scope.effect(() => () => {
              if (runtime.settingsForm === form) runtime.settingsForm = null
            }, 'annotate: 配置句柄')
            sync()
          } catch (error) {
            console.warn('[annotate] 读不到插件配置，设置页的改动不会同步到本地', error)
          }
        })

        /* 0.121：在 better-sidebar 的文件右键菜单里加一条「用批注面板打开」。
           做法是把那个文件复制进本会话的文档目录（POST /annotate-doc/import），
           然后让面板切过去 —— 这样工作区里的 md / 表格也能用插件的渲染与批注。 */
        ctx.inject(['betterSidebar'], (sidebarCtx) => {
          const sidebar = sidebarCtx.betterSidebar
          if (sidebar === null || sidebar === undefined || typeof sidebar.registerFileAction !== 'function') return
          const OPENABLE = /\.(md|markdown|txt|csv|xlsx|docx|pptx|js|mjs|ts|tsx|json|log|py)$/iu
          sidebarCtx.effect(() => sidebar.registerFileAction({
            id: 'dsh-annotate:open-in-panel',
            label: () => '用批注面板打开',
            order: 40,
            when: row => row !== null && row !== undefined && row.isDir !== true
              && typeof row.path === 'string' && OPENABLE.test(row.path),
            run: async (args) => {
              const file = String(args === null || args === undefined || args.path === undefined ? '' : args.path)
              const sid = String(args === null || args === undefined || args.sessionId === undefined ? '' : args.sessionId)
              if (file === '' || sid === '') return
              const response = await fetch('/annotate-doc/import', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ sid, path: file }),
              })
              const data = await response.json()
              if (data === null || data.ok !== true || typeof data.file !== 'string') {
                const why = data === null ? '' : String(data.reason === undefined ? '' : data.reason)
                if (typeof args.fail === 'function') args.fail('导入失败：' + (why === '' ? '未知原因' : why))
                return
              }
              await openSessionFile(sid, data.file)
              openDocTab()
            },
          }), 'annotate: 文件菜单入口')
        })

        /* 客户端命令 /doctab：不经过模型，只打开插件自己的文档面板。 */
        ctx.inject(['commandUi'], (scope) => {
          scope.effect(() => scope.commandUi.register({
            name: 'doctab',
            label: () => '打开文档面板',
            description: () => '打开插件的文档面板（拖动标题栏移动、四边拉伸；不发给模型）',
            available: () => true,
            ui: {
              kind: 'action',
              run: () => { openDocTab() },
            },
          }), 'annotate: /doctab')
        })

        /* 文档停靠（可选）：只有 dockDocTab 打开时才往 dsh-better-sidebar 注册页签。
           - 走 ctx.inject：服务不在就永不触发，服务重启/升级后会自动重新注册（修过「注册只试一次」的坑）；
           - 每秒对一次状态：设置页一改，页签立刻出现/消失，不用重启；
           - 关掉就注销，文档仍由插件自己的窗口承载（openDocTab 的回落分支）。 */
        ctx.inject(['betterSidebar'], (sidebarCtx) => {
          const sidebar = sidebarCtx.betterSidebar
          if (sidebar === null || sidebar === undefined || typeof sidebar.registerTab !== 'function') return
          const sync = () => {
            /* 只按 dockDocTab 决定要不要页签；detached 不再参与（它现在等价于「关掉停靠」）。 */
            const want = state.dockDocTab === true
            if (want === runtime.dockOn) return
            if (runtime.dockDispose !== null) {
              try { runtime.dockDispose() } catch (error) { /* 已经注销过 */ }
              runtime.dockDispose = null
            }
            if (want) {
              /* 切到停靠模式：自建窗口先收起来，别两处同时显示同一份文档。 */
              commit({ docOpen: false, docWide: false, docDetached: false })
              try {
                runtime.dockDispose = sidebar.registerTab({
                  id: 'dsh-annotate:doc',
                  title: () => '文档',
                  description: () => '对话文档：在文档里划句批注',
                  order: 40,
                  single: true,
                  component: (slotProps) => h(DocBoundary, null, h(DocTabHost, slotProps)),
                })
              } catch (error) {
                console.warn('[annotate] 注册文档页签失败，文档仍在插件自己的窗口里', error)
                runtime.dockOn = false
                return
              }
            }
            runtime.dockOn = want
            runtime.dockBroken = false
            /* 页签刚挂上/摘下：让文档面板下一拍就扫（7.3）。 */
            markScanDirty('dock')
          }
          sync()
          const timer = window.setInterval(sync, 1000)
          sidebarCtx.effect(() => () => {
            window.clearInterval(timer)
            if (runtime.dockDispose !== null) {
              try { runtime.dockDispose() } catch (error) { /* 忽略 */ }
              runtime.dockDispose = null
            }
            runtime.dockOn = null
          }, 'annotate: 文档页签跟随开关')
        })
      },
    }
  },
})