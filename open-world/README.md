# 烬崖 · 灰港

原创第三人称 3D 城镇原型。灯市、船坞和信标岗从开局即可抵达。三项街区任务可任意排序，完成后会开市、开通运输线或解锁海边栈桥。任务进度保存在当前浏览器。

在项目根目录运行 `python -m http.server 8000 --directory open-world`，然后打开 `http://localhost:8000/`。游戏需要支持 WebGL 的浏览器。

- WASD 移动，Shift 疾跑，拖动画面或按 Q/X 转视角。
- E 交互，F 上下车，M 打开街区地图。点任务名可在地图上标出目标。

城市与角色网格为本项目原创。角色骨骼和基础动作来自 Kay Lousberg 的 CC0 KayKit，渲染依赖本地 Three.js 与 OpenGame 动作组件。
