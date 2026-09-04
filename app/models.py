"""领域模型与设置校验。

纯函数、无外部依赖（不 import psutil/flask），便于单元测试与复用。
序列化约定：``Sample.to_dict()`` 统一输出，所有 float 保留 2 位小数。
"""
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional


class ValidationError(Exception):
    """设置 payload 非法时抛出；server 层捕获并转成 HTTP 400。"""


@dataclass
class Thresholds:
    """各指标告警阈值，取值范围 [1, 100]。"""

    cpu: float = 90.0
    mem: float = 85.0
    disk: float = 90.0


@dataclass
class Settings:
    """运行时设置。interval 采样周期 [0.5, 10] 秒；paused 暂停采样。"""

    interval: float = 1.5
    paused: bool = False
    thresholds: Thresholds = field(default_factory=Thresholds)


@dataclass
class DiskInfo:
    """单个逻辑盘：{mount, total_gb, used_pct}。"""

    mount: str
    total_gb: float
    used_pct: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "mount": self.mount,
            "total_gb": round(self.total_gb, 2),
            "used_pct": round(self.used_pct, 2),
        }


@dataclass
class ProcInfo:
    """单个进程：{pid, name, cpu_pct, mem_mb}。"""

    pid: int
    name: str
    cpu_pct: float
    mem_mb: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "pid": self.pid,
            "name": self.name,
            "cpu_pct": round(self.cpu_pct, 2),
            "mem_mb": round(self.mem_mb, 2),
        }


@dataclass
class Sample:
    """一次采样的完整快照（防腐层输出，仅领域类型）。"""

    ts: float
    cpu_total: float
    cpu_per_core: List[float]
    mem_used_pct: float
    mem_used_gb: float
    mem_total_gb: float
    swap_used_pct: float
    disk_read_mb_s: float
    disk_write_mb_s: float
    net_up_mb_s: float
    net_down_mb_s: float
    disks: List[DiskInfo]
    procs: List[ProcInfo]

    def to_dict(self) -> Dict[str, Any]:
        return {
            "ts": round(self.ts, 2),
            "cpu_total": round(self.cpu_total, 2),
            "cpu_per_core": [round(x, 2) for x in self.cpu_per_core],
            "mem_used_pct": round(self.mem_used_pct, 2),
            "mem_used_gb": round(self.mem_used_gb, 2),
            "mem_total_gb": round(self.mem_total_gb, 2),
            "swap_used_pct": round(self.swap_used_pct, 2),
            "disk_read_mb_s": round(self.disk_read_mb_s, 2),
            "disk_write_mb_s": round(self.disk_write_mb_s, 2),
            "net_up_mb_s": round(self.net_up_mb_s, 2),
            "net_down_mb_s": round(self.net_down_mb_s, 2),
            "disks": [d.to_dict() for d in self.disks],
            "procs": [p.to_dict() for p in self.procs],
        }


def _as_number(value: Any, name: str) -> float:
    """把 payload 里的数值字段转成 float；bool 或非数字抛 ValidationError。

    注：Python 里 bool 是 int 子类，interval/threshold 必须显式拒绝 bool。
    """
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValidationError(f"{name} must be a number, got {type(value).__name__}")
    return float(value)


def validate_settings(payload: Dict[str, Any], base: Optional[Settings] = None) -> Settings:
    """纯函数校验并合并设置。合法返回新 Settings，非法抛 ValidationError。

    ``payload`` 是 Settings 字段子集（``interval`` / ``paused`` / ``thresholds``，
    thresholds 亦可只给 cpu/mem/disk 中的部分键）；省略的字段继承自 ``base``，
    ``base`` 为 None 时继承默认 ``Settings()``。绝不修改传入的 ``base``。
    """
    if not isinstance(payload, dict):
        raise ValidationError("payload must be a dict")
    base = base if base is not None else Settings()

    interval = base.interval
    if "interval" in payload:
        interval = _as_number(payload["interval"], "interval")

    paused = base.paused
    if "paused" in payload:
        if not isinstance(payload["paused"], bool):
            raise ValidationError("paused must be a boolean")
        paused = payload["paused"]

    thresholds = Thresholds(base.thresholds.cpu, base.thresholds.mem, base.thresholds.disk)
    if "thresholds" in payload:
        raw = payload["thresholds"]
        if not isinstance(raw, dict):
            raise ValidationError("thresholds must be a dict")
        for key in ("cpu", "mem", "disk"):
            if key in raw:
                setattr(thresholds, key, _as_number(raw[key], f"thresholds.{key}"))

    if not 0.5 <= interval <= 10.0:
        raise ValidationError(f"interval must be in [0.5, 10], got {interval}")
    for key in ("cpu", "mem", "disk"):
        value = getattr(thresholds, key)
        if not 1.0 <= value <= 100.0:
            raise ValidationError(f"thresholds.{key} must be in [1, 100], got {value}")

    return Settings(interval=interval, paused=paused, thresholds=thresholds)
