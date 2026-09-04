"""固定容量环形缓冲：写满后自动淘汰最旧条目。

内部用 ``collections.deque(maxlen=...)``，append 与淘汰均为 O(1)。
单写者（采样线程）场景，无需加锁；``samples()`` 返回副本，读侧可安全遍历。
"""
from __future__ import annotations

from collections import deque
from typing import Generic, List, TypeVar

T = TypeVar("T")


class RingBuffer(Generic[T]):
    """FIFO 历史缓冲，容量固定；``samples()`` 按 旧→新 顺序返回副本。"""

    def __init__(self, capacity: int) -> None:
        if capacity < 1:
            raise ValueError(f"capacity must be >= 1, got {capacity}")
        self._capacity = capacity
        self._items: deque[T] = deque(maxlen=capacity)

    def append(self, item: T) -> None:
        """追加一项；超容量时自动淘汰最旧。"""
        self._items.append(item)

    def samples(self) -> List[T]:
        """返回当前全部条目的副本（旧→新）。"""
        return list(self._items)

    def __len__(self) -> int:
        return len(self._items)

    @property
    def capacity(self) -> int:
        return self._capacity
