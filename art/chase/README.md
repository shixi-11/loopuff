# 追逐与银行潜入的画面

| 原图 | 网页用的文件（public/assets） | 用在哪里 |
| --- | --- | --- |
| police.png、thief.png、props.png、street.png | chase-*.webp | 长街追缉、代码实验 |
| police-idle.png、thief-idle.png | chase-*-idle.webp | 选角色时的小图 |
| pixel/police.png、pixel/thief.png | pixel-*.webp，无损 | 银行潜入 |

- 警察和小偷各有八个姿势：站立、四步跑、腾空、受阻、结束。`chase-sprites.json` 和 `pixel-figures.json` 记着每个姿势在图里的位置。
- 像素人物高 52 格，颜色用全站那几组，外圈描一格深色边。画面由 `src/pixel-stage.js` 按格画好，再整数倍放大。
- 换图后更新 `src/chase-assets.js` 里的版本号，免得浏览器还用旧图。
