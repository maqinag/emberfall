"""Tests for app.buffer.RingBuffer：固定容量、FIFO、溢出淘汰最旧。"""
import pytest

from app.buffer import RingBuffer


def test_empty_buffer_has_no_samples():
    b = RingBuffer(capacity=5)
    assert b.samples() == []
    assert len(b) == 0


def test_append_preserves_fifo_order():
    b = RingBuffer(capacity=5)
    b.append(1)
    b.append(2)
    b.append(3)
    assert b.samples() == [1, 2, 3]  # 旧 → 新
    assert len(b) == 3


def test_overflow_evicts_oldest():
    b = RingBuffer(capacity=3)
    for i in range(1, 6):  # 1..5
        b.append(i)
    assert b.samples() == [3, 4, 5]  # 1、2 被淘汰
    assert len(b) == 3


def test_capacity_one_keeps_only_latest():
    b = RingBuffer(capacity=1)
    b.append("a")
    b.append("b")
    assert b.samples() == ["b"]
    assert len(b) == 1


def test_exactly_full_keeps_all_no_eviction():
    b = RingBuffer(capacity=3)
    b.append(1)
    b.append(2)
    b.append(3)
    assert b.samples() == [1, 2, 3]  # 恰好满，边界不淘汰


def test_samples_returns_copy_not_internal():
    b = RingBuffer(capacity=3)
    b.append(1)
    out = b.samples()
    out.append(999)
    assert len(b) == 1  # 外部修改不影响内部


def test_invalid_capacity_raises():
    with pytest.raises(ValueError):
        RingBuffer(capacity=0)
    with pytest.raises(ValueError):
        RingBuffer(capacity=-1)
