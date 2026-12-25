# 追逐与银行潜入的画面

`pixel/` 里是游戏正在用的像素画，`public/assets/chase-*.webp` 是它们的无损版本。上一级的六张 PNG 是最初的大图，只作底稿，网页不再读取。

| 像素画 | 内容 | 大小 |
| --- | --- | --- |
| police.png、thief.png | 站立、四步跑、腾空、受阻、结束，共八个姿势 | 人物高 52 格 |
| props.png | 路障、出口 | 高 22 格、76 格 |
| street.png | 街道 | 420×236 格 |
| police-idle.png、thief-idle.png | 选角色时的半身像 | 22×26 格 |

- 颜色只用全站这几组：深青到浅灰、橙到金，人物另有三种肤色。每张图外圈描一格深色边。
- `public/assets/chase-sprites.json` 记着每个姿势在图里的位置。
- 画面由 `src/pixel-stage.js` 按格画好，再整数倍放大，一格在屏幕上总是整块。街道 70% 高的地方是脚踩的线。
- 换图后更新 `src/chase-assets.js` 里的版本号，免得浏览器还用旧图。
