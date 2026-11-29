/**
 * dsh-annotate 的宿主半边。
 *
 * 0.115 起另有 `/annotate-file`：按会话读 md/txt/code/csv（见 registerFileRoute）。
 *
 * 现在只做两件事：
 *  1. 声明本行的 Config（设置页的表单就是它投影出来的，字段必须 `.volatile()`）；
 *  2. 注册 `/doc` 斜杠命令 —— 它在当前会话里发一条用户消息，让模型把刚才的讨论整理成文档。
 *
 * 注意：这是 link 安装的插件（D:\…\annotate），裸导入 `@deepseek-ai/*` 解析不到，
 * 所以 schemastery 跟 computer-use 一样放在 ./vendor 里自带一份。
 */
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import z from './vendor/schemastery.js'

/** 设置页里每一个字段都要能“改完立刻生效”，所以全部 volatile。 */
export const Config = z.object({
  autoOpenDoc: z.boolean().default(true)
    .description('这个会话第一次出现文档时，自动把右侧的「文档」页签推出来')
    .volatile(),
  defaultFont: z.number().min(12).max(21).step(1).default(15)
    .description('文档默认字号（12–21）；本地手动调过字号时以本地为准')
    .volatile(),
  keepReplyWindow: z.number().min(1).max(4).step(1).default(4)
    .description('回复锚点队列保留几条（1–4）：同时有多批批注在等回复时用来配对')
    .volatile(),
  wideRightClick: z.boolean().default(true)
    .description('右键唤出范围放宽：在文档正文里右键就开批注框（关掉后必须先用鼠标划中一句话再右键）')
    .volatile(),
  dockDocTab: z.boolean().default(false)
    .description('文档停靠在右侧栏（需要 dsh-better-sidebar）：开着文档会开成右侧栏页签，关着用插件自己的窗口；页签不可用时会自动回落到窗口')
    .volatile(),
  docDir: z.string().default('')
    .description('文档文件存放目录（留空＝${DSH_HOME}/annotate-docs）；方案 B′ 第一步用')
    .volatile(),
  reactions: z.string().default('👍=对，就这么做\n❌=不对，换个做法')
    .description('划句后浮出的表情：一行一个「表情=含义」，点一下就把含义连同选中的句子发出去')
    .volatile(),
  /* 0.137：点表情的默认动作。Ctrl / ⌘ + 点击永远是 insert，不看这里。 */
  reactionAction: z.union([z.const('send'), z.const('insert')]).default('send')
    .description('点划句工具条上的表情：send＝直接发送（记成批注）；insert＝只放进聊天输入框，不发送、不记批注。Ctrl / ⌘ + 点击永远是放进输入框')
    .volatile(),
  /* 0.132：0.131 起客户端本地已有这个开关（「N 份 ▾ → 设置」），这里补成正式配置。
     规则：这里显式设过就以这里为准；这里没设过才用本地那个；这里显式关掉时本地不能盖回来。 */
  codeGrayBg: z.boolean().default(true)
    .description('编辑器预览与正文里的行内代码用统一的灰底；关掉就回到 DSH 原样')
    .volatile(),
})

/** `/doc` 不带参数时发出去的那句话。 */
const DOC_PROMPT = '把刚才讨论的内容整理成一份文档发给我（用 dsh-doc 围栏，只发一份，聊天里不用重复）。'

/**
 * 造一条 user 角色的消息。
 *
 * 不 import `@deepseek-ai/dsh-llm` 的 `createUserMessage`：link 插件解析不到那个包。
 * 它做的事就是补一个 randomUUID、role:'user'、deepFreeze —— 这里等价地手写出来。
 * @param {string} text 消息正文。
 * @returns {{id: string, role: 'user', content: Array<{type: 'text', text: string}>, source: {kind: 'user'}}}
 */
function userMessage(text) {
  const id = globalThis.crypto !== undefined && typeof globalThis.crypto.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
  return { id, role: 'user', content: [{ type: 'text', text }], source: { kind: 'user' } }
}

/** 把固定的整理指令和用户补的话拼成一条消息。 */
function docMessageText(rawInput) {
  const extra = String(rawInput === undefined || rawInput === null ? '' : rawInput).trim()
  if (extra === '') return DOC_PROMPT
  return DOC_PROMPT + '\n\n这次重点整理：' + extra
}

/**
 * 注册 `/doc`：给模型的指令，不是打开页签。
 * @param {import('@deepseek-ai/cordis').Context} ctx 宿主上下文。
 */
export function apply(ctx, config) {
  ctx.inject(['commands'], (commandCtx) => {
    commandCtx.effect(() => commandCtx.commands.register({
      name: 'doc',
      description: '把刚才讨论的内容整理成一份文档发给我（发给模型，不是打开页签）',
      input: { hint: '[要重点整理的内容，可省略]' },
      handler: ({ agent, rawInput }) => {
        if (agent === undefined || agent === null) {
          return { kind: 'error', text: '当前会话里没有可用的 agent，换个会话再试。' }
        }
        const message = userMessage(docMessageText(rawInput))
        /* followup：排一条下一轮的用户消息并唤醒驱动器；会话正在跑也只排队，不打断当前回合。 */
        if (typeof agent.followup === 'function') {
          agent.followup(message)
        } else if (typeof agent.steer === 'function') {
          agent.steer(message)
        } else {
          return { kind: 'error', text: '这个 DSH 版本没有 agent.followup，发不出整理指令。' }
        }
        return { kind: 'success', text: '已把整理文档的指令发给模型。' }
      },
    }), 'annotate: /doc 命令')
  })

  registerTranscribeRoute(ctx)
  registerDocRoute(ctx, config)
  registerFileRoute(ctx, config)
  registerClientLogRoute(ctx)
  registerDocTools(ctx, config)
}

/* ------------------------------------------------------------------ 听写 */

/** 单段录音的上限：16k 单声道 30 秒约 1MB，这里给到 8MB 足够。 */
const MAX_AUDIO_BYTES = 8 * 1024 * 1024
/** 本地模型可能是冷的：第一次识别先等它准备好，最长等这么久。 */
const PREPARE_TIMEOUT_MS = 45000
/** 一句话识别的超时。 */
const TRANSCRIBE_TIMEOUT_MS = 60000

/** 读完整请求体。 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_AUDIO_BYTES) {
        /* 0.138 · B13：以前抛 'audio too large'，文档路由也会撞上它，回成 500。现在带上错误码，路由统一回 413。 */
        const error = new Error('内容超过 8 MB 上限')
        error.code = 'TOO_LARGE'
        reject(error)
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

/** 0.138：带错误码的内部错误 → 该回的 HTTP 状态（413 太大 / 400 会话 id 或文件名不合法）；不是这几类返回 null。 */
function httpErrorOf(error) {
  const code = error === null || error === undefined ? '' : error.code
  if (code === 'TOO_LARGE') return { status: 413, body: { ok: false, reason: 'too-large', message: '内容超过 8 MB 上限' } }
  if (code === 'BAD_SID') return { status: 400, body: { ok: false, reason: 'bad-sid', message: '会话 id 里有不允许的字符' } }
  if (code === 'BAD_NAME') return { status: 400, body: { ok: false, reason: 'bad-file-name', message: '文件名里有不允许的字符' } }
  return null
}

/** 造一个带错误码的错误。 */
function codedError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

/** 统一回一个 JSON，避免各处忘了 setHeader。 */
function sendJson(res, status, body) {
  if (res.writableEnded === true || res.destroyed === true) return
  const text = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(text)
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 调 DSH 自己的识别服务。
 *
 * 服务形状（见宿主 `speechToText`）：`snapshot()` 看选中的 provider 与它们的准备状态，
 * `prepare(id)` 预热模型，`resolve({audio, language})` 出一份识别 spec，`transcribe(spec, signal)` 出文字。
 * @param {any} speech 宿主的 speechToText 服务。
 * @param {Uint8Array} audio 16k 单声道 PCM16 WAV。
 * @returns {Promise<string>} 识别出的文字。
 */
async function transcribe(speech, audio) {
  const snapshot = typeof speech.snapshot === 'function' ? speech.snapshot() : null
  const providerId = snapshot === null || snapshot === undefined
    ? undefined
    : (snapshot.selection === undefined || snapshot.selection === null ? undefined : snapshot.selection.providerId)
  const providers = snapshot === null || snapshot === undefined || Array.isArray(snapshot.providers) !== true
    ? []
    : snapshot.providers
  const provider = providers.find(entry => entry !== null && entry !== undefined && entry.id === providerId)
  /* 模型是冷的就等它热起来：第一次录音不至于直接报失败。 */
  if (providerId !== undefined && providerId !== null
    && provider !== undefined && (provider.preparation === undefined || provider.preparation === null
      || provider.preparation.phase !== 'ready')) {
    try {
      speech.prepare(providerId)
    } catch (error) { /* 下面等准备状态时会给出原因 */ }
    const deadline = Date.now() + PREPARE_TIMEOUT_MS
    while (Date.now() < deadline) {
      const current = (typeof speech.snapshot === 'function' ? speech.snapshot() : null)
      const list = current === null || current === undefined || Array.isArray(current.providers) !== true
        ? []
        : current.providers
      const entry = list.find(item => item !== null && item !== undefined && item.id === providerId)
      const phase = entry === undefined || entry.preparation === undefined || entry.preparation === null
        ? ''
        : entry.preparation.phase
      if (phase === 'ready') break
      if (phase === 'failed') {
        const message = entry.preparation.message === undefined ? '语音模型准备失败' : entry.preparation.message
        throw new Error(String(message))
      }
      await sleep(300)
    }
  }
  const spec = speech.resolve({ audio, language: 'zh' })
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TRANSCRIBE_TIMEOUT_MS)
  try {
    const result = await speech.transcribe(spec, controller.signal)
    if (typeof result === 'string') return result
    if (result !== null && result !== undefined && typeof result.text === 'string') return result.text
    return ''
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 开一条本机路由给客户端用：`POST /annotate/transcribe { audio: base64(wav) }` → `{ ok, text }`。
 *
 * 为什么要绕一层：DSH 的识别服务只挂在宿主上下文上，浏览器半边 `ctx.get('speechToText')` 拿到的是 undefined。
 * 客户端录一段 16k 单声道 WAV（这是这个服务要求的格式），发过来由宿主去识别。
 * @param {import('@deepseek-ai/cordis').Context} ctx 宿主上下文。
 */
function registerTranscribeRoute(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'prefix',
      path: '/annotate',
      handler: async (req, res) => {
        const url = String(req.url === undefined ? '/' : req.url)
        if (url.startsWith('/annotate/transcribe') !== true) {
          sendJson(res, 404, { ok: false, reason: 'not-found' })
          return
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, reason: 'method-not-allowed' })
          return
        }
        try {
          const raw = await readBody(req)
          let payload = null
          try {
            payload = JSON.parse(raw.toString('utf8'))
          } catch (error) {
            sendJson(res, 400, { ok: false, reason: 'bad-json' })
            return
          }
          const base64 = payload === null || typeof payload !== 'object' ? '' : String(payload.audio === undefined ? '' : payload.audio)
          if (base64 === '') {
            sendJson(res, 400, { ok: false, reason: 'no-audio' })
            return
          }
          const speech = ctx.get('speechToText')
          if (speech === undefined || speech === null || typeof speech.transcribe !== 'function') {
            sendJson(res, 503, { ok: false, reason: 'unsupported', message: '这台机器没有挂载语音识别服务' })
            return
          }
          const audio = new Uint8Array(Buffer.from(base64, 'base64'))
          const text = String(await transcribe(speech, audio)).trim()
          sendJson(res, 200, { ok: true, text })
        } catch (error) {
          const mapped = httpErrorOf(error)
          if (mapped !== null) {
            sendJson(res, mapped.status, mapped.body)
            return
          }
          const message = error instanceof Error ? error.message : String(error)
          try {
            ctx.logger?.warn?.(`[dsh-annotate] 听写失败：${message}`)
          } catch (logError) { /* 日志失败不影响返回 */ }
          sendJson(res, 500, { ok: false, reason: 'error', message })
        }
      },
    }), 'annotate: 听写路由')
  })
}

/* --------------------------------------------------- 文档文件（方案 B′：一会话一文件夹） */

/** 单份文档的上限，和读 body 的上限一致。 */
const MAX_DOC_BYTES = 8 * 1024 * 1024
/** 每个会话文件夹里的元数据文件名（记录完整会话 id、标题、标题→文件名映射）。 */
const META_NAME = '_session.json'

/** 读一个配置值：宿主交过来的可能是原值，也可能是 volatile 引用（带 get() 的对象）。两种都认。 */
function live(value, fallback) {
  let current = value
  if (current !== null && typeof current === 'object' && typeof current.get === 'function') {
    try {
      current = current.get()
    } catch (error) {
      current = undefined
    }
  }
  return current === undefined || current === null ? fallback : current
}

/** 文档根目录：配置优先，否则 ${DSH_HOME}/annotate-docs。 */
function docsRoot(config) {
  const safe = config === null || config === undefined || typeof config !== 'object' ? {} : config
  /* 0.138 · A14：docDir 是 volatile 字段，宿主给的是引用对象。以前用 typeof === 'string' 判，永远判不中，设置页填了也不生效。 */
  const rawDir = live(safe.docDir, '')
  const custom = typeof rawDir === 'string' ? rawDir.trim() : ''
  if (custom !== '') return custom
  const home = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME !== ''
    ? process.env.DSH_HOME
    : path.join(os.homedir(), '.dsh')
  return path.join(home, 'annotate-docs')
}

/** 会话短 id：会话 id 一律 session-xxx，取尾巴 8 位当文件夹名。 */
function sessionTailOf(sessionId) {
  const raw = String(sessionId === undefined || sessionId === null ? '' : sessionId)
  /* 0.138 · A9：只接受字母、数字、- 和 _。以前只做截取，sid 是 session-.. 时尾巴就是 ..，目录就走到根目录外面去了。
     所有用到会话目录的地方都经过这里，所以一处挡住就够；路由把 BAD_SID 回成 400。 */
  if (raw !== '' && /^[0-9A-Za-z_-]+$/u.test(raw) !== true) throw codedError('BAD_SID', '会话 id 里有不允许的字符')
  const tail = raw.replace(/^session-/u, '').slice(0, 8)
  return tail === '' ? 'nosid' : tail
}

/** 一段能当文件名用的文字：去掉 Windows 非法字符、压缩空白、掐长度。 */
function safeSegment(value, max) {
  const cleaned = String(value === undefined || value === null ? '' : value)
    /* eslint-disable-next-line no-control-regex */
    .replace(/[\\/:*?"<>|\u0000-\u001f]/gu, '-')
    .replace(/\s+/gu, ' ')
    .replace(/^[.\s-]+/u, '')
    .replace(/[.\s-]+$/u, '')
    .trim()
    .slice(0, max)
  return cleaned
}

/** 从正文里抓第一个标题当兜底文件名。 */
function titleFromText(text) {
  const matched = /^#{1,3}\s+(.+)$/mu.exec(String(text === undefined || text === null ? '' : text))
  return matched === null ? '' : String(matched[1]).trim()
}

async function exists(full) {
  try {
    await fs.access(full)
    return true
  } catch (error) {
    /* 0.138 · A16：只有 ENOENT 才算「不存在」；没权限、被锁这些直接抛，别当成名字可用（0.134.1 的同一类）。 */
    if (error !== null && error !== undefined && error.code === 'ENOENT') return false
    throw error
  }
}

/** 0.138 · B14：客户端指定的文件名（不带 .md）能不能用：没有路径分隔符和 Windows 非法字符、不是保留名、不以点或空格结尾。 */
function fileNameOk(base) {
  const name = String(base === undefined || base === null ? '' : base)
  if (name === '' || name === '.' || name === '..') return false
  /* eslint-disable-next-line no-control-regex */
  if (/[\\/:*?"<>|\u0000-\u001f]/u.test(name)) return false
  if (/[. ]$/u.test(name)) return false
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/iu.test(name)) return false
  return true
}

/* 0.138 · B7 / A10c：同一个目录（md + _session.json）或同一个表格文件的写操作排队做。
   以前两个请求同时到会各读各的、后写的盖掉先写的（表格丢一格；_session.json 丢映射）。 */
const FILE_QUEUES = new Map()

/** 按 key 串行执行 task；返回 task 的结果（或把它的错误抛给调用方），不影响排在后面的。 */
function withFileLock(key, task) {
  const k = String(key).toLowerCase()
  const prev = FILE_QUEUES.get(k) || Promise.resolve()
  const run = prev.then(() => task())
  const tail = run.then(() => undefined, () => undefined)
  FILE_QUEUES.set(k, tail)
  tail.then(() => {
    if (FILE_QUEUES.get(k) === tail) FILE_QUEUES.delete(k)
  })
  return run
}

/** 0.138 · A3：磁盘上这份和调用方读到时的还是不是同一份。expect = { mtime?, bytes? }；没给就不查；文件不在也不拦（当新建）。对不上返回现在的 { mtime, bytes }。 */
async function staleAgainst(full, expect) {
  const want = expect === null || expect === undefined || typeof expect !== 'object' ? {} : expect
  const hasMtime = typeof want.mtime === 'number' && Number.isFinite(want.mtime) && want.mtime > 0
  const hasBytes = typeof want.bytes === 'number' && Number.isFinite(want.bytes) && want.bytes >= 0
  if (!hasMtime && !hasBytes) return null
  let stat = null
  try {
    stat = await fs.stat(full)
  } catch (error) {
    if (error !== null && error !== undefined && error.code === 'ENOENT') return null
    throw error
  }
  if (hasMtime ? Math.abs(stat.mtimeMs - want.mtime) > 1 : stat.size !== want.bytes) return { mtime: stat.mtimeMs, bytes: stat.size }
  return null
}

async function readMeta(dir) {
  try {
    const raw = await fs.readFile(path.join(dir, META_NAME), 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed !== null && typeof parsed === 'object') {
      if (parsed.files === null || typeof parsed.files !== 'object') parsed.files = {}
      return parsed
    }
  } catch (error) { /* 没有或坏了：当空的 */ }
  return { files: {} }
}

async function writeMeta(dir, meta) {
  await fs.mkdir(dir, { recursive: true })
  /* 0.138 · B7：原子写。以前直接 writeFile，写到一半断了这份就是坏 JSON，readMeta 当空的，标题映射全丢。 */
  await writeFileAtomic(path.join(dir, META_NAME), JSON.stringify(meta, null, 2), 'utf8')
}

/** 同名文档不覆盖：`标题.md` 占了就 `标题-2.md`。 */
async function pickName(dir, wanted) {
  let candidate = wanted
  let index = 2
  while (await exists(path.join(dir, candidate + '.md'))) {
    candidate = wanted + '-' + String(index)
    index += 1
  }
  return candidate
}

/** 写一份文档：进 `<root>/<会话尾8位>/<标题>.md`，返回落点。 */
/* ------------------------------------------------ 0.136.1 · md 写盘：先留 .md.bak，再原子写 */
/*
 * 以前 saveDoc / writeDoc 都是直接 fs.writeFile 覆盖 .md：没有备份；写到一半出错，原文件就是半截。
 * 现在：
 *   ① 文件已存在时，先用 COPYFILE_EXCL 拷一份 `<名>.md.bak`（第一次写之前的原件，只留最早那份；已存在就跳过，绝不覆盖）。
 *      拷不出来不拦写盘，只把原因回给调用方记日志（和 0.134.2 的 bakError 一个口径）。
 *   ② 原子写：先写 `<名>.md.<随机>.tmp`（wx 新建）→ fsync → rename 覆盖。任何一步失败，删掉自己写的临时文件再抛错，原文件完好。
 *      rename 在 Windows 上偶尔因为文件被别的进程短暂占用而失败（EPERM / EBUSY / EACCES），隔 60ms 重试，最多 3 次。
 */
const MD_RENAME_RETRIES = 3

/** 原子写：临时文件（wx 新建）→ fsync → rename 覆盖；失败删掉自己的临时文件再抛错，原文件完好。data 是字符串（按 encoding）或 Buffer。 */
async function writeFileAtomic(full, data, encoding) {
  const tmp = full + '.' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.tmp'
  let handle = null
  try {
    handle = await fs.open(tmp, 'wx')
    if (typeof data === 'string') await handle.writeFile(data, encoding === undefined ? 'utf8' : encoding)
    else await handle.writeFile(data)
    await handle.sync()
    await handle.close()
    handle = null
    for (let attempt = 0; ; attempt += 1) {
      try {
        await fs.rename(tmp, full)
        break
      } catch (error) {
        const code = error === null || error === undefined ? '' : error.code
        if (attempt >= MD_RENAME_RETRIES - 1 || (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')) throw error
        await new Promise(resolve => setTimeout(resolve, 60))
      }
    }
  } catch (error) {
    if (handle !== null) {
      try { await handle.close() } catch (closeError) { /* 忽略 */ }
    }
    /* 只删自己刚写的临时文件；原文件没被碰过。 */
    try { await fs.unlink(tmp) } catch (unlinkError) { /* 没写出来就不在 */ }
    throw error
  }
}

async function writeMdSafely(full, text) {
  let bakError = ''
  try {
    await fs.copyFile(full, full + '.bak', COPY_EXCL)
  } catch (error) {
    const code = error === null || error === undefined ? '' : error.code
    /* ENOENT：原文件还不存在（新文档），不用备份；EEXIST：最早那份已经在了，跳过。 */
    if (code !== 'ENOENT' && code !== 'EEXIST') bakError = error instanceof Error ? error.message : String(error)
  }
  await writeFileAtomic(full, text, 'utf8')
  return { bakError }
}

async function saveDoc(root, sessionId, title, text, fileName, tailHint, expect) {
  /* 0.138：同一个会话目录的写排队（md 和 _session.json 是读-改-写）。 */
  const hintedKey = typeof tailHint === 'string' && /^[0-9a-z]{1,16}$/u.test(tailHint) ? tailHint : ''
  const lockDir = path.join(root, hintedKey === '' ? sessionTailOf(sessionId) : hintedKey)
  return withFileLock(lockDir, () => saveDocLocked(root, sessionId, title, text, fileName, tailHint, expect))
}

async function saveDocLocked(root, sessionId, title, text, fileName, tailHint, expect) {
  /* tailHint：文档是从某个会话目录读来的，就写回那个目录。
     以前只按 sid 落目录，sid 一旦被写串，同一份文档就会在别的会话目录里长出一份副本。 */
  const hinted = typeof tailHint === 'string' && /^[0-9a-z]{1,16}$/u.test(tailHint) ? tailHint : ''
  const dir = path.join(root, hinted === '' ? sessionTailOf(sessionId) : hinted)
  await fs.mkdir(dir, { recursive: true })
  const meta = await readMeta(dir)
  /* 只有写进「本会话自己的目录」时才记 sid。带 tailHint 往别的会话目录写的时候，
     以前会把目标目录 _session.json 里的 sid 改成本次写入者的 sid，而 listAll 正是按 meta.sid 列文档，
     于是别人的目录被认领、文档跟着串会话（2026-11-27 Claude 审计指出）。 */
  if (hinted === '' || hinted === sessionTailOf(sessionId)) {
    meta.sid = String(sessionId === undefined || sessionId === null ? '' : sessionId)
  }
  const wanted = safeSegment(title, 40) || safeSegment(titleFromText(text), 40) || '未命名文档'
  let file = typeof meta.files[wanted] === 'string' ? meta.files[wanted] : ''
  /* 客户端知道这份文档叫什么（`fileName`）：同名/无标题的两份文档按 title 路由会写错文件，
     所以指定了就优先用它。0.138 · B14：不合法的文件名直接拒绝（400），不再悄悄退回按标题找。 */
  const asked = typeof fileName === 'string' ? fileName.replace(/\.md$/iu, '').trim() : ''
  if (asked !== '' && fileNameOk(asked) !== true) throw codedError('BAD_NAME', '文件名里有不允许的字符')
  if (asked !== '') {
    file = asked
  } else if (file === '' || (await exists(path.join(dir, file + '.md'))) !== true) {
    file = await pickName(dir, wanted)
  }
  const full = path.join(dir, file + '.md')
  /* 0.138 · A3：调用方带了它读到这份时的 mtime / 字节数，磁盘上已经不是那一份了就不写（路由回 409）。 */
  const stale = await staleAgainst(full, expect)
  if (stale !== null) return { conflict: true, dir, file: file + '.md', title: wanted, full, mtime: stale.mtime, bytes: stale.bytes }
  /* 0.138 · A8：这个标题挪到映射表最后——清单按「最后写入的那个标题」报这份文件。 */
  delete meta.files[wanted]
  meta.files[wanted] = file
  const written = await writeMdSafely(path.join(dir, file + '.md'), text)
  meta.at = Date.now()
  await writeMeta(dir, meta)
  let mtime = 0
  try { mtime = (await fs.stat(full)).mtimeMs } catch (error) { mtime = 0 }
  return { dir, file: file + '.md', title: wanted, full, bakError: written.bakError, mtime }
}

/** 0.138 · B4：这次启动里已经做过的一次性活（搬旧文件、当天的快照），键是「做什么|根目录|会话尾巴[|日期]」。 */
const DONE_ONCE = new Set()

/** 旧版平铺文件（`<会话尾8位>-<哈希>.md`）搬进新结构；只在读的时候顺手做一次。
 *  0.137：搬完以后原件挪进 `<根>/_trash/<原名>`（重名加 -2、-3…，见 moveToTrash），不再 unlink。 */
async function migrateLegacy(root, sessionId) {
  const tail = sessionTailOf(sessionId)
  /* 0.138 · B4：每个会话每次启动只扫一次根目录。以前每次列清单（每 4 秒）都扫。 */
  const onceKey = 'migrate|' + String(root) + '|' + tail
  if (DONE_ONCE.has(onceKey)) return 0
  DONE_ONCE.add(onceKey)
  let names = []
  try {
    names = await fs.readdir(root)
  } catch (error) {
    return 0
  }
  let moved = 0
  for (const name of names) {
    if (name.endsWith('.md') !== true) continue
    if (name.startsWith(tail + '-') !== true) continue
    const full = path.join(root, name)
    try {
      const text = await fs.readFile(full, 'utf8')
      await saveDoc(root, sessionId, titleFromText(text) || '未命名文档', text)
      await moveToTrash(root, full, name)
      moved += 1
    } catch (error) { /* 单份失败不影响其它 */ }
  }
  return moved
}

/**
 * 列一个会话文件夹里的可读文档（按修改时间倒序）。
 * 默认只列 `.md`（`/annotate-doc/*` 与三个文档工具的契约，不许变）；
 * `opts.others === true` 时改为只列**非 .md** 的文件，并带上 `kind`（0.115 `/annotate-file/list` 用）。
 */
async function listSessionDocs(root, sessionId, opts) {
  const others = opts !== null && opts !== undefined && opts.others === true
  const dir = path.join(root, sessionTailOf(sessionId))
  const meta = await readMeta(dir)
  let names = []
  try {
    names = await fs.readdir(dir)
  } catch (error) {
    return []
  }
  const items = []
  for (const name of names) {
    if (others === true) {
      if (name.endsWith('.md') === true || name === META_NAME) continue
      /* 0.118.1：写回时留的 `.bak`、Office 的 `~$` 锁文件、临时文件都不要列进来 ——
         它们出现在列表里只会让用户点到一个「不支持预览」的死行。 */
      /* 0.134：时间戳备份（`.bak-YYYYMMDD-HHMMSS[-N]`）也不列；`_trash` 是目录，下面 isFile 已经挡掉。 */
      if (/\.bak$|\.bak-\d{8}-\d{6}(?:-\d+)?$|\.tmp$|^~\$/u.test(name) === true) continue
      const full = path.join(dir, name)
      let stat = null
      try {
        stat = await fs.stat(full)
      } catch (error) {
        continue
      }
      if (stat.isFile() !== true) continue
      const kind = fileKindOf(name)
      items.push({
        title: name,
        file: name,
        kind,
        supported: READABLE_KINDS.has(kind),
        bytes: stat.size,
        mtime: stat.mtimeMs,
      })
      continue
    }
    if (name.endsWith('.md') !== true) continue
    const full = path.join(dir, name)
    /* 0.138 · A15：文件在列目录和 stat 之间被挪走时跳过这一份，不要让整张清单回 500。 */
    let stat = null
    try {
      stat = await fs.stat(full)
    } catch (error) {
      continue
    }
    if (stat.isFile() !== true) continue
    const file = name.slice(0, -3)
    /* 0.138 · A8：同一个文件换过标题时有好几个键指着它，取最后写入的那个（saveDoc 每次把标题挪到最后）。 */
    let titleKey
    for (const pair of Object.entries(meta.files)) {
      if (pair[1] === file) titleKey = pair[0]
    }
    items.push({
      title: titleKey === undefined ? file : titleKey,
      file: name,
      bytes: stat.size,
      mtime: stat.mtimeMs,
    })
  }
  items.sort((a, b) => b.mtime - a.mtime)
  return items
}

/* ------------------------------------------------ 通用文件读取（0.115 · P1：md / txt / code / csv） */

/** 扩展名 → 文件类型。P1 只实现 md/txt/code/csv，其余类型认得出但返回 unsupported。 */
const FILE_KIND_BY_EXT = {
  md: 'md', markdown: 'md',
  txt: 'txt', log: 'txt', text: 'txt',
  js: 'code', cjs: 'code', mjs: 'code', jsx: 'code', ts: 'code', tsx: 'code', json: 'code',
  py: 'code', css: 'code', html: 'code', htm: 'code', xml: 'code', yml: 'code', yaml: 'code',
  toml: 'code', ini: 'code', sh: 'code', ps1: 'code', bat: 'code', cmd: 'code', sql: 'code',
  c: 'code', h: 'code', cpp: 'code', hpp: 'code', cs: 'code', java: 'code', kt: 'code',
  go: 'code', rs: 'code', rb: 'code', php: 'code', lua: 'code', swift: 'code', vue: 'code',
  csv: 'csv',
  xlsx: 'xlsx', xlsm: 'xlsx', xls: 'xlsx',
  docx: 'docx', pptx: 'pptx',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', bmp: 'image', svg: 'image',
}
/** 本版真正能读的类型。 */
const P1_KINDS = new Set(['md', 'txt', 'code', 'csv'])
/** 0.116 起真正能读的类型（P1 四种 + xlsx）。 */
const READABLE_KINDS = new Set([...P1_KINDS, 'xlsx', 'docx', 'pptx'])
/** 表格上限：超出截断并标 `caps.truncated`。 */
const TABLE_MAX_ROWS = 5000
const TABLE_MAX_COLS = 64

/** 文件名 → kind；认不出的扩展名返回空串。 */
function fileKindOf(name) {
  const base = String(name === undefined || name === null ? '' : name)
  const dot = base.lastIndexOf('.')
  if (dot <= 0 || dot === base.length - 1) return ''
  const ext = base.slice(dot + 1).toLowerCase()
  return Object.prototype.hasOwnProperty.call(FILE_KIND_BY_EXT, ext) ? FILE_KIND_BY_EXT[ext] : ''
}

/**
 * RFC 4180 风格的 CSV 解析：`"` 包裹、`""` 转义、字段内换行、CRLF/LF/CR 都认；去 UTF-8 BOM。
 * 不用 split(',')：引号里的逗号和换行会把表拆坏。
 * 超过 maxRows 行或 maxCols 列就截断，返回 `{ rows, truncated }`。
 */
function parseCsv(text, maxRows, maxCols) {
  const src = String(text === undefined || text === null ? '' : text).replace(/^﻿/u, '')
  const rowLimit = Number.isFinite(maxRows) && maxRows > 0 ? Math.floor(maxRows) : TABLE_MAX_ROWS
  const colLimit = Number.isFinite(maxCols) && maxCols > 0 ? Math.floor(maxCols) : TABLE_MAX_COLS
  const rows = []
  let truncated = false
  let row = []
  let field = ''
  let quoted = false
  let i = 0
  const pushField = () => {
    if (row.length < colLimit) row.push(field)
    else truncated = true
    field = ''
  }
  const pushRow = () => {
    pushField()
    rows.push(row)
    row = []
  }
  while (i < src.length) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 2; continue }
        quoted = false
        i += 1
        continue
      }
      field += ch
      i += 1
      continue
    }
    if (ch === '"' && field === '') { quoted = true; i += 1; continue }
    if (ch === ',') { pushField(); i += 1; continue }
    if (ch === '\r' || ch === '\n') {
      pushRow()
      if (ch === '\r' && src[i + 1] === '\n') i += 1
      i += 1
      if (rows.length >= rowLimit) {
        if (i < src.length) truncated = true
        return { rows, truncated }
      }
      continue
    }
    field += ch
    i += 1
  }
  /* 末行没有换行符：只要这一行有内容就收下（文件末尾的单个换行不额外多出一个空行）。 */
  if (field !== '' || row.length > 0 || quoted) pushRow()
  return { rows, truncated }
}

/**
 * 路径守卫（纯函数，不碰磁盘）：把客户端给的 `path` 解析成磁盘全路径，并保证它仍在
 * `<root>/<本会话尾巴>/` 内。
 * - 不含分隔符的单纯文件名 → 相对本会话目录；
 * - 含分隔符的相对路径 → 相对 annotate-docs 根（形如 `<尾巴>/x.csv`）；
 * - 绝对路径原样解析。
 * 解析到根目录之外或别的会话目录 → `{ ok:false, status:409, reason:'cross-session' }`。
 */
function resolveSessionFile(root, sessionId, rawPath) {
  const raw = String(rawPath === undefined || rawPath === null ? '' : rawPath).trim()
  if (raw === '' || raw.indexOf('\u0000') >= 0) return { ok: false, status: 400, reason: 'no-path' }
  const tail = sessionTailOf(sessionId)
  const unified = raw.replace(/\\/gu, '/')
  const absolute = path.isAbsolute(raw) || /^[a-zA-Z]:\//u.test(unified)
  const base = absolute ? '' : (unified.indexOf('/') < 0 ? path.join(root, tail) : root)
  const full = absolute ? path.resolve(raw) : path.resolve(base, unified)
  const rel = path.relative(path.resolve(root), full)
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    return { ok: false, status: 409, reason: 'cross-session' }
  }
  const parts = rel.split(/[\\/]+/u)
  if (parts.length < 2 || parts[0] !== tail) return { ok: false, status: 409, reason: 'cross-session' }
  const name = parts[parts.length - 1]
  if (name === META_NAME) return { ok: false, status: 404, reason: 'missing' }
  return { ok: true, full, rel: parts.join('/'), tail, name }
}

/** 每种 kind 的能力位：md 能写回 / 导出；xlsx（0.116）能导出批注，不能写回。 */
function capsOf(kind) {
  if (kind === 'md') return { read: true, writeBack: true, export: true }
  if (kind === 'xlsx') return { read: true, writeBack: false, export: true }
  return { read: true, writeBack: false, export: false }
}

/* ------------------------------------------------ 0.116 · P2：xlsx 只读解析（自写，不引第三方库） */

/** 单个 zip 条目解压后的上限：防 zip 炸弹（8 MB 的 xlsx 解开一般远小于这个）。 */
const XLSX_ENTRY_MAX = 64 * 1024 * 1024
/** 最多读几张工作表。 */
const XLSX_MAX_SHEETS = 32

/**
 * 读 zip 目录（只支持 stored / deflate，不支持 zip64 与加密），返回 Map<路径, () => Buffer>（按需解压）。
 * 只用 `node:zlib` 的 inflateRawSync；不校验 CRC（只读预览，不往回写）。
 */
function readZip(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new Error('不是 zip 文件')
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('不是 zip 文件（找不到目录尾）')
  const count = buf.readUInt16LE(eocd + 10)
  let at = buf.readUInt32LE(eocd + 16)
  if (count === 0xffff || at === 0xffffffff) throw new Error('不支持 zip64')
  const entries = new Map()
  for (let n = 0; n < count; n += 1) {
    if (at + 46 > buf.length || buf.readUInt32LE(at) !== 0x02014b50) throw new Error('zip 目录损坏')
    const flags = buf.readUInt16LE(at + 8)
    const method = buf.readUInt16LE(at + 10)
    const compSize = buf.readUInt32LE(at + 20)
    const size = buf.readUInt32LE(at + 24)
    const nameLen = buf.readUInt16LE(at + 28)
    const extraLen = buf.readUInt16LE(at + 30)
    const commentLen = buf.readUInt16LE(at + 32)
    const local = buf.readUInt32LE(at + 42)
    const name = buf.slice(at + 46, at + 46 + nameLen).toString('utf8')
    at += 46 + nameLen + extraLen + commentLen
    if ((flags & 1) === 1) throw new Error('加密的 xlsx 不支持')
    entries.set(name, () => {
      if (local + 30 > buf.length || buf.readUInt32LE(local) !== 0x04034b50) throw new Error('zip 条目损坏：' + name)
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
      const raw = buf.slice(start, start + compSize)
      if (method === 0) return raw
      if (method !== 8) throw new Error('不支持的压缩方式 ' + String(method))
      if (size > XLSX_ENTRY_MAX) throw new Error('条目太大：' + name)
      return zlib.inflateRawSync(raw, { maxOutputLength: XLSX_ENTRY_MAX })
    })
  }
  return entries
}

/** XML 实体解码（&amp; &lt; &gt; &quot; &apos; &#n; &#xh;）。 */
function xmlDecode(text) {
  return String(text === undefined || text === null ? '' : text).replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/gu, (all, code) => {
    if (code === 'amp') return '&'
    if (code === 'lt') return '<'
    if (code === 'gt') return '>'
    if (code === 'quot') return '"'
    if (code === 'apos') return "'"
    const n = code[1] === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
    return Number.isFinite(n) ? String.fromCodePoint(n) : all
  })
}

/** 一个标签的属性表（忽略命名空间前缀：`r:id` 存成 `r:id` 与 `id` 两份）。 */
function xmlAttrs(text) {
  const out = {}
  const re = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gu
  let m = re.exec(text)
  while (m !== null) {
    const value = xmlDecode(m[2] !== undefined ? m[2] : m[3])
    out[m[1]] = value
    const colon = m[1].indexOf(':')
    if (colon > 0 && out[m[1].slice(colon + 1)] === undefined) out[m[1].slice(colon + 1)] = value
    m = re.exec(text)
  }
  return out
}

/** 富文本 / 内联字符串：把 `<t>` 拼起来，跳过注音 `<rPh>`。 */
function xmlTexts(fragment) {
  const body = String(fragment).replace(/<rPh\b[\s\S]*?<\/rPh>/gu, '')
  let out = ''
  const re = /<t\b[^>]*>([\s\S]*?)<\/t>/gu
  let m = re.exec(body)
  while (m !== null) {
    out += xmlDecode(m[1])
    m = re.exec(body)
  }
  return out
}

/** `B3` → { row:2, col:1 }（从 0 起）；坏输入 → null。 */
function cellRefToRC(ref) {
  const m = /^\$?([A-Z]{1,3})\$?(\d{1,7})$/u.exec(String(ref).toUpperCase())
  if (m === null) return null
  let col = 0
  for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64)
  return { row: Number(m[2]) - 1, col: col - 1 }
}

/** 内置数字格式里哪些是日期 / 时间（ECMA-376 18.8.30）。 */
const XLSX_DATE_FMT_IDS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 30, 36, 45, 46, 47, 50, 57])

/** 自定义格式串是不是日期：去掉引号里的字面量和 [颜色] 之后还含 y / d，或含 m 且同时有 h/s。 */
function isDateFormatCode(code) {
  const plain = String(code === undefined || code === null ? '' : code)
    .replace(/"[^"]*"/gu, '').replace(/\[[^\]]*\]/gu, '').replace(/\\./gu, '').toLowerCase()
  if (/[yd]/u.test(plain)) return true
  return /m/u.test(plain) && /[hs]/u.test(plain)
}

/** Excel 序列号 → `YYYY-MM-DD`（有时间部分就加 ` HH:MM`）。date1904 为 true 时以 1904-01-01 为 0。 */
function excelSerialToDate(serial, date1904) {
  const n = Number(serial)
  if (!Number.isFinite(n)) return String(serial)
  const base = date1904 === true ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30)
  const ms = Math.round(n * 86400000)
  const d = new Date(base + ms)
  const pad = v => String(v).padStart(2, '0')
  const day = String(d.getUTCFullYear()) + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate())
  const secs = Math.round((n - Math.floor(n)) * 86400)
  if (secs === 0 || secs === 86400) return day
  return day + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes())
}

/** 解析一张 sheet 的 XML。返回 { rows, truncated, formulas?, merges? }。 */
function parseSheetXml(xml, shared, dateStyles, date1904, maxRows, maxCols) {
  const grid = []
  const formulas = {}
  const sharedFormulas = {}
  let truncated = false
  let width = 0
  let autoRow = -1
  const rowRe = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/gu
  let rm = rowRe.exec(xml)
  while (rm !== null) {
    const rowAttrs = xmlAttrs(rm[1])
    const rowIndex = rowAttrs.r !== undefined && /^\d+$/u.test(rowAttrs.r) ? Number(rowAttrs.r) - 1 : autoRow + 1
    autoRow = rowIndex
    const inner = rm[2] === undefined ? '' : rm[2]
    rm = rowRe.exec(xml)
    if (rowIndex >= maxRows) { truncated = true; continue }
    let autoCol = -1
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/gu
    let cm = cellRe.exec(inner)
    while (cm !== null) {
      const attrs = xmlAttrs(cm[1])
      const body = cm[2] === undefined ? '' : cm[2]
      cm = cellRe.exec(inner)
      const pos = attrs.r !== undefined ? cellRefToRC(attrs.r) : null
      const col = pos === null ? autoCol + 1 : pos.col
      autoCol = col
      if (col >= maxCols) { truncated = true; continue }
      const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/u.exec(body)
      const raw = vMatch === null ? '' : xmlDecode(vMatch[1])
      const type = attrs.t === undefined ? 'n' : attrs.t
      let value = ''
      if (type === 's') {
        const idx = Number(raw)
        value = Number.isInteger(idx) && idx >= 0 && idx < shared.length ? shared[idx] : ''
      } else if (type === 'inlineStr') {
        const is = /<is\b[^>]*>([\s\S]*?)<\/is>/u.exec(body)
        value = is === null ? '' : xmlTexts(is[1])
      } else if (type === 'b') {
        value = raw === '1' ? 'TRUE' : (raw === '0' ? 'FALSE' : raw)
      } else if (type === 'str' || type === 'e' || type === 'd') {
        value = raw
      } else if (raw !== '') {
        const style = attrs.s !== undefined ? Number(attrs.s) : 0
        /* 非日期数字去掉二进制浮点尾巴（12.500000000000002 → 12.5），15 位有效数字和 Excel 显示一致。 */
        const num = Number(raw)
        value = dateStyles.has(style)
          ? excelSerialToDate(raw, date1904)
          : (Number.isFinite(num) ? String(Number(num.toPrecision(15))) : raw)
      }
      /* 公式：只取缓存值（<v>），公式原文另放 formulas，不评估。共享公式的从属格没有原文，标出来源。 */
      const fMatch = /<f\b([^>]*?)(?:\/>|>([\s\S]*?)<\/f>)/u.exec(body)
      const ref = colName(col) + String(rowIndex + 1)
      if (fMatch !== null) {
        const fAttrs = xmlAttrs(fMatch[1])
        const text = fMatch[2] === undefined ? '' : xmlDecode(fMatch[2])
        if (text !== '') {
          formulas[ref] = '=' + text
          if (fAttrs.t === 'shared' && fAttrs.si !== undefined) sharedFormulas[fAttrs.si] = { text, ref }
        } else if (fAttrs.t === 'shared' && fAttrs.si !== undefined && sharedFormulas[fAttrs.si] !== undefined) {
          formulas[ref] = '=' + sharedFormulas[fAttrs.si].text + '（共享自 ' + sharedFormulas[fAttrs.si].ref + '）'
        }
      }
      while (grid.length <= rowIndex) grid.push([])
      grid[rowIndex][col] = value
      if (col + 1 > width) width = col + 1
    }
  }
  /* 合并单元格：只在左上角留值，其余清空；区域列表原样给出（裁到上限内）。 */
  const merges = []
  const mergeRe = /<mergeCell\b([^>]*?)\/?>/gu
  let mm = mergeRe.exec(xml)
  while (mm !== null) {
    const range = xmlAttrs(mm[1]).ref
    mm = mergeRe.exec(xml)
    if (typeof range !== 'string') continue
    const [a, b] = range.split(':')
    const from = cellRefToRC(a)
    const to = cellRefToRC(b === undefined ? a : b)
    if (from === null || to === null) continue
    if (from.row >= maxRows || from.col >= maxCols) continue
    merges.push(range)
    for (let r = from.row; r <= Math.min(to.row, maxRows - 1); r += 1) {
      for (let c = from.col; c <= Math.min(to.col, maxCols - 1); c += 1) {
        if (r === from.row && c === from.col) continue
        if (grid[r] !== undefined && grid[r][c] !== undefined) grid[r][c] = ''
      }
    }
  }
  const rows = grid.map((line) => {
    const out = []
    for (let c = 0; c < width; c += 1) out.push(line[c] === undefined ? '' : String(line[c]))
    return out
  })
  const sheet = { rows }
  if (truncated) sheet.truncated = true
  if (Object.keys(formulas).length > 0) sheet.formulas = formulas
  if (merges.length > 0) sheet.merges = merges
  return sheet
}

/** 列序号 → 列名（0→A）。和客户端 colLetters 同一规则。 */
function colName(col) {
  let n = col + 1
  let out = ''
  while (n > 0) {
    const r = (n - 1) % 26
    out = String.fromCharCode(65 + r) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}

/**
 * xlsx → `{ type:'workbook', sheets:[{ name, rows, truncated?, formulas?, merges? }] }`。
 * 读：workbook.xml（表名与顺序、date1904）、workbook.xml.rels（表 → 文件）、sharedStrings.xml、styles.xml（哪些样式是日期）。
 * 解析不了就抛错（调用方回 415 parse-failed）。
 */
function parseXlsx(buf, maxRows, maxCols) {
  const rowLimit = Number.isFinite(maxRows) && maxRows > 0 ? Math.floor(maxRows) : TABLE_MAX_ROWS
  const colLimit = Number.isFinite(maxCols) && maxCols > 0 ? Math.floor(maxCols) : TABLE_MAX_COLS
  const zip = readZip(buf)
  /* 有的生成器给标签带命名空间前缀（<x:c>、<x:row>）：读入时去掉标签名前缀，属性（r:id、xml:space）不动。 */
  const text = (name) => {
    const get = zip.get(name)
    return get === undefined ? null : get().toString('utf8').replace(/<(\/?)[A-Za-z_][\w.-]*:(?=[A-Za-z_])/gu, '<$1')
  }
  const workbook = text('xl/workbook.xml')
  if (workbook === null) throw new Error('缺少 xl/workbook.xml')
  const date1904 = /<workbookPr\b[^>]*\bdate1904\s*=\s*["'](1|true)["']/u.test(workbook)
  const rels = {}
  const relsXml = text('xl/_rels/workbook.xml.rels') || ''
  const relRe = /<Relationship\b([^>]*?)\/?>/gu
  let rm = relRe.exec(relsXml)
  while (rm !== null) {
    const a = xmlAttrs(rm[1])
    if (a.Id !== undefined && a.Target !== undefined) rels[a.Id] = a.Target
    rm = relRe.exec(relsXml)
  }
  const shared = []
  const sharedXml = text('xl/sharedStrings.xml')
  if (sharedXml !== null) {
    const siRe = /<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/gu
    let sm = siRe.exec(sharedXml)
    while (sm !== null) {
      shared.push(sm[1] === undefined ? '' : xmlTexts(sm[1]))
      sm = siRe.exec(sharedXml)
    }
  }
  /* 日期样式：cellXfs 第 n 个 xf 的 numFmtId 是内置日期格式，或指向一个日期样子的自定义格式。 */
  const dateStyles = new Set()
  const stylesXml = text('xl/styles.xml')
  if (stylesXml !== null) {
    const custom = {}
    const fmtRe = /<numFmt\b([^>]*?)\/?>/gu
    let fm = fmtRe.exec(stylesXml)
    while (fm !== null) {
      const a = xmlAttrs(fm[1])
      if (a.numFmtId !== undefined) custom[Number(a.numFmtId)] = a.formatCode
      fm = fmtRe.exec(stylesXml)
    }
    const xfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/u.exec(stylesXml)
    if (xfs !== null) {
      const xfRe = /<xf\b([^>]*?)(?:\/>|>)/gu
      let xm = xfRe.exec(xfs[1])
      let index = 0
      while (xm !== null) {
        const id = Number(xmlAttrs(xm[1]).numFmtId)
        if (XLSX_DATE_FMT_IDS.has(id) || (custom[id] !== undefined && isDateFormatCode(custom[id]))) dateStyles.add(index)
        index += 1
        xm = xfRe.exec(xfs[1])
      }
    }
  }
  const sheets = []
  const sheetRe = /<sheet\b([^>]*?)\/?>/gu
  let sh = sheetRe.exec(workbook)
  while (sh !== null && sheets.length < XLSX_MAX_SHEETS) {
    const a = xmlAttrs(sh[1])
    sh = sheetRe.exec(workbook)
    const target = rels[a['r:id']] !== undefined ? rels[a['r:id']] : rels[a.id]
    if (typeof target !== 'string') continue
    /* Target 可以是相对 xl/ 的（worksheets/sheet1.xml）或绝对的（/xl/worksheets/sheet1.xml）。 */
    const file = target.startsWith('/') ? target.slice(1) : path.posix.normalize('xl/' + target)
    const xml = text(file)
    if (xml === null) continue
    sheets.push({ name: typeof a.name === 'string' && a.name !== '' ? a.name : 'Sheet' + String(sheets.length + 1),
      ...parseSheetXml(xml, shared, dateStyles, date1904, rowLimit, colLimit) })
  }
  if (sheets.length === 0) throw new Error('没有可读的工作表')
  return { type: 'workbook', sheets }
}

/**
 * 读一个会话文件，组出 `/annotate-file` 的响应体与状态码（拆出来便于离线测）。
 * @returns {Promise<{status: number, body: object}>}
 */
/** 从 OOXML 里抽纯文本（docx / pptx 共用）：保留段落边界，丢掉格式。 */
function ooxmlText(xml) {
  const body = String(xml)
  /* 段落 / 换行 / 制表符 换成可读文本。 */
  const flat = body
    .replace(/<w:br\b[^>]*\/>/gu, '\n')
    .replace(/<w:tab\b[^>]*\/>/gu, '\t')
    .replace(/<\/w:p>/gu, '\n')
    .replace(/<\/a:p>/gu, '\n')
  const runs = []
  const re = /<(?:w|a):t(?:\s[^>]*)?>([\s\S]*?)<\/(?:w|a):t>/gu
  let last = 0
  let hit = re.exec(flat)
  while (hit !== null) {
    runs.push({ at: hit.index, text: xmlDecode(hit[1]) })
    last = hit.index + hit[0].length
    hit = re.exec(flat)
  }
  if (runs.length === 0) {
    /* 没有文本节点：直接把标签剥了兜底。 */
    return xmlDecode(flat.replace(/<[^>]+>/gu, '')).replace(/\n{3,}/gu, '\n\n').trim()
  }
  /* 用「fragment 位置」还原段落：段落结束标记之前的文本串成一行。 */
  let out = ''
  let cursor = 0
  for (const run of runs) {
    const between = flat.slice(cursor, run.at)
    const breaks = (between.match(/\n/gu) || []).length
    out += '\n'.repeat(breaks) + run.text
    cursor = run.at
  }
  out += flat.slice(cursor).replace(/<[^>]+>/gu, '').replace(/[^\n]/gu, '')
  return out
}

/** docx：word/document.xml 的段落 → 纯文本（表格行用 `a | b` 形式）。 */
function parseDocx(buf) {
  const zip = readZip(buf)
  const get = (name) => {
    const one = zip.get(name)
    return one === undefined ? '' : one().toString('utf8')
  }
  const body = get('word/document.xml')
  if (body === '') throw new Error('docx 里没有 word/document.xml')
  /* 表格先摊平成「| a | b |」行，免得和正文粘在一起。 */
  const withTables = body.replace(/<w:tbl>[\s\S]*?<\/w:tbl>/gu, (table) => {
    const rows = []
    const rowRe = /<w:tr\b[\s\S]*?<\/w:tr>/gu
    let row = rowRe.exec(table)
    while (row !== null) {
      const cells = []
      const cellRe = /<w:tc\b[\s\S]*?<\/w:tc>/gu
      let cell = cellRe.exec(row[0])
      while (cell !== null) {
        cells.push(ooxmlText(cell[0]).replace(/\s*\n\s*/gu, ' ').trim())
        cell = cellRe.exec(row[0])
      }
      rows.push('| ' + cells.join(' | ') + ' |')
      row = rowRe.exec(table)
    }
    /* 表格行要包回 `<w:t>`，否则纯文本抽取（只认 w:t）会把它们丢掉。 */
    const escaped = rows.map(line => line.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;'))
    return escaped.map(line => '<w:p><w:t xml:space="preserve">' + line + '</w:t></w:p>').join('')
  })
  const text = ooxmlText(withTables).replace(/[ \t]+\n/gu, '\n').replace(/\n{3,}/gu, '\n\n').trim()
  return { text, paragraphs: text === '' ? 0 : text.split('\n').length }
}

/** pptx：按 presentation.xml 的顺序读每页，页与页之间用 `--- 第 N 页 ---` 分隔。 */
function parsePptx(buf) {
  const zip = readZip(buf)
  const get = (name) => {
    const one = zip.get(name)
    return one === undefined ? '' : one().toString('utf8')
  }
  const presentation = get('ppt/presentation.xml')
  const rels = get('ppt/_rels/presentation.xml.rels')
  const targets = new Map()
  for (const tag of rels.match(/<Relationship\b[^>]*\/?>/gu) || []) {
    const id = (tag.match(/Id="([^"]+)"/u) || [])[1]
    const target = (tag.match(/Target="([^"]+)"/u) || [])[1]
    if (id !== undefined && target !== undefined) targets.set(id, target.replace(/^\/?ppt\//u, ''))
  }
  const order = []
  for (const tag of presentation.match(/<p:sldId\b[^>]*\/?>/gu) || []) {
    const rid = (tag.match(/r:id="([^"]+)"/u) || [])[1]
    if (rid !== undefined && targets.has(rid)) order.push(targets.get(rid))
  }
  const slides = order.length > 0 ? order : [...zip.keys()].filter(name => /^ppt\/slides\/slide\d+\.xml$/u.test(name)).sort((a, b) => {
    const na = Number((a.match(/(\d+)\.xml$/u) || [])[1] || 0)
    const nb = Number((b.match(/(\d+)\.xml$/u) || [])[1] || 0)
    return na - nb
  })
  const parts = []
  slides.forEach((name, index) => {
    const xml = get('ppt/' + name.replace(/^ppt\//u, ''))
    if (xml === '') return
    const text = ooxmlText(xml).replace(/[ \t]+\n/gu, '\n').replace(/\n{2,}/gu, '\n').trim()
    parts.push('--- 第 ' + String(index + 1) + ' 页 ---\n' + text)
  })
  if (parts.length === 0) throw new Error('pptx 里没有可读的幻灯片')
  return { text: parts.join('\n\n'), slides: parts.length }
}


async function readSessionFile(root, sessionId, rawPath) {
  const resolved = resolveSessionFile(root, sessionId, rawPath)
  if (resolved.ok !== true) return { status: resolved.status, body: { ok: false, reason: resolved.reason } }
  let stat = null
  try {
    stat = await fs.stat(resolved.full)
  } catch (error) {
    return { status: 404, body: { ok: false, reason: 'missing' } }
  }
  if (stat.isFile() !== true) return { status: 404, body: { ok: false, reason: 'missing' } }
  const kind = fileKindOf(resolved.name)
  const head = { kind, mtime: stat.mtimeMs, bytes: stat.size, title: safeSegment(resolved.name, 120) || resolved.name, file: resolved.name }
  if (READABLE_KINDS.has(kind) !== true) {
    return { status: 415, body: { ok: false, reason: 'unsupported', ...head, caps: { read: false, writeBack: false, export: false } } }
  }
  if (stat.size > MAX_DOC_BYTES) return { status: 413, body: { ok: false, reason: 'too-large', ...head } }
  if (kind === 'xlsx') {
    /* 0.116：xlsx 只读解析。坏文件 / .xls（老二进制格式）/ zip64 → 415 parse-failed，客户端说「解析不了」。 */
    let model = null
    try {
      model = parseXlsx(await fs.readFile(resolved.full), TABLE_MAX_ROWS, TABLE_MAX_COLS)
    } catch (error) {
      return { status: 415, body: { ok: false, reason: 'parse-failed', ...head, message: error instanceof Error ? error.message : String(error) } }
    }
    const truncated = model.sheets.some(sheet => sheet.truncated === true)
    return { status: 200, body: { ok: true, ...head, model, caps: { ...capsOf(kind), truncated } } }
  }
  if (kind === 'docx' || kind === 'pptx') {
    /* 0.121：Word / PPT 只读，解析成纯文本（段落 / 每页用 `--- 第 N 页 ---` 分隔）。
       客户端复用纯文本那套渲染与批注，表格与排版保真留到 UI 那一轮。 */
    let parsed = null
    try {
      const officeBuf = await fs.readFile(resolved.full)
      parsed = kind === 'docx' ? parseDocx(officeBuf) : parsePptx(officeBuf)
    } catch (error) {
      return { status: 415, body: { ok: false, reason: 'parse-failed', ...head, message: error instanceof Error ? error.message : String(error) } }
    }
    return { status: 200, body: { ok: true, ...head, text: parsed.text, caps: capsOf(kind), meta: kind === 'docx' ? { paragraphs: parsed.paragraphs } : { slides: parsed.slides } } }
  }
  const rawBytes = await fs.readFile(resolved.full)
  const text = rawBytes.toString('utf8')
  /* 0.138 · A10a：不是 UTF-8（比如 Excel 存的 GBK）时带一个标记，客户端据此说明「只读」；写回路由也会拒绝。 */
  const encoding = isUtf8(rawBytes) ? {} : { encoding: 'not-utf8' }
  if (kind === 'csv') {
    const parsed = parseCsv(text, TABLE_MAX_ROWS, TABLE_MAX_COLS)
    return {
      status: 200,
      body: { ok: true, ...head, ...encoding, model: { type: 'table', rows: parsed.rows }, caps: { ...capsOf(kind), truncated: parsed.truncated } },
    }
  }
  return { status: 200, body: { ok: true, ...head, ...encoding, text, caps: capsOf(kind) } }
}

/**
 * 注册 `/annotate-file`（0.115 新增，不动 `/annotate-doc/*`）。
 *
 * GET /annotate-file?sid=&path=      → 200 { ok, kind, mtime, bytes, title, text?, model?, caps }
 *                                     → 404 missing / 409 cross-session / 415 unsupported 或 parse-failed（xlsx 坏文件，0.116） / 413 too-large
 * GET /annotate-file/list?sid=       → 本会话目录里的非 .md 文件 { ok, items:[{ file, kind, supported, bytes, mtime }] }
 */
/* ------------------------------------------------------------------ 0.117 单元格写回 */

/** CRC32（写 zip 用，标准多项式 0xEDB88320）。 */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = (c & 1) === 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}

/**
 * 重新打包 zip：未改动的条目原样复制压缩数据，改动过的重新 deflate。
 * 按中央目录读（不信本地头，避免 data descriptor 的坑）。
 * @param {Buffer} buf 原 zip
 * @param {Map<string, Buffer>} replace 要替换的条目内容
 * @returns {Buffer}
 */
function zipPack(buf, replace) {
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('不是 zip 文件')
  const count = buf.readUInt16LE(eocd + 10)
  let at = buf.readUInt32LE(eocd + 16)
  const list = []
  for (let n = 0; n < count; n += 1) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Error('zip 目录损坏')
    const method = buf.readUInt16LE(at + 10)
    const crc = buf.readUInt32LE(at + 16)
    const compSize = buf.readUInt32LE(at + 20)
    const size = buf.readUInt32LE(at + 24)
    const nameLen = buf.readUInt16LE(at + 28)
    const extraLen = buf.readUInt16LE(at + 30)
    const commentLen = buf.readUInt16LE(at + 32)
    const local = buf.readUInt32LE(at + 42)
    const name = buf.slice(at + 46, at + 46 + nameLen).toString('utf8')
    at += 46 + nameLen + extraLen + commentLen
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    list.push({ name, method, crc, compSize, size, raw: buf.slice(start, start + compSize) })
  }
  const parts = []
  const central = []
  let offset = 0
  for (const one of list) {
    const fresh = replace.has(one.name) ? replace.get(one.name) : null
    const method = fresh === null ? one.method : 8
    const data = fresh === null ? one.raw : zlib.deflateRawSync(fresh)
    const crc = fresh === null ? one.crc : crc32(fresh)
    const size = fresh === null ? one.size : fresh.length
    const nameBuf = Buffer.from(one.name, 'utf8')
    const localHeader = Buffer.alloc(30)
    localHeader.writeUInt32LE(0x04034B50, 0)
    localHeader.writeUInt16LE(20, 4)
    localHeader.writeUInt16LE(0x0800, 6)
    localHeader.writeUInt16LE(method, 8)
    localHeader.writeUInt16LE(0, 10)
    localHeader.writeUInt16LE(0x21, 12)
    localHeader.writeUInt32LE(crc, 14)
    localHeader.writeUInt32LE(data.length, 18)
    localHeader.writeUInt32LE(size, 22)
    localHeader.writeUInt16LE(nameBuf.length, 26)
    localHeader.writeUInt16LE(0, 28)
    parts.push(localHeader, nameBuf, data)
    const centralHeader = Buffer.alloc(46)
    centralHeader.writeUInt32LE(0x02014B50, 0)
    centralHeader.writeUInt16LE(20, 4)
    centralHeader.writeUInt16LE(20, 6)
    centralHeader.writeUInt16LE(0x0800, 8)
    centralHeader.writeUInt16LE(method, 10)
    centralHeader.writeUInt16LE(0, 12)
    centralHeader.writeUInt16LE(0x21, 14)
    centralHeader.writeUInt32LE(crc, 16)
    centralHeader.writeUInt32LE(data.length, 20)
    centralHeader.writeUInt32LE(size, 24)
    centralHeader.writeUInt16LE(nameBuf.length, 28)
    centralHeader.writeUInt32LE(offset, 42)
    central.push(centralHeader, nameBuf)
    offset += 30 + nameBuf.length + data.length
  }
  const centralBuf = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054B50, 0)
  end.writeUInt16LE(list.length, 8)
  end.writeUInt16LE(list.length, 10)
  end.writeUInt32LE(centralBuf.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, centralBuf, end])
}

/** 把 sheet 名映射到 zip 内的 xml 路径（workbook.xml + rels）。 */
function xlsxSheetPath(zipText, sheetName) {
  const workbook = zipText('xl/workbook.xml')
  const rels = zipText('xl/_rels/workbook.xml.rels')
  const relMap = new Map()
  for (const tag of rels.match(/<Relationship\b[^>]*\/?>/gu) || []) {
    const id = (tag.match(/Id="([^"]+)"/u) || [])[1]
    const target = (tag.match(/Target="([^"]+)"/u) || [])[1]
    if (id !== undefined && target !== undefined) relMap.set(id, target.replace(/^\/?xl\//u, ''))
  }
  for (const tag of workbook.match(/<sheet\b[^>]*\/?>/gu) || []) {
    const name = xmlDecode((tag.match(/name="([^"]*)"/u) || [])[1] || '')
    const rid = (tag.match(/r:id="([^"]+)"/u) || [])[1]
    if (name === sheetName && rid !== undefined && relMap.has(rid)) {
      const target = relMap.get(rid)
      return target.indexOf('/') === 0 ? target.slice(1) : 'xl/' + target
    }
  }
  return ''
}

/** 在 sheet xml 里把某个单元格换成内联字符串（保留 s= 样式）。 */
function setCellInSheetXml(xml, ref, value) {
  const text = String(value === undefined || value === null ? '' : value)
  const escaped = text.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;')
  const pattern = new RegExp('<c r="' + ref + '"[^>]*?(/>|>[\\s\\S]*?</c>)', 'u')
  const hit = pattern.exec(xml)
  if (hit === null) return { ok: false, reason: 'no-cell' }
  const styleMatch = hit[0].match(/\ss="(\d+)"/u)
  const style = styleMatch === null ? '' : ' s="' + styleMatch[1] + '"'
  const next = '<c r="' + ref + '"' + style + ' t="inlineStr"><is><t xml:space="preserve">' + escaped + '</t></is></c>'
  return { ok: true, xml: xml.slice(0, hit.index) + next + xml.slice(hit.index + hit[0].length) }
}

/** 这段字节是不是合法的 UTF-8（0.138 · A10a：GBK 的 csv 按 utf8 读会把中文读成 U+FFFD，写回就把它们永久写坏）。 */
function isUtf8(buf) {
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buf)
    return true
  } catch (error) {
    return false
  }
}

/**
 * csv 的每一行、每一格在原文里的位置（不解码，只记下标）。判定规则照抄 parseCsv：引号只在格子开头才算包裹。
 * 返回 [{ fields: [{ start, end }], eolStart, eolEnd }]。
 */
function csvFieldSpans(body) {
  const rows = []
  let row = []
  let start = 0
  let i = 0
  let quoted = false
  let length = 0
  const endField = (end) => {
    row.push({ start, end })
    length = 0
  }
  while (i < body.length) {
    const ch = body[i]
    if (quoted) {
      if (ch === '"') {
        if (body[i + 1] === '"') { length += 1; i += 2; continue }
        quoted = false
        i += 1
        continue
      }
      length += 1
      i += 1
      continue
    }
    if (ch === '"' && length === 0) { quoted = true; i += 1; continue }
    if (ch === ',') { endField(i); start = i + 1; i += 1; continue }
    if (ch === '\r' || ch === '\n') {
      endField(i)
      const eolStart = i
      if (ch === '\r' && body[i + 1] === '\n') i += 1
      i += 1
      rows.push({ fields: row, eolStart, eolEnd: i })
      row = []
      start = i
      continue
    }
    length += 1
    i += 1
  }
  if (length > 0 || row.length > 0 || quoted) {
    endField(body.length)
    rows.push({ fields: row, eolStart: body.length, eolEnd: body.length })
  }
  return rows
}

/**
 * csv 里改一个格子。0.138 · A10b：**只换目标格那一段**，其余字节（别的格子的引号、行尾、BOM、末尾有没有换行）原样不动。
 * 以前是整份解析再重排：别的格子多余的引号会被去掉、末尾会多一个换行。
 * 目标格超出现有行 / 列时才补逗号或补行（那是新增内容，没有「原样」可言）。
 */
function setCellInCsv(text, row, col, value) {
  const bom = text.charCodeAt(0) === 0xFEFF
  const body = bom ? text.slice(1) : text
  const eol = body.indexOf('\r\n') >= 0 ? '\r\n' : '\n'
  const one = String(value === undefined || value === null ? '' : value)
  const cell = /[",\r\n]/u.test(one) ? '"' + one.replace(/"/gu, '""') + '"' : one
  const rows = csvFieldSpans(body)
  let out = ''
  if (row < rows.length) {
    const line = rows[row]
    if (col < line.fields.length) {
      const field = line.fields[col]
      out = body.slice(0, field.start) + cell + body.slice(field.end)
    } else {
      out = body.slice(0, line.eolStart) + ','.repeat(col - line.fields.length + 1) + cell + body.slice(line.eolStart)
    }
  } else {
    let head = body
    if (head !== '' && /[\r\n]$/u.test(head) !== true) head += eol
    out = head + eol.repeat(row - rows.length) + ','.repeat(col) + cell + eol
  }
  return (bom ? '\uFEFF' : '') + out
}

/* ------------------------------------------------ 0.134 · 1b：每次写回都留一份带时间戳的备份 */
/*
 * 原来的 `<文件名>.bak` 不动（第一次写之前的原件，只留最早那份）。
 * 另外每次真正落盘之前，把当时的文件拷成 `<文件名>.bak-YYYYMMDD-HHMMSS`（本地时间；同一秒再写就加 -2、-3…）。
 * 同一个文件最多留 STAMP_BACKUP_KEEP 份；多出来的最老那几份挪进同目录的 `_trash/`，**不删**。
 * 备份失败（权限 / 磁盘满）不拦写回：只把原因回给调用方记日志。
 */
const STAMP_BACKUP_KEEP = 10

/** `YYYYMMDD-HHMMSS`（本地时间）。 */
function backupStamp(date) {
  const d = date instanceof Date ? date : new Date()
  const pad = v => String(v).padStart(2, '0')
  return String(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds())
}

/** name 是不是 fileName 的时间戳备份（`<fileName>.bak-YYYYMMDD-HHMMSS` 或带 `-N` 后缀）。 */
function isStampBackupOf(fileName, name) {
  const head = String(fileName) + '.bak-'
  return String(name).startsWith(head) && /^\d{8}-\d{6}(?:-\d+)?$/u.test(String(name).slice(head.length))
}

/** 排序键：时间戳 + 三位后缀（没后缀算 000），按它排就是先后顺序。 */
function stampBackupKey(fileName, name) {
  const rest = String(name).slice(String(fileName).length + 5)
  const m = /^(\d{8}-\d{6})(?:-(\d+))?$/u.exec(rest)
  return m === null ? rest : m[1] + '-' + String(m[2] === undefined ? 0 : Number(m[2])).padStart(3, '0')
}

/** COPYFILE_EXCL：目标已存在就报 EEXIST，由文件系统保证「绝不覆盖」（0.134.1）。 */
const COPY_EXCL = fs.constants !== undefined && typeof fs.constants.COPYFILE_EXCL === 'number' ? fs.constants.COPYFILE_EXCL : 1

/**
 * 不覆盖地拷一份：先试 names(1)，目标已存在（EEXIST）就换 names(2)、names(3)…；
 * 别的错误（EACCES、被锁、路径太长）直接抛给上层——以前用 fs.access 预检，任何错误都当「名字可用」，
 * 会让后面的 copyFile 覆盖掉已有的备份（DSH 侧审读发现，0.134.1 修）。返回最终用的目标路径。
 */
async function copyNoOverwrite(from, nameAt) {
  for (let n = 1; n < 1000; n += 1) {
    const target = nameAt(n)
    try {
      await fs.copyFile(from, target, COPY_EXCL)
      return target
    } catch (error) {
      if (error === null || error === undefined || error.code !== 'EEXIST') throw error
    }
  }
  throw new Error('备份重名太多（≥ 1000）')
}

/** 拷一份时间戳备份，返回备份文件名。 */
async function stampBackup(full, now) {
  const dir = path.dirname(full)
  const base = path.basename(full)
  const stamp = backupStamp(now)
  const target = await copyNoOverwrite(full, n => path.join(dir, base + '.bak-' + stamp + (n === 1 ? '' : '-' + String(n))))
  return path.basename(target)
}

/** 只留最新 keep 份时间戳备份，更老的挪进 `<dir>/_trash/`（重名加 `.dup-N`），返回挪走的文件名。 */
async function pruneStampBackups(dir, fileName, keep) {
  const all = (await fs.readdir(dir)).filter(name => isStampBackupOf(fileName, name))
  all.sort((a, b) => stampBackupKey(fileName, a).localeCompare(stampBackupKey(fileName, b)))
  const over = all.slice(0, Math.max(0, all.length - keep))
  if (over.length === 0) return []
  const trash = path.join(dir, '_trash')
  await fs.mkdir(trash, { recursive: true })
  const moved = []
  for (const name of over) {
    /* 0.134.1：rename 没有「不覆盖」选项，改成「不覆盖地拷进 _trash → 拷成功再移走原位置那份」。
       移走失败只会多留一份，不会丢；拷失败（非重名）直接抛给上层记日志。 */
    const from = path.join(dir, name)
    await copyNoOverwrite(from, n => path.join(trash, name + (n === 1 ? '' : '.dup-' + String(n))))
    await fs.unlink(from)
    moved.push(name)
  }
  return moved
}

/**
 * 改一个单元格并写回磁盘。csv 直接重写；xlsx 换 sheet xml 后重新打包。
 * 写之前先留一份 `<文件名>.bak`（只留最早那份，不覆盖）；0.134 起落盘前再留一份时间戳备份（见上）。
 * @returns {Promise<{status: number, body: object}>}
 */
async function writeSessionCell(root, sessionId, rawPath, sheet, row, col, value, expectMtime) {
  /* 0.138 · A10c：同一个文件的写回排队。以前两个请求同时到，各读各的原文、后写的盖掉先写的，丢一格还都回 ok。
     排队以后第二个请求带的 mtime 已经过期，会按原有规则回 409 stale。 */
  const resolved = resolveSessionFile(root, sessionId, rawPath)
  if (resolved.ok !== true) return { status: resolved.status, body: { ok: false, reason: resolved.reason } }
  return withFileLock(resolved.full, () => writeSessionCellLocked(root, sessionId, rawPath, sheet, row, col, value, expectMtime))
}

async function writeSessionCellLocked(root, sessionId, rawPath, sheet, row, col, value, expectMtime) {
  const resolved = resolveSessionFile(root, sessionId, rawPath)
  if (resolved.ok !== true) return { status: resolved.status, body: { ok: false, reason: resolved.reason } }
  const kind = fileKindOf(resolved.name)
  if (kind !== 'csv' && kind !== 'xlsx') return { status: 415, body: { ok: false, reason: 'read-only' } }
  let stat = null
  try {
    stat = await fs.stat(resolved.full)
  } catch (error) {
    return { status: 404, body: { ok: false, reason: 'missing' } }
  }
  if (typeof expectMtime === 'number' && Number.isFinite(expectMtime) && Math.abs(stat.mtimeMs - expectMtime) > 1) {
    return { status: 409, body: { ok: false, reason: 'stale' } }
  }
  /* 0.138 · A10a：不是 UTF-8 的 csv 不写（在留 .bak 之前就拒绝，什么都不动）。 */
  if (kind === 'csv' && isUtf8(await fs.readFile(resolved.full)) !== true) {
    return { status: 415, body: { ok: false, reason: 'bad-encoding' } }
  }
  /* 0.134.2：`.bak` 只能被创建、不能被覆盖——COPYFILE_EXCL，EEXIST = 已经有了、跳过。
     以前先 fs.access 预检，任何错误都当「不存在」再 copyFile（默认覆盖），没权限 / 被锁时会盖掉这份最早的原件。
     别的错误不拦写回（时间戳备份照样会留），只回给调用方记日志。 */
  const bak = resolved.full + '.bak'
  let bakError = ''
  try {
    await fs.copyFile(resolved.full, bak, COPY_EXCL)
  } catch (error) {
    if (error === null || error === undefined || error.code !== 'EEXIST') {
      bakError = error instanceof Error ? error.message : String(error)
    }
  }
  const text = String(value === undefined || value === null ? '' : value)
  let next = null
  if (kind === 'csv') {
    const current = await fs.readFile(resolved.full, 'utf8')
    next = Buffer.from(setCellInCsv(current, row, col, text), 'utf8')
  } else {
    const buf = await fs.readFile(resolved.full)
    const zip = readZip(buf)
    const zipText = (name) => {
      const getter = zip.get(name)
      if (getter === undefined) throw new Error('缺少条目：' + name)
      return getter().toString('utf8')
    }
    const wanted = sheet === undefined || sheet === null || sheet === '' ? '' : String(sheet)
    const pathInZip = wanted === '' ? 'xl/worksheets/sheet1.xml' : xlsxSheetPath(zipText, wanted)
    if (pathInZip === '') return { status: 404, body: { ok: false, reason: 'no-sheet' } }
    const xml = zipText(pathInZip)
    const ref = colName(col) + String(row + 1)
    const edited = setCellInSheetXml(xml, ref, text)
    if (edited.ok !== true) return { status: 404, body: { ok: false, reason: 'no-cell' } }
    next = zipPack(buf, new Map([[pathInZip, Buffer.from(edited.xml, 'utf8')]]))
    /* 写完先自检：能重新解析、且目标格子读出来是新的值，再落盘（防写坏）。 */
    const check = parseXlsx(next, TABLE_MAX_ROWS, TABLE_MAX_COLS)
    const target = check.sheets.find(one => (wanted === '' ? true : one.name === wanted))
    const got = target === undefined || target.rows[row] === undefined ? undefined : target.rows[row][col]
    if (String(got === undefined ? '' : got) !== text) {
      return { status: 500, body: { ok: false, reason: 'write-check-failed' } }
    }
  }
  /* 0.134 · 1b：落盘前留时间戳备份、超出的挪 _trash。任何一步失败都不拦写回，原因回给调用方记日志。 */
  let backup = ''
  let backupError = ''
  try {
    backup = await stampBackup(resolved.full, new Date())
    await pruneStampBackups(path.dirname(resolved.full), resolved.name, STAMP_BACKUP_KEEP)
  } catch (error) {
    backupError = error instanceof Error ? error.message : String(error)
  }
  /* 0.136.1：表格写回也改成原子写（临时文件 → fsync → rename），写到一半出错原表完好。 */
  await writeFileAtomic(resolved.full, next)
  const after = await fs.stat(resolved.full)
  const body = { ok: true, row, col, value: text, mtime: after.mtimeMs, backup }
  if (backupError !== '') body.backupError = backupError
  if (bakError !== '') body.bakError = bakError
  return { status: 200, body }
}

/* ------------------------------------------------ 0.133 · 「改后.xlsx」：另存一份，原文件只读 */
/*
 * 和上面的 writeSessionCell 不同：这里**从不写盘**，只把改好的字节回给客户端下载。
 * 只换目标 sheet xml 里那几个 <c>，其余 zip 条目原样拷贝（公式 / 合并 / 其他表 / 图表不动）。
 * 写完重新解析自检，任何一处和预期不符就不出文件。
 */

/** 一次最多写多少格。 */
const XLSX_EXPORT_MAX_EDITS = 2000

/** styles.xml → 每个 cellXfs 下标的 { text, date }：text = 数字格式是「@」（文本），date = 日期格式。 */
function xlsxStyleKinds(stylesXml) {
  const kinds = []
  if (typeof stylesXml !== 'string' || stylesXml === '') return kinds
  const custom = {}
  const fmtRe = /<numFmt\b([^>]*?)\/?>/gu
  let fm = fmtRe.exec(stylesXml)
  while (fm !== null) {
    const a = xmlAttrs(fm[1])
    if (a.numFmtId !== undefined) custom[Number(a.numFmtId)] = String(a.formatCode === undefined ? '' : a.formatCode)
    fm = fmtRe.exec(stylesXml)
  }
  const xfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/u.exec(stylesXml)
  if (xfs === null) return kinds
  const xfRe = /<xf\b([^>]*?)(?:\/>|>)/gu
  let xm = xfRe.exec(xfs[1])
  while (xm !== null) {
    const id = Number(xmlAttrs(xm[1]).numFmtId)
    const code = custom[id]
    kinds.push({
      text: id === 49 || (code !== undefined && code.trim() === '@'),
      date: XLSX_DATE_FMT_IDS.has(id) || (code !== undefined && isDateFormatCode(code)),
    })
    xm = xfRe.exec(xfs[1])
  }
  return kinds
}

/** 只认「写成数字也一字不差」的数：`12` `-3.5` `0.1` 是；`007` `1.50` `1e3` `+1` 超过 15 位都不是（按文本写）。 */
function isCanonicalNumber(text) {
  const s = String(text)
  if (!/^-?(0|[1-9]\d*)(\.\d*[1-9])?$/u.test(s)) return false
  if (s.replace(/[-.]/gu, '').replace(/^0+(?=\d)/u, '').length > 15) return false
  return String(Number(s)) === s
}

/** 在 sheet xml 里找某个格子（属性顺序不限）：{ index, length, attrs, body } 或 null。 */
function findCellInSheetXml(xml, ref) {
  const re = new RegExp('<c\\b[^>]*?\\br="' + ref + '"[^>]*?(?:/>|>([\\s\\S]*?)</c>)', 'u')
  const hit = re.exec(xml)
  if (hit === null) return null
  const open = /^<c\b([^>]*?)\/?>/u.exec(hit[0])
  return {
    index: hit.index,
    length: hit[0].length,
    attrs: xmlAttrs(open === null ? '' : open[1]),
    body: hit[1] === undefined ? '' : hit[1],
  }
}

/** 两份解析结果逐格比对：除了 written 里的格子（必须等于新值），其余一律不许变。返回不符的原因，'' 表示通过。 */
function verifyXlsxExport(before, after, written) {
  if (after === null || after === undefined || !Array.isArray(after.sheets)) return 'unreadable'
  if (after.sheets.length !== before.sheets.length) return 'sheet-count'
  const want = new Map(written.map(one => [one.sheet + '\u0000' + String(one.row) + ':' + String(one.col), one.value]))
  for (let s = 0; s < before.sheets.length; s += 1) {
    const a = before.sheets[s]
    const b = after.sheets[s]
    if (a.name !== b.name) return 'sheet-name:' + a.name
    if (JSON.stringify(a.formulas || {}) !== JSON.stringify(b.formulas || {})) return 'formulas:' + a.name
    if (JSON.stringify(a.merges || []) !== JSON.stringify(b.merges || [])) return 'merges:' + a.name
    if (Boolean(a.truncated) !== Boolean(b.truncated)) return 'truncated:' + a.name
    if (a.rows.length !== b.rows.length) return 'rows:' + a.name
    for (let r = 0; r < a.rows.length; r += 1) {
      if (a.rows[r].length !== b.rows[r].length) return 'width:' + a.name + '!' + String(r + 1)
      for (let c = 0; c < a.rows[r].length; c += 1) {
        const key = a.name + '\u0000' + String(r) + ':' + String(c)
        const expected = want.has(key) ? want.get(key) : a.rows[r][c]
        if (b.rows[r][c] !== expected) return 'cell:' + a.name + '!' + colName(c) + String(r + 1)
      }
    }
  }
  return ''
}

/**
 * 按 edits 改一份 xlsx 的字节（不碰磁盘）。
 * edits：[{ id, sheet, row, col, value }]（row/col 从 0 起）。
 * 跳过原因：bad-ref / no-sheet / no-cell / merged / formula / date / same / empty / bad-char / duplicate。
 * @returns {{ ok: boolean, buffer: Buffer|null, written: object[], skipped: object[], reason?: string, detail?: string }}
 */
function buildEditedXlsx(buf, edits) {
  const written = []
  const skipped = []
  const zip = readZip(buf)
  const zipText = (name) => {
    const getter = zip.get(name)
    if (getter === undefined) throw new Error('缺少条目：' + name)
    return getter().toString('utf8')
  }
  const before = parseXlsx(buf, TABLE_MAX_ROWS, TABLE_MAX_COLS)
  const kinds = xlsxStyleKinds(zip.has('xl/styles.xml') ? zipText('xl/styles.xml') : '')
  const pathOf = new Map()
  const xmlOf = new Map()
  const seen = new Set()
  for (const edit of Array.isArray(edits) ? edits : []) {
    const one = edit !== null && typeof edit === 'object' ? edit : {}
    const id = String(one.id === undefined || one.id === null ? '' : one.id)
    const sheetName = String(one.sheet === undefined || one.sheet === null ? '' : one.sheet)
    const row = Number(one.row)
    const col = Number(one.col)
    const value = String(one.value === undefined || one.value === null ? '' : one.value)
    const skip = reason => skipped.push({ id, sheet: sheetName, row, col, reason })
    if (!Number.isInteger(row) || row < 0 || !Number.isInteger(col) || col < 0) { skip('bad-ref'); continue }
    const model = sheetName === '' ? before.sheets[0] : before.sheets.find(sheet => sheet.name === sheetName)
    if (model === undefined) { skip('no-sheet'); continue }
    const key = model.name + '\u0000' + String(row) + ':' + String(col)
    if (seen.has(key)) { skip('duplicate'); continue }
    if (value === '') { skip('empty'); continue }
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/u.test(value)) { skip('bad-char'); continue }
    const inMerge = (model.merges || []).some((range) => {
      const [a, b] = String(range).split(':')
      const from = cellRefToRC(a)
      const to = cellRefToRC(b === undefined ? a : b)
      if (from === null || to === null) return false
      const inside = row >= from.row && row <= to.row && col >= from.col && col <= to.col
      return inside && !(row === from.row && col === from.col)
    })
    if (inMerge) { skip('merged'); continue }
    if (!pathOf.has(model.name)) pathOf.set(model.name, xlsxSheetPath(zipText, model.name))
    const file = pathOf.get(model.name)
    if (file === '' || !zip.has(file)) { skip('no-sheet'); continue }
    const xml = xmlOf.has(file) ? xmlOf.get(file) : zipText(file)
    const ref = colName(col) + String(row + 1)
    const cell = findCellInSheetXml(xml, ref)
    if (cell === null) { skip('no-cell'); continue }
    if (/<(?:\w+:)?f\b/u.test(cell.body)) { skip('formula'); continue }
    const styleIndex = cell.attrs.s !== undefined && /^\d+$/u.test(cell.attrs.s) ? Number(cell.attrs.s) : 0
    const kind = kinds[styleIndex] || { text: false, date: false }
    if (kind.date) { skip('date'); continue }
    const current = model.rows[row] !== undefined && model.rows[row][col] !== undefined ? model.rows[row][col] : ''
    if (current === value) { skip('same'); continue }
    const wasText = cell.attrs.t === 's' || cell.attrs.t === 'inlineStr' || cell.attrs.t === 'str'
    const asText = wasText || kind.text || !isCanonicalNumber(value)
    const style = cell.attrs.s === undefined ? '' : ' s="' + cell.attrs.s + '"'
    const escaped = value.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;')
    const next = asText
      ? '<c r="' + ref + '"' + style + ' t="inlineStr"><is><t xml:space="preserve">' + escaped + '</t></is></c>'
      : '<c r="' + ref + '"' + style + '><v>' + value + '</v></c>'
    xmlOf.set(file, xml.slice(0, cell.index) + next + xml.slice(cell.index + cell.length))
    seen.add(key)
    written.push({ id, sheet: model.name, row, col, value, as: asText ? 'text' : 'number' })
  }
  if (written.length === 0) return { ok: true, buffer: null, written, skipped }
  const replace = new Map()
  for (const [file, xml] of xmlOf) replace.set(file, Buffer.from(xml, 'utf8'))
  const out = zipPack(buf, replace)
  let after = null
  try {
    after = parseXlsx(out, TABLE_MAX_ROWS, TABLE_MAX_COLS)
  } catch (error) {
    return { ok: false, buffer: null, written: [], skipped, reason: 'write-check-failed', detail: 'unreadable' }
  }
  const detail = verifyXlsxExport(before, after, written)
  if (detail !== '') return { ok: false, buffer: null, written: [], skipped, reason: 'write-check-failed', detail }
  return { ok: true, buffer: out, written, skipped }
}

/**
 * `POST /annotate-file/export-xlsx`：读会话里的 xlsx（只读），按 edits 改出新字节，base64 回给客户端。
 * @returns {Promise<{status: number, body: object}>}
 */
async function exportSessionXlsx(root, sessionId, rawPath, edits) {
  const resolved = resolveSessionFile(root, sessionId, rawPath)
  if (resolved.ok !== true) return { status: resolved.status, body: { ok: false, reason: resolved.reason } }
  if (fileKindOf(resolved.name) !== 'xlsx') return { status: 415, body: { ok: false, reason: 'not-xlsx' } }
  if (!Array.isArray(edits)) return { status: 400, body: { ok: false, reason: 'no-edits' } }
  if (edits.length > XLSX_EXPORT_MAX_EDITS) return { status: 400, body: { ok: false, reason: 'too-many' } }
  let buf = null
  try {
    buf = await fs.readFile(resolved.full)
  } catch (error) {
    return { status: 404, body: { ok: false, reason: 'missing' } }
  }
  let out = null
  try {
    out = buildEditedXlsx(buf, edits)
  } catch (error) {
    return { status: 422, body: { ok: false, reason: 'parse-failed', message: error instanceof Error ? error.message : String(error) } }
  }
  if (out.ok !== true) return { status: 500, body: { ok: false, reason: out.reason, detail: out.detail, skipped: out.skipped } }
  return {
    status: 200,
    body: {
      ok: true,
      written: out.written,
      skipped: out.skipped,
      data: out.buffer === null ? '' : out.buffer.toString('base64'),
    },
  }
}


function registerFileRoute(ctx, config) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'prefix',
      path: '/annotate-file',
      handler: async (req, res) => {
        const parsed = new URL(String(req.url === undefined ? '/' : req.url), 'http://dsh.local')
        const root = docsRoot(config)
        try {
          /* 0.117：写回一个单元格（表格里改状态）。只允许 csv / xlsx，且路径必须在本会话目录内。 */
          if (req.method === 'POST' && parsed.pathname === '/annotate-file/set') {
            const body = JSON.parse((await readBody(req)) || '{}')
            const out = await writeSessionCell(
              root, body.sid || '', body.path || '', body.sheet, Number(body.row), Number(body.col), body.value, body.mtime,
            )
            /* 0.134：时间戳备份失败不拦写回，只记一行日志。 */
            if (out.body !== null && out.body !== undefined && typeof out.body.backupError === 'string' && out.body.backupError !== '') {
              try {
                ctx.logger?.warn?.(`[dsh-annotate] 时间戳备份失败（写回照常）：${out.body.backupError}`)
              } catch (logError) { /* 日志失败不影响返回 */ }
            }
            /* 0.134.2：`.bak`（第一次写之前的原件）建不出来，同样只记日志。 */
            if (out.body !== null && out.body !== undefined && typeof out.body.bakError === 'string' && out.body.bakError !== '') {
              try {
                ctx.logger?.warn?.(`[dsh-annotate] .bak 原件备份失败（写回照常）：${out.body.bakError}`)
              } catch (logError) { /* 日志失败不影响返回 */ }
            }
            sendJson(res, out.status, out.body)
            return
          }
          /* 0.133：「改后.xlsx」—— 只读原文件，改好的字节回给客户端另存；这条路由从不写盘。 */
          if (req.method === 'POST' && parsed.pathname === '/annotate-file/export-xlsx') {
            const body = JSON.parse((await readBody(req)) || '{}')
            const out = await exportSessionXlsx(root, body.sid || '', body.path || '', body.edits)
            sendJson(res, out.status, out.body)
            return
          }
          if (req.method !== 'GET') {
            sendJson(res, 405, { ok: false, reason: 'method-not-allowed' })
            return
          }
          const sid = parsed.searchParams.get('sid') || ''
          if (sid === '') {
            sendJson(res, 400, { ok: false, reason: 'no-sid' })
            return
          }
          if (parsed.pathname === '/annotate-file/list') {
            sendJson(res, 200, { ok: true, sid, items: await listSessionDocs(root, sid, { others: true }) })
            return
          }
          if (parsed.pathname === '/annotate-file' || parsed.pathname === '/annotate-file/') {
            const out = await readSessionFile(root, sid, parsed.searchParams.get('path') || '')
            if (out.status === 409) {
              try {
                ctx.logger?.warn?.(`[dsh-annotate] 拒绝跨会话读文件：sid=${sessionTailOf(sid)}`)
              } catch (logError) { /* 忽略 */ }
            }
            sendJson(res, out.status, out.body)
            return
          }
          sendJson(res, 404, { ok: false, reason: 'not-found' })
        } catch (error) {
          const mapped = httpErrorOf(error)
          if (mapped !== null) {
            sendJson(res, mapped.status, mapped.body)
            return
          }
          const message = error instanceof Error ? error.message : String(error)
          try {
            ctx.logger?.warn?.(`[dsh-annotate] 读文件失败：${message}`)
          } catch (logError) { /* 日志失败不影响返回 */ }
          sendJson(res, 500, { ok: false, reason: 'error', message })
        }
      },
    }), 'annotate: 通用文件读取路由')
  })
}

/** 列所有会话文件夹；顺带标出「DSH 里已经找不到这个会话」的孤立目录。 */
async function listAll(root, ctx) {
  let names = []
  try {
    names = await fs.readdir(root)
  } catch (error) {
    return []
  }
  let sessions = null
  try {
    sessions = ctx.get('sessions')
  } catch (error) { /* 没有这个服务就只能标 unknown */ }
  const out = []
  for (const name of names) {
    const full = path.join(root, name)
    let stat = null
    try {
      stat = await fs.stat(full)
    } catch (error) {
      continue
    }
    if (stat.isDirectory() !== true) continue
    const meta = await readMeta(full)
    let docs = []
    try {
      docs = await listSessionDocs(root, meta.sid === undefined ? '' : meta.sid)
    } catch (error) {
      docs = []
    }
    let present = null
    if (sessions !== null && typeof sessions.get === 'function') {
      try {
        present = sessions.get(meta.sid) !== undefined
      } catch (error) {
        present = null
      }
    }
    out.push({ folder: name, sid: meta.sid === undefined ? '' : meta.sid, docs: docs.length, present, mtime: stat.mtimeMs })
  }
  out.sort((a, b) => b.mtime - a.mtime)
  return out
}

/** 用资源管理器打开某个目录。 */
async function openInExplorer(target) {
  const { spawn } = await import('node:child_process')
  spawn('explorer.exe', [target], { detached: true, stdio: 'ignore' }).unref()
}

/**
 * 注册 `/annotate-doc`。
 *
 * POST /annotate-doc { sid, title, text }   → 写一份（进会话文件夹，用标题命名）
 * GET  /annotate-doc/latest?sid=            → 该会话最新一份正文（顺便迁移旧平铺文件）
 * GET  /annotate-doc/list?sid=              → 该会话所有文档
 * GET  /annotate-doc/sessions              → 所有会话文件夹（含孤立标记）
 * POST /annotate-doc/tidy { sid }           → 删掉该会话的整个文件夹
 * POST /annotate-doc/open { sid? }          → 资源管理器打开根目录或该会话目录
 * @param {any} ctx 宿主上下文。
 * @param {any} config 本行的 Config。
 */
/**
 * 把工作区里的一个文件复制进本会话的文档目录（右键菜单「用批注面板打开」用）。
 * @returns {Promise<{status: number, body: object}>}
 */
async function importSessionFile(root, sessionId, rawPath) {
  const raw = String(rawPath === undefined || rawPath === null ? '' : rawPath).trim()
  if (raw === '') return { status: 400, body: { ok: false, reason: 'no-path' } }
  if (path.isAbsolute(raw) !== true) return { status: 400, body: { ok: false, reason: 'need-absolute' } }
  const source = path.resolve(raw)
  let stat = null
  try {
    stat = await fs.stat(source)
  } catch (error) {
    return { status: 404, body: { ok: false, reason: 'missing' } }
  }
  if (stat.isFile() !== true) return { status: 400, body: { ok: false, reason: 'not-a-file' } }
  if (stat.size > MAX_DOC_BYTES) return { status: 413, body: { ok: false, reason: 'too-large' } }
  const tail = sessionTailOf(sessionId)
  const docsDir = path.join(root, tail)
  const inside = path.relative(path.resolve(root), source)
  if (inside !== '' && inside.startsWith('..') !== true) {
    /* 已经在本会话目录里：直接用，不复制。 */
    const parts = inside.split(/[\\/]+/u)
    if (parts.length === 2 && parts[0] === tail) {
      return { status: 200, body: { ok: true, file: parts[1], copied: false } }
    }
    /* 在别的会话目录里：不替它搬，避免又把归属搞混。 */
    return { status: 409, body: { ok: false, reason: 'cross-session' } }
  }
  await fs.mkdir(docsDir, { recursive: true })
  const base = path.basename(source)
  const title = base.replace(/\.[^.]+$/u, '')
  const ext = base.slice(title.length)
  /* 0.138 · A16：不覆盖地拷（COPYFILE_EXCL），重名就换下一个名字；别的错误直接抛。以前是先 fs.access 再默认覆盖地拷。 */
  const landed = await copyNoOverwrite(source, n => path.join(docsDir, n === 1 ? base : title + ' (' + String(n) + ')' + ext))
  const file = path.basename(landed)
  return { status: 200, body: { ok: true, file, copied: true, bytes: stat.size } }
}


/**
 * 把别的会话目录里的文档「捞」回本会话（0.123）。
 * 会话 id 变化（重启/续话）时，文档还躺在旧尾巴目录里，这个入口让人一键并进来。
 * 跳过同名文件；只在目标目录不存在该名字时复制。
 * @returns {Promise<{status: number, body: object}>}
 */
async function rescueDocs(root, sessionId, picks) {
  /* 0.138 · B15：**只拷挑中的那几份**。以前不带参数就把所有别的会话目录里的 .md 全拷进来——
     这正是「跨会话副本」的制造机。现在没有 picks 直接拒绝。 */
  if (Array.isArray(picks) !== true || picks.length === 0) return { status: 400, body: { ok: false, reason: 'no-picks' } }
  const tail = sessionTailOf(sessionId)
  const dir = path.join(root, tail)
  await fs.mkdir(dir, { recursive: true })
  const copied = []
  const skipped = []
  const failed = []
  for (const pick of picks.slice(0, 200)) {
    const folder = pick === null || pick === undefined ? '' : String(pick.folder === undefined ? '' : pick.folder)
    const name = pick === null || pick === undefined ? '' : String(pick.file === undefined ? '' : pick.file)
    /* 文件夹必须是另一个会话的目录名（不是本会话、不是 _trash / _backup），文件必须是合法的 .md 文件名。 */
    const folderOk = /^[0-9A-Za-z-]{1,16}$/u.test(folder) && folder !== tail
    if (folderOk !== true || name.endsWith('.md') !== true || fileNameOk(name.slice(0, -3)) !== true) {
      failed.push(name)
      continue
    }
    /* 0.138 · A16：COPYFILE_EXCL，本会话已有同名的就跳过（EEXIST），绝不覆盖；别的错误记成失败，不影响其它。 */
    try {
      await fs.copyFile(path.join(root, folder, name), path.join(dir, name), COPY_EXCL)
      copied.push(name)
    } catch (error) {
      if (error !== null && error !== undefined && error.code === 'EEXIST') skipped.push(name)
      else failed.push(name)
    }
  }
  return { status: 200, body: { ok: true, sid: sessionId, copied: copied.length, skipped: skipped.length, failed: failed.length } }
}

/** 0.138 · B15：别的会话目录里有哪些 .md 可以导入（只列不拷）。exists = 本会话已经有同名的。最多 500 条，新的在前。 */
async function rescueCandidates(root, sessionId) {
  const tail = sessionTailOf(sessionId)
  let folders = []
  try {
    folders = await fs.readdir(root)
  } catch (error) {
    return []
  }
  let mine = new Set()
  try {
    mine = new Set(await fs.readdir(path.join(root, tail)))
  } catch (error) {
    mine = new Set()
  }
  const out = []
  for (const folder of folders) {
    if (folder === tail || folder.startsWith('_')) continue
    const from = path.join(root, folder)
    let names = []
    try {
      if ((await fs.stat(from)).isDirectory() !== true) continue
      names = await fs.readdir(from)
    } catch (error) {
      continue
    }
    for (const name of names) {
      if (name.endsWith('.md') !== true) continue
      try {
        const stat = await fs.stat(path.join(from, name))
        if (stat.isFile() !== true) continue
        out.push({ folder, file: name, bytes: stat.size, mtime: stat.mtimeMs, exists: mine.has(name) })
      } catch (error) { /* 这一份读不到就跳过 */ }
    }
  }
  out.sort((a, b) => b.mtime - a.mtime)
  return out.slice(0, 500)
}

/**
 * 每天第一次动这份文档时，把整个会话目录快照到 `_backup/<尾巴>-<YYYYMMDD>/`（0.123）。
 * 保留最近 7 份；更早的 0.136.1 起**挪进 `<根>/_trash/_backup-<名>`**（重名加 -2、-3…），不再删。只在确实有 md 时做，失败静默。
 */
/**
 * 把一个文件或目录挪进 `<根>/_trash/<名>`；重名就加 -2、-3…。「这个名字有没有人用」只认 ENOENT 为没人用，
 * 别的错误（没权限、被锁）直接抛（0.134.1 的教训：别把查询出错当成「可用」）。返回目标路径。
 */
async function moveToTrash(root, from, name) {
  const trash = path.join(root, '_trash')
  await fs.mkdir(trash, { recursive: true })
  for (let n = 1; n < 1000; n += 1) {
    const target = path.join(trash, n === 1 ? name : name + '-' + String(n))
    try {
      await fs.access(target)
    } catch (error) {
      if (error === null || error === undefined || error.code !== 'ENOENT') throw error
      await fs.rename(from, target)
      return target
    }
  }
  throw new Error('_trash 里重名太多（≥ 1000）')
}

async function snapshotDocs(root, sessionId) {
  const tail = sessionTailOf(sessionId)
  const dir = path.join(root, tail)
  let names = []
  try {
    names = (await fs.readdir(dir)).filter(name => name.endsWith('.md'))
  } catch (error) {
    return
  }
  if (names.length === 0) return
  /* 0.138 · B12：按本地日期翻页（以前是 UTC 日期，东八区要到早上 8 点才算新的一天）。 */
  const day = backupStamp(new Date()).slice(0, 8)
  /* 0.138 · B4：这个会话今天已经判过（备过 / 已经有了）就不再碰磁盘。 */
  const snapKey = 'snap|' + String(root) + '|' + tail + '|' + day
  if (DONE_ONCE.has(snapKey)) return
  const backupRoot = path.join(root, '_backup')
  const target = path.join(backupRoot, tail + '-' + day)
  try {
    await fs.access(target)
    DONE_ONCE.add(snapKey)
    return
  } catch (error) {
    /* 0.138 · A16：只有 ENOENT 才是「今天还没备过」；别的错误就不备了，免得盖掉已有的快照。 */
    if (error === null || error === undefined || error.code !== 'ENOENT') return
  }
  DONE_ONCE.add(snapKey)
  try {
    await fs.mkdir(target, { recursive: true })
    for (const name of names) {
      try {
        await fs.copyFile(path.join(dir, name), path.join(target, name), COPY_EXCL)
      } catch (error) { /* 单个失败不影响其它 */ }
    }
    /* 只留最近 7 份备份；更早的挪进 _trash（0.136.1 起不删）。 */
    const all = (await fs.readdir(backupRoot)).filter(name => name.startsWith(tail + '-')).sort()
    for (const old of all.slice(0, Math.max(0, all.length - 7))) {
      try {
        await moveToTrash(root, path.join(backupRoot, old), '_backup-' + old)
      } catch (error) { /* 挪不动就留着，不删 */ }
    }
  } catch (error) { /* 备份失败不影响主线 */ }
}


function registerDocRoute(ctx, config) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'prefix',
      path: '/annotate-doc',
      handler: async (req, res) => {
        const url = String(req.url === undefined ? '/' : req.url)
        const parsed = new URL(url, 'http://dsh.local')
        const root = docsRoot(config)
        try {
          await fs.mkdir(root, { recursive: true })

          if (parsed.pathname === '/annotate-doc/sessions') {
            sendJson(res, 200, { ok: true, root, sessions: await listAll(root, ctx) })
            return
          }

          /* 0.138 · B15：「从其它会话导入」先看清单再挑。只读。 */
          if (parsed.pathname === '/annotate-doc/rescue-list') {
            const sid = parsed.searchParams.get('sid') || ''
            if (sid === '') {
              sendJson(res, 400, { ok: false, reason: 'no-sid' })
              return
            }
            sendJson(res, 200, { ok: true, sid, items: await rescueCandidates(root, sid) })
            return
          }

          if (parsed.pathname === '/annotate-doc/list') {
            const sid = parsed.searchParams.get('sid') || ''
            if (sid === '') {
              sendJson(res, 400, { ok: false, reason: 'no-sid' })
              return
            }
            await migrateLegacy(root, sid)
            void snapshotDocs(root, sid)
            sendJson(res, 200, { ok: true, sid, items: await listSessionDocs(root, sid) })
            return
          }

          if (parsed.pathname === '/annotate-doc/latest') {
            const sid = parsed.searchParams.get('sid') || ''
            if (sid === '') {
              sendJson(res, 400, { ok: false, reason: 'no-sid' })
              return
            }
            await migrateLegacy(root, sid)
            const items = await listSessionDocs(root, sid)
            if (items.length === 0) {
              sendJson(res, 404, { ok: false, reason: 'missing' })
              return
            }
            /* `?file=` 指定要看哪一份：面板正在读 A，就别被「最新的 B」顶掉。
               只接受单纯文件名（禁路径分隔符），找不到就退回最新一份。 */
            const wanted = String(parsed.searchParams.get('file') || '')
            const picked = wanted !== '' && wanted.indexOf('/') < 0 && wanted.indexOf('\\') < 0 && wanted.indexOf('..') < 0
              ? items.find(item => item.file === wanted)
              : undefined
            /* 0.113.4：**指定了文件却找不到，必须报错**，不能退回最新一份。
               退回会让调用方把「B 的正文」存进「A 的键」，面板从此显示错内容（2026-11-27 实测）。 */
            if (wanted !== '' && picked === undefined) {
              sendJson(res, 404, { ok: false, reason: 'no-such-file', file: wanted })
              return
            }
            const chosen = picked === undefined ? items[0] : picked
            const full = path.join(root, sessionTailOf(sid), chosen.file)
            const text = await fs.readFile(full, 'utf8')
            sendJson(res, 200, {
              ok: true,
              sid,
              title: chosen.title,
              file: chosen.file,
              path: full,
              text,
              bytes: chosen.bytes,
              mtime: chosen.mtime,
              exact: picked !== undefined,
            })
            return
          }

          if (req.method === 'POST' && parsed.pathname === '/annotate-doc/tidy') {
            const raw = await readBody(req)
            let payload = null
            try {
              payload = JSON.parse(raw.toString('utf8'))
            } catch (error) {
              sendJson(res, 400, { ok: false, reason: 'bad-json' })
              return
            }
            const sid = payload === null || typeof payload !== 'object' ? '' : String(payload.sid === undefined ? '' : payload.sid)
            if (sid === '') {
              sendJson(res, 400, { ok: false, reason: 'no-sid' })
              return
            }
            /* 0.121.1：**不再直接删目录**。以前这里 fs.rm 整个会话文档目录，
               一次误调用就把十几份文档永久删掉（2026-11-28 真实事故：我拿 tidy 探活，
               把会话 059068b6 的 18 份文档整目录删了）。
               现在只做「挪进回收目录」，并且要求显式确认串。 */
            const dir = path.join(root, sessionTailOf(sid))
            const confirm = payload !== null && typeof payload === 'object' && typeof payload.confirm === 'string' ? payload.confirm : ''
            if (confirm !== 'MOVE-TO-TRASH') {
              sendJson(res, 400, { ok: false, reason: 'need-confirm', hint: '需要 confirm: "MOVE-TO-TRASH"' })
              return
            }
            const trash = path.join(root, '_trash', sessionTailOf(sid) + '-' + String(Date.now()))
            let moved = false
            try {
              await fs.access(dir)
              await fs.mkdir(path.dirname(trash), { recursive: true })
              await fs.rename(dir, trash)
              moved = true
            } catch (error) {
              moved = false
            }
            sendJson(res, 200, { ok: true, sid, dir, moved, trash: moved ? trash : '' })
            return
          }

          if (req.method === 'POST' && parsed.pathname === '/annotate-doc/open') {
            const raw = await readBody(req)
            let payload = null
            try {
              payload = JSON.parse(raw.toString('utf8'))
            } catch (error) {
              payload = null
            }
            const sid = payload === null || typeof payload !== 'object' ? '' : String(payload.sid === undefined ? '' : payload.sid)
            const target = sid === '' ? root : path.join(root, sessionTailOf(sid))
            await fs.mkdir(target, { recursive: true })
            await openInExplorer(target)
            sendJson(res, 200, { ok: true, target })
            return
          }

          /* 0.123：会话 id 变了以后，把别的会话目录里的 md 捞回本会话（一键）。 */
          if (req.method === 'POST' && parsed.pathname === '/annotate-doc/rescue') {
            const raw = await readBody(req)
            let payload = null
            try {
              payload = JSON.parse(raw.toString('utf8'))
            } catch (error) {
              sendJson(res, 400, { ok: false, reason: 'bad-json' })
              return
            }
            const sid = payload === null || typeof payload !== 'object' ? '' : String(payload.sid === undefined ? '' : payload.sid)
            if (sid === '') {
              sendJson(res, 400, { ok: false, reason: 'no-sid' })
              return
            }
            const out = await rescueDocs(root, sid, payload === null || typeof payload !== 'object' ? undefined : payload.picks)
            sendJson(res, out.status, out.body)
            return
          }

          /* 0.121：右键菜单「用批注面板打开」——把工作区里的文件复制进本会话目录。 */
          if (req.method === 'POST' && parsed.pathname === '/annotate-doc/import') {
            const raw = await readBody(req)
            let payload = null
            try {
              payload = JSON.parse(raw.toString('utf8'))
            } catch (error) {
              sendJson(res, 400, { ok: false, reason: 'bad-json' })
              return
            }
            const sid = payload === null || typeof payload !== 'object' ? '' : String(payload.sid === undefined ? '' : payload.sid)
            if (sid === '') {
              sendJson(res, 400, { ok: false, reason: 'no-sid' })
              return
            }
            const target = payload === null || typeof payload !== 'object' ? '' : String(payload.path === undefined ? '' : payload.path)
            const out = await importSessionFile(root, sid, target)
            sendJson(res, out.status, out.body)
            return
          }

          if (req.method === 'POST' && parsed.pathname === '/annotate-doc') {
            const raw = await readBody(req)
            if (raw.length > MAX_DOC_BYTES) {
              sendJson(res, 413, { ok: false, reason: 'too-large' })
              return
            }
            let payload = null
            try {
              payload = JSON.parse(raw.toString('utf8'))
            } catch (error) {
              sendJson(res, 400, { ok: false, reason: 'bad-json' })
              return
            }
            const sid = payload === null || typeof payload !== 'object' ? '' : String(payload.sid === undefined ? '' : payload.sid)
            const title = payload === null || typeof payload !== 'object' ? '' : String(payload.title === undefined ? '' : payload.title)
            const text = payload === null || typeof payload !== 'object' ? '' : String(payload.text === undefined ? '' : payload.text)
            if (sid === '' || text === '') {
              sendJson(res, 400, { ok: false, reason: 'empty' })
              return
            }
            const tailHint = payload === null || typeof payload !== 'object' || typeof payload.tail !== 'string' ? '' : payload.tail
            /* 0.112：只许写进写入者自己的会话目录。tail 指向别的会话 → 拒绝（409），
               结构上杜绝「同一份文档在别人目录里长副本」。客户端从 0.112 起也不会再发这种请求。 */
            if (/^[0-9a-z]{1,16}$/u.test(tailHint) && tailHint !== sessionTailOf(sid)) {
              try {
                ctx.logger?.warn?.(`[dsh-annotate] 拒绝跨会话写盘：sid=${sessionTailOf(sid)} tail=${tailHint}`)
              } catch (logError) { /* 忽略 */ }
              sendJson(res, 409, { ok: false, reason: 'cross-session', sid, tail: tailHint })
              return
            }
            /* 0.138 · A3：客户端带上它读到这份时的 mtime / bytes；磁盘上已经变了就不写，回 409。 */
            const expect = payload === null || typeof payload !== 'object' ? {} : { mtime: payload.mtime, bytes: payload.bytes }
            const saved = await saveDoc(root, sid, title, text, payload === null || typeof payload !== 'object' ? '' : payload.fileName, tailHint, expect)
            if (saved.conflict === true) {
              sendJson(res, 409, { ok: false, reason: 'stale', sid, title: saved.title, file: saved.file, mtime: saved.mtime, bytes: saved.bytes })
              return
            }
            /* 0.136.1：.md.bak 没建成不拦写盘，只记一行日志。 */
            if (typeof saved.bakError === 'string' && saved.bakError !== '') {
              try {
                ctx.logger?.warn?.(`[dsh-annotate] .md.bak 原件备份失败（写盘照常）：${saved.bakError}`)
              } catch (logError) { /* 忽略 */ }
            }
            sendJson(res, 200, { ok: true, sid, title: saved.title, file: saved.file, path: saved.full, bytes: Buffer.byteLength(text), mtime: saved.mtime })
            return
          }

          sendJson(res, 404, { ok: false, reason: 'not-found' })
        } catch (error) {
          const mapped = httpErrorOf(error)
          if (mapped !== null) {
            sendJson(res, mapped.status, mapped.body)
            return
          }
          const message = error instanceof Error ? error.message : String(error)
          try {
            ctx.logger?.warn?.(`[dsh-annotate] 文档存储失败：${message}`)
          } catch (logError) { /* 日志失败不影响返回 */ }
          sendJson(res, 500, { ok: false, reason: 'error', message })
        }
      },
    }), 'annotate: 文档文件路由')
  })
}

/* --------------------------------------------- 文档工具（方案 B′ 第②步：增量写） */

/** 从工具的 exec 里取会话 id；取不到就返回空串（工具会明确报错，不瞎猜）。 */
function sessionIdOf(exec) {
  const session = exec === null || exec === undefined ? null : exec.agent === undefined ? null : exec.agent.session
  const candidates = [
    session?.header?.id,
    session?.id,
    session?.header?.sessionId,
    session?.sessionId,
  ]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate !== '') return candidate
  }
  return ''
}

/** 参数 schema：只描述字段，不引入 DSH 内部包。 */
function docSchema(fields, required) {
  return {
    type: 'object',
    properties: fields,
    ...(required === undefined || required.length === 0 ? {} : { required }),
  }
}

/** 统一的文本结果。 */
const DOC_VALUE_SCHEMA = docSchema({ summary: { type: 'string' }, text: { type: 'string' } }, ['summary'])

/**
 * 读当前会话的一份文档。没有任何文档 → null。
 * 0.138 · A8：**指定了标题却找不到 → 返回 { notFound, wanted, titles }**，不再退回最新一份
 * （以前标题差一个空格就改到另一份文档上）。标题先按 _session.json 的映射找，再按清单上的标题、文件名找。
 */
async function currentDoc(config, sessionId, title) {
  const root = docsRoot(config)
  await migrateLegacy(root, sessionId)
  const items = await listSessionDocs(root, sessionId)
  if (items.length === 0) return null
  const wanted = safeSegment(title, 40)
  let hit = items[0]
  if (wanted !== '') {
    const meta = await readMeta(path.join(root, sessionTailOf(sessionId)))
    const mapped = typeof meta.files[wanted] === 'string' && meta.files[wanted] !== '' ? meta.files[wanted] + '.md' : ''
    hit = items.find(item => item.file === mapped) ?? items.find(item => item.title === wanted) ?? items.find(item => item.file === wanted + '.md')
    if (hit === undefined) return { notFound: true, wanted, titles: items.map(item => item.title) }
  }
  const full = path.join(root, sessionTailOf(sessionId), hit.file)
  const text = await fs.readFile(full, 'utf8')
  return { title: hit.title, file: hit.file, text, full }
}

/** 「找不到这个标题」时回给模型的那句话：把现有标题列出来，让它挑对的再试。 */
function titlesHint(found) {
  const list = Array.isArray(found.titles) ? found.titles.slice(0, 20) : []
  return '没有标题是「' + String(found.wanted) + '」的文档，什么都没改。现有文档：' + list.map(one => '「' + String(one) + '」').join('、') + '。请用其中一个标题再试，或省略 title 指最新一份。'
}

/**
 * 写一份文档。0.138 · A7：
 * - opts.fileName（currentDoc 读的就是它）：**直接写这个文件**，不再按标题查映射——以前映射里没有它（导入的、别的会话捞来的、
 *   手工放进去的 md）就会另存成「名-2.md」，原文件不动；
 * - opts.create：新建一份（走 saveDoc，重名加 -2）；
 * - 两个都没有：抛错，不许悄悄另存。
 */
async function writeDoc(config, sessionId, title, text, opts) {
  const root = docsRoot(config)
  const dir = path.join(root, sessionTailOf(sessionId))
  const options = opts === null || opts === undefined || typeof opts !== 'object' ? {} : opts
  const fileName = typeof options.fileName === 'string' ? options.fileName : ''
  if (fileName !== '') {
    const base = fileName.replace(/\.md$/iu, '')
    if (fileNameOk(base) !== true) throw codedError('BAD_NAME', '文件名里有不允许的字符')
    return withFileLock(dir, async () => {
      const meta = await readMeta(dir)
      const full = path.join(dir, base + '.md')
      const written = await writeMdSafely(full, text)
      /* 这个文件还没有任何标题指着它：补一条，之后清单和按标题查找都认得它。 */
      if (Object.values(meta.files).indexOf(base) < 0) {
        const key = safeSegment(title, 40)
        meta.files[key !== '' && meta.files[key] === undefined ? key : base] = base
      }
      if (typeof meta.sid !== 'string' || meta.sid === '') meta.sid = String(sessionId === undefined || sessionId === null ? '' : sessionId)
      meta.at = Date.now()
      await writeMeta(dir, meta)
      return { dir, file: base + '.md', title: safeSegment(title, 40) || base, full, bakError: written.bakError }
    })
  }
  if (options.create === true) {
    return saveDoc(root, sessionId, safeSegment(title, 40) || titleFromText(text) || '未命名文档', text)
  }
  throw new Error('writeDoc：既没有指定文件，也不是新建')
}

/** 文本锚点替换：唯一才改；重复或找不到都拒绝（和 .lab 的可行性验证同一套规则）。 */
function replaceByAnchor(current, anchor, next) {
  if (typeof anchor !== 'string' || anchor.trim() === '') return { ok: false, reason: '锚点为空' }
  const first = current.indexOf(anchor)
  if (first < 0) return { ok: false, reason: '找不到这段原文（可能刚被改过）' }
  if (current.indexOf(anchor, first + 1) >= 0) return { ok: false, reason: '这段原文出现了不止一次，改用更长的一段（前后多带几句）再试' }
  return { ok: true, text: current.slice(0, first) + next + current.slice(first + anchor.length) }
}

/**
 * 注册三个文档工具：读、按锚点替换、追加。
 *
 * 它们改的都是磁盘上那份 `.md`；右侧面板会自动刷新（客户端每 3 秒看一次文件时间戳）。
 * @param {any} ctx 宿主上下文。
 * @param {any} config 本行的 Config。
 */
function registerDocTools(ctx, config) {
  ctx.inject(['tools'], (toolCtx) => {
    toolCtx.effect(() => toolCtx.tools.register({
      name: 'doc_read',
      description: '读当前会话的对话文档（磁盘上那份 .md 的最新内容；也就是用户右侧面板里显示的那份）。'
        + '改文档前先调用它拿到原文，'
        + '因为后续 doc_replace 的锚点必须和原文逐字一致。',
      parameters: docSchema({
        title: { type: 'string', description: '要读哪一份（文档标题）；省略＝该会话最新一份' },
      }),
      output: {
        schema: DOC_VALUE_SCHEMA,
        render: (_args, value) => [{ type: 'text', text: value.summary }],
      },
      isConcurrencySafe: () => true,
      async execute(args, exec) {
        const sessionId = sessionIdOf(exec)
        if (sessionId === '') return { summary: '拿不到当前会话，没法定位文档。' }
        const doc = await currentDoc(config, sessionId, args?.title)
        if (doc === null) return { summary: '这个会话还没有落盘的文档。' }
        if (doc.notFound === true) return { summary: titlesHint(doc) }
        return { summary: `文档「${doc.title}」共 ${doc.text.length} 字符：\n\n${doc.text}`, text: doc.text }
      },
    }), 'annotate: doc_read')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'doc_replace',
      description: '把对话文档（用户右侧面板里那份）的一段原文替换成新文字，只发这一段、不用重发全文。'
        + 'anchor 必须与原文逐字一致且在全文里唯一；不唯一或找不到会被拒绝（把 anchor 前后多带几句再试）。'
        + '改完后用户右侧面板会自动刷新。',
      parameters: docSchema({
        anchor: { type: 'string', description: '要被替换的原文（逐字复制，够长以保证全文唯一）' },
        text: { type: 'string', description: '替换成的新文字（Markdown）' },
        title: { type: 'string', description: '改哪一份（文档标题）；省略＝最新一份' },
      }, ['anchor', 'text']),
      output: {
        schema: DOC_VALUE_SCHEMA,
        render: (_args, value) => [{ type: 'text', text: value.summary }],
      },
      isConcurrencySafe: () => false,
      async execute(args, exec) {
        const sessionId = sessionIdOf(exec)
        if (sessionId === '') return { summary: '拿不到当前会话，没法定位文档。' }
        const doc = await currentDoc(config, sessionId, args?.title)
        if (doc === null) return { summary: '这个会话还没有落盘的文档，先用 doc_append 建一份。' }
        if (doc.notFound === true) return { summary: titlesHint(doc) }
        const replaced = replaceByAnchor(doc.text, args?.anchor, String(args?.text === undefined ? '' : args.text))
        if (replaced.ok !== true) return { summary: `没改：${replaced.reason}` }
        const saved = await writeDoc(config, sessionId, doc.title, replaced.text, { fileName: doc.file })
        return { summary: `已替换「${doc.title}」里的一段（${doc.text.length} → ${replaced.text.length} 字符），落盘于 ${saved.file}。` + (saved.bakError ? `（.md.bak 原件备份没建成：${saved.bakError}）` : ''), text: replaced.text }
      },
    }), 'annotate: doc_replace')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'doc_append',
      /* 说明必须是「首选」语气：以前写成中性描述，模型就改用写文件工具把报告落到工作区，
         用户在看板里看不到（2026-11-28 实测：C 盘诊断报告写到了 D:\DSH工作区\临时\）。 */
      description: '**长文交付（报告 / 方案 / 清单 / 规格 / 总结）一律用这个工具**：它写进本会话的对话文档目录，'
        + '用户右侧「文档」面板会立刻显示、可以划句批注、可以写回。'
        + '不要为了交付文档去 Write 一个 .md 到工作区——那样用户看不到，也不进面板。'
        + '文档不存在时用它创建第一份；之后接着写就再调用一次（不重发全文）。',
      parameters: docSchema({
        text: { type: 'string', description: '要追加的 Markdown（会被接在正文末尾，自动补一个空行）' },
        title: { type: 'string', description: '追加到哪一份（文档标题）；省略＝最新一份；不存在则按这个标题新建' },
      }, ['text']),
      output: {
        schema: DOC_VALUE_SCHEMA,
        render: (_args, value) => [{ type: 'text', text: value.summary }],
      },
      isConcurrencySafe: () => false,
      async execute(args, exec) {
        const sessionId = sessionIdOf(exec)
        if (sessionId === '') return { summary: '拿不到当前会话，没法定位文档。' }
        const piece = String(args?.text === undefined ? '' : args.text)
        if (piece.trim() === '') return { summary: '没改：追加内容为空。' }
        /* 0.113.8：**指定了标题但这标题还不存在 → 当成新建**，只写这一份。
           以前 currentDoc 在找不到标题时会退回「最新一份」，于是把旧文档整篇抄进新标题的文件，
           同一个文件里越滚越长（2026-11-27 实测：一份 28KB 的 .md 里叠了 5 篇文档）。 */
        const asked = args?.title === undefined || args.title === null ? '' : String(args.title).trim()
        /* 0.138：currentDoc 找不到指定标题时自己会说（notFound），不用再比对标题猜是不是新建。 */
        const found = await currentDoc(config, sessionId, asked === '' ? undefined : asked)
        const doc = found === null || found.notFound === true ? null : found
        const isNew = doc === null
        const next = isNew === true ? piece : (doc.text.replace(/\s*$/u, '') + '\n\n' + piece)
        const saved = isNew === true
          ? await writeDoc(config, sessionId, asked, next, { create: true })
          : await writeDoc(config, sessionId, doc.title, next, { fileName: doc.file })
        return { summary: `已写入「${saved.title}」（现在 ${next.length} 字符），落盘于 ${saved.file}。` + (saved.bakError ? `（.md.bak 原件备份没建成：${saved.bakError}）` : ''), text: next }
      },
    }), 'annotate: doc_append')
  })
}
/**
 * 客户端异常落盘：`POST /annotate-log { text }` → `${DSH_HOME}/annotate-client-debug.log`。
 * 只用来排查「面板渲染不出来」这类看不见的错误，写一行 JSON，不做别的。
 */
/** 客户端日志单个文件的上限；超了就把现在这份另存成带时间戳的归档，从空文件重新开始。 */
const LOG_MAX_BYTES = 4 * 1024 * 1024

/** 客户端日志的路径：和文档目录一样认 DSH_HOME。 */
function clientLogPath() {
  const home = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME !== ''
    ? process.env.DSH_HOME
    : path.join(os.homedir(), '.dsh')
  return path.join(home, 'annotate-client-debug.log')
}

/**
 * 0.138 · B5：日志超过上限就轮转：不覆盖地拷成 \`annotate-client-debug.<YYYYMMDD-HHMMSS>.log\`，拷成了再把原文件清空。
 * 归档不删（要清理由用户自己来）。返回归档文件名；没轮转返回空串。任何一步失败都不影响写日志。
 */
async function rotateLogIfBig(file, maxBytes) {
  try {
    const stat = await fs.stat(file)
    if (stat.size < maxBytes) return ''
    const stem = file.replace(/\.log$/u, '')
    const target = await copyNoOverwrite(file, n => stem + '.' + backupStamp(new Date()) + (n === 1 ? '' : '-' + String(n)) + '.log')
    await fs.truncate(file, 0)
    return path.basename(target)
  } catch (error) {
    return ''
  }
}

function registerClientLogRoute(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'prefix',
      path: '/annotate-log',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, reason: 'method-not-allowed' })
          return
        }
        try {
          const raw = await readBody(req)
          let text = String(raw.toString('utf8'))
          try {
            const payload = JSON.parse(text)
            text = JSON.stringify(payload)
          } catch (error) {
            /* 不是 JSON 就按纯文本写 */
          }
          const file = clientLogPath()
          await fs.mkdir(path.dirname(file), { recursive: true })
          await rotateLogIfBig(file, LOG_MAX_BYTES)
          await fs.appendFile(file, text + '\n', 'utf8')
          sendJson(res, 200, { ok: true, file })
        } catch (error) {
          sendJson(res, 500, { ok: false, reason: String(error !== null && error !== undefined && error.message !== undefined ? error.message : error) })
        }
      },
    }), 'annotate: 客户端异常日志')
  })
}