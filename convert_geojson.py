import json
from pathlib import Path


def validate_india_geojson(geojson_path: str = "india_states.geojson", map_path: str = "state_name_map.json") -> None:
    geo = json.loads(Path(geojson_path).read_text(encoding="utf-8"))
    state_map = json.loads(Path(map_path).read_text(encoding="utf-8")) if Path(map_path).exists() else {}

    names = sorted(
        f.get("properties", {}).get("ST_NM", "")
        for f in geo.get("features", [])
        if f.get("properties", {}).get("ST_NM")
    )
    print(f"Loaded {len(names)} Indian States/UTs from {geojson_path}")
    print(f"Configured {len(state_map)} name overrides in {map_path}: {state_map}")
    for name in names:
        print(" -", name)


if __name__ == "__main__":
    validate_india_geojson()
