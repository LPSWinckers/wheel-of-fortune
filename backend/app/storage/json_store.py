from __future__ import annotations

import copy
import json
import os
import tempfile
from pathlib import Path
from threading import RLock
from typing import Any, Callable, TypeVar


T = TypeVar("T")


class JsonStore:
    """Small, process-safe JSON store with atomic writes."""

    def __init__(self, data_path: Path, seed_path: Path):
        self.data_path = data_path
        self.seed_path = seed_path
        self._lock = RLock()
        self._ensure_data_file()

    def _ensure_data_file(self) -> None:
        self.data_path.parent.mkdir(parents=True, exist_ok=True)
        if self.data_path.exists():
            return
        seed = json.loads(self.seed_path.read_text(encoding="utf-8"))
        self._atomic_write(seed)

    def _atomic_write(self, data: dict[str, Any]) -> None:
        self.data_path.parent.mkdir(parents=True, exist_ok=True)
        fd, temp_name = tempfile.mkstemp(
            prefix=f"{self.data_path.stem}-", suffix=".tmp", dir=self.data_path.parent
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
                json.dump(data, handle, ensure_ascii=False, indent=2)
                handle.write("\n")
                handle.flush()
                os.fsync(handle.fileno())
            os.replace(temp_name, self.data_path)
        finally:
            if os.path.exists(temp_name):
                os.unlink(temp_name)

    def read(self) -> dict[str, Any]:
        with self._lock:
            return json.loads(self.data_path.read_text(encoding="utf-8"))

    def write(self, data: dict[str, Any]) -> None:
        with self._lock:
            self._atomic_write(data)

    def update(self, callback: Callable[[dict[str, Any]], T]) -> T:
        with self._lock:
            data = self.read()
            result = callback(data)
            self._atomic_write(data)
            return result

    def snapshot(self) -> dict[str, Any]:
        return copy.deepcopy(self.read())
