"""Load and validate versioned Room 1 data."""

import json
from functools import lru_cache
from pathlib import Path
from typing import Any


CONTENT_DIR = Path(__file__).parent


@lru_cache(maxsize=1)
def room_one() -> dict[str, Any]:
    content = json.loads((CONTENT_DIR / "room_01.json").read_text(encoding="utf-8"))
    manifest = json.loads((CONTENT_DIR / "asset-manifest.json").read_text(encoding="utf-8"))
    asset_ids = set(manifest["assets"])
    references = {content["scene_asset_id"]}
    references.update(obj["asset_id"] for obj in content["objects"].values())
    references.update(item["asset_id"] for item in content["items"].values())
    missing = references - asset_ids
    if missing:
        raise ValueError(f"Room 1 references missing asset IDs: {sorted(missing)}")
    if content["room_id"] != "room_01" or content["puzzle"]["id"] != "r1":
        raise ValueError("Room 1 content IDs do not match the MVP contract")
    if len(content["hints"]) != 3:
        raise ValueError("Room 1 requires three approved hint tiers")
    return content
