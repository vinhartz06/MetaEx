import os
import sys
import math
import time
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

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
    req = urllib.request.Request(comps_url, headers={"User-Agent": "Mozilla/5.0"})
    comps = json.loads(urllib.request.urlopen(req, timeout=15).read())
    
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
            mreq = urllib.request.Request(m_url, headers={"User-Agent": "Mozilla/5.0"})
            mdata = json.loads(urllib.request.urlopen(mreq, timeout=12).read())
            for m in mdata:
                all_matches.append({
                    "match_id": m["match_id"],
                    "competition_id": cid,
                    "season_id": sid,
                    "competition_name": cname,
                    "season_name": sname,
                    "match_date": m.get("match_date", "")
                })
        except Exception as e:
            print(f"Warning: could not fetch matches for {cname} {sname}: {e}")
            
    print(f"Total post-2000 matches collected: {len(all_matches)}")
    return all_matches

def fetch_and_extract_shots(match_info):
    mid = match_info["match_id"]
    url = f"https://raw.githubusercontent.com/statsbomb/open-data/master/data/events/{mid}.json"
    shots = []
    
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            data = json.loads(urllib.request.urlopen(req, timeout=10).read())
            
            for ev in data:
                if ev.get("type", {}).get("name") != "Shot":
                    continue
                    
                loc = ev.get("location", [None, None])
                x = float(loc[0]) if len(loc) > 0 and loc[0] is not None else None
                y = float(loc[1]) if len(loc) > 1 and loc[1] is not None else None
                
                if x is None or y is None:
                    continue
                    
                # Spatial clamping
                clamped_x = min(max(x, 0.0), 120.0)
                clamped_y = min(max(y, 0.0), 80.0)
                
                dist = calc_distance(clamped_x, clamped_y)
                angle = calc_angle(clamped_x, clamped_y)
                
                shot_data = ev.get("shot", {})
                outcome = shot_data.get("outcome", {}).get("name", "Unknown")
                is_goal = 1 if outcome == "Goal" else 0
                
                shots.append({
                    "match_id": mid,
                    "competition_id": match_info["competition_id"],
                    "season_id": match_info["season_id"],
                    "competition_name": match_info["competition_name"],
                    "season_name": match_info["season_name"],
                    "match_date": match_info["match_date"],
                    "period": ev.get("period", 1),
                    "minute": ev.get("minute", 0),
                    "second": ev.get("second", 0),
                    "team_name": ev.get("team", {}).get("name", "Unknown"),
                    "player_name": ev.get("player", {}).get("name", "Unknown"),
                    "x": round(clamped_x, 2),
                    "y": round(clamped_y, 2),
                    "distance_to_goal": round(dist, 2),
                    "shot_angle": round(angle, 2),
                    "body_part": shot_data.get("body_part", {}).get("name", "Other"),
                    "technique": shot_data.get("technique", {}).get("name", "Normal"),
                    "play_pattern": ev.get("play_pattern", {}).get("name", "Regular Play"),
                    "under_pressure": 1 if ev.get("under_pressure") is True else 0,
                    "statsbomb_xg": float(shot_data.get("statsbomb_xg")) if shot_data.get("statsbomb_xg") is not None else -1.0,
                    "outcome": outcome,
                    "is_goal": is_goal
                })
            break
        except Exception:
            time.sleep(0.5)
            
    return shots

def render_progress_bar(completed, total, shots_count, start_time, bar_length=30):
    elapsed = time.time() - start_time
    pct = completed / total if total > 0 else 0.0
    filled = int(bar_length * pct)
    bar = "█" * filled + "░" * (bar_length - filled)
    rate = completed / elapsed if elapsed > 0 else 0.0
    eta_sec = (total - completed) / rate if rate > 0 else 0
    eta_m, eta_s = divmod(int(eta_sec), 60)
    
    sys.stdout.write(
        f"\r[{bar}] {pct*100:5.1f}% | {completed:,}/{total:,} match | {shots_count:,} shots | {rate:4.1f} m/s | ETA: {eta_m:02d}m {eta_s:02d}s "
    )
    sys.stdout.flush()

def main():
    print("=" * 70)
    print("  EXTRACTION OF ALL POST-2000 SHOTS FROM STATSBOMB OPEN DATA")
    print("=" * 70)
    t0 = time.time()
    
    matches = get_post_2000_matches()
    print(f"Extracting shots across {len(matches)} matches using 35 parallel workers...\n")
    
    all_shots = []
    completed = 0
    total = len(matches)
    
    with ThreadPoolExecutor(max_workers=35) as executor:
        futures = {executor.submit(fetch_and_extract_shots, m): m for m in matches}
        for f in as_completed(futures):
            res = f.result()
            if res:
                all_shots.extend(res)
            completed += 1
            if completed % 10 == 0 or completed == total:
                render_progress_bar(completed, total, len(all_shots), t0)
                
    sys.stdout.write("\n\n")
    sys.stdout.flush()
    print(f"All matches extracted successfully! Total shots: {len(all_shots):,}")
    print(f"Total elapsed time: {time.time() - t0:.1f} seconds")
    
    # Save to Parquet
    os.makedirs("data/silver", exist_ok=True)
    out_path = "data/silver/feat_shots_post2000.parquet"
    df = pd.DataFrame(all_shots)
    
    # Ensure correct schema types
    df["match_id"] = df["match_id"].astype("int64")
    df["competition_id"] = df["competition_id"].astype("int64")
    df["season_id"] = df["season_id"].astype("int64")
    df["period"] = df["period"].astype("int64")
    df["minute"] = df["minute"].astype("int64")
    df["second"] = df["second"].astype("int64")
    df["x"] = df["x"].astype("float64")
    df["y"] = df["y"].astype("float64")
    df["distance_to_goal"] = df["distance_to_goal"].astype("float64")
    df["shot_angle"] = df["shot_angle"].astype("float64")
    df["under_pressure"] = df["under_pressure"].astype("int64")
    df["statsbomb_xg"] = df["statsbomb_xg"].astype("float64")
    df["is_goal"] = df["is_goal"].astype("int64")
    
    table = pa.Table.from_pandas(df)
    pq.write_table(table, out_path, compression="snappy")
    
    file_size_mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"Successfully saved {len(df):,} shots to {out_path} ({file_size_mb:.2f} MB)")
    print(f"Goal rate: {df['is_goal'].mean()*100:.2f}% (Goals: {df['is_goal'].sum():,} / Non-Goals: {(df['is_goal']==0).sum():,})")

if __name__ == "__main__":
    main()
