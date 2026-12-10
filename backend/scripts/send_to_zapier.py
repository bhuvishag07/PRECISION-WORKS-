import argparse
import json
import os
import sys
from pathlib import Path

import httpx
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=BASE_DIR / ".env")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Send PrecisionWorks raw synthetic complaints JSON to a Zapier Catch Hook."
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=0,
        help="Optional limit on number of complaints to send (e.g., --limit 5 for a small test).",
    )
    args = parser.parse_args()

    webhook_url = os.getenv("ZAPIER_WEBHOOK_URL", "").strip()
    if not webhook_url:
        print(
            "Error: ZAPIER_WEBHOOK_URL environment variable is not set. "
            "Export it or add it to backend/.env before running.",
            file=sys.stderr,
        )
        return 1

    data_path = BASE_DIR / "data" / "precisionworks_raw_complaints.json"
    with open(data_path, "r", encoding="utf-8") as f:
        payload = json.load(f)

    if args.limit and args.limit > 0:
        payload["complaints"] = payload["complaints"][: args.limit]

    print(
        f"Sending {len(payload['complaints'])} complaints "
        f"(run_id={payload['run_id']}) to Zapier Catch Hook..."
    )

    with httpx.Client(timeout=60.0) as client:
        resp = client.post(
            webhook_url,
            json=payload,
            headers={"Content-Type": "application/json"},
        )
        print(f"HTTP {resp.status_code}: {resp.text}")
        resp.raise_for_status()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
