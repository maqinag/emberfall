# 宝石素材与界面验收（2026-11-10）

状态：素材已整理并接入符文页；孔位、镶嵌和合成效果通过实际游戏页逐帧验证。

## 素材

- 六色 × 五品阶共 30 张宝石 PNG：统一 64×64 RGBA，逐张核对 alpha 轮廓；完整色阶接触表见 `output/pet-looks-art-request-3-final/gem-ui-review/gem-contact-sheet.png`。
- 4 张袋/箱图标：64×64 RGBA，由 `GemArt` 加载，供对应物品界面使用。
- 空孔、已镶嵌、悬停 3 种孔位框：各 128×128 RGBA。
- 镶嵌 6 帧、合成 8 帧：均为 128×128 RGBA，逐帧检查并由游戏界面按序绘制。

## 接入与范围

`game/js/world/gem-art.js` 负责资源映射与绘制，已注册到 `game/index.html`。符文页以六色普通宝石显示现有符文，孔框反映空/已镶嵌/悬停状态；成功镶嵌播放六帧效果，现有符文合成操作播放八帧效果。装备孔、库存、掉落和符文数据模型沿用现有系统，没有新增玩法或存档字段。袋/箱图标目前由模块预加载，当前符文页没有对应袋/箱视图。

## 验证

- `game/tests/cases-gear.js` 覆盖颜色映射、资源加载、状态绘制、成功/失败触发、特效帧序与结束，以及符文/存档数据不变。
- `game/tests/gem-art-browser.mjs` 打开实际游戏页，验证空孔/已镶嵌/悬停截图，并捕获完整的镶嵌 6 帧和合成 8 帧。
- `node game/tests/run.mjs`：1223 passed，0 failed。
- `node game/tests/gem-art-browser.mjs`：通过；`node game/tests/pet-looks-browser.mjs`：36/36 帧绘制通过。

逐帧截图与 GIF 预览位于 `output/pet-looks-art-request-3-final/gem-ui-review/`。
