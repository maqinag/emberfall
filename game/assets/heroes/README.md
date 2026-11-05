# 烬崖 · 游戏内角色美术

美术基准：用户确认的三角色正面展示图 `output/character-art/emberfall-heroes-front-v2.png`。

- `vanguard-v2.png`、`ranger-v2.png`、`mage-v2.png`：三位角色的透明 4×4 骨骼拆件图集。由内置 ImageGen 参考已确认海报生成，先锋胸甲肩窝已补上红色软甲。
- `weapons-v3.png`：独立 4×2 武器图集。长剑、熔火缺口巨剑、带战旗长枪、钩刃双匕、叶形反曲猎弓、爪冠炎杖、分叉冰晶霜枝及盾牌。
- `manifest.json`：源图格数、部件所在格和骨骼局部坐标。部件数组为 `[格号, x, y, 宽, 高, 可选源图格内裁剪区域]`，裁剪区域为比例 `[x, y, 宽, 高]`。双匕源格包含左右一对，运行时取左半格并双持绘制。
- `prompts.json`：角色源图提示词。追加武器设计提示词另见 `weapon-prompts.json`。

运行 `node game/assets/heroes/pack.mjs` 重建 `game/js/hero-art-bundle.js`。内嵌 PNG 保证双击文件及局域网页面都能使用，不依赖 CDN 或运行时网络请求。

载入器 `game/js/hero-art.js` 每个图集只解码一次，按 alpha 边界缓存部件及远侧阴影。整套部件成功后才启用；加载或裁切失败，角色回退到原 SVG 骨骼资源。旧资源保留用于回退。

动画仍由 `rig.js` 的 IK、原有招式状态和 `rig-cloth.js` 驱动。披风按布料链分段贴图，法袍按腰部与脚步形变；所有武器沿用各自挥砍、重劈、突刺、双持、拉弓与施法动作，弓弦单独绘制。角色缩放、战斗数值、碰撞和联机数据格式不变。

更新素材后同时更新 `game/index.html` 中对应脚本的缓存版本。无需修改玩家存档。
