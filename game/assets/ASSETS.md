# 烬崖 · 角色/怪物图片素材清单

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

## 第三批：主角（3 张）

主角手里的武器会随装备变化，所以**主角图不要画武器，也不要画盾**，双手空出来、做好持握姿势；武器和盾由游戏叠加，并跟着出招动作挥动。

| 文件名 | 名称 | 描述提示词 |
|---|---|---|
| `hero_vanguard.png` | 凯恩 · 先锋 | young male knight, dark steel plate armor, tattered crimson cape, short blond hair, battle-ready stance, no shield, empty hands in gripping pose |
| `hero_ranger.png` | 莉亚 · 游侠 | young female ranger, green hooded cloak, leather armor, quiver on back, agile stance, empty hands in gripping pose |
| `hero_mage.png` | 薇拉 · 法师 | young female mage, long silver-violet hair, dark purple robes with ember embroidery, empty hands in casting pose |

## 可选：多帧动作

单张图就能用，游戏会用代码做呼吸、前扑、受击、倒地。
想要更好的动作，可以给同一角色再加：`<文件名>_attack.png`（出手瞬间）、`<文件名>_hurt.png`（受击后仰）。
姿势不同，其他规格（尺寸、脚底位置、朝向）必须和主图一致。
