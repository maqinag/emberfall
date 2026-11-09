# 场景素材接入约定

导出到 `game/assets/scenes/`，每个主题使用 `<主题>_far.png`、`<主题>_mid.png`（2560×720）及 `<主题>_floor.png`、`<主题>_wall.png`（256×256，可平铺）。PNG 允许透明；远景和中景水平重复，地墙在世界坐标平铺。各文件独立回退；图片载入后当前房间自动重新烘焙。营地保留既有素材。

第一幕主题：`ruin`、`arcade`、`shrine`、`cellar`、`study`、`dungeon`、`bell`、`rampart`、`court`、`throne`。裂隙及其三个子房间使用 `dungeon`。

第二幕：`moss_root`（mouth、hall、fire、cache_w、end）、`moss_bog`（bog、nursery、rot）、`moss_hollow`（hollow、belly、oldtree、cache_s）、`moss_canopy`（canopy、wind、nest、cache_h、ante、king）；房间 ID 均带 `moss_` 前缀。

远景与中景仅通过场景背景的透明开口可见；地墙不改变碰撞几何。整合素材时须核对命名及透明区域，并在浏览器检查接缝、遮挡和加载性能。
