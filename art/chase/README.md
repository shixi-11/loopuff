# 追逐与银行潜入的画面

`pixel/` 里是游戏正在用的像素画，`public/assets/pixel-*.webp` 是它们的无损版本。这个目录里的六张大图只作底稿，网页不再读取。

| 像素画 | 内容 | 大小 |
| --- | --- | --- |
| police.png、thief.png | 站立、四步跑、腾空、受阻、结束，共八个姿势 | 人物高 52 格 |
| props.png | 路障、出口 | 高 22 格、76 格 |
| police-idle.png、thief-idle.png | 选角色时的半身像 | 22×26 格 |

- 颜色只用全站那几组：深青到浅灰、橙到金，人物另有三种肤色。每张图外圈描一格深色边。
- `public/assets/pixel-figures.json` 记着每个姿势在图里的位置。
- 街道没有图片，由 `src/street-view.js` 按格画出；所有画面经 `src/pixel-stage.js` 整数倍放大。
- 换图后更新 `src/chase-assets.js` 里的版本号，免得浏览器还用旧图。
