# 逃难者与首领对话素材

逃难者：`sprites/npc_refugee{0,1,2}.png` 为常态，`sprites/npc_refugee{0,1,2}_talk.png` 为说话姿态，均为 1024×1024；`ui/portrait_refugee{0,1,2}.png` 为 512×512 半身像。三组分别是红褐披肩女性、苔绿兜帽老人、蓝围巾赭衣青年。全身为右向侧视，人物以透明画布留白并统一脚底位置。由内置 imagegen 生成基础图，再以各基础图作为参照生成对应姿态和肖像，保留生成图 alpha 并等比缩放。

首领对话图 512×512，按游戏 boss 的 `def` 绑定裁自现有透明怪物图，未重画：

| 肖像 | 原图 | 角色 |
| --- | --- | --- |
| portrait_oath.png | monsters/scaleguard.png | 断誓者 |
| portrait_ashlord.png | monsters/ashlord.png | 灰烬领主 |
| portrait_sporemother.png | monsters/sporeling.png | 孢母 |
| portrait_lightqueen.png | monsters/swarm.png | 噬光虫后 |
| portrait_oldtree.png | monsters/treant.png | 苔甲老树精 |
| portrait_forestking.png | monsters/forestking.png | 林中古王 |

虫后原图实际为虫群，肖像沿用虫群，无法呈现独立虫后面容。图片只提供素材，加载、对话角色映射及游戏内排版由 NPC 接入任务负责。首领命名按 boss ID 推定，需与接入方的键名对齐。图像生成提示词：dark fantasy semi-realistic anime painterly sprite, warm upper-left torchlight, cool rear rim, transparent background；全身侧视朝右，后续图参照对应基础图并保持服饰和人物一致。
