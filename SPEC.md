# webgame-public 功能规格说明（As-Is Spec）

| 项 | 值 |
|---|---|
| 文档性质 | 描述性规格：忠实记录当前代码的实际行为，作为后续迭代的需求基线 |
| 基线提交 | `482fab1`（main，snake 重构）＋工作区未提交的 2048 重构、minesweeper 新增、sokoban 重构重新上架、sudoku 新增与 huarongdao 新增（门户 v1.14.0）；本文件 SPEC.md 为未跟踪新增 |
| 编写日期 | 2026-11-16（基线 `b41b63e`）／最近更新 2026-12-18 |
| 远程仓库 | `git@github.com:parchmentl/webgame.git`（remote 名 `webpub`） |
| 覆盖范围 | 门户 + 15 个子应用（14 个已上架，1 个已屏蔽：gomoku_pvp） |
| 证据约定 | 所有行为结论均附 `文件:行号`；2048、minesweeper、sokoban、sudoku、huarongdao 与门户行号以当前工作区（未提交）为准，snake 以 `482fab1` 为准，其余模块以基线提交 `1b4c70c` 为准；自 `b41b63e` 未改动的模块（gomoku_pvp/README）行号与旧基线一致 |
| 变更归档 | 历次调整的提交映射、版本迁移动因与验收证据见 §9 |

---

## 1. 项目概述

"MU 的小游戏"：一个面向摸鱼场景的纯静态网页小游戏合集，中文界面，点开即玩，无账号、无后端、**无构建**（象棋旧 TS 工程仅作为 legacy保留，不再参与运行，见 §4.8）。README 自述为 "mu's webgame public / vibe coding"（README.md:1-3），即 AI 辅助迭代出的公开版游戏站；`D:\mygithub\prof\webgame` 下的 `*_p.html` 为其原型/私版。

**产品特征**

- 每个游戏是独立目录、独立页面，互不共享代码与资源。
- 2026-11-16 至 12-18 的迭代（§9）将重构系游戏统一到一套"霓虹深色"视觉语言：aurora 渐变背景 + 扫描线、主题滚动条、卡片侧栏、版本面板（CHANGELOG + NEW 徽标 + 已读持久化）、WebAudio 合成音效 + 顶部单一静音键、页内结算层取代 alert。
- 棋类（五子棋、象棋）完成"双人 / 人机合一"重构：同页双模式 + 五档 AI（菜鸟/入门/进阶/高手/大师）+ 执子选择 + 悔棋/提示 + 战绩持久化。
- 进度持久化扩展为：各游戏最高分（分难度）、棋类战绩、静音态、难度偏好（部分）、版本已读（见 §6 持久化表）。
- 桌面（键盘/鼠标）与移动端（触摸/屏上按键）双输入支持；fighter 为纯键盘双人例外（粗指针设备显示提示，index.html:104）。
- 版本号手工维护与 JS `VERSION` 常量双轨：重构系游戏由 JS 注入并带版本面板；flappy/fighter 仅 HTML 硬编码（见 §8）。

## 2. 仓库结构与运行方式

```
public/
├── index.html          门户（v1.14.0）
├── README.md           （自 b41b63e 未改动）
├── SPEC.md             本文件（未跟踪）
├── snake/              贪吃蛇    index.html + style.css + js/{engine,sfx,ui}.js
│   └── game.js         旧版死文件（不被引用，内含 v1.1.0）
├── tetris/             俄罗斯方块 index.html + style.css + js/{core,audio,game}.js
│   └── game.js         旧版死文件（不被引用，内含 v1.1.0）
├── whackmole/          打地鼠    index.html + style.css + js/{game,sfx}.js
├── 2048/               2048      index.html + style.css + js/{engine,sfx,ui}.js
│   └── game.js         旧版死文件（不被引用，内含 v1.1.0）
├── minesweeper/        扫雷      index.html + style.css + js/{engine,sfx,ui}.js（新增）
├── sudoku/             数独      index.html + style.css + js/{engine,sfx,ui}.js（新增）
├── huarongdao/         华容道    index.html + style.css + js/{engine,sfx,ui}.js（新增）
├── gomoku/             五子棋(双人/AI) index.html + style.css + js/{engine,sfx,ui}.js
│   └── game.js         旧 AI 版死文件（不被引用）
├── gomoku_pvp/         五子棋双人 单文件（已屏蔽，功能并入 gomoku，目录保留）
├── calendar/           万年历    index.html + style.css + js/{core,app}.js（旧 script.js 已删）
├── sokoban/            推箱子    index.html + style.css + js/{engine,sfx,ui}.js（重构重新上架）
│   └── game.js         旧版死文件（不被引用，内含 v1.0.1）
├── xiangqi/            中国象棋(双人/AI) index.html + style.css + js/{engine,ai,sfx,ui}.js
│   ├── src/ dist/      旧 TS+Vite 工程与产物（legacy，保留不运行）
│   ├── legacy.html     旧版页面存档
│   └── node_modules/   被 git 跟踪（缺陷 C1）
├── plane/              飞机大战  index.html（内联 CSS）+ game.js
├── flappy/             暮色飞鸟  index.html + style.css + game.js
└── fighter/            霓虹拳影(双人) index.html + style.css + js/×7 + REQ.md（需求基线文档）
```

**运行方式**

- 全部为原生 HTML/CSS/JS，任意静态服务器（或 GitHub Pages 类托管）直接可用；发布形态为静态站（提交历史含 "page发布" `288a3f3`）。
- 象棋根 index.html 已改为静态模块化入口（xiangqi/index.html:148-151 顺序引用 engine→ai→sfx→ui），旧 Vite 开发入口不再被门户指向；`npm run dev` 仅对 legacy 工程有意义。
- 仓库无 `.gitignore`、无根级 package.json、无入库测试、无 CI；测试以会话内临时脚本执行后清理（§9 验收证据）。

## 3. 门户首页（index.html，v1.14.0）

- 单文件深色卡片页：径向渐变背景（#1f2430→#05070b）+ 毛玻璃容器，标题 "MU 的小游戏"，副标题 "一些摸鱼小游戏，随时点开玩一局。"（index.html:14,80-81）。
- 入口为纵向按钮列表（宽 240px，emoji 图标 + 中文名），hover 上浮 + 阴影（index.html:44-65）。
- **已上架 14 项**（index.html:89-103）：贪吃蛇、俄罗斯方块、打地鼠、飞机大战、暮色飞鸟、霓虹拳影(双人)、2048、扫雷、数独、五子棋(双人/AI)、万年历、中国象棋(双人/AI)、推箱子、华容道。
- **移动端隐藏 1 项**：霓虹拳影(双人) 入口加 `desktopOnly` 类，≤999px 或粗指针时 `display:none`（index.html:75-77,94）；桌面可见、移动不可见（纯键盘双人不适配触摸）。
- **已屏蔽 1 项**（HTML 注释）：五子棋(双人) `./gomoku_pvp/`（index.html:99，注明"已并入 ./gomoku/"）；推箱子原屏蔽入口经 12-18 重构后解注释重新上架（index.html:102）。
- 页脚版本号 v1.14.0（index.html:106）。
- 无导航栏、无搜索/分类、无游玩统计、无脚本；纯静态链接页。

## 4. 游戏功能规格

### 4.1 贪吃蛇（snake，v2.0.0 · 重构·霓虹三档）

**文件**：index.html 108 行 + style.css 161 行 + js/engine.js 73 行（纯规则）+ js/sfx.js 54 行 + js/ui.js 363 行；引用顺序 engine→sfx→ui（index.html:105-107）。旧 game.js（350 行 v1.1.0）为死文件。

| 项 | 规格 | 证据 |
|---|---|---|
| 棋盘 | 20×20 格，霓虹暗底 + 淡青网格 | engine.js:2；ui.js:194-205 |
| 初始状态 | 蛇长 1，位于 (10,10)，向右 | engine.js:25-28 |
| 难度 | 休闲 460→170ms/−4/×1；标准 380→110/−4/×1.5；大师 300→70/−5/×2 | engine.js:3-7 |
| 速度 | max(min, start−吃子数×step)，吃子即加速 | engine.js:10-12,64 |
| 食物 | 随机空格（排除蛇身），品红脉冲光球 | engine.js:14-21；ui.js:206-215 |
| 死亡 | 撞墙/咬己 → reason wall/self；追尾合法（非吃子时尾让位） | engine.js:49-58 |
| 通关 | 填满 400 格 → won + 通关结算 | engine.js:66；ui.js:94-95 |
| 计分 | 每食物 round(10×倍率)；最高分按难度持久化 + 新纪录徽标 | engine.js:63；ui.js:89-93,97 |
| 转向 | 禁 180°；2 段转向队列（满则拒绝新指令） | engine.js:34-43 |

**操作**：方向键/WASD 转向、P/Esc 暂停、R 重开、M 静音、Enter 菜单开始/结算再战（ui.js:273-292）；画布滑动 ≥20px（ui.js:295-312）；≤999px 屏上十字方向键 + 底部得分/最佳/长度 chip（ui.js:314-316；style.css:148-157）；失焦/切后台自动暂停（ui.js:334-335）。
**渲染**：边长 = min(容器宽,容器高,640)，DPR≤2，resize 重算（ui.js:31-40）；单 rAF 累加器 dt≤100ms、单帧最多 8 步（ui.js:249-262）；蛇头酸绿辉光 + 方向眼、蛇身青→蓝渐变、吃子粒子、死亡红闪（ui.js:64-70,216-246）。
**暂停/结算**：暂停层（继续/重开/回菜单）；死亡 0.9s 后页内结算（死因/得分/长度/吃子/用时/最佳 + 新纪录徽标 + 再来一局/回菜单），overToken 防串局（ui.js:107-108,126-131）。
**持久化**：`snakeBest_{casual,normal,master}`、`snakeMuted`、`snakeSeenVersion`（ui.js:19-21,92,145；sfx.js:4,49）；旧版无持久化故无迁移。
**音效**：纯 WebAudio 合成（吃/转向/死/通关/开始/暂停/点击/纪录，sfx.js:25-46）；顶部单一静音键 + aria-pressed。
**版本面板**：CHANGELOG 2 条 2.0.0/1.1.0 + current 标记 + NEW 徽标（ui.js:3-7,143-168；index.html:18,65）。
**调试出口**：`window.Snake`（S/start/restart/setDiff/turn/stepOnce/setState/pause/isRunning/isOver，ui.js:351-363）；引擎兼 module.exports 供 node 单测（engine.js:72）。

### 4.2 俄罗斯方块（tetris，v2.1.0 · 掌机操控·三档难度）

**文件**：index.html 148 行 + style.css 365 行 + js/core.js 285 行（规则）+ js/audio.js 65 行 + js/game.js 548 行（编排/UI）；引用见 index.html:7,145-147。根 game.js（354 行）为死文件。

| 项 | 规格 | 证据 |
|---|---|---|
| 棋盘 | 10×22 含 2 隐藏行 | core.js:4 |
| 旋转 | SRS 踢墙，I 独立表 | core.js:30-49 |
| 现代机制 | 硬降 +2/格、软降 +1/格、Hold 每块一次、5 连预览、七袋、幽灵投影 | core.js:171,161,176-192,67,81-90,117 |
| 重力 | max(0.02,(0.8−(lv−1)×0.007)^(lv−1)) 秒/行；每 10 行升级 | core.js:56-58,253 |
| 难度 | 休闲 grav×1.6/lock0.7s；标准 ×1/0.5s；噩梦 Lv5 起 ×0.75/0.35s | js/game.js:8-12 |
| 计分 | 100/300/500/800×级；T-Spin 400–1600 与 Mini；B2B×1.5；COMBO 50×n×级；全消 1000×级 | core.js:51-53,242-281 |
| 锁定延迟 | 0.5s + 15 次移动重置上限 | core.js:54,123-127 |
| 结束 | spawn/hold 放不下或 lock-out 判负；0.9s 后页内结算层 | core.js:98-101,183-185,238-240；js/game.js:172,526-528 |
| 暂停 | P/Esc/按钮；失焦自动暂停 | js/game.js:443-444,463 |

**操作**：←→↓ 移动/软降、↑/X 顺时针、Z 逆时针、空格硬降、C/Shift Hold、P/Esc 暂停、M 静音、R 重开、Enter 确认（js/game.js:429-456）；DAS 0.15s/ARR 0.04s、软降 0.03s 连发（js/game.js:514-523）。**掌机布局**：十字键（上=硬降）+ SELECT/START 药丸 + 斜置 B/A 圆键（index.html:113-141），长按 pointer 连发（js/game.js:465-488）。
**持久化**：`tetrisSeenVersion`/`tetrisDiff`/`tetrisBest.{diff}`/`tetrisMuted`（js/game.js:5-7；audio.js:5,19）；旧 `tetrisBest` 迁移至 normal 后删除（js/game.js:13-17）。
**音效**：纯 WebAudio 合成 osc+noise（audio.js:22-45），M/顶部按钮静音并持久化。
**渲染**：board/hold/next 三 canvas，DPR=min(dpr,2)（js/game.js:80），resize + ≤700px 媒体查询重算 CELL（js/game.js:343-362,544-545）。
**版本面板**：verOv + NEW 徽标（index.html:101-108）；CHANGELOG 3 条 2.1.0/2.0.0/1.1.0（js/game.js:18-48）。
**已知限制**：DPR 仅启动时取值（C7）；等级无上限（core.js:253）。调试出口 `window.T`（js/game.js:549）。

### 4.3 打地鼠（whackmole，v2.0.0 · 重构·霓虹敲击）

**文件**：index.html 116 行 + style.css 288 行 + js/game.js 358 行 + js/sfx.js 71 行（index.html:7,114-115）。旧单文件与 CDN mp3 依赖已移除。

| 项 | 规格 | 证据 |
|---|---|---|
| 场地 | 3×3 九洞 DOM grid + 内联 SVG 地鼠 | js/game.js:52-62,64-91；style.css:105 |
| 时长 | 三档均 60s | js/game.js:19-23 |
| 难度 | 休闲 spawn850–1250/up1100–1600/同屏2/无炸弹/5 命；标准 620–920/750–1150/3/炸弹12%/3 命；大师 400–650/520–820/4/炸弹18%/3 命；金鼠率 8/8/10% | js/game.js:19-23 |
| 计分 | 普通 +10、金 +50×倍率（金鼠停留×0.62）；连击每 5 次倍率 +1 封顶 ×5 | js/game.js:115,182,185 |
| 惩罚 | 炸弹 −1 命 + 断连击；空敲/逃脱断连击不扣分 | js/game.js:176,191,209-211 |
| 结束 | 命尽或到时 → 页内结算（命中/空敲/最高连击/准确率/新纪录） | js/game.js:238-254 |
| 节奏 | 缩回冷却 280ms；单 rAF 时钟 dt≤50ms；切后台自动暂停 | js/game.js:99,341-348,323 |

**操作**：键 1-9 敲击、空格/Esc 暂停、Enter 开始、M 静音（js/game.js:325-339）；洞 pointerdown 敲击 + 细指针锤子跟随（js/game.js:288-308）；开始/再来/重开/继续/主菜单/换难度/暂停/静音/难度×3/版本按钮（index.html:17-110）。
**持久化**：`moleBest_casual/standard/master`、`moleMuted`、`whackmoleSeenVersion`（js/game.js:39-41,3；sfx.js:3,56）；旧 `moleHigh` 迁移后删除（js/game.js:43-47）。难度不落盘（C8）。
**音效**：纯 WebAudio tone+hiss（sfx.js:25-50）。**版本面板**：CHANGELOG 2 条（js/game.js:4-18；index.html:103-112）。
**已知限制**：锤子 setTimeout 110ms 未清理（影响极小，js/game.js:294）。调试出口 `window.MoleGame`/`window.Sfx`（js/game.js:354-358；sfx.js:52）。

### 4.4 2048（2048，v2.0.0 · 重构·霓虹三档）

**文件**：index.html 117 行 + style.css 203 行 + js/engine.js 110 行（纯规则）+ js/sfx.js 61 行 + js/ui.js 316 行；引用顺序 engine→sfx→ui（index.html:113-115）。旧 game.js（223 行 v1.1.0）为死文件。

| 项 | 规格 | 证据 |
|---|---|---|
| 棋盘 | 4×4 DOM，正方形盘 min(100%,62vh,480px)（≤999px 改 52vh） | engine.js:2；style.css:55-60,198 |
| 难度 | 休闲 4 块率 5%/悔棋 5/×1；标准 10%/3/×1.5；大师 20%/1/×2 | engine.js:3-7 |
| 生成 | 每移动生成 1 块（2/4 概率随难度），开局 2 块 | engine.js:17-28,36,94 |
| 移动 | 四方向压缩+合并，每块每步至多合并一次（merged Set 防连锁）；不动不生成 | engine.js:52-90 |
| 计分 | round(合并值和×倍率)；最高分按难度持久化 + 新纪录徽标 | engine.js:92-93；ui.js:120-126 |
| 通关 | 合并出 2048 → won + 通关层（继续挑战/新开一局），通关后仍可继续 | engine.js:82；ui.js:106-113,176-180 |
| 结束 | 无空格且无相邻等值 → over，450ms 后页内结算（得分/最佳/步数/最大块 + 新纪录） | engine.js:40-50,95；ui.js:114-136 |
| 悔棋 | 限次（Z/按钮）快照回退，次数按当前值递减；重开恢复次数 | ui.js:143-144,150-159,165 |
| 配色 | 霓虹阶 v2…v2048 + 4096+ 独立炽彩 vsuper；d3/d4/d5 字号档 | style.css:76-78,83-94 |

**操作**：方向键/WASD 移动、Z 悔棋、R 重开、M 静音、Enter 上下文（菜单开始/通关继续/结算再战）、Esc 关版本面板（ui.js:223-239）；棋盘滑动 ≥20px（ui.js:241-258）；≤999px 屏上十字键 + 底部得分/最佳/步数 chip（ui.js:260-262；style.css:102-120,189-199）。
**渲染/动画**：tile translate 百分比 + .12s 滑动、合并 130ms 后删源块 + pulse、生成 pop、得分飘字 rise .8s；busy 140ms 输入锁（ui.js:35-46,84-105,145-146；style.css:69-82,95-100）。
**持久化**：`2048Best_{casual,normal,master}`、`2048Muted`、`2048SeenVersion`（ui.js:18-21,124,190；sfx.js:4,55）；旧版无持久化故无迁移。难度不落盘（C8）。
**音效**：纯 WebAudio 合成（滑动 whoosh/合并音随 log2 升调/悔棋/通关/结束/纪录/开始/点击，sfx.js:39-58）；顶部单一静音键 + aria-pressed。
**版本面板**：CHANGELOG 2 条 2.0.0/1.1.0 + current 标记 + NEW 徽标（ui.js:3-7,189-213；index.html:18,71）。
**调试出口**：`window.Game2048`（S/start/restart/move/undo/setState/isOver/isWon/maxTile/continueGame/openMenu/openVer/toggleMute/setDiff/bests，ui.js:291-315）；引擎兼 module.exports 供 node 单测（engine.js:108）。

### 4.5 五子棋 · 双人/AI 合一（gomoku，v2.0.0 · 合并重构）

**文件**：index.html 140 行 + style.css 221 行 + js/engine.js 191 行（规则+AI）+ js/sfx.js 62 行 + js/ui.js 388 行；引用 index.html:137-139。旧 game.js（657 行暖木 AI 版）为死文件；gomoku_pvp 功能并入本页（§4.6）。

**对局规格**

- 15×15 交叉点、星位；≥5 连胜（无禁手）、满盘判和（engine.js:2,19-30）。
- 双人 / 人机双模式（index.html:27-28；ui.js:247），五档 AI（index.html:31-35；engine.js:4-10），执黑/执白可选（index.html:38；ui.js:249）；切模式/执子重开，切难度保留局面（ui.js:247-249）。
- 点选落子、最后落子高亮、胜利连线描画；悔棋（人机回退一对，ui.js:214）、提示（按 L5 计算，ui.js:229-235）、键盘光标+回车落子（ui.js:41）。
- AI 应答延迟调度（ui.js:188）；终局页内结算 + 战绩写盘（ui.js:199,35-36）。
- 霓虹深色视觉、主题滚动条、版本面板（ui.js:3-4；CHANGELOG 含合并重构条目）。

**AI 决策管线**（engine.js:156-187，按序短路）

1. 己方立即成五点必走（engine.js:160-165）。
2. L≥3：对手立即成五点必堵（engine.js:166-173）。
3. L≤3：单点启发式 `pointScore(己)+defW×pointScore(敌)`，defW=0.15/0.55/1；L1 候选池前 8 + 噪声 4000 + 25% 纯随机（engine.js:174-183）。
4. L4/L5：迭代加深 negamax α-β，深度 2/4，时限 350/900ms（engine.js:185,132-154）；候选 = 邻域空点按双视角 pointScore 排序取 12/24（engine.js:134,158）；Zobrist 双 32 位置换表存 depth/value/flag/best（engine.js:103-128）。
- 棋型分值：成五 1e7；活四 1e6/冲四 1e5；活三 5e4/冲三 5e3；活二 2e3/冲二 300；双四/四三 +8e5、双活三 +1.2e5（engine.js:31-47）；全盘评估按线扫描 RUN_W 权重（engine.js:48-60+）。
- 旧版 VCT 语义缺陷（旧 D10）随重写消除。

**持久化**：`gomokuStats`{pb,pw,aw,al,ad}、`gomokuSeenVersion`、`gomokuMuted`（ui.js:35-36,4；sfx.js:3,50）。
**已知限制**：搜索主线程同步，L5 最长约 900ms 卡顿。

### 4.6 五子棋 · 双人旧版（gomoku_pvp，v1.0.0，已屏蔽·已并入）

- 目录与单文件（281 行）自 b41b63e 未改动；门户入口注释屏蔽并注明"已并入 ./gomoku/"（门户 index.html:99）。
- 原规格：15×15、≥5 连胜、225 手和棋、黑白轮流、touchHandled 防双触发、DPR+resize（gomoku_pvp/index.html:94,109,120-129,219-275）。
- 功能已由 gomoku 双人模式完全覆盖（§4.5）；目录保留仅作历史存档，无入口可达。

### 4.7 推箱子（sokoban，v2.0.0 · 重构重新上架·霓虹仓库）

**文件**：index.html 102 行 + style.css 189 行 + js/engine.js 162 行（纯规则+十关）+ js/sfx.js 55 行 + js/ui.js 325 行；引用顺序 engine→sfx→ui（index.html:99-101）。旧 game.js（243 行 v1.0.1）为死文件。

| 项 | 规格 | 证据 |
|---|---|---|
| 关卡 | 10 关渐进手工 ASCII 关（初推/并排/回廊/十字/绕墙/错位/上下/窄桥/四隅/归位），全部经 BFS 求解器校验可解 | engine.js:2-94 |
| 标准/星级 | par=ceil(BFS 最优×1.35)+2；≤par 三星、≤ceil(par×1.6) 二星、否则一星 | engine.js:3-93；ui.js:26 |
| 规则 | 标准只推不拉；箱后墙/箱后箱拒推；终局拒一切操作 | engine.js:132-151 |
| 撤销 | 无限全量快照栈（moves===hist.length 不变量）；终局拒绝 | engine.js:128-130,153-158 |
| 死局 | 非目标角死锁（上下有墙且左右有墙）→ 琥珀横幅提示 Z 撤销/R 重开 | engine.js:119-126；ui.js:129-130；index.html:27 |
| 胜利 | 全箱归位 → won；650ms 后页内结算（三星逐颗弹出/新纪录徽标/步数/推动/标准/最佳），overToken 防串局 | engine.js:117；ui.js:135-167 |
| 解锁 | 逐关解锁 `sokobanUnlock`；选关菜单锁定关点击拒绝、星级/最佳/未通关一览 | ui.js:15-16,96-110,142-145 |
| 最佳 | 按关 `sokobanBest_{0..9}` 步数越小越好 + 新纪录徽标 | ui.js:17-20,137-141 |

**操作**：方向键/WASD 移动并推箱、Z/U 撤销、R 重开、M 静音、Esc 上下文（选关/关版本面板）、Enter 上下文（开始/下一关）（ui.js:235-258）；棋盘滑动 ≥20px（ui.js:260-271；touch-action:none style.css:59）；≤999px 屏上十字键 + 底部步数/最佳/关卡 chip（ui.js:273-278；style.css:105-114,174-181）；全局 `button{touch-action:manipulation}` 禁移动端双击缩放（连点十字键不再放大页面，style.css:190）。
**渲染**：DOM grid tiles + 绝对定位箱/玩家 translate 滑动 .12s；盘宽 = min(容器宽−4, 容器高×宽高比, 560)，`--cs` 随 resize 重算（ui.js:53-65）；目标酸绿脉冲、归位酸绿 ✓ 辉光、推箱 pulse、过关扫光（style.css:77-92,65-70）；移动 grid `minmax(0,1fr)` 防棋盘撑开横溢（style.css:175）；≤400px 隐标题 + 顶栏 nowrap 紧凑（style.css:182-188）。
**持久化**：`sokobanUnlock`、`sokobanBest_{0..9}`、`sokobanMuted`、`sokobanSeenVersion`（ui.js:15-21,140,144,198；sfx.js:3,40）；启动删除旧 `sokoban_best_{0..3}`（旧关不可通关成绩无效，ui.js:21）。
**音效**：纯 WebAudio 合成（step/push/goal/undo/dead/win/star/record/start/click/lock，sfx.js:10-38）；顶部单一静音键 + aria-pressed。
**版本面板**：CHANGELOG 2 条 2.0.0/1.0.1（旧版下架说明）+ current 标记 + NEW 徽标（ui.js:3-7,197-225；index.html:20）。
**调试出口**：`window.Sokoban`（S/VERSION/bests/stars/unlocked/selLevel/start/restart/undo/move/openMenu/openVer/toggleMute/setLevel/setBoard/isWon/moves/pushes，ui.js:307-325）；引擎兼 module.exports 供 node 单测（engine.js:160-162）。

### 4.8 中国象棋 · 双人/AI 合一（xiangqi，v2.0.0 · 合并重构·霓虹棋局）

**文件**：index.html 152 行 + style.css 241 行 + js/engine.js 204 行 + js/ai.js 266 行 + js/sfx.js 61 行 + js/ui.js 516 行；引用顺序 engine→ai→sfx→ui（index.html:148-151）。旧 TS+Vite 工程（src 740 行、dist、node_modules）与 legacy.html 保留为存档，门户不再指向（旧 D1/D3/D5 的部署与终局缺陷随重写消除）。

**规则引擎**（engine.js）

- 10×9 交叉点；棋子编码红正黑负 1-7（帅仕相傌俥炮兵 / 将士象馬車砲卒，engine.js:3-6）。
- 完整走法：马腿、象眼且不过河、仕帅限九宫、炮隔架吃、兵过河可横（pseudoMoves）；attacked 射线含"同列首子为敌将=飞将攻击"（engine.js:202 出口全集）。
- 合法着法 = 伪着法 − 送将/将帅对面（legalMoves）；**终局含将死与困毙判负**、六十回合无吃子判和、三次重复判和（ui.js:314-316）。
- 中文着法谱：红汉字文件/黑阿拉伯文件，同列同型多子用前/中/后，平/进/退与步数/目标文件规则（engine.js:196-199）。

**AI**（ai.js）

- 五档：L1 depth1+噪声60+30%随机、L2 depth2+噪声12、L3 depth3、L4 迭代加深≤4/350ms/80k 节点、L5 ≤6/900ms/160k 节点（ai.js:118-124,256-258）。
- negamax + Zobrist 双 32 位 TT（flag 精确/上下界）+ killers + 将军延伸 + 静态搜索 qsearch（被将全着延伸）；根迭代加深 + 杀棋提前 break（ai.js:126,219-246）；全档吃将预检。
- 子力 BASE + 7 张位置表（红视角、黑镜像）。

**对局与 UI**（ui.js）

- 双人/人机（index.html:26-29）、五档（30-36）、执红/执黑（37-40）；菜单与顶栏双入口随时切换（ui.js:365-367）。
- 点选/触摸落子、酸绿落点/品红吃子圈、琥珀最后落子括标、将军红脉冲、落子滑动 160ms、吃子粒子、提示脉冲双圈、键盘光标+回车（ui.js:132-211,427-460）。
- 悔棋（人机回退一对、思考中可悔，ui.js:322-344）、提示（≥L3，ui.js:346-350）、吃子 tray、着法谱滚底、战绩 {pb,pw,aw,al,ad} 写盘（ui.js:23,225-241）。
- 执黑时 AI 红自动开局；AI 420ms 延迟 + token 守卫防串局（ui.js:262-274,363）。
- 结算层 1.1s 后弹出（绝杀/困毙/限着/重复 + 手数 + 模式，ui.js:276-295）；版本面板 CHANGELOG 3 条（ui.js:5-9）。
- 棋盘 canvas 宽 = min(容器, (100dvh−300px)×0.909, 560)，高 = 宽×1.1，DPR≤2，resize 重建 sprites（ui.js:68-78）；≤999px 隐藏侧栏改底部回合 chip。
- 调试出口 `window.Xiangqi`（含 setBoard/requestAi 供测试，ui.js:499-516）。

**持久化**：`xiangqiStats`、`xiangqiSeenVersion`、`xiangqiMuted`（ui.js:4,23；sfx.js:3,45）。

### 4.9 飞机大战（plane，v1.3.0 · NEON RAID）

**文件**：index.html 350 行（内联 CSS）+ game.js 1144 行（index.html:349）。

| 项 | 规格 | 证据 |
|---|---|---|
| 难度 | 休闲/标准/噩梦：spawn/敌速/敌血/开火间隔/Boss 扇形/环弹/初始命 3/3/2、弹 3/2/1、分倍 1/1.5/2 | game.js:47-63 |
| 武器 | vulcan/spread/laser/missile 四系，火力 1–5 级（弹数/伤害/间隔公式）；同类升级、异类切换 | game.js:66-71,302-337,388-395 |
| 导弹 | 仅休闲模式掉落（Boss 额外池除外） | game.js:416,442 |
| 上限 | 命 5、弹 5；满转 500/800 分 | game.js:386-404 |
| 敌机 | small/mid/tank/boss；每 5 波 Boss；波次奖励 | game.js:220-253,202,779 |
| 计分 | ×难度倍率；最高分 `planeHigh_<diff>`（normal 回退旧 `planeHigh`） | game.js:432,73-78 |
| 结束 | 0.9s 后页内结算；retry/Enter/空格重开、可换难度 | game.js:477-495,1055-1057,1089 |

**操作**：WASD/方向 + 自动开火，B/X 炸弹、P 暂停、M 静音（game.js:1041-1058）；触屏 pointer 拖动（指尖上偏 70px，game.js:616-621,1066-1082）；屏上炸弹/暂停/静音钮（index.html:265-266,344）。
**持久化**：`planeHigh_*`、`planeMuted`、`planeDiff`、`planeSeenVersion`（game.js:73-78,103,123,170,7）。
**音效**：WebAudio 合成（game.js:101-165）。**版本面板**：CHANGELOG 4 条 1.0.0–1.3.0（game.js:8-45；index.html:325-332）。
**渲染**：canvas 420×740，DPR≤2 启动时一次；resize 仅改 CSS 尺寸（game.js:5,191,1119-1126）；P/按钮/blur/visibility 暂停（1113-1116）；单 rAF dt≤0.033（1129-1136）。
**已知限制**：C7（DPR 固定、结算前 Enter 可重开）；v1.2.0 日志"炸弹无上限/命 10"为历史条目，与现行上限 5 相悖（game.js:18-23）。无调试出口。

### 4.10 暮色飞鸟（flappy，v1.0.0）

**文件**：index.html 61 行 + style.css 235 行 + game.js 728 行（index.html:7,60）。

| 项 | 规格 | 证据 |
|---|---|---|
| 物理 | 重力 1400、拍翅 −420、坠速上限 700；柱宽 78；定步长 1/120 | game.js:4-5 |
| 难度 | 悠闲/经典/疾风：gap 215/190/168→下限 180/152/136；speed 145/165/195→上限 200/235/265；柱距 270/250/235 | game.js:7-11 |
| 渐进 | 每分 gap−1.1、speed+2.2；柱心落差限 ±180 | game.js:195-202,211 |
| 计分 | 过柱 +1；奖牌铜10/银20/金30/铂40；最高分 `flappyBest_<diff>` | game.js:335-341,274-278,79-84 |
| 视觉 | 天色 3 套随分 10/25 切换 | game.js:13-17,376 |
| 结束 | dying 坠地后结算；点按/空格需 over 后 600ms、Enter、retryBtn 重开 | game.js:348-357,685,701-704,715 |

**操作**：全屏 pointerdown 拍翅（game.js:687-690）；空格/↑/W（693）；P 暂停 M 静音（696-700）；屏上暂停/音效钮（index.html:18-19）。单键玩法无方向键。
**持久化**：`flappyBest_*`、`flappyMuted`（game.js:79-84,99,161）；难度不落盘（C8）。
**音效**：WebAudio 合成（game.js:98-154）。**版本**：仅 HTML 硬编码 v1.0.0（index.html:33），无 JS 常量/面板（C9）。
**渲染**：逻辑 480×720，CSS aspect-ratio（style.css:48）；DPR≤2 + resize + ResizeObserver 重建（game.js:86-96）；暂停停 step 仍渲染（669-676）；dt≤0.05 累加器（663-678）。无调试出口。

### 4.11 霓虹拳影 · 双人（fighter，v1.0.0 · NEON FIST）

**文件**：index.html 114 行 + style.css 287 行 + js/chars 139 / core 93 / input 272 / audio 304 / combat 1291 / render 1193 / ui 475 行（引用顺序 chars→core→input→audio→combat→render→ui，index.html:107-113）；**REQ.md 657 行为需求基线文档**（§9）。

| 项 | 规格 | 证据 |
|---|---|---|
| 键位 | P1 WASD 移动/蹲跳 + J/K 轻拳脚、U/I 重拳脚、L 翻滚、H 吹飞；P2 方向键 + 小键盘 1/2/4/5/0/3 与 `, . / ; ' [` 双套并行 | input.js:3-12 |
| 系统 | 投技 LP+LK；EX 双键 100 能；MAX 四攻击键同按（100 能/600 帧）；GC 防御硬直中吹飞/翻滚；超必 236236（100 能）、SDM 200（MAX 中 100） | input.js:191-199；combat.js:485-487,444-445,203-204 |
| 指令 | 236/623/214/蓄力 46/63214；8 帧按钮缓冲 | chars.js:53-129；input.js:146,221 |
| 角色/舞台 | 焰/雷/岩/霜 4 角色；3 舞台 | chars.js:43-133,135-139 |
| 数值 | HP1000；能量 3 格上限 300 跨回合继承；防御槽 100 破防；眩晕槽 100 气绝 | combat.js:41,601,84-89,670-681,747 |
| 回合 | 99s 帧计；超时比 HP、同 HP 平局；双 KO 平局；平局重赛本回合；BO3 先 2 胜；Perfect 满血胜 | combat.js:12,93,1288,1203-1210,1175-1176,1225-1228,1231,1185 |
| 重开 | 暂停菜单"重新开始本场"；结算 R/Enter 再战、重新选人 | ui.js:366-368,411-413,380,428 |

**输入边界**：仅键盘对战；粗指针设备显示"本作需键盘操作"（index.html:104；ui.js:445-447）；门户入口在 ≤999px 或粗指针时隐藏（门户 index.html:75-77,94）；菜单/选人/舞台可鼠标（ui.js:92,157,396-430）；Esc 暂停、M 静音（ui.js:298-311）。**无 AI/CPU**。
**持久化**：仅 `nfMuted`（audio.js:23,40,46）；REQ 要求的 nfWins/nfLastChars/nfStage 未实现（C10）。
**音效**：全合成 AudioSys；BGM setInterval 110ms 按舞台 BPM（audio.js:203-227）；静音 = master 增益 0（34-36）。
**渲染**：canvas 960×540，DPR≤2（core.js:38-44）；#stage CSS transform 整体缩放 + resize（31-46,85）；定步长 1/60、慢动作 1/3、guard 6 步（52-77）；暂停 Esc/blur/visibility（ui.js:303-311,435-440）；prefers-reduced-motion 关震屏（core.js:89-91；render.js:1138）。
**已知缺陷**：C11（BGM 暂停不停、静音解除追补过期音符）。版本仅 HTML 硬编码（index.html:18）。顶层 const G/Match/UI/AudioSys/P1/P2 控制台可访问（非 window 属性）。

### 4.12 扫雷（minesweeper，v1.0.0 · 新增·霓虹三档）

**文件**：index.html 107 行 + style.css 206 行 + js/engine.js 112 行（纯规则）+ js/sfx.js 58 行 + js/ui.js 411 行；引用顺序 engine→sfx→ui（index.html:104-106）。无旧版死文件。

| 项 | 规格 | 证据 |
|---|---|---|
| 棋盘 | 三档 DOM grid：休闲 9×9·10 雷 / 标准 16×16·40 / 大师 30×16·99；≤999px 大师自动转置 16×30（雷数不变） | engine.js:2-6,8-18；ui.js:219-226 |
| 首点保护 | 首格及八邻必无雷、首格必 0；零区 BFS 洪泛展开（返回顺序供级联动画） | engine.js:36-48,50-59,68-81 |
| 数字/chord | 数字=邻雷数；点已翻数字或 C 键 chord，需邻旗数===n，错旗 chord 触雷判负 | engine.js:31-34,90-108；ui.js:179-207 |
| 三态格 | hidden/open/flag；旗格拒翻、已翻格拒旗；终局拒一切操作 | engine.js:68-88；ui.js:62-79 |
| 通关 | opened===总格−雷数 → won + 剩余雷自动插旗 + 扫光动画 | engine.js:61-66；ui.js:148-155 |
| 触雷 | exploded 标记爆点 + 全盘揭雷级联 + 错旗 ✕；震屏/红闪/火花 | engine.js:68-81；ui.js:69-73,106-147 |
| 计时/最佳 | 首点启动计时、暂停冻结、切后台自动暂停；最佳按难度秒数越小越好 + 新纪录徽标 | ui.js:27-34,158-177,364 |

**操作**：左键/回车翻开、右键/长按 ≥380ms/旗标模式插旗、方向键/WASD 光标、F 插旗、C chord、P/Esc 暂停、R 重开、M 静音、Enter 上下文确认（ui.js:294-313,322-344）；`flagOnce` 跨事件源去重（700ms 窗口）防右键与长按双触发插旗（ui.js:315-320）；暂停遮罩 blind 隐藏棋盘防偷看（ui.js:209-217；style.css:74）。
**渲染**：盘宽 = min(容器宽, 容器高×宽高比, 640)，`--cs` 格宽随 resize 重算（ui.js:54-60）；展开级联 pop delay min(k×14,260)（ui.js:132-136）；≤999px 隐侧栏改底部余雷/用时/最佳 chip、≤400px 隐标题（style.css:195,204）。
**持久化**：`minesBest_{casual,normal,master}`、`minesMuted`、`minesSeenVersion`（ui.js:19-21,164,252；sfx.js:4,53）；新版无迁移。难度不落盘（C8）。
**音效**：纯 WebAudio 合成（open/cascade/flag/unflag/chord/boom/win/record/start/click/pause，sfx.js:12-38,39-56）；顶部单一静音键 + aria-pressed。
**版本面板**：CHANGELOG 1 条 1.0.0 + current 标记 + NEW 徽标（ui.js:3-6,251-275,371-375；index.html:96）。
**调试出口**：`window.Mine`（S/VERSION/bests/start/restart/open/flag/chord/pause/resume/openMenu/openVer/toggleMute/setDiff/setBoard/isOver/isWon/elapsed/fmt + cursor/flagMode/paused getters，ui.js:381-411）；引擎兼 module.exports 供 node 单测（engine.js:110-112）。

### 4.13 数独（sudoku，v1.0.0 · 新增·霓虹九宫）

**文件**：index.html 118 行 + style.css 189 行 + js/engine.js 152 行（纯规则+生成器）+ js/sfx.js 43 行 + js/ui.js 358 行；引用顺序 engine→sfx→ui（index.html:115-117）。无旧版死文件。

| 项 | 规格 | 证据 |
|---|---|---|
| 棋盘 | 9×9 DOM grid，3×3 宫界粗边；三档提示数 休闲 40 / 标准 32 / 大师 26 | engine.js:2-6；style.css:83-84 |
| 生成 | 回溯随机满盘 + 逐格挖洞，每挖一格 countSolutions cap2 唯一解校验 | engine.js:57-88 |
| 规则 | 行列宫 1-9 各一次；错填计错误+红标 shake；提示格拒填拒笔记 | engine.js:104-122 |
| 笔记 | 候选数位掩码翻 toggle；正确落子自动清同伴同数笔记 | engine.js:112-116,118-122 |
| 撤销 | 无限 board+notes 快照栈；错误数不回退；终局/暂停拒绝 | engine.js:124-128 |
| 提示 | 每局 3 次，优先填选中错/空格否则随机；可撤销但次数不回退 | engine.js:130-148 |
| 胜利 | board===solution → won；650ms 后页内结算（用时/错误/提示/最佳 + 新纪录徽标），overToken 防串局 | engine.js:88；ui.js:143-165 |
| 计时 | 毫秒累加折秒；暂停冻结 + blind 遮罩防偷看 + 切后台/失焦自动暂停 | ui.js:311-324,192-203,308-309；style.css:72-76 |

**操作**：点选格 / 方向键·WASD 光标、1-9 填数、0/退格/Delete 擦除、N 笔记、H 提示、Z/U 撤销、R 重开本局、P/Esc 暂停、M 静音、Enter 上下文（ui.js:252-283）；屏上 9 键数字键盘（剩余计数、0 禁用）+ 擦除/笔记/提示/撤销动作排（ui.js:284-290；index.html:35-52）；≤999px 隐侧栏改底部用时/错误/难度 chip（style.css:174-180）。
**渲染**：盘宽 = min(容器宽−4, 容器高−4, 560) 正方形，`--cs` 随 resize 重算（ui.js:38-44）；选中青环、同伴行列宫暗标、同数字青底、错值红标、笔记 3×3 迷你字、完成扫光（style.css:85-98,66-70）；移动 grid `minmax(0,1fr)` 防撑开（style.css:175）；≤400px 隐标题 + 顶栏 nowrap 紧凑（style.css:181-189）。
**持久化**：`sudokuBest_{casual,normal,master}`（秒数越小越好）、`sudokuDiff`、`sudokuMuted`、`sudokuSeenVersion`（ui.js:12-18,148,170,210；sfx.js:3,26）。
**音效**：纯 WebAudio 合成（select/place 音高随数字/erase/note/error/undo/hint/pause/start/click/win/record，sfx.js:10-38）；顶部单一静音键 + aria-pressed。
**版本面板**：CHANGELOG 1 条 1.0.0 + current 标记 + NEW 徽标（ui.js:3-6,209-236；index.html:20）。
**调试出口**：`window.Sudoku`（S/VERSION/bests/fmt/diffSel/notesMode/sel/start/restart/select/undo/hint/pause/resume/openMenu/openVer/toggleMute/toggleNotes/placeAt/erase/setDiff/setBoard/isWon/elapsed/mistakes，ui.js:339-358）；引擎兼 module.exports 供 node 单测（engine.js:150-152）。

### 4.14 华容道（huarongdao，v1.0.0 · 新增·霓虹滑块）

**文件**：index.html 117 行 + style.css 199 行 + js/engine.js 116 行（规则+BFS 求解器）+ js/sfx.js 35 行 + js/ui.js 436 行；引用顺序 engine→sfx→ui（index.html:114-116）。无旧版死文件（旧单文件原型仅存会话临时目录，未入库）。

| 项 | 规格 | 证据 |
|---|---|---|
| 棋盘 | 4×5 DOM 绝对定位十子：曹操 2×2／关羽 2×1／四将 1×2／四兵 1×1；出口居底中两格宽 | engine.js:2-5；ui.js:31-47；index.html:26 |
| 六阵 | 齐头并进 85／兵分三路 99／指挥若定 100／层层设防 101／水泄不通 114／横刀立马 116，par 升序横刀立马压轴；全阵 BFS 校验可解 | engine.js:6-14,43-69 |
| 求解器 | BFS 规范化键 cao\|guan\|sorted(verts)\|sorted(solds)，节点上限 300000；par 即最优步数（按格计，与 BFS 边同口径） | engine.js:38-69 |
| 移动 | maxSlide 碰撞夹取防穿子；move 按格推 hist 快照；曹操左上抵 13 即 won | engine.js:78-97 |
| 撤销 | 无限悔一步快照回退；终局拒绝 | engine.js:99-103；ui.js:204-209 |
| 提示 | 每局 3 次，BFS 最优路首步 {id,dx,dy,dist}；酸绿环+方向箭头 2600ms token 清除 | engine.js:105-110；ui.js:210-221 |
| 三星 | ≤par 三星／≤ceil(par×1.3) 两星／否则一星 | engine.js:70 |
| 计时 | 毫秒累加折秒 250ms tick；暂停冻结 + blind 斜纹遮罩防偷看 + 切后台/失焦自动暂停 | ui.js:387-400,280-290,384-385；style.css:88-92 |
| 胜利 | 曹操出口脱困动画（.exit 下沉淡出）+ 过关扫光 + 750ms 页内结算（步数/用时/星级/提示/最佳 + 新纪录徽标），overToken 防串局 | ui.js:71-79,222-256；style.css:74-79,126 |

**操作**：拖拽滑动（8px 轴向锁定 + maxSlide×step 夹取 + round(off/step) 提交，<8px 点按选中）／点选+方向键·WASD／屏上十字键三输入；Tab 循环换子、Z/U 悔一步、H 提示、R 重开、M 静音、P/Esc 暂停（ui.js:157-203,334-367；index.html:33-40）。
**渲染**：盘宽 = max(220, min(容器宽−4, (容器高−4)×0.8, 460))、高 = 宽×1.25，cs/step 随 resize 重算；`#board overflow:hidden` 夹掉视口切换瞬态棋子溢出（防移动布局视口 latch），出口 gate 改挂 boardWrap 按棋盘 offset 定位避免被裁（ui.js:48-60；style.css:67-68,80-87）；四色子曹操品红/关羽青/将蓝/兵灰 + 选中青环/提示酸环箭头（style.css:100-124）；≤999px 隐侧栏改底部用时/步数/阵法 chip，≤440px 隐标题+顶栏紧凑（style.css:185-199）。
**进度**：逐阵解锁 hrdUnlock（通关解锁下一阵），锁卡 bump+shake 拒选；最佳 {moves,time,stars} 步少优先同比时、星级只升不降；新纪录徽标（ui.js:222-235,108-129）。
**持久化**：`hrdBest_{0..5}` / `hrdUnlock` / `hrdLayout` / `hrdMuted` / `hrdSeenVersion`（ui.js:13-23,229-235,261,298；sfx.js:2,22）。
**音效**：纯 WebAudio 合成（select/slide/bump/undo/hint/pause/start/click/win/record/unlocked 解锁 jingle，sfx.js:10-33）；顶部单一静音键 + aria-pressed。
**版本面板**：CHANGELOG 1 条 1.0.0 + current 标记 + NEW 徽标（顶栏绝对角标防撑宽）（ui.js:3-6,297-325；style.css:60-61）。
**调试出口**：`window.Huarong`（S/VERSION/bests/fmt/starStr/unlock/layoutSel/sel/start/restart/select/undo/hint/pause/resume/openMenu/openVer/toggleMute/move/moveSel/maxSlide/setLayout/setBoard/isWon/elapsed/moves/par，ui.js:415-436）；引擎兼 module.exports 供 node 单测（engine.js:114-116）。

## 5. 万年历（calendar，v2.0.0 · 重构·真实万年历）

**文件**：index.html 125 行 + style.css 399 行 + js/core.js 349 行（数据层）+ js/app.js 342 行（视图）；引用 index.html:7,123-124。旧 script.js 已删除。

**数据能力**（core.js，取代旧版全部 D6 缺陷）

| 数据 | 实现 | 证据 |
|---|---|---|
| 农历 | 201 项压缩表 INFO + 历元 1900-01-31，含闰月 | core.js:43-65,85-128 |
| 节气 | VSOP87 截断 + 光行差 + 章动 + ΔT，北京时精确到分，按年缓存；24 节气全 | core.js:130-220 |
| 干支 | 三柱：年柱立春界、月柱随节、日柱锚 2000-01-01 戊午 | core.js:239-267 |
| 宜忌 | 建除十二神 + 固定宜忌表 12 组（随日轮转，非静态装饰） | core.js:16-30,269-275 |
| 节日 | 公历 15 + 农历 10 + 除夕 + 清明 + 母/父/感恩节规则 | core.js:34-38,278-293 |
| 其他 | 星座/ISO 周/年内天序；年范围 1900–2100 | core.js:295-311,334-335,341 |

**视图与交互**（app.js）

- 月视图 42 格 / 年视图 12 迷你月 / 黄历侧栏（移动端抽屉 + scrim）；年月跳转弹层（app.js:142-175,86-96,98-118）。
- 日期格优先级：节日 > 节气 > 农历；today/holiday/selected 高亮。
- 键盘 ←→±1 天、↑↓±7 天、PgUp/PgDn 翻月（Shift 翻年）、T/Home 今天、Y 年视图、Esc 关层（app.js:307-333）。
- 纯 DOM innerHTML 渲染；resize 仅桌面化时关抽屉（app.js:335-337）。
- 版本面板 CHANGELOG 2 条（app.js:6-23；index.html:114-121）；持久化仅 `calendarSeenVersion`（app.js:5,54,77）；无音效。
- 调试出口 `window.Cal`（core.js:349，兼 module.exports:350）/`window.CalApp`（app.js:343）。

**已知缺陷**：C5（边界月外月格可导航到 1899/2101）、C6（TODAY 启动固定跨日不刷新）。

## 6. 横切技术约定

- **技术栈**：原生 HTML/CSS/JS（ES2015+），无框架、无共享库、无构建；象棋 legacy TS 工程不参与运行。
- **视觉族**：重构系（snake/2048/minesweeper/sokoban/sudoku/huarongdao/tetris/whackmole/calendar/gomoku/xiangqi）共享霓虹深色语言——aurora 背景 + 扫描线、`--cyan/--magenta/--acid/--amber` 色板、主题滚动条、卡片侧栏、overlay 结算/菜单/版本面板；plane/flappy/fighter 为各自独立实现的深色霓虹风格。
- **渲染**：canvas（snake/tetris/gomoku/xiangqi/plane/flappy/fighter）DPR≤2 且除 plane/tetris 外响应 resize 重建；DOM（2048/minesweeper/sokoban/sudoku/huarongdao/whackmole/calendar）。
- **输入**：键盘 + 触摸/屏上按键双轨；棋类点选交叉点 + 键盘光标；扫雷点按/右键/长按/键盘光标三输入；推箱子键盘+滑动+十字键三输入；数独键盘光标+点选+屏上数字键盘三输入；华容道拖拽滑动+点选方向键+屏上十字键三输入；fighter 纯键盘例外。
- **音频**：全部 WebAudio 合成（旧 whackmole CDN mp3 已移除，旧 D8 消除）；重构系与 plane/flappy/fighter 均有顶部单一静音键且持久化；默认开启。
- **结束反馈**：重构系与 plane/flappy 为页内结算层（含统计/奖牌/再来一局）；旧 sokoban alert 随重构消除。
- **版本管理**：JS `VERSION` + CHANGELOG + verOv 面板 + NEW 徽标 + `<game>SeenVersion` 已读键（snake/2048/minesweeper/sokoban/sudoku/huarongdao/tetris/whackmole/calendar/gomoku/xiangqi/plane）；flappy/fighter 仅 HTML 硬编码（C9）。
- **持久化总表**：

| 游戏 | key |
|---|---|
| snake | snakeSeenVersion / snakeBest_{casual,normal,master} / snakeMuted |
| 2048 | 2048SeenVersion / 2048Best_{casual,normal,master} / 2048Muted |
| minesweeper | minesSeenVersion / minesBest_{casual,normal,master} / minesMuted |
| tetris | tetrisSeenVersion / tetrisDiff / tetrisBest.{casual,normal,hard} / tetrisMuted |
| whackmole | whackmoleSeenVersion / moleBest_{casual,standard,master} / moleMuted |
| calendar | calendarSeenVersion |
| gomoku | gomokuSeenVersion / gomokuStats / gomokuMuted |
| xiangqi | xiangqiSeenVersion / xiangqiStats / xiangqiMuted |
| plane | planeSeenVersion / planeHigh_{casual,normal,hard}（+旧 planeHigh 只读回退）/ planeDiff / planeMuted |
| flappy | flappyBest_{easy,classic,hard} / flappyMuted |
| fighter | nfMuted |
| whackmole 旧 / tetris 旧 | moleHigh / tetrisBest（迁移后删除） |
| sokoban | sokobanSeenVersion / sokobanBest_{0..9} / sokobanUnlock / sokobanMuted（旧 sokoban_best_{0..3} 启动删除） |
| sudoku | sudokuSeenVersion / sudokuBest_{casual,normal,master} / sudokuDiff / sudokuMuted |
| huarongdao | hrdSeenVersion / hrdBest_{0..5} / hrdUnlock / hrdLayout / hrdMuted |

- **语言**：全站中文 UI。

## 7. 已知缺陷与风险清单

### 7.1 已解决（编号 → 解决提交/方式）

| 旧编号 | 描述 | 解决方式 |
|---|---|---|
| D3 | 象棋开发入口绝对路径静态必挂 | 象棋重构 `1b4c70c`：根页面改静态模块化 |
| D4 | 打地鼠重开定时器串局 | 打地鼠重构 `857c919`：单 rAF 时钟 + 状态机 |
| D5 | 象棋终局分支不可达 | 象棋重构 `1b4c70c`：将死/困毙搜索判负 |
| D6 | 万年历节气/生肖/宜忌/农历兜底错误 | 万年历重构 `73ebf15`：压缩表 + 天文节气 + 建除宜忌 |
| D7 | 俄罗斯方块 resize/DPR 缺失 | 方块重构 `1e2340f`：resize 重算 + DPR≤2 |
| D8 | 打地鼠 CDN mp3 依赖 | 打地鼠重构 `857c919`：WebAudio 合成 |
| D10 | 五子棋 VCT 语义不符 | 五子棋重构 `77387a7`：重写决策管线 |
| D11（部分） | 象棋触摸后 click 重复选中；方块 alert 结束 | 各自重构消除；2048 alert 结束随重构消除（工作区，见 C12） |
| C12 | 2048 4096+ 无配色、alert 式结束 | 2048 重构（工作区未提交，12-17）：vsuper 炽彩 + 页内结算层 |
| C3 | 推箱子第 2/4 关箱目标失衡不可通关 | 推箱子重构（工作区未提交，12-18）：十关全经 BFS 校验可解并重新上架 |
| C4 | 推箱子固定格宽 + 无触摸移动不可玩 | 推箱子重构（工作区未提交，12-18）：响应式 DOM 棋盘 + 滑动 + 十字键三输入 |
| C13 | 推箱子屏上十字键移动端连点触发浏览器双击缩放放大页面 | 工作区修复（12-18）：全局 button touch-action:manipulation（sokoban/style.css:190） |

### 7.2 现存清单

| 编号 | 严重度 | 位置 | 描述 |
|---|---|---|---|
| C1 | 高（仓库卫生） | xiangqi/node_modules、全库 | node_modules 仍被跟踪；无 .gitignore |
| C2 | 中（仓库卫生） | snake/game.js、2048/game.js、gomoku/game.js、tetris/game.js、sokoban/game.js、xiangqi/{src,dist,legacy.html} | 死文件与 legacy 工程留存，克隆体积与认知负担 |
| C5 | 中（边界） | calendar/js/app.js:236-241,281-285 | 1900-01/2100-12 的外月格可导航到 1899/2101（显示空但不崩溃） |
| C6 | 低（数据） | calendar/js/app.js:42-43 | TODAY 启动时固定，跨日不刷新 |
| C7 | 低（健壮） | plane/game.js:5,191,1055-1057；tetris/js/game.js:80 | DPR 启动后固定；plane 结算层未显示时 Enter 即可重开 |
| C8 | 低（一致性） | flappy/game.js:34；whackmole/js/game.js:50；snake/js/ui.js:13；2048/js/ui.js:14；minesweeper/js/ui.js:13 | 难度选择不落盘，刷新回默认档 |
| C9 | 低（一致性） | flappy/index.html:33；fighter/index.html:18 | 版本仅 HTML 硬编码，无 JS 常量/版本面板 |
| C10 | 中（需求缺口） | fighter/REQ.md:551-558 | nfWins/nfLastChars/nfStage 持久化与随机舞台未实现 |
| C11 | 中（音频） | fighter/js/ui.js:175-184；audio.js:218-227 | BGM 暂停不停；静音期 tick 不推进，解除后追补过期音符 |

## 8. 版本快照（基线 482fab1 ＋ 工作区 2048 重构、minesweeper 新增、sokoban 重构、sudoku 新增与 huarongdao 新增）

| 模块 | 版本标注 | 代码规模 | 上架状态 |
|---|---|---|---|
| 门户 index.html | v1.14.0（index.html:106） | 111 行 | — |
| snake | v2.0.0（js/ui.js:3） | 108 + 161 + 73 + 54 + 363 行（+死文件 350） | 上架（重构） |
| tetris | v2.1.0（js/game.js:4） | 148 + 365 + 285 + 65 + 548 行 | 上架 |
| whackmole | v2.0.0（js/game.js:2） | 116 + 288 + 358 + 71 行 | 上架 |
| 2048 | v2.0.0（js/ui.js:3） | 117 + 203 + 110 + 61 + 316 行（+死文件 223） | 上架（重构） |
| minesweeper | v1.0.0（js/ui.js:3） | 107 + 206 + 112 + 58 + 411 行 | 上架（新增） |
| gomoku | v2.0.0（js/ui.js:3） | 140 + 221 + 191 + 62 + 388 行 | 上架（合并双人） |
| gomoku_pvp | v1.0.0（index.html:83） | 281 行 | 屏蔽·已并入 |
| calendar | v2.0.0（js/app.js:4） | 125 + 399 + 349 + 342 行 | 上架 |
| sokoban | v2.0.0（js/ui.js:3） | 102 + 189 + 162 + 55 + 325 行（+死文件 243） | 上架（重构重新上架） |
| sudoku | v1.0.0（js/ui.js:3） | 118 + 189 + 152 + 43 + 358 行 | 上架（新增） |
| huarongdao | v1.0.0（js/ui.js:3） | 117 + 199 + 116 + 35 + 436 行 | 上架（新增） |
| xiangqi | v2.0.0（js/ui.js:3） | 152 + 241 + 204 + 266 + 61 + 516 行 | 上架（合并双人/AI） |
| plane | v1.3.0（game.js:6） | 350 + 1144 行 | 上架 |
| flappy | v1.0.0（index.html:33） | 61 + 235 + 728 行 | 上架 |
| fighter | v1.0.0（index.html:18） | 114 + 287 + js 3767 行 + REQ 657 行 | 上架 |

## 9. 变更归档（b41b63e → 482fab1 ＋ 工作区 2048 重构、minesweeper 新增、sokoban 重构、sudoku 新增与 huarongdao 新增）

本节归档旧基线以来的全部调整轮次：提交映射、版本迁移与验收证据。需求侧基线文档另存 fighter/REQ.md（v1.0，2026-11-16，17 章：概述/范围/术语与输入记号/对局状态机/操作/战斗通用规则/通常技帧数据/角色/舞台/UI HUD/视觉动效/音频/技术/数值平衡/验收/里程碑/风险，REQ.md:19-633；声明不含代码）。

| 提交 | 日期 | 范围 | 版本迁移 | 要点 |
|---|---|---|---|---|
| `3b927c9` | 11-16 | flappy 初代 | — → 1.0.0 | 暮色飞鸟首版入站 |
| `6efb321` | 11-16 | plane + 门户 | — → 1.0.0 | 飞机大战入站 |
| `116fada` | 11-16 | flappy + 门户 | 1.0.0 完善 | 三档难度/奖牌/天色/结算 |
| `a15d453` | 11-16 | fighter + 门户 | — → 1.0.0 | 霓虹拳影双人：4 角色 3 舞台、指令技/EX/MAX/SDM、BO3；REQ.md 同提交入库 |
| `a783463` | 11-16 | plane + 门户 | → 1.1.0 | 版本面板/CHANGELOG 机制引入 |
| `2fd21a0` `c244c96` `c398e4d` | 11-16 | plane（+门户） | → 1.3.0 | 三档难度、四系武器五级火力、命/弹上限 5、导弹仅休闲、Boss 波次 |
| `1e2340f` | 11-16 | tetris + 门户 | 1.1.0 → 2.0.0 | 模块化重构：SRS/七袋/Hold/预览/幽灵/T-Spin/B2B/COMBO/全消、页内结算 |
| `87de9a0` | 11-19 | tetris | 2.0.0 → 2.1.0 | 掌机式十字键+SELECT/START+B/A 布局、三档难度、DAS/ARR |
| `73ebf15` | 11-19 | calendar + 门户 | 1.0.0 → 2.0.0 | 真实万年历：压缩农历表/天文节气/干支三柱/建除宜忌/月年双视图 |
| `857c919` | 11-20 | whackmole + 门户 | 无 → 2.0.0 | 霓虹重构：三档/金鼠/连击倍率/炸弹/命数/准确率结算、WebAudio |
| `77387a7` | 11-20 | gomoku + 门户 | 1.6.5 → 2.0.0 | 双人/AI 合一：五档 AI、执子选择、悔棋/提示/战绩、霓虹视觉；gomoku_pvp 屏蔽并入；门户 → 1.7.0 |
| `1b4c70c` | 11-20 | xiangqi + 门户 | 1.0.2 → 2.0.0 | 静态模块化重写：完整规则+将死困毙、五档 AI（TT+qsearch）、中文着法谱、吃子 tray、霓虹棋局；legacy 工程保留；门户 → 1.8.0 |
| `482fab1` | 12-16 | snake + 门户 | 1.1.0 → 2.0.0 | 霓虹模块化重构：engine/sfx/ui 拆分、三档难度（速度曲线+得分倍率）、最高分按难度分 key、WebAudio+静音键、暂停层/失焦自动暂停、页内结算+新纪录徽标、版本面板、键盘+滑动+屏上十字键、≤999px chip 布局；旧 game.js 留死文件；门户 → 1.9.0 |
| 未提交（工作区） | 12-17 | 2048 + 门户 | 1.1.0 → 2.0.0 | 霓虹模块化重构：engine/sfx/ui 拆分、三档难度（4 块概率/悔棋次数/得分倍率）、限次悔棋快照回退、2048 通关+继续挑战、最高分按难度分 key+新纪录徽标、页内结算取代 alert、4096+ 炽彩 vsuper、WebAudio+静音键、版本面板、键盘+滑动+屏上十字键、≤999px chip 布局；旧 game.js 留死文件；门户 → 1.10.0 |
| 未提交（工作区） | 12-18 | minesweeper 新增 + 门户 | — → 1.0.0 | 霓虹扫雷首版：engine/sfx/ui 模块化、三档（9×9·10 / 16×16·40 / 30×16·99，移动端大师转置 16×30）、首点保护+零区洪泛级联、插旗三通道（右键/长按/旗标模式）+跨事件源去重、chord 快开、键盘光标、计时+最佳按难度持久化+新纪录、暂停遮罩防偷看+切后台自动暂停、触雷爆震火花揭雷、通关自动插旗扫光、WebAudio+静音键、页内结算、版本面板+NEW、≤999px chip 布局；门户 → 1.11.0 |
| 未提交（工作区） | 12-18 | 门户 | 1.11.0 → 1.11.1 | 霓虹拳影(双人) 入口加 desktopOnly：≤999px 或粗指针隐藏（纯键盘双人不适配触摸），桌面保留；移动可见入口 11→10 |
| 未提交（工作区） | 12-18 | sokoban + 门户 | 1.0.1 → 2.0.0 | 霓虹仓库重构重新上架：engine/sfx/ui 模块化、十关渐进手工关全经 BFS 求解器校验可解（初设四张地图不可解/状态空间超 cap 重设计）、par 三星评级、最佳按关持久化+新纪录徽标、逐关解锁、无限撤销+角死锁横幅、DOM 棋盘滑动动画+归位酸绿+过关扫光、键盘+滑动+十字键三输入、WebAudio+静音键、页内结算取代 alert、版本面板+NEW、≤999px chip 布局；旧 game.js 留死文件、旧成绩键启动删除；门户解屏蔽推箱子入口 → 1.12.0 |
| 未提交（工作区） | 12-18 | sudoku 新增 + 门户 | — → 1.0.0 | 霓虹数独首版：engine/sfx/ui 模块化、三档唯一解挖洞生成（休闲 40/标准 32/大师 26 提示数）、笔记模式+落子自动清同伴笔记、错误计数+冲突红标+同行列宫/同数字高亮、3 次提示+无限撤销+擦除+重开、计时+暂停遮罩防偷看+切后台自动暂停、最佳按难度持久化+新纪录、键盘光标+点选+屏上数字键盘三输入、WebAudio+静音键、页内结算、版本面板+NEW、≤999px chip 布局；门户 → 1.13.0 |
| 未提交（工作区） | 12-18 | huarongdao 新增 + 门户 | — → 1.0.0 | 霓虹华容道首版（忽略旧单文件原型全新实现）：engine/sfx/ui 模块化、六阵渐进（齐头并进→横刀立马）全阵 BFS 校验可解且 par 为最优步数（85→116）、拖拽滑动+点选方向键+屏上十字键三输入（碰撞夹取防穿子）、步数按格计+无限悔一步+每局 3 次 BFS 最优路提示、计时+暂停遮罩防偷看+切后台自动暂停、最佳步数/用时/三星按阵持久化+逐阵解锁+新纪录徽标、曹操出口脱困动画+过关扫光+页内结算、WebAudio+静音键、版本面板+NEW、≤999px chip 布局；门户 → 1.14.0 |
| 未提交（工作区） | 12-18 | sokoban 修复 | 2.0.0 不变 | 屏上十字键移动端连点触发浏览器双击缩放放大页面（C13）：全局 button touch-action:manipulation 禁双击缩放（保留滚动与捏合），style.css 末追加一行 |

**验收证据**（会话内实测，临时脚本与截图已清理）

- 贪吃蛇：引擎 node 单测 33/33（初始/移动/吃子增长/三档倍率与速度上下限/撞墙/咬己/追尾合法/禁 180°/转向队列/填满通关/随机 1000 步自洽）；headless Chrome CDP 68/68（菜单三档/NEW 首访/键盘转向与 180° 拒绝/真实 tick 吃子/暂停恢复/撞墙与咬己结算写盘/新纪录徽标/通关结算/静音刷新保持/版本面板 seen 键/难度分 key/3 轮重开稳定/五视口 1280×800·1024×768·820×1180·390×844·360×640 零溢出+滑动与屏上十字键）；10 张截图目视无缺陷；一次通过零控制台异常。
- 2048：引擎 node 单测 30/30（合并一次规则/靠边优先/四向/不动不生成/概率随难度/通关/死局/clone 深拷贝/三档随机 600 步自洽）；headless Chrome CDP 66/66（菜单三档/NEW 首访/键盘移动+合并飘字/悔棋三次耗尽与计数递减/通关 3072+继续挑战/死局结算写盘+新纪录/大师悔棋 1/难度分 key/静音刷新保持/版本面板 seen 键/3 轮重开稳定/4096+ 炽彩/五视口 1280×800·1024×768·820×1180·390×844·360×640 零溢出+滑动与十字键）；12 张截图目视无缺陷；实测中修复悔棋次数回滚缺陷后复跑全绿，零控制台异常。
- 扫雷：引擎 node 单测 39/39（三档尺寸雷数/转置/角边心邻域/首点八邻禁雷/洪泛不翻雷/数字全盘点验/插旗拔旗拒绝域/chord 旗匹配与错旗触雷/终局拒操作/通关自动插旗/三档随机自弈不变量）；headless Chrome CDP 86/86（菜单三档+NEW/首点保护洪泛/右键与旗标模式插拔旗/键盘光标 F 旗回车翻/chord 开邻与旗数不足拒绝/触雷爆点揭雷结算/通关写盘+新纪录/慢局无徽标/暂停冻结计时/静音刷新保持/版本面板 seen 键/3 轮重开稳定/五视口 1280×800·1024×768·820×1180·390×844·360×640 零溢出+大师转置+触摸点按长按）；12 张截图目视无缺陷；实测中修复右键 contextmenu 与 pointerup 事件序竞态（suppress 残留吞点击）后复跑全绿，零控制台异常。
- 推箱子：引擎 node 单测 69/69（十关箱目标相等/BFS 可解/par≥最优/解法回放通关/撞墙与推箱拒绝/撤销全量回退与空栈/moves=快照数/死锁三态/箱后墙与箱后箱拒推/三关随机自弈不变量）；headless Chrome CDP 71/71（菜单十关九锁+NEW/键盘通关三星+纪录+解锁写盘/下一关推箱撤销重开/死局横幅+Esc 继续+撤销消横幅/锁定关拒绝/版本面板 seen 键/静音刷新保持/3 轮重开稳定/五视口 1280×800·1024×768·820×1180·390×844·360×640 零溢出+滑动与十字键）；12 张截图目视无缺陷；实测中修复移动 grid 撑开横溢（minmax(0,1fr)+touch-action:none）与 360 顶栏按钮换行后复跑全绿，零控制台异常。12-18 追加双击缩放修复回归 CDP 14/14（全按钮 touch-action 计算值 manipulation/双击三轮落两步且 visualViewport.scale 恒 1/连点六次零放大仍落子/全悔回初始/滑动回归/390 与 360 零溢出）+1 张截图目视；headless 手势缩放禁用（捏合亦不放大）无法复现放大本身，按标准 touch-action 机制断言计算值与输入回归，零控制台异常。
- 数独：引擎 node 单测 51/51（三档唯一解/提示数带/解行列宫完备/生成耗时/提示格拒填拒笔记/笔记置翻/错填计错误/撤销回退 board+notes/正确落子清同伴笔记/冲突同伴检出/提示消耗与耗尽/暂停终局拒操作/末格通关/三档随机自弈不变量）；headless Chrome CDP 75/75（菜单三档+NEW/点选与键盘填数/错填红标/笔记渲染/擦除撤销/提示计数/暂停冻结+遮罩+继续走时/末格通关结算写盘+新纪录/再来一局重置/大师档写盘/重开回初始/版本面板 seen 键/静音与难度刷新保持/3 轮稳定/五视口 1280×800·1024×768·820×1180·390×844·360×640 零溢出+点选与屏上数字键盘）；门户 6/6（13 入口/数独在列/v1.13.0/可达/无横溢）；12 张截图目视无缺陷；实测中修复计时 tick 取整恒 0 缺陷（改毫秒累加进位秒）后复跑全绿，零控制台异常。
- 华容道：引擎 node 单测 77/77（六阵空格/满盘/BFS 可解/par 带/PAR 一致/耗时、create/maxSlide 夹取/越界/撞子拒移/undo 回退/hint 计数与 dist 递减/耗尽/构造末步通关/终局与暂停拒操作/三星阈值/规范化键兵将互换同键曹关异键/三阵 300 步随机自弈不变量+全悔回初始）；headless Chrome CDP 74/74（首访菜单六卡五锁+NEW/锁阵拒选/出口居底中几何/点选+键盘+越界拒移+悔一步/拖拽夹取与到底撞子拒拖/Tab 换子+十字键/提示计数高亮方向与沿提示落子消提示/暂停遮罩冻结与继续走时/重开重置/末步通关结算+新纪录+写盘+解锁+三星+下一阵/再来重置/解锁后锁数与最佳上卡/继续本局保局/版本面板 seen 键+NEW 消除/静音与阵法刷新保持/3 轮重开稳定/五视口 1280×800·1024×768·820×1180·390×844·360×640 零溢出+触摸拖拽与十字键/门户 5 项 14 入口·华容道在列·v1.14.0·可达·无横溢）；10 张截图目视无缺陷；实测中修复移动视口瞬态溢出 latch（desktop→mobile 切换瞬间棋盘旧内联宽与 col3 棋子瞬态超宽致 Chrome 布局视口扩张锁定：#board max-width/max-height:100%+overflow:hidden 夹瞬态、出口 gate 改挂 boardWrap 防被裁）与顶栏 NEW 徽标撑宽（改绝对角标）后复跑全绿，零控制台异常。
- 象棋：引擎/AI node 单测 29/29（规则边界、五档战术、一步杀、困毙、着法文本、L5 中盘 428ms<1200ms）；headless Chrome CDP 57/57（菜单/pvp 真实点击落子吃子悔棋/将军与绝杀结算写盘/五档应答/执黑自动开局/思考中悔棋/键盘/静音持久化/版本面板/resize 保局/五视口 1280×800·1024×768·820×1180·390×844·360×640 零溢出+触控）；12 张截图目视无缺陷；实测中修复棋子 sprite 键错误导致的 draw 崩溃后复跑全绿。
- 五子棋：CDP 39/39 + 五视口零溢出 + 10 截图目视；黑子辨识度修正后复跑复拍。
- tetris/whackmole/calendar/plane/flappy/fighter：各轮交付前均经浏览器多视口实测（桌面+移动）与完整游玩循环验证后汇报。
- 门户：每轮入口与版本号同步更新并实测链接可达；12-18 拳影入口移动隐藏经 CDP 15/15（1280/1024 桌面可见 11 入口、820/390/360 移动隐藏 10 入口、粗指针分支显隐一致、无横溢+顶不裁）+ 2 张截图目视。

**归档约定**：后续迭代继续以"提交 + 本表行 + 版本快照更新"三件套归档；未跟踪的本 SPEC.md 入库后作为唯一 as-is 基线文档。