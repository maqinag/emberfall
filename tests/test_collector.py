"""Tests for app.collector.SystemCollector（mock psutil，时钟可注入）。"""
from unittest import mock

import psutil as real_psutil

from app.collector import GB, MB, SystemCollector
from app.models import Sample


class FakeClock:
    def __init__(self, t: float = 1000.0) -> None:
        self.t = t

    def __call__(self) -> float:
        return self.t

    def advance(self, dt: float) -> None:
        self.t += dt


def _proc(pid: int, name: str, cpu: float, rss_mb: float) -> mock.Mock:
    p = mock.Mock()
    p.info = {"pid": pid, "name": name}
    p.cpu_percent.return_value = cpu
    p.memory_info.return_value = mock.Mock(rss=rss_mb * MB)
    return p


def make_mock_psutil() -> mock.MagicMock:
    m = mock.MagicMock()
    # 异常类必须是真实类，否则 except (cls,) 会 TypeError
    m.ProcessLookupError = real_psutil.ProcessLookupError
    m.AccessDenied = real_psutil.AccessDenied
    m.NoSuchProcess = real_psutil.NoSuchProcess
    m.ZombieProcess = real_psutil.ZombieProcess
    m.cpu_percent.side_effect = (
        lambda interval=None, percpu=False: [10.0, 20.0] if percpu else 45.0
    )
    m.virtual_memory.return_value = mock.Mock(percent=55.0, used=8 * GB, total=16 * GB)
    m.swap_memory.return_value = mock.Mock(percent=5.0)
    m.disk_io_counters.return_value = mock.Mock(read_bytes=0, write_bytes=0)
    m.net_io_counters.return_value = mock.Mock(bytes_sent=0, bytes_recv=0)
    m.disk_partitions.return_value = []
    m.process_iter.return_value = []
    return m


def test_collect_returns_valid_sample():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        part = mock.Mock(mountpoint="C:", device="C:\\")
        m.disk_partitions.return_value = [part]
        m.disk_usage.return_value = mock.Mock(total=100 * GB, percent=55.0)
        m.process_iter.return_value = [_proc(1, "python.exe", cpu=12.5, rss_mb=200.0)]
        c = SystemCollector(clock=FakeClock())
        s = c.collect()
    assert isinstance(s, Sample)
    assert s.cpu_total == 45.0
    assert s.cpu_per_core == [10.0, 20.0]
    assert s.mem_used_pct == 55.0
    assert s.mem_used_gb == 8.0
    assert s.mem_total_gb == 16.0
    assert s.swap_used_pct == 5.0
    assert s.disks[0].mount == "C:"
    assert s.disks[0].total_gb == 100.0
    assert s.disks[0].used_pct == 55.0
    assert s.procs[0].pid == 1
    assert s.procs[0].name == "python.exe"
    assert s.procs[0].cpu_pct == 12.5
    assert s.procs[0].mem_mb == 200.0


def test_first_sample_rates_are_zero():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        c = SystemCollector(clock=FakeClock())
        s = c.collect()
    assert s.disk_read_mb_s == 0.0
    assert s.disk_write_mb_s == 0.0
    assert s.net_up_mb_s == 0.0
    assert s.net_down_mb_s == 0.0


def test_disk_io_rate_diff_correct():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        clock = FakeClock()
        c = SystemCollector(clock=clock)
        c.collect()  # 首个样本，建立基线
        clock.advance(10.0)
        m.disk_io_counters.return_value = mock.Mock(read_bytes=10 * MB, write_bytes=20 * MB)
        s = c.collect()
    assert s.disk_read_mb_s == 1.0  # 10MB / 10s
    assert s.disk_write_mb_s == 2.0  # 20MB / 10s


def test_net_rate_diff_correct():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        clock = FakeClock()
        c = SystemCollector(clock=clock)
        c.collect()
        clock.advance(5.0)
        m.net_io_counters.return_value = mock.Mock(bytes_sent=5 * MB, bytes_recv=10 * MB)
        s = c.collect()
    assert s.net_up_mb_s == 1.0
    assert s.net_down_mb_s == 2.0


def test_non_positive_dt_rate_zero():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        clock = FakeClock()
        c = SystemCollector(clock=clock)
        c.collect()
        # 时钟回退 → dt < 0
        clock.advance(-1.0)
        m.disk_io_counters.return_value = mock.Mock(read_bytes=100 * MB, write_bytes=0)
        s = c.collect()
    assert s.disk_read_mb_s == 0.0


def test_top10_truncation_and_sort_by_cpu():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        m.process_iter.return_value = [
            _proc(i, f"p{i}", cpu=float(i), rss_mb=1.0) for i in range(15)
        ]
        c = SystemCollector(clock=FakeClock())
        s = c.collect()
    assert len(s.procs) == 10
    assert s.procs[0].pid == 14  # 最高 cpu
    assert s.procs[0].cpu_pct == 14.0


def test_top_procs_tie_break_by_memory():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        a = _proc(1, "a", cpu=50.0, rss_mb=100.0)
        b = _proc(2, "b", cpu=50.0, rss_mb=200.0)
        m.process_iter.return_value = [a, b]
        c = SystemCollector(clock=FakeClock())
        s = c.collect()
    assert [p.pid for p in s.procs] == [2, 1]  # cpu 相同，内存大者在前


def test_process_lookup_error_skipped_not_fatal():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        good = _proc(1, "good", cpu=10.0, rss_mb=50.0)
        bad = mock.Mock()
        bad.info = {"pid": 2, "name": "bad"}
        bad.cpu_percent.side_effect = real_psutil.NoSuchProcess(2)
        m.process_iter.return_value = [good, bad]
        c = SystemCollector(clock=FakeClock())
        s = c.collect()
    assert [p.pid for p in s.procs] == [1]  # bad 被跳过


def test_single_metric_failure_degrades_not_propagate():
    m = make_mock_psutil()
    with mock.patch("app.collector.psutil", m):
        m.virtual_memory.side_effect = RuntimeError("boom")
        m.disk_partitions.side_effect = RuntimeError("boom")
        c = SystemCollector(clock=FakeClock())
        s = c.collect()  # 不抛异常
    assert isinstance(s, Sample)
    assert s.mem_used_pct == 0.0
    assert s.mem_total_gb == 0.0
    assert s.disks == []
