"""Tests for app.alerts.AlertEngine：连续次数 / 迟滞 / active 不重复 / disk 单次 / 事件上限。"""
from app.alerts import AlertEngine
from app.models import DiskInfo, Sample, Settings


def make_sample(cpu=0.0, mem=0.0, disks=None):
    return Sample(
        ts=1000.0,
        cpu_total=cpu,
        cpu_per_core=[cpu],
        mem_used_pct=mem,
        mem_used_gb=8.0,
        mem_total_gb=16.0,
        swap_used_pct=0.0,
        disk_read_mb_s=0.0,
        disk_write_mb_s=0.0,
        net_up_mb_s=0.0,
        net_down_mb_s=0.0,
        disks=disks if disks is not None else [],
        procs=[],
    )


def make_engine(**thresholds):
    settings = Settings()
    settings.thresholds.cpu = thresholds.get("cpu", 90.0)
    settings.thresholds.mem = thresholds.get("mem", 85.0)
    settings.thresholds.disk = thresholds.get("disk", 90.0)
    return AlertEngine(settings)


# ---------------------------------------------------------------------------
# cpu_high
# ---------------------------------------------------------------------------
def test_cpu_triggers_after_three_consecutive():
    e = make_engine()  # T_cpu=90
    assert e.evaluate(make_sample(cpu=95)) == []
    assert e.evaluate(make_sample(cpu=95)) == []
    events = e.evaluate(make_sample(cpu=95))
    assert len(events) == 1
    assert events[0]["rule"] == "cpu_high"
    assert events[0]["kind"] == "triggered"
    assert events[0]["level"] == "warning"


def test_cpu_no_trigger_after_only_two():
    e = make_engine()
    assert e.evaluate(make_sample(cpu=95)) == []
    assert e.evaluate(make_sample(cpu=95)) == []
    assert e.recent_events() == []


def test_cpu_below_threshold_never_triggers():
    e = make_engine()
    for _ in range(5):
        assert e.evaluate(make_sample(cpu=50)) == []
    assert e.recent_events() == []


def test_cpu_gap_resets_consecutive_count():
    e = make_engine()
    e.evaluate(make_sample(cpu=95))  # 1
    e.evaluate(make_sample(cpu=95))  # 2
    e.evaluate(make_sample(cpu=50))  # reset
    e.evaluate(make_sample(cpu=95))  # 1 again
    e.evaluate(make_sample(cpu=95))  # 2 again
    assert e.recent_events() == []  # never hit 3 consecutive


def test_cpu_recovers_with_hysteresis():
    e = make_engine()  # T=90, recover < 85
    for _ in range(3):
        e.evaluate(make_sample(cpu=95))
    assert e.evaluate(make_sample(cpu=87)) == []  # 迟滞带内，保持 active
    events = e.evaluate(make_sample(cpu=80))      # < T-5，恢复
    assert len(events) == 1
    assert events[0]["rule"] == "cpu_high"
    assert events[0]["kind"] == "recovered"


def test_cpu_no_retrigger_while_active():
    e = make_engine()
    for _ in range(3):
        e.evaluate(make_sample(cpu=95))
    assert e.evaluate(make_sample(cpu=99)) == []
    assert e.evaluate(make_sample(cpu=99)) == []
    triggered = [ev for ev in e.recent_events() if ev["kind"] == "triggered"]
    assert len(triggered) == 1


def test_cpu_retriggers_after_recovery():
    e = make_engine()
    for _ in range(3):
        e.evaluate(make_sample(cpu=95))
    e.evaluate(make_sample(cpu=80))  # recover
    for _ in range(3):
        e.evaluate(make_sample(cpu=95))  # should trigger again
    triggered = [ev for ev in e.recent_events() if ev["kind"] == "triggered"]
    assert len(triggered) == 2


# ---------------------------------------------------------------------------
# mem_high（与 cpu 同构）
# ---------------------------------------------------------------------------
def test_mem_triggers_after_three_consecutive():
    e = make_engine()  # T_mem=85
    assert e.evaluate(make_sample(mem=90)) == []
    assert e.evaluate(make_sample(mem=90)) == []
    events = e.evaluate(make_sample(mem=90))
    assert len(events) == 1
    assert events[0]["rule"] == "mem_high"
    assert events[0]["level"] == "warning"


# ---------------------------------------------------------------------------
# disk_full（单次触发 + 每盘迟滞恢复）
# ---------------------------------------------------------------------------
def test_disk_triggers_on_single_shot():
    e = make_engine()  # T_disk=90
    disks = [DiskInfo(mount="C:", total_gb=100.0, used_pct=95.0)]
    events = e.evaluate(make_sample(disks=disks))
    assert len(events) == 1
    assert events[0]["rule"] == "disk_full"
    assert events[0]["kind"] == "triggered"
    assert events[0]["level"] == "critical"


def test_disk_recovers_with_hysteresis_per_mount():
    e = make_engine()  # T_disk=90, recover < 85
    e.evaluate(make_sample(disks=[DiskInfo("C:", 100.0, 95.0)]))  # trigger
    e.evaluate(make_sample(disks=[DiskInfo("C:", 100.0, 88.0)]))  # 带内，保持
    events = e.evaluate(make_sample(disks=[DiskInfo("C:", 100.0, 80.0)]))  # 恢复
    assert len(events) == 1
    assert events[0]["kind"] == "recovered"


def test_disk_rule_stays_active_while_any_disk_over():
    e = make_engine()  # T_disk=90
    e.evaluate(make_sample(disks=[DiskInfo("C:", 100.0, 95.0)]))  # C active
    # C 回落到带内，但 D 超阈 → 规则仍 active（不因 C 单盘误报恢复）
    e.evaluate(make_sample(disks=[
        DiskInfo("C:", 100.0, 88.0),
        DiskInfo("D:", 200.0, 96.0),
    ]))
    recovered = [ev for ev in e.recent_events() if ev["kind"] == "recovered"]
    assert recovered == []  # 无恢复事件


# ---------------------------------------------------------------------------
# 运行时阈值更新 + 事件上限
# ---------------------------------------------------------------------------
def test_engine_reads_latest_thresholds_on_evaluate():
    e = make_engine()  # T_cpu=90
    assert e.evaluate(make_sample(cpu=85)) == []  # 85 < 90
    new_settings = Settings()
    new_settings.thresholds.cpu = 80.0
    e.settings = new_settings  # 降到 80
    e.evaluate(make_sample(cpu=85))
    e.evaluate(make_sample(cpu=85))
    events = e.evaluate(make_sample(cpu=85))
    assert len(events) == 1
    assert events[0]["rule"] == "cpu_high"


def test_event_log_capped_at_100_keeps_newest():
    e = make_engine()
    for _ in range(60):
        for _ in range(3):
            e.evaluate(make_sample(cpu=95))  # triggered
        e.evaluate(make_sample(cpu=50))     # recovered
    events = e.recent_events()
    assert len(events) == 100
    # 保留的是最近的：最后一条应是 recovered
    assert events[-1]["kind"] == "recovered"
