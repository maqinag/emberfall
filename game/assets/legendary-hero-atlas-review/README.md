# 传奇角色图集与特效检查记录

三套传奇角色图集（vanguard ash-knight、ranger moonlit、mage frost）已接入共享角色 rig。`animation-contact-sheet.png` 和三张 `*-inspection.png` 是游戏内渲染姿态及拆件的检查材料。

同主题全身立绘位于 `game/assets/ui/splash_ash-knight.png`、`splash_moonlit.png`、`splash_frost.png`；三张均为 1024×1536 RGBA，已在棋盘底色上检查透明边缘与构图。

验收结果：

- 三张角色图集均为 1254×1254 RGBA 4×4，16 格非空，并在浏览器中解码后通过真实 rig 绘制。
- 已逐张查看三套拆件检查图与姿态总览，配件轮廓和透明裁切未见明显缺失。
- 每套包含光环 8 帧、脚底圆环 8 帧、拖尾 6 帧；共 66 张 512×512 RGBA PNG。自动检查确认尺寸、透明内容及帧图均有效；浏览器运行时逐帧验证三类特效均被绘制。
- `game/js/world/hero-skin-fx.js` 在人物脚底锚定光环和圆环，移动或闪避时绘制拖尾；特效只参与绘制，不参与碰撞或伤害判定。

九套角色素材的姿态总览为抽样检查，并非逐帧逐像素与源稿比对。若替换源美术或重跑构建脚本，需重新检查拆件边缘、关节接缝和缩放下的细节。
