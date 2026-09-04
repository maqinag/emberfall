"""SystemCollector：psutil 采样 → Sample（防腐层）。

- 构造时预热 ``cpu_percent`` 与进程表（psutil 首次调用无基线，返回 0）。
- **每个指标独立 try/except**：单指标失败输出 0/空列表，绝不让整体抛异常。
- 时钟可注入（``clock``），便于测试控制 dt 以计算磁盘 I/O 与网络速率。
- 只返回 ``Sample`` 领域类型，不暴露原始 psutil 对象/dict。
"""
from __future__ import annotations

import time
from typing import Callable, List, Optional, Tuple

import psutil

from .models import DiskInfo, ProcInfo, Sample

GB = 1024 ** 3
MB = 1024 ** 2


class SystemCollector:
    def __init__(self, clock: Callable[[], float] = time.time) -> None:
        self._clock = clock
        # 速率基线：(累计字节数..., 时间戳)；None 表示尚未建立
        self._prev_disk: Optional[Tuple[float, float, float]] = None
        self._prev_net: Optional[Tuple[float, float, float]] = None
        self._prime()

    # -- 预热 --------------------------------------------------------------
    def _swallow(self, fn: Callable) -> None:
        try:
            fn()
        except Exception:
            pass

    def _prime(self) -> None:
        self._swallow(lambda: psutil.cpu_percent(None))
        self._swallow(lambda: psutil.cpu_percent(percpu=True, interval=None))
        self._swallow(self._prime_procs)

    def _prime_procs(self) -> None:
        for p in psutil.process_iter(attrs=["pid", "name"]):
            try:
                p.cpu_percent(None)
            except Exception:
                continue

    # -- 主入口 ------------------------------------------------------------
    def collect(self) -> Sample:
        ts = self._clock()
        mem_used_pct, mem_used_gb, mem_total_gb = self._memory()
        read_rate, write_rate = self._disk_io_rates(ts)
        up_rate, down_rate = self._net_rates(ts)
        return Sample(
            ts=ts,
            cpu_total=self._cpu_total(),
            cpu_per_core=self._cpu_per_core(),
            mem_used_pct=mem_used_pct,
            mem_used_gb=mem_used_gb,
            mem_total_gb=mem_total_gb,
            swap_used_pct=self._swap(),
            disk_read_mb_s=read_rate,
            disk_write_mb_s=write_rate,
            net_up_mb_s=up_rate,
            net_down_mb_s=down_rate,
            disks=self._logical_disks(),
            procs=self._top_procs(),
        )

    # -- 各指标（独立容错，失败降级）----------------------------------------
    def _cpu_total(self) -> float:
        try:
            return float(psutil.cpu_percent(None))
        except Exception:
            return 0.0

    def _cpu_per_core(self) -> List[float]:
        try:
            return [float(x) for x in psutil.cpu_percent(percpu=True, interval=None)]
        except Exception:
            return []

    def _memory(self) -> Tuple[float, float, float]:
        try:
            vm = psutil.virtual_memory()
            return float(vm.percent), float(vm.used) / GB, float(vm.total) / GB
        except Exception:
            return 0.0, 0.0, 0.0

    def _swap(self) -> float:
        try:
            return float(psutil.swap_memory().percent)
        except Exception:
            return 0.0

    def _disk_io_rates(self, ts: float) -> Tuple[float, float]:
        current = self._read_disk_counters()
        rate = self._rate(self._prev_disk, ts, current)
        if current is not None:
            self._prev_disk = (current[0], current[1], ts)
        return rate

    def _read_disk_counters(self) -> Optional[Tuple[float, float]]:
        try:
            c = psutil.disk_io_counters()
            if c is None:
                return None
            return float(c.read_bytes), float(c.write_bytes)
        except Exception:
            return None

    def _net_rates(self, ts: float) -> Tuple[float, float]:
        current = self._read_net_counters()
        rate = self._rate(self._prev_net, ts, current)
        if current is not None:
            self._prev_net = (current[0], current[1], ts)
        return rate

    def _read_net_counters(self) -> Optional[Tuple[float, float]]:
        try:
            c = psutil.net_io_counters()
            if c is None:
                return None
            return float(c.bytes_sent), float(c.bytes_recv)
        except Exception:
            return None

    def _rate(
        self,
        prev: Optional[Tuple[float, float, float]],
        ts: float,
        current: Optional[Tuple[float, float]],
    ) -> Tuple[float, float]:
        """由累计计数器差分算速率；首次 / dt≤0 / 读取失败 → (0.0, 0.0)。"""
        if current is None or prev is None:
            return 0.0, 0.0
        cur_a, cur_b = current
        prev_a, prev_b, prev_ts = prev
        dt = ts - prev_ts
        if dt <= 0:
            return 0.0, 0.0
        return (cur_a - prev_a) / dt / MB, (cur_b - prev_b) / dt / MB

    def _logical_disks(self) -> List[DiskInfo]:
        disks: List[DiskInfo] = []
        try:
            partitions = psutil.disk_partitions(all=False)
        except Exception:
            return disks
        for part in partitions:
            try:
                usage = psutil.disk_usage(part.mountpoint)
                disks.append(DiskInfo(
                    mount=part.mountpoint,
                    total_gb=float(usage.total) / GB,
                    used_pct=float(usage.percent),
                ))
            except Exception:
                continue  # 单盘失败跳过该盘
        return disks

    def _top_procs(self) -> List[ProcInfo]:
        procs: List[ProcInfo] = []
        try:
            iterator = psutil.process_iter(attrs=["pid", "name"])
            for p in iterator:
                try:
                    cpu = float(p.cpu_percent(None))
                    rss = float(p.memory_info().rss)
                    procs.append(ProcInfo(
                        pid=int(p.info["pid"]),
                        name=p.info.get("name") or "",
                        cpu_pct=cpu,
                        mem_mb=rss / MB,
                    ))
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    # 僵尸(ZombieProcess 继承 NoSuchProcess)/无权限进程静默跳过。
                    # 注：psutil 5.9.0 中 NoSuchProcess 并不继承 ProcessLookupError，
                    # 故按实际类捕获（设计文档 §7 的 ProcessLookupError 表述在此版本不成立）。
                    continue
        except Exception:
            return []
        procs.sort(key=lambda x: (x.cpu_pct, x.mem_mb), reverse=True)
        return procs[:10]
