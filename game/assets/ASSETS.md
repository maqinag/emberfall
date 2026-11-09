# 通用界面皮肤（2026-11-06）

`ui/skin_panel.png`、`skin_title.png`、`skin_divider.png`、`skin_selection.png`、`skin_button.png`、`skin_button_pressed.png`、`skin_scroll_track.png` 和 `skin_scroll_thumb.png` 使用透明 PNG。前六张为 256×128，滚动条两张为 128×256；九宫格切片均为左、上、右、下各 24 源像素，绘制边缘缩放为 12 屏幕像素。图片由 `ArtPack` 异步加载，缺图时保留原程序绘制。按钮用于天赋节点，高亮用于技能、设置、商店和委托列表，滚动条用于委托板。

# P2 界面图标与挑战插图（2026-11-06）

本批 34 张使用 PNG 透明通道，暗黑厚涂、左上暖光及右后冷色轮廓光；统一由 `ArtPack` 异步加载，缺图时保留文字或原有绘制。

- 药瓶：`ui/flask.png`（96×96），操作栏使用；原有四种药水未修改。
- 属性：`ui/stat_{crit,speed,skill,element,leech,cost,heal,souls,health,attack,stamina,posture}.png`（各 96×96），用于背包属性页。
- 余火与焚度：`ui/paragon.png`、`ui/tier_badge.png`（各 96×96）；焚度数字沿用页面文字。
- 大厅头像：`ui/avatar_{vanguard,ranger,mage}.png`（各 64×64），用于匹配和聊天，英雄外观参照原拆件图。
- 任务：`ui/quest_{kill,explore,elite,wave,coop,pet,build,lore}.png`（各 96×96），按任务事件类型映射。
- 挑战：`ui/challenge_{corridor1,corridor2,arena,deep,rush,rift,ng,duel}.png`（各 128×96），按挑战 ID 显示。

# 烬崖 · 角色/怪物图片素材清单

## 当前怪物美术（2026-11-05）

五个主题的20种普通怪和5位首领现已使用厚涂透明素材，位于 `game/assets/monsters/`，每种包含主图和 `_attack.png` 攻击关键帧。
`game/js/monster-art-bundle.js` 内嵌同一批PNG，支持双击本地游戏；`monster-art.js` 复用已有蓄力、攻击、受击、死亡时间轴，并绘制敌方弹道与预警。
素材缺失时回退旧分层美术；`assets/sprites/` 下的用户自定义图片仍可覆盖主图。
重新打包：`node game/assets/build-monster-art.mjs --pack-only`。有完整原始图集时可不带参数重新提取；原始图集、概念图和生成提示词保存在本地 `output/monster-art/`。
本次没有新增关卡、AI或技能判定；配置中尚未启用的怪物已接入素材入口，保持既有出怪规则。

以下为自定义图片替换规范。

生成好的图片放进 `game/assets/sprites/`，文件名用下表的 `文件名`。
游戏会优先用图片；缺哪张，那个角色就继续用原来的代码画法，所以可以分批放。

## 统一规格（每张都必须满足）

| 项 | 要求 |
|---|---|
| 格式 | PNG，**透明背景**（不要地面、不要阴影、不要场景） |
| 视角 | 纯侧视（2D 横版游戏角度），**全身完整入画**，不裁脚、不裁翅膀/尾巴 |
| 朝向 | **一律面朝画面右侧** |
| 尺寸 | 画布 1024×1024，角色脚底贴近画布底边、水平居中，四周留约 5% 空白 |
| 光照 | 统一左上方暖色火光 + 右后方冷色轮廓光，和地牢场景一致 |
| 一致性 | 同一种风格提示词、同一个生图工具/模型，别混用 |

没有透明背景选项时，生成纯色（纯绿 #00FF00）背景也行，告诉我，我来抠。

## 通用风格提示词（每条后面都加上）

```
dark fantasy game character sprite, semi-realistic anime painterly style,
full body, strict side view facing right, isolated on transparent background,
no ground, no shadow, no text, warm torchlight from upper left,
cool rim light from behind, highly detailed, consistent art style
```

## 第一批：普通怪物（20 张，优先）

| 文件名 | 名称 | 描述提示词 |
|---|---|---|
| `slime.png` | 灰烬黏兽 | ash-grey translucent slime creature, smoldering orange embers glowing inside its body, soot flakes on the surface |
| `rat.png` | 荒原骨鼠 | large feral wasteland rat, mangy brown fur, exposed rib bones, long scaly tail, glowing amber eyes |
| `wolf.png` | 灰鬃狼 | lean grey dire wolf, thick silver-grey mane, snarling fangs, glowing cyan eyes, crouched to pounce |
| `spider.png` | 幽林毒蛛 | giant dark purple forest spider, hairy jointed legs, glowing toxic green markings on abdomen, green eyes |
| `treant.png` | 苔甲树精 | hulking walking tree golem, mossy bark armor, root legs, glowing pale green eyes in a knotted face |
| `swarm.png` | 噬光虫群 | dense swarm of golden glowing beetles and moths forming a hovering cloud |
| `imp.png` | 熔窟小鬼 | small red fire imp, bat wings, horns, wicked grin, holding a fireball in one hand |
| `golem.png` | 熔岩巨像 | massive rock golem, dark basalt plates, molten orange lava flowing through cracks, glowing eyes |
| `salamander.png` | 焰脊火蜥 | low long fire salamander lizard, orange scales, flaming spine ridge, glowing yellow eyes |
| `wraith.png` | 霜语幽魂 | hooded spectral ice wraith, tattered translucent blue robes, faceless hood with two white eyes, ice staff |
| `yeti.png` | 霜脊雪怪 | hulking frost yeti, blue-grey shaggy fur, ice crystals growing on shoulders, bones tied into its fur |
| `frostspider.png` | 冰晶蛛 | giant ice spider, blue chitin with sharp ice crystal spikes, frosty legs, pale glowing eyes |
| `dragonspawn.png` | 龙裔卫士 | crimson draconic humanoid warrior, scaled skin, horned reptile head, tail, holding a spear |
| `whelp.png` | 幼龙 | young red dragon whelp, small leathery wings spread, ember glow in its throat, standing on four legs |
| `priest.png` | 龙骨祭司 | gaunt robed priest wearing a dragon skull mask, green ragged robes, bone staff with pale green glow |
| `cinderhound.png` | 烬猎犬 | charred black hellhound, burnt fur with glowing orange embers underneath, smoking breath |
| `sporeling.png` | 孢囊妖 | bulbous green fungal creature, glowing spore sacs on its head, releasing drifting spores |
| `lavahound.png` | 熔纹猎犬 | muscular hound with dark red skin, glowing molten lava veins, fiery paws |
| `frostwisp.png` | 霜灯 | small floating ghostly lantern spirit, pale icy blue glow, wisps of frost trailing below |
| `scaleguard.png` | 裂鳞卫 | heavily armored draconic knight, cracked crimson scale armor, tower shield and axe, tail |

## 第二批：首领（5 张）

画布可以用 1536×1536，体型要显得比普通怪大得多。

| 文件名 | 名称 | 描述提示词 |
|---|---|---|
| `ashlord.png` | 灰烬领主 | colossal ash and obsidian golem king, crown of burning spikes, molten core visible in chest |
| `forestking.png` | 林中古王 | ancient colossal treant king, crown of antlers and branches, roots dragging on the ground, glowing green heart |
| `magma.png` | 熔心巨兽 | enormous quadruped magma behemoth, spiked back of volcanic rock, lava dripping from jaws |
| `frostqueen.png` | 霜冠女王 | towering spectral ice queen, crown of ice shards, flowing frozen gown, crystal scepter |
| `abyssdragon.png` | 深渊龙王 | huge crimson abyss dragon, massive wings half-spread, glowing chest scales, horned head |

## 主角：不走图片素材

主角已改成骨骼动画（`js/rig.js`），身体按关节拆成部件，由 `assets/art/gen_heroes.py` 生成。
单张主角 PNG 不会生效；要换主角造型，改这个脚本里的部件后重新运行。

## 可选：多帧动作

单张图就能用，游戏会用代码做呼吸、前扑、受击、倒地。
想要更好的动作，可以给同一角色再加：`<文件名>_attack.png`（出手瞬间）、`<文件名>_hurt.png`（受击后仰）。
姿势不同，其他规格（尺寸、脚底位置、朝向）必须和主图一致。

## NPC 和对话肖像（2026-11-06）

`sprites/npc_atai.png`、`npc_wenqiu.png`、`npc_peddler.png` 为 1024×1024 透明全身图，`_talk.png` 为说话姿态；`ui/portrait_atai.png`、`portrait_wenqiu.png`、`portrait_peddler.png` 和 `portrait_vanguard.png`、`portrait_ranger.png`、`portrait_mage.png` 为 512×512 透明肖像。运行时异步读取本地 PNG；说话图缺失时使用常态图，常态图缺失时继续原程序绘制，肖像缺失时保留原对话排版。

难民预留 `sprites/npc_refugee0.png`、`npc_refugee1.png`、`npc_refugee2.png` 及各自 `_talk.png`，肖像预留 `ui/portrait_refugee0.png`、`portrait_refugee1.png`、`portrait_refugee2.png`；这些文件尚未提供，缺失时同样回退。

## 剧情与标题界面（2026-11-06）

`ui/dialog.png` 为 880×150，九宫格切片依次为左 36、上 24、右 36、下 24 像素；`nameplate.png` 为 500×100，`logo.png` 为 600×200 的无字底牌，标题文字由程序绘制，`select_card.png` 为 320×430。`bar_boss.png` 为 1024×64，`bar_poise.png` 为 1024×48，均为透明边框。`title_bg.png`、`dead_bg.png`、`ending_bg.png` 为 1280×720 背景。素材缺失时保留程序界面。
