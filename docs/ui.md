# Learning workbench

Reading, arcade missions, games and assessment share the approved dark navy and cold white palette. Code editors and execution scenes use inset dark surfaces; font size and browser zoom stay as the visitor set them.

`public/ui.css` is applied after the base and vault styles in the bundled stylesheet. It owns the learning-page palette and the compact illustrated arcade layout.

The level page highlights the first unfinished lesson while keeping every existing lesson available. Completed lessons retain their status. The recommendation uses the existing localized start/next labels and does not create a new completion or grading rule.

Verification covers the rendered home, levels, playground, guide, lesson brief, prediction, result and vault error/success states. The playground was checked in all 11 locales at a narrow emulated browser width, including right-to-left Arabic. These checks do not claim physical phone or software-keyboard testing. Contrast calculations cover solid reading surfaces; artwork and gradients also require visual inspection.

## Navigation

The header has three destinations: Home, Arcade and Programming guide. The Arcade lists its games by what one practises in them; the 13 lessons and their counts live on the learning route. Guide, language comparison, concept map and diagnostic pages remain related learning routes, with direct independent practice available to experienced learners. Links retain real localized destinations and ordinary clicks retain the in-page transition.

At narrow widths the navigation uses four equal columns, a minimum 44px target and localized short labels for the introduction. Verification at a 320px CSS viewport covered all eleven locales, including Arabic RTL, with no horizontal overflow or clipped navigation labels. A real first-lesson run covered pause/resume, prediction, explanation, editing, assessment and completion; the 1/4 progress persisted through an English switch and reload. This was browser emulation, not physical-phone or software-keyboard testing.

## Language picker

The language picker remains a native select with a consistent chevron, text padding and a 44px target. Arabic mirrors the chevron and spacing.

The draggable aircraft that once sat on the home page is gone; its picture is kept in `art/home/`.

## 编程入门首页(2026-12)

- 导航「编程入门」下拉只放五项:学习路线、造游戏工坊、宠物养成、TVM 怎么运行程序、Tolang 为什么适合 agent。起点、进阶、诊断、对照和擂台从首页、路线页或工坊进入,下拉高亮跟随所属分组。
- 首页顺序：标题与一段真实程序（条件示例，输出由入门解释器当场运行得出）→ 六站路线。每站写一句话，右边是站里各页的链接和进度；完整练习在路线页。站和页的归属在 `src/route-stops.js`。
- 原来的概念库已撤掉。以前在那里改过的程序列在首页最下面，点标题去同一主题的课；草稿仍在存档里，没有删。
- 像素字只用于大标题;正文用无衬线字。文案在 `learningHub`,12 种语言结构一致。
- 全站折叠内容默认展开。例外:提示、参考答案、重置确认(点开才看,避免直接看到答案或误操作),以及行动设置这类浮层菜单。
- 学习页不用英文全大写装饰标签(如 TOLANG / START),它们在各语言里都是混入的英文。

## 版式、按钮和图标(2026-12)

- 分区靠留白，不画外框。能看出边界的只有三种底色：代码框 `#071722`、可点的块 `#10242d`、选中 `#1b3a44` 加金色底线。全站直角。
- 按钮只有四种，都在 `public/controls.css`：`.btn-main` 每屏一个，`.btn-side` 次要动作，`.btn-text` 文字链接，`.btn-icon` 只有图标。二选一或多选一用 `.pick`，结果分页用 `.tab`。
- 图标全部是点阵，一格等于 2 个 CSS 像素。原图在 `src/icon-bitmaps.js`，页面用 `pixelIcon(name)`，画布用 `drawPixelIcon()`，样式表用 `--icon-*`。文字里不写箭头、勾叉或表情符号，`tests/pixel-icons.test.js` 会检查。
- 有方向的图标带 `data-directional`，在从右到左的语言里自动翻转。
- 学习页共用 `public/page.css` 里的 `.bench`（左边写，右边看结果）、`.page-section`、`.editor` 和 `.field-label`。新页面先用这些，不另写一套。关卡进度用 `.step-path`（在 `public/vault.css`）。
- 保险库（`src/vault-ui.js`）和第 4 课的贪吃蛇（`src/snake-walk.js`）都由代码按格画出；银行潜入和两款追逐共用 `src/pixel-stage.js`。追逐的街道在 `src/street-view.js`：背景只用大块深色，越远走得越慢，亮色留给人物、路障、路灯和距离。放大后每格仍是整块，不用渐变和圆角。
- 每页从上到下的次序一样：来路（`src/page-trail.js`）、大标题、一句说明、可选的关卡或模式、正文。首页、游乐街区、排行榜这类一级页面没有来路。
- 正文左边写代码，右边看画面和结果。手机上画面在前，代码在后。
- 尺寸和边线只写在 `public/layout.css`，它排在所有样式的最后：顶栏、正文和页脚对齐同一条左右边线（`--edge`，正文最宽 1160 像素），大标题 36 像素，分节标题 24 像素，正文说明 17 像素，最小的字 14 像素。别的样式表不要再写 `h1`、`h2` 的字号。
- 像素字体按 12 格画，只用 24、36、48 像素，别的尺寸笔画会歪。`tests/layout.test.js` 会检查。
- 课程执行画面在运行之前只留一个运行按钮。
