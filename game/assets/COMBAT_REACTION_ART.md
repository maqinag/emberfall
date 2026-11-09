# 战斗反馈素材

`fx/reaction_{blast,shatter,steam,arc,rot,wither}_01.png` 至 `_08.png` 分别对应爆燃、碎裂、蒸腾、过载、腐蚀、枯萎；`fx/reaction_{guard,parry,crit}_01.png` 至 `_06.png` 对应格挡、弹反和暴击。`fx/portal_charge.png` 是烬门读条环。每张为 256×256 RGBA PNG。原图由 imagegen 分别生成，序列帧由各自原图缩放、旋转和淡出合成，并非逐帧独立绘制。

`ReactionArt` 仅向本地特效队列添加显示项；原伤害计算、旧粒子效果、完美闪避素材与读条逻辑保留。一组图片全部加载才启用对应序列，缺图时继续显示原有反馈。联机使用已有 `fx` 消息转发视觉事件，接收方只绘制，不回传或结算伤害。
