"""告警引擎：阈值 / 连续次数 / 迟滞 / active 期不重复 / 事件日志。

纯领域逻辑（不依赖 psutil/flask）。每次 ``evaluate`` 都读取最新 ``Settings``，
因此阈值可在运行时热更新（server 层通过 ``settings`` 属性替换）。

规则（设计文档 §6）：
- cpu_high / mem_high（warning）：值 ≥ 阈值 连续 3 次触发；值 < 阈值-5 恢复。
- disk_full（critical）：任一逻辑盘 used_pct ≥ 阈值单次触发；该盘 < 阈值-5 恢复（每盘独立跟踪）。
"""
from __future__ import annotations

from collections import deque
from typing import Any, Deque, Dict, List, Set

from .models import Sample, Settings

TRIGGER_COUNT = 3      # cpu/mem 需连续超阈的采样次数
HYSTERESIS = 5.0       # 恢复阈值 = 触发阈值 - 5（迟滞，防抖）
EVENT_LOG_LIMIT = 100  # 事件日志保留最近 100 条

_LEVEL: Dict[str, str] = {
    "cpu_high": "warning",
    "mem_high": "warning",
    "disk_full": "critical",
}


class AlertEngine:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._events: Deque[Dict[str, Any]] = deque(maxlen=EVENT_LOG_LIMIT)
        # cpu/mem 规则状态：active=是否已触发，run=连续超阈计数
        self._state: Dict[str, Dict[str, Any]] = {
            "cpu_high": {"active": False, "run": 0},
            "mem_high": {"active": False, "run": 0},
        }
        # disk_full 规则状态：当前处于 active 的挂载点集合
        self._disk_active: Set[str] = set()

    @property
    def settings(self) -> Settings:
        return self._settings

    @settings.setter
    def settings(self, value: Settings) -> None:
        self._settings = value

    def evaluate(self, sample: Sample) -> List[Dict[str, Any]]:
        """评估一次采样，返回新生成的事件（可能为空），并写入事件日志。"""
        events: List[Dict[str, Any]] = []
        t = self._settings.thresholds
        ts = sample.ts
        events.extend(self._eval_pct_rule("cpu_high", sample.cpu_total, t.cpu,
                                          self._state["cpu_high"], ts))
        events.extend(self._eval_pct_rule("mem_high", sample.mem_used_pct, t.mem,
                                          self._state["mem_high"], ts))
        events.extend(self._eval_disk(sample, t.disk, ts))
        for ev in events:
            self._events.append(ev)
        return events

    def recent_events(self) -> List[Dict[str, Any]]:
        """返回最近的事件日志（旧→新，最多 100 条）。"""
        return list(self._events)

    def _eval_pct_rule(self, rule: str, value: float, threshold: float,
                       st: Dict[str, Any], ts: float) -> List[Dict[str, Any]]:
        events: List[Dict[str, Any]] = []
        if not st["active"]:
            if value >= threshold:
                st["run"] += 1
                if st["run"] >= TRIGGER_COUNT:
                    st["active"] = True
                    msg = (f"{rule} 触发：当前 {value:.2f}% ≥ 阈值 {threshold:.0f}%"
                           f"（连续 {TRIGGER_COUNT} 次）")
                    events.append(self._event(rule, ts, "triggered", msg))
            else:
                st["run"] = 0
        elif value < threshold - HYSTERESIS:
            st["active"] = False
            st["run"] = 0
            msg = f"{rule} 恢复：当前 {value:.2f}% < {threshold - HYSTERESIS:.0f}%"
            events.append(self._event(rule, ts, "recovered", msg))
        return events

    def _eval_disk(self, sample: Sample, threshold: float,
                   ts: float) -> List[Dict[str, Any]]:
        events: List[Dict[str, Any]] = []
        seen: Set[str] = set()
        for disk in sample.disks:
            seen.add(disk.mount)
            if disk.mount not in self._disk_active:
                if disk.used_pct >= threshold:
                    self._disk_active.add(disk.mount)
                    events.append(self._event("disk_full", ts, "triggered",
                                              f"磁盘 {disk.mount} 占用 {disk.used_pct:.2f}%"
                                              f" ≥ 阈值 {threshold:.0f}%"))
            elif disk.used_pct < threshold - HYSTERESIS:
                self._disk_active.discard(disk.mount)
                events.append(self._event("disk_full", ts, "recovered",
                                          f"磁盘 {disk.mount} 占用 {disk.used_pct:.2f}%"
                                          f" < {threshold - HYSTERESIS:.0f}%，恢复"))
        # 清理已不存在的挂载点，避免状态残留
        for mount in self._disk_active - seen:
            self._disk_active.discard(mount)
        return events

    def _event(self, rule: str, ts: float, kind: str, message: str) -> Dict[str, Any]:
        return {"rule": rule, "level": _LEVEL[rule], "message": message, "ts": ts, "kind": kind}
