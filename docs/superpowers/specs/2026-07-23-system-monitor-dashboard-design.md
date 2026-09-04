# 实时系统监控大屏 — 设计文档

- 日期：2026-07-23
- 状态：已获用户批准（方案 A）
- 运行环境：Windows 11 / Git Bash / Python 3.9.13

## 1. 目标

一条命令（`python main.py`）启动本地实时监控大屏：深色科技风仪表盘，
通过 SSE 每 1.5s 推送一次 CPU/内存/磁盘/网络/进程指标，前端 ECharts 实时渲染，
支持告警阈值引擎、采样率调节、暂停/恢复。

**非目标（YAGNI）**：多用户/鉴权、生产级 WSGI、移动端适配、数据持久化（刷新即空历史，
由服务端环形缓冲补首屏）、CPU 温度（Windows 通常无）。

## 2. 技术选型（已决策）

| 项 | 选择 | 理由 |
|---|---|---|
| 后端 | Flask（dev server, threaded=True） | Py3.9/Windows 稳定，本地演示足够 |
| 指标采集 | psutil | 跨平台、覆盖全部所需指标 |
| 实时通道 | SSE（`text/event-stream`） | 监控为单向服务端→客户端，SSE 原生重连，无额外依赖 |
| 前端 | 单页 HTML/CSS/JS，零构建 | 展示简单直接 |
| 图表 | ECharts（本地 vendor `static/vendor/echarts.min.js`） | 效果最强；本地化避免运行期 CDN 依赖 |
| 测试 | pytest + mock psutil | 覆盖缓冲/告警/采集/API |
| Lint | ruff | 单工具覆盖 lint |

新增依赖（用户已在方案中确认）：`flask`、`psutil`、`pytest`、`ruff`。

## 3. 文件结构

```
main.py               # 入口：初始化、启动采样线程、Flask 服务、自动开浏览器
requirements.txt
pyproject.toml        # [tool.ruff] + [tool.pytest.ini_options]
app/
  __init__.py         # 重导出公共 API
  models.py           # dataclass 领域模型 + 设置校验（纯函数，无外部依赖）
  buffer.py           # RingBuffer：容量固定的历史缓冲
  alerts.py           # AlertEngine：阈值/连续次数/迟滞/冷却/事件日志
  collector.py        # SystemCollector：psutil 采样 → Snapshot（防腐层）
  server.py           # Flask 应用工厂 + 路由 + SSE 订阅广播
static/
  index.html
  css/dashboard.css
  js/dashboard.js
  vendor/echarts.min.js
tests/
  test_models.py
  test_buffer.py
  test_alerts.py
  test_collector.py
  test_api.py
```

依赖方向：`server → collector → psutil`；`server → alerts, buffer, models`；
`collector` 不感知 alerts/buffer。前端不感知后端内部结构，只消费 §5 的 JSON 契约。

## 4. 数据模型（`app/models.py`）

```python
@dataclass
class Sample:
    ts: float                 # epoch 秒
    cpu_total: float          # 0-100
    cpu_per_core: List[float] # 每核 0-100，长度 = 逻辑核数
    mem_used_pct: float
    mem_used_gb: float
    mem_total_gb: float
    swap_used_pct: float
    disk_read_mb_s: float     # 由累计计数器差分算出；首个样本为 0.0
    disk_write_mb_s: float
    net_up_mb_s: float
    net_down_mb_s: float
    disks: List[DiskInfo]     # {mount, total_gb, used_pct}，仅逻辑盘
    procs: List[ProcInfo]     # {pid, name, cpu_pct, mem_mb}，Top10
```

- 序列化：`Sample.to_dict()` 统一输出（所有 float 保留 2 位小数）。
- 设置模型 `Settings`：`interval: float ∈ [0.5, 10]`（默认 1.5）、`paused: bool`、
  `thresholds: {cpu: 90, mem: 85, disk: 90}`（各 ∈ [1, 100]）。
  `validate_settings(payload)` 为纯函数：合法返回新 Settings，非法抛 `ValidationError`
  （server 层转 400）。

## 5. API 契约

- `GET /` → `static/index.html`
- `GET /api/snapshot` →
  ```json
  {
    "system": {"hostname","os","platform","python","cpu_count","boot_time"},
    "settings": {...},
    "events": [最近 100 条告警事件],
    "history": [Sample...最多 200 条],
    "current": Sample | null
  }
  ```
- `GET /api/stream` → SSE，每个采样周期一条 `data: {Sample JSON}\n\n`；
  每 15s 一条 `: ping` 注释帧保活；客户端 `EventSource` 原生断线重连，
  重连成功后前端重新 `GET /api/snapshot` 全量补数据。
- `POST /api/settings` → body 为 Settings 字段子集；合法 200 返回完整新 Settings，
  非法 400 返回 `{"error": "..."}`。

**采样与广播机制**：`main.py` 启动独立采样线程：按 `interval` 调
`collector.collect()` → 写入 buffer → `alerts.evaluate(sample)` → 向所有
SSE 订阅队列 broadcast（线程安全 queue）。`paused=True` 时线程休眠不发帧。

## 6. 告警引擎（`app/alerts.py`）

规则（连续次数 = 3，迟滞 = 触发值 - 5）：

| 规则 | 级别 | 触发 | 恢复 |
|---|---|---|---|
| cpu_high | warning | `cpu_total ≥ T_cpu` 连续 3 次 | `< T_cpu - 5` |
| mem_high | warning | `mem_used_pct ≥ T_mem` 连续 3 次 | `< T_mem - 5` |
| disk_full | critical | 任一逻辑盘 `used_pct ≥ T_disk` 单次即触发 | 该盘 `< T_disk - 5` |

- 同一规则触发后保持 active，期间不重复发 triggered 事件（冷却 = active 期间）；
  恢复时发 recovered 事件并计数。
- 事件 `{rule, level, message, ts, kind: triggered|recovered}`，日志保留最近 100 条。
- 阈值来自 `Settings`，可在运行时经 API 修改，引擎每次 evaluate 读取最新值。

## 7. 采集器（`app/collector.py`）

- 构造时 prime `psutil.cpu_percent` 与进程表（`process_iter` 首次 cpu_percent 为 0）。
- `collect() -> Sample`：
  - CPU 总量/每核：非阻塞 `cpu_percent(None)`
  - 内存/交换：`virtual_memory()` / `swap_memory()`
  - 磁盘 I/O、网络吞吐：`disk_io_counters()` / `net_io_counters()` 累计值差分 ÷ dt；
    首次或 dt ≤ 0 时输出 0.0
  - 逻辑盘：`disk_partitions(all=False)` 逐个 `disk_usage`（单盘失败跳过该盘）
  - 进程：`process_iter(attrs)`，按 cpu_pct 降序取 Top10（并列比内存）；
    僵尸/无权限进程计入 `ProcessLookupError` 静默跳过
  - **每个指标独立 try/except**：单指标失败输出 0/空列表，绝不让整体抛异常
- 不返回原始 psutil 对象/dict，只返回 `Sample` 领域类型（防腐层）。

## 8. 前端（`static/`）

布局（≥1280px 网格，<1280px 单列堆叠）：

```
┌ 顶栏: ◉ 连接状态 | 系统监控大屏 | 运行时长时钟 | 采样率滑块 | ⏸ 暂停 ┐
│ KPI 卡 ×4: CPU | 内存 | 磁盘(最大占用盘) | 网络(↓/↑ 合计)            │ 大数字+迷你趋势
│ [CPU 多核曲线 + 总量]        [内存面积图 + 交换]                      │
│ [磁盘 I/O + 网络吞吐 双轴]    [进程 Top10 表: 名/PID/CPU条/内存条]     │
│ [告警事件日志(分级着色, 倒序)] [系统信息面板]                          │
└─────────────────────────────────────────────────────────────────────┘
```

- 主题：底 `#0a0e1a`，面板 `rgba(255,255,255,0.04)` + 1px `rgba(0,229,255,0.15)` 边框，
  发光色：青 `#00e5ff`（CPU）、紫 `#a78bfa`（内存）、绿 `#00ffa3`（磁盘/正常）、
  品红 `#ff2d95`（网络/警告）、红 `#ff4d4f`（critical）。
- 每图客户端保留最近 200 点（x 轴 HH:MM:SS），`setOption` 增量更新。
- KPI 卡：值 ≥ 阈值时卡片描边变色 + 数字变红；每核格子阵用纯 div 色块（按值渐变）。
- 告警事件：新事件 toast（5s 自动消失）+ 日志面板 prepend。
- 暂停/采样率：调 `POST /api/settings`（滑块拖动 debounce 500ms）；暂停时顶栏按钮变"继续"。
- 连接状态：EventSource `open` 绿 / `error` 红，error 后依赖原生重连 + snapshot 补数据。

## 9. 测试策略（pytest，mock psutil）

| 文件 | 用例（快乐路径 + 边界） |
|---|---|
| test_models | validate_settings 合法 payload 返回新 Settings；非法（interval=0.1、interval=99、阈值=0、阈值=101、非数字）抛 ValidationError |
| test_buffer | 顺序出；容量溢出淘汰最旧；空 buffer；容量 1 |
| test_alerts | 连续 3 次触发；2 次不触发；低于阈值不触发；迟滞恢复；active 期不重复触发；disk 单次触发；事件上限 100 |
| test_collector | 返回 Sample 类型合法；I/O 速率差分正确；首次速率 0.0；Top10 截断；单指标抛异常时降级不传播 |
| test_api | snapshot 200 + 结构键齐全；stream 帧可解析为合法 Sample；非法设置（interval=0.1、阈值=0）400；合法设置 200 生效 |

## 10. 验证命令（每次改动后运行）

```bash
python -m pytest -q        # 测试
python -m ruff check .     # lint
python main.py             # 冒烟：浏览器打开 + curl /api/snapshot + curl -N /api/stream | head
```

## 11. 风险与回滚

| 风险 | 缓解/回滚 |
|---|---|
| ECharts 下载失败（网络） | 降级 CDN `<script src>`；仍失败则手写轻量 SVG 折线（实现时现场决策） |
| Py3.9 兼容 | 禁用 `X | Y`、match 等新语法；ruff `target-version = "py39"` |
| Flask dev server 并发 | 本地单用户场景可接受；threaded=True + 每客户端独立 queue |
| 步骤回滚 | 已 `git init`，每实现批次一次 commit，`git reset --hard` 可回退 |
