import json
import os
import threading
from pathlib import Path
from typing import Any

_LOCK = threading.Lock()


class PersistentStore:
    """Thread-safe, atomic JSON-backed store for DATASETS and JOBS."""

    def __init__(self, state_path: Path) -> None:
        self.state_path = state_path
        self.datasets: dict[str, dict[str, Any]] = {}
        self.jobs: dict[str, dict[str, Any]] = {}
        self.load()

    def load(self) -> None:
        with _LOCK:
            if not self.state_path.exists():
                self.datasets = {}
                self.jobs = {}
                return
            try:
                with open(self.state_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                self.datasets.clear()
                self.datasets.update(data.get("datasets", {}))
                # JSON object keys are strings; convert received_batches / failed_batches keys back to int
                raw_jobs = data.get("jobs", {})
                restored_jobs: dict[str, dict[str, Any]] = {}
                for jid, job in raw_jobs.items():
                    job_copy = dict(job)
                    rb = job_copy.get("received_batches", {})
                    fb = job_copy.get("failed_batches", {})
                    job_copy["received_batches"] = {int(k): v for k, v in rb.items()}
                    job_copy["failed_batches"] = {int(k): v for k, v in fb.items()}
                    restored_jobs[jid] = job_copy
                self.jobs.clear()
                self.jobs.update(restored_jobs)
            except (json.JSONDecodeError, OSError, ValueError):
                self.datasets.clear()
                self.jobs.clear()

    def save(self) -> None:
        with _LOCK:
            self.state_path.parent.mkdir(parents=True, exist_ok=True)
            tmp_path = self.state_path.with_suffix(".tmp")
            payload = {
                "datasets": self.datasets,
                "jobs": self.jobs,
            }
            with open(tmp_path, "w", encoding="utf-8") as f:
                json.dump(payload, f, ensure_ascii=False)
            os.replace(tmp_path, self.state_path)
