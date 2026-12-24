# Learning workbench

The home remains an illustrated flight scene. Reading, arcade missions, games and assessment share the approved dark navy and cold white palette. Code editors and execution scenes use inset dark surfaces; this work does not change the approved aircraft, artwork, global font size or browser zoom.

`public/ui.css` is applied after the base and vault styles in the bundled stylesheet. It owns the learning-page palette and the compact illustrated arcade layout. `src/arcade-art.js` contains the original decorative SVG signs; the real games retain their existing execution rules.

The level page highlights the first unfinished lesson while keeping every existing lesson available. Completed lessons retain their status. The recommendation uses the existing localized start/next labels and does not create a new completion or grading rule.

Verification covers the rendered home, levels, playground, guide, lesson brief, prediction, result and vault error/success states. The playground was checked in all 11 locales at a narrow emulated browser width, including right-to-left Arabic. These checks do not claim physical phone or software-keyboard testing. Contrast calculations cover solid reading surfaces; artwork and gradients also require visual inspection.


## Navigation

The header has three destinations: Home, Arcade and Programming guide. The 13 lesson missions and their completion counts live inside the Arcade. Guide, language comparison, concept map and diagnostic pages remain related learning routes, with direct independent practice available to experienced learners. Links retain real localized destinations and ordinary clicks retain the in-page transition.

At narrow widths the navigation uses four equal columns, a minimum 44px target and localized short labels for the introduction. Verification at a 320px CSS viewport covered all eleven locales, including Arabic RTL, with no horizontal overflow or clipped navigation labels. A real first-lesson run covered pause/resume, prediction, explanation, editing, assessment and completion; the 1/4 progress persisted through an English switch and reload. This was browser emulation, not physical-phone or software-keyboard testing.

## Home aircraft and language picker

The home aircraft has a reserved space beside the first instruction, wrapping below it on narrow screens. The hero and footer follow document flow so longer translations do not collide with the aircraft. The original world image, centered headline and accent are retained.

The transparent aircraft control supports pointer capture, touch dragging and arrow-key movement. Home or Enter restores the default position; a double click does the same. Release clamps the full footprint to the scene and finds the nearest clear position away from reading and navigation. Its position is transient and does not modify learning progress. The typing-game aircraft retains its existing behavior.

The language picker remains a native select with a consistent chevron, text padding and a 44px target. Arabic mirrors the chevron and spacing. The narrow typing header uses an icon-only pause control with its full accessible name.

The home and typing-game aircraft now render the user's approved transparent PNG, `public/assets/aircraft-2d.png`, rather than the simplified canvas paths. The source is copied byte for byte (SHA-256 `4387e91ea4a75568716daaedf05dcf891435e4c95913551c4ad27b4e7e9901e4`), preserving its eyes, colors and alpha. Hovering and dragging do not draw an enclosing circle. Keyboard focus uses a small underline; pointer capture, movement and reset behavior are retained.

Validation: 28 automated checks, real desktop mouse drag/drop over controls, keyboard movement/reset, all eleven locales at 320 CSS pixels, and a narrow typing-page header check. Browser emulation does not substitute for a physical touch-device test.

## 编程入门首页(2026-12)

- 导航「编程入门」下拉只放三项:学习路线、造游戏工坊、宠物养成。起点、进阶、诊断、对照和擂台从首页、路线页或工坊进入,下拉高亮跟随所属分组。
- 首页顺序:标题与一段真实程序(条件示例,输出由入门解释器当场运行得出)→ 两种起点并排(竖线分隔,各写三条学完能做到)→ 五站路线(每站写「学完能做到」,完整节点在路线页)→ 按概念查阅和实验。
- 能展开的内容默认展开:概念库是常开的小节,不再折叠;示例解读、预测、输出来源和背景知识默认打开。
- 像素字只用于大标题;正文用无衬线字。文案在 `learningHub`,12 种语言结构一致。
- 全站折叠内容默认展开。例外:提示、参考答案、重置确认(点开才看,避免直接看到答案或误操作),以及行动设置这类浮层菜单。
- 学习页不用英文全大写装饰标签(如 TOLANG / START),它们在各语言里都是混入的英文。

## 版式、按钮和图标(2026-12)

- 分区靠留白，不画外框。能看出边界的只有三种底色：代码框 `#071722`、可点的块 `#10242d`、选中 `#1b3a44` 加金色底线。全站直角。
- 按钮只有四种，都在 `public/controls.css`：`.btn-main` 每屏一个，`.btn-side` 次要动作，`.btn-text` 文字链接，`.btn-icon` 只有图标。二选一或多选一用 `.pick`，结果分页用 `.tab`。
- 图标全部是点阵，一格等于 2 个 CSS 像素。原图在 `src/icon-bitmaps.js`，页面用 `pixelIcon(name)`，画布用 `drawPixelIcon()`，样式表用 `--icon-*`。文字里不写箭头、勾叉或表情符号，`tests/pixel-icons.test.js` 会检查。
- 有方向的图标带 `data-directional`，在从右到左的语言里自动翻转。
- 学习页共用 `public/page.css` 里的 `.bench`（左边写，右边看结果）、`.page-section`、`.editor` 和 `.field-label`。新页面先用这些，不另写一套。
- 每页一个大标题，下面最多一句话。课程执行画面在运行之前只留一个运行按钮。
