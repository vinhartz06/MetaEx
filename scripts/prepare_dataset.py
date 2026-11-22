import os
import sys
import math
import time
import argparse
import concurrent.futures
import requests
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

# Pitch constants
GOAL_X = 120.0
GOAL_Y = 40.0
POST_BOTTOM_Y = 36.0
POST_TOP_Y = 44.0

def calc_distance(x, y):
    return math.sqrt((GOAL_X - x) ** 2 + (GOAL_Y - y) ** 2)

def calc_angle(x, y):
    v1 = (GOAL_X - x, POST_BOTTOM_Y - y)
    v2 = (GOAL_X - x, POST_TOP_Y - y)
    dot = v1[0] * v2[0] + v1[1] * v2[1]
    mag1 = math.sqrt(v1[0] ** 2 + v1[1] ** 2)
    mag2 = math.sqrt(v2[0] ** 2 + v2[1] ** 2)
    if mag1 * mag2 == 0:
        return 0.0
    cos_theta = max(-1.0, min(1.0, dot / (mag1 * mag2)))
    return math.degrees(math.acos(cos_theta))

def get_post_2000_matches():
    comps_url = "https://raw.githubusercontent.com/statsbomb/open-data/master/data/competitions.json"
    r = requests.get(comps_url, timeout=15)
    comps = r.json()
    
    post_2000_seasons = []
    for c in comps:
        sname = str(c["season_name"])
        try:
            yr = int(sname.split("/")[0])
        except Exception:
            yr = int(sname)
        if yr >= 2000:
            post_2000_seasons.append(c)
            
    print(f"Found {len(post_2000_seasons)} post-2000 competition-seasons.")
    
    all_matches = []
    for c in post_2000_seasons:
        cid = c["competition_id"]
        sid = c["season_id"]
        cname = c["competition_name"]
        sname = c["season_name"]
        m_url = f"https://raw.githubusercontent.com/statsbomb/open-data/master/data/matches/{cid}/{sid}.json"
        try:
            mr = requests.get(m_url, timeout=10)
            if mr.status_code == 200:
                mdata = mr.json()
                for m in mdata:
                    all_matches.append({
                        "match_id": m["match_id"],
                        "competition_id": cid,
                        "season_id": sid,
                        "competition_name": cname,
                        "season_name": sname,
                        "match_date": m.get("match_date", ""),
                        "home_team": m.get("home_team", {}).get("home_team_name", ""),
                        "away_team": m.get("away_team", {}).get("away_team_name", "")
                    })
        except Exception as e:
            print(f"Warning: Failed to fetch matches for {cname} {sname}: {e}")
            
    print(f"Cataloged {len(all_matches)} total post-2000 matches.")
    return all_matches

def extract_shots_from_match(match_meta):
    mid = match_meta["match_id"]
    ev_url = f"https://raw.githubusercontent.com/statsbomb/open-data/master/data/events/{mid}.json"
    try:
        r = requests.get(ev_url, timeout=15)
        if r.status_code != 200:
            return []
        events = r.json()
    except Exception:
        return []

    shots = []
    for e in events:
        if e.get("type", {}).get("name") != "Shot":
            continue
        
        # Rule: Exclude penalty shootouts (period == 5)
        period = e.get("period", 1)
        if period > 4:
            continue
            
        loc = e.get("location")
        if not loc:
            continue
            
        # Spatial clipping to 120 x 80
        x = max(0.0, min(120.0, float(loc[0])))
        y = max(0.0, min(80.0, float(loc[1])))
        
        dist = calc_distance(x, y)
        angle = calc_angle(x, y)
        
        shot_sub = e.get("shot", {})
        outcome = shot_sub.get("outcome", {}).get("name", "Unknown")
        is_goal = 1 if outcome == "Goal" else 0
        
        shots.append({
            "match_id": mid,
            "competition_id": match_meta["competition_id"],
            "season_id": match_meta["season_id"],
            "competition_name": match_meta["competition_name"],
            "season_name": match_meta["season_name"],
            "match_date": match_meta["match_date"],
            "period": period,
            "minute": e.get("minute", 0),
            "second": e.get("second", 0),
            "team_name": e.get("team", {}).get("name", "Unknown"),
            "player_name": e.get("player", {}).get("name", "Unknown"),
            "x": x,
            "y": y,
            "distance_to_goal": round(dist, 2),
            "shot_angle": round(angle, 2),
            "body_part": shot_sub.get("body_part", {}).get("name", "Other"),
            "technique": shot_sub.get("technique", {}).get("name", "Normal"),
            "play_pattern": e.get("play_pattern", {}).get("name", "Regular Play"),
            "under_pressure": bool(e.get("under_pressure", False)),
            "statsbomb_xg": shot_sub.get("statsbomb_xg", None),
            "outcome": outcome,
            "is_goal": is_goal
        })
        
    return shots

def main():
    parser = argparse.ArgumentParser(description="Extract post-2000 shots into Silver Parquet")
    parser.add_argument("--limit", type=int, default=None, help="Limit number of matches to process (for quick testing)")
    parser.add_argument("--workers", type=int, default=20, help="Number of concurrent threads")
    parser.add_argument("--output", type=str, default="data/silver/feat_shots_post2000.parquet", help="Target Parquet path")
    args = parser.parse_args()

    os.makedirs(os.path.dirname(args.output), exist_ok=True)
    
    matches = get_post_2000_matches()
    if args.limit:
        matches = matches[:args.limit]
        print(f"Limiting to first {len(matches)} matches as requested.")
        
    print(f"Beginning extraction with {args.workers} workers...")
    t0 = time.time()
    all_shots = []
    processed = 0

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as executor:
        futures = {executor.submit(extract_shots_from_match, m): m for m in matches}
        for future in concurrent.futures.as_completed(futures):
            shots = future.result()
            if shots:
                all_shots.extend(shots)
            processed += 1
            if processed % 50 == 0 or processed == len(matches):
                print(f"Progress: {processed}/{len(matches)} matches processed ({len(all_shots)} shots extracted)...")

    duration = time.time() - t0
    print(f"\nExtraction finished in {duration:.1f}s.")
    print(f"Total shots extracted: {len(all_shots)}")

    if all_shots:
        df = pd.DataFrame(all_shots)
        table = pa.Table.from_pandas(df)
        pq.write_table(table, args.output, compression="zstd")
        file_size = os.path.getsize(args.output) / (1024 * 1024)
        print(f"Successfully saved Silver Layer dataset to: {args.output} ({file_size:.2f} MB)")
    else:
        print("No shots found.")

if __name__ == "__main__":
    main()
