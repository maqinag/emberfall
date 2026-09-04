"""Tests for app.models: Settings validation (pure) and Sample serialization."""
import pytest

from app.models import (
    DiskInfo,
    ProcInfo,
    Sample,
    Settings,
    ValidationError,
    validate_settings,
)


# ---------------------------------------------------------------------------
# validate_settings — happy path
# ---------------------------------------------------------------------------
def test_validate_settings_empty_payload_returns_defaults():
    s = validate_settings({})
    assert s.interval == 1.5
    assert s.paused is False
    assert (s.thresholds.cpu, s.thresholds.mem, s.thresholds.disk) == (90, 85, 90)


def test_validate_settings_accepts_valid_interval():
    assert validate_settings({"interval": 2.0}).interval == 2.0


def test_validate_settings_interval_boundaries_inclusive():
    assert validate_settings({"interval": 0.5}).interval == 0.5
    assert validate_settings({"interval": 10}).interval == 10


def test_validate_settings_partial_updates_merge_into_base():
    base = Settings(interval=3.0, paused=True)
    s = validate_settings({"interval": 5.0}, base=base)
    assert s.interval == 5.0
    assert s.paused is True  # carried over from base


def test_validate_settings_threshold_partial_merge_keeps_other_keys():
    base = Settings()
    s = validate_settings({"thresholds": {"cpu": 95}}, base=base)
    assert s.thresholds.cpu == 95
    assert s.thresholds.mem == 85
    assert s.thresholds.disk == 90


def test_validate_settings_does_not_mutate_base():
    base = Settings(interval=2.0)
    s = validate_settings({"interval": 4.0}, base=base)
    assert base.interval == 2.0
    assert s is not base


def test_validate_settings_threshold_boundaries_inclusive():
    s = validate_settings({"thresholds": {"cpu": 1, "mem": 100}})
    assert s.thresholds.cpu == 1
    assert s.thresholds.mem == 100


# ---------------------------------------------------------------------------
# validate_settings — invalid input raises ValidationError
# ---------------------------------------------------------------------------
@pytest.mark.parametrize("bad", [0.1, 99, 0.499, 10.001, -1])
def test_validate_settings_interval_out_of_range_raises(bad):
    with pytest.raises(ValidationError):
        validate_settings({"interval": bad})


def test_validate_settings_interval_non_numeric_raises():
    with pytest.raises(ValidationError):
        validate_settings({"interval": "fast"})


def test_validate_settings_interval_bool_rejected():
    # bool is a subclass of int in Python; interval must be a real number
    with pytest.raises(ValidationError):
        validate_settings({"interval": True})


def test_validate_settings_threshold_zero_raises():
    with pytest.raises(ValidationError):
        validate_settings({"thresholds": {"cpu": 0}})


def test_validate_settings_threshold_over_100_raises():
    with pytest.raises(ValidationError):
        validate_settings({"thresholds": {"mem": 101}})


def test_validate_settings_threshold_non_numeric_raises():
    with pytest.raises(ValidationError):
        validate_settings({"thresholds": {"disk": "high"}})


def test_validate_settings_paused_non_bool_raises():
    with pytest.raises(ValidationError):
        validate_settings({"paused": 1})


def test_validate_settings_payload_must_be_dict():
    with pytest.raises(ValidationError):
        validate_settings("not a dict")


def test_validate_settings_thresholds_must_be_dict():
    with pytest.raises(ValidationError):
        validate_settings({"thresholds": "cpu=90"})


# ---------------------------------------------------------------------------
# Sample.to_dict — rounding + key contract
# ---------------------------------------------------------------------------
def _make_sample():
    return Sample(
        ts=1000.123456,
        cpu_total=45.678,
        cpu_per_core=[10.0, 20.5],
        mem_used_pct=55.5,
        mem_used_gb=8.123,
        mem_total_gb=16.0,
        swap_used_pct=0.0,
        disk_read_mb_s=1.234,
        disk_write_mb_s=0.0,
        net_up_mb_s=0.5,
        net_down_mb_s=2.7,
        disks=[DiskInfo(mount="C:", total_gb=100.0, used_pct=55.5)],
        procs=[ProcInfo(pid=123, name="python.exe", cpu_pct=10.5, mem_mb=100.256)],
    )


def test_sample_to_dict_rounds_floats_to_2dp():
    d = _make_sample().to_dict()
    assert d["cpu_total"] == 45.68
    assert d["mem_used_gb"] == 8.12
    assert d["disk_read_mb_s"] == 1.23
    assert d["procs"][0]["mem_mb"] == 100.26


def test_sample_to_dict_contains_all_contract_keys():
    d = _make_sample().to_dict()
    expected = [
        "ts", "cpu_total", "cpu_per_core", "mem_used_pct", "mem_used_gb",
        "mem_total_gb", "swap_used_pct", "disk_read_mb_s", "disk_write_mb_s",
        "net_up_mb_s", "net_down_mb_s", "disks", "procs",
    ]
    for key in expected:
        assert key in d, f"missing key {key}"


def test_sample_to_dict_nested_structures_rounded():
    d = _make_sample().to_dict()
    assert d["cpu_per_core"] == [10.0, 20.5]
    assert d["disks"][0] == {"mount": "C:", "total_gb": 100.0, "used_pct": 55.5}
    assert d["procs"][0] == {
        "pid": 123, "name": "python.exe", "cpu_pct": 10.5, "mem_mb": 100.26
    }


def test_thresholds_default_factory_is_independent():
    a = Settings()
    b = Settings()
    a.thresholds.cpu = 50
    assert b.thresholds.cpu == 90  # no shared mutable default
