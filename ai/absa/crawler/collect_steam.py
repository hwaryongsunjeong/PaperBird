# /// script
# requires-python = ">=3.11"
# dependencies = ["requests"]
# ///
"""
Steam 게임 리뷰 수집기 (IUserReviewsService/GetAppReviews v1).

실행:
  uv run collect_steam.py              # 전체 수집
  uv run collect_steam.py --test 2     # 게임별 2페이지만 (테스트)
  uv run collect_steam.py --game 413150  # 특정 게임만

환경변수:
  STEAM_API_KEY   Steam API 키 (없어도 동작, 있으면 더 높은 호출 한도)
  HASH_SALT       steamid 해시 salt (보안상 설정 권장)
"""

import argparse
import csv
import hashlib
import json
import logging
import os
import random
import sqlite3
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path

import requests

import config

# ── 경로 ──────────────────────────────────────────────────────────────────────
BASE_DIR  = Path(__file__).parent
DATA_DIR  = BASE_DIR / "data"
RAW_DIR   = BASE_DIR / "raw"
STATE_DIR = BASE_DIR / "state"
LOG_DIR   = BASE_DIR / "logs"

for _d in (DATA_DIR, RAW_DIR, STATE_DIR, LOG_DIR):
    _d.mkdir(exist_ok=True)

# ── 상수 ──────────────────────────────────────────────────────────────────────
API_URL      = "https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/"
APP_IDS_CSV  = BASE_DIR / "app_ids.csv"
STATE_DB     = STATE_DIR / "collect_state.sqlite"
KST          = timezone(timedelta(hours=9))

DATA_COLUMNS = [
    "review_id", "app_id", "review_text", "language", "voted_up",
    "created_at", "updated_at",
    "votes_up", "votes_funny", "weighted_vote_score", "comment_count",
    "playtime_at_review", "playtime_forever", "author_num_reviews",
    "author_hash",
    "steam_purchase", "received_for_free", "early_access", "refunded",
    "raw_s3_key", "collected_at",
    "created_at_kst", "updated_at_kst",
]

SUMMARY_COLUMNS = [
    "app_id", "game_name",
    "total_reviews", "total_positive", "total_negative", "review_score_desc",
    "collected_count", "collected_at",
]

# ── 유틸 ──────────────────────────────────────────────────────────────────────
_HASH_SALT = os.environ.get("HASH_SALT", "")


def hash_steamid(steamid: str) -> str:
    return hashlib.sha256((_HASH_SALT + steamid).encode()).hexdigest()


def unix_to_kst(ts) -> str:
    if not ts:
        return ""
    try:
        return datetime.fromtimestamp(int(ts), tz=KST).isoformat()
    except Exception:
        return ""


def now_kst() -> str:
    return datetime.now(tz=KST).isoformat()


# ── State (SQLite) ─────────────────────────────────────────────────────────────
class State:
    def __init__(self, path: Path):
        self.conn = sqlite3.connect(str(path))
        self.conn.executescript("""
            CREATE TABLE IF NOT EXISTS collected (
                review_id TEXT,
                app_id    INTEGER,
                PRIMARY KEY (review_id, app_id)
            );
            CREATE TABLE IF NOT EXISTS game_progress (
                app_id          INTEGER PRIMARY KEY,
                game_name       TEXT,
                cursor          TEXT    DEFAULT '*',
                page_num        INTEGER DEFAULT 0,
                status          TEXT    DEFAULT 'pending',
                collected_count INTEGER DEFAULT 0,
                updated_at      TEXT
            );
        """)
        self.conn.commit()

    def seen(self, review_id: str, app_id: int) -> bool:
        return self.conn.execute(
            "SELECT 1 FROM collected WHERE review_id=? AND app_id=?",
            (review_id, app_id)
        ).fetchone() is not None

    def add(self, review_id: str, app_id: int):
        self.conn.execute(
            "INSERT OR IGNORE INTO collected (review_id, app_id) VALUES (?,?)",
            (review_id, app_id)
        )

    def get_progress(self, app_id: int) -> dict:
        row = self.conn.execute(
            "SELECT cursor, page_num, status, collected_count FROM game_progress WHERE app_id=?",
            (app_id,)
        ).fetchone()
        if not row:
            return {"cursor": "*", "page_num": 0, "status": "pending", "collected_count": 0}
        return {"cursor": row[0], "page_num": row[1], "status": row[2], "collected_count": row[3]}

    def save_progress(self, app_id: int, game_name: str,
                      cursor: str, page_num: int, status: str, collected_count: int):
        self.conn.execute("""
            INSERT INTO game_progress (app_id,game_name,cursor,page_num,status,collected_count,updated_at)
            VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(app_id) DO UPDATE SET
                cursor=excluded.cursor, page_num=excluded.page_num,
                status=excluded.status, collected_count=excluded.collected_count,
                updated_at=excluded.updated_at
        """, (app_id, game_name, cursor, page_num, status, collected_count, now_kst()))
        self.conn.commit()

    def close(self):
        self.conn.close()


# ── CsvAppender ───────────────────────────────────────────────────────────────
class CsvAppender:
    def __init__(self, path: Path, columns: list[str]):
        is_new = not path.exists() or path.stat().st_size == 0
        self._f = open(path, "a", encoding="utf-8-sig" if is_new else "utf-8", newline="")
        self._w = csv.DictWriter(self._f, fieldnames=columns, extrasaction="ignore",
                                  quoting=csv.QUOTE_ALL)
        if is_new:
            self._w.writeheader()

    def write(self, row: dict):
        self._w.writerow(row)

    def close(self):
        self._f.close()


# ── API 클라이언트 ─────────────────────────────────────────────────────────────
class SteamClient:
    def __init__(self):
        self._s = requests.Session()
        self._s.headers["User-Agent"] = "PaperBird-collector/1.0"
        self._key = os.environ.get("STEAM_API_KEY", "")

    def get_reviews(self, app_id: int, cursor: str) -> dict:
        params = {"input_json": json.dumps({
            "appid": app_id,
            "filter": "all",
            "language": config.LANGUAGE,
            "cursor": cursor,
            "count": config.COUNT_PER_REQUEST,
            "filter_offtopic_activity": config.FILTER_OFFTOPIC,
        })}
        if self._key:
            params["key"] = self._key

        wait = 1
        for attempt in range(6):
            try:
                resp = self._s.get(API_URL, params=params, timeout=20)
                if resp.status_code == 429:
                    logging.warning("429 — %ds 대기 (시도 %d/6)", wait, attempt + 1)
                    time.sleep(wait)
                    wait = min(wait * 2, 64)
                    continue
                resp.raise_for_status()
                return resp.json().get("response", {})
            except requests.RequestException as e:
                if attempt == 5:
                    raise
                logging.warning("요청 오류: %s — %ds 대기", e, wait)
                time.sleep(wait)
                wait = min(wait * 2, 64)
        raise RuntimeError("최대 재시도 초과")


# ── 행 변환 ───────────────────────────────────────────────────────────────────
def build_row(review: dict, app_id: int, raw_s3_key: str) -> dict:
    author = review.get("author", {})
    steamid = author.get("steamid", "")
    return {
        "review_id":           review.get("recommendationid", ""),
        "app_id":              app_id,
        "review_text":         review.get("review", ""),
        "language":            review.get("language", ""),
        "voted_up":            review.get("voted_up", ""),
        "created_at":          review.get("timestamp_created", ""),
        "updated_at":          review.get("timestamp_updated", ""),
        "votes_up":            review.get("votes_up", ""),
        "votes_funny":         review.get("votes_funny", ""),
        "weighted_vote_score": review.get("weighted_vote_score", ""),
        "comment_count":       review.get("comment_count", ""),
        "playtime_at_review":  author.get("playtime_at_review", ""),
        "playtime_forever":    author.get("playtime_forever", ""),
        "author_num_reviews":  author.get("num_reviews", ""),
        "author_hash":         hash_steamid(steamid) if steamid else "",
        "steam_purchase":      review.get("steam_purchase", ""),
        "received_for_free":   review.get("received_for_free", ""),
        "early_access":        review.get("written_during_early_access", ""),
        "refunded":            review.get("refunded", ""),
        "raw_s3_key":          raw_s3_key,
        "collected_at":        now_kst(),
        "created_at_kst":      unix_to_kst(review.get("timestamp_created")),
        "updated_at_kst":      unix_to_kst(review.get("timestamp_updated")),
    }


# ── 게임별 수집 ───────────────────────────────────────────────────────────────
def collect_game(
    client: SteamClient,
    state: State,
    app_id: int,
    game_name: str,
    all_writer: CsvAppender,
    max_pages: int | None,
) -> dict:
    progress = state.get_progress(app_id)

    if progress["status"] == "done":
        logging.info("[%s] 이미 완료, 건너뜀", game_name)
        return {"app_id": app_id, "game_name": game_name, "skipped": True,
                "collected_count": progress["collected_count"]}

    cursor          = progress["cursor"]
    page_num        = progress["page_num"]
    collected_count = progress["collected_count"]

    today = datetime.now(tz=KST).strftime("%Y%m%d")
    raw_dir = RAW_DIR / str(app_id) / today
    raw_dir.mkdir(parents=True, exist_ok=True)

    game_writer  = CsvAppender(DATA_DIR / f"reviews_{app_id}.csv", DATA_COLUMNS)
    query_summary: dict = {}
    lang_counts:   dict[str, int] = {}
    new_this_run = 0

    logging.info("[%s] 시작 cursor=%s page=%d 기수집=%d",
                 game_name, cursor[:20], page_num, collected_count)
    try:
        while True:
            if max_pages is not None and page_num >= max_pages:
                logging.info("[%s] --test %d 페이지 도달, 중단", game_name, max_pages)
                state.save_progress(app_id, game_name, cursor, page_num, "in_progress", collected_count)
                break

            response = client.get_reviews(app_id, cursor)
            reviews  = response.get("reviews", [])

            if not reviews:
                logging.info("[%s] 리뷰 없음 → 완료", game_name)
                state.save_progress(app_id, game_name, cursor, page_num, "done", collected_count)
                break

            if not query_summary:
                query_summary = response.get("query_summary", {})

            # raw JSON 저장
            raw_path    = raw_dir / f"page_{page_num:04d}.json"
            raw_path.write_text(json.dumps(response, ensure_ascii=False), encoding="utf-8")
            raw_s3_key  = str(raw_path.relative_to(BASE_DIR))

            # 행 처리
            for rev in reviews:
                rid = rev.get("recommendationid", "")
                if not rid or state.seen(rid, app_id):
                    continue
                row = build_row(rev, app_id, raw_s3_key)
                game_writer.write(row)
                all_writer.write(row)
                state.add(rid, app_id)
                collected_count += 1
                new_this_run    += 1
                lang = rev.get("language", "unknown")
                lang_counts[lang] = lang_counts.get(lang, 0) + 1

            page_num += 1
            cursor    = response.get("cursor", "")
            state.save_progress(app_id, game_name, cursor, page_num, "in_progress", collected_count)
            state.conn.commit()

            logging.info("[%s] page=%d 이번=%d건 누계=%d건",
                         game_name, page_num, len(reviews), collected_count)

            if not cursor:
                state.save_progress(app_id, game_name, cursor, page_num, "done", collected_count)
                break

            time.sleep(random.uniform(*config.REQUEST_DELAY_SEC))

    finally:
        game_writer.close()

    return {
        "app_id":          app_id,
        "game_name":       game_name,
        "collected_count": collected_count,
        "new_this_run":    new_this_run,
        "query_summary":   query_summary,
        "lang_counts":     lang_counts,
        "skipped":         False,
    }


# ── 메인 ──────────────────────────────────────────────────────────────────────
def run(only_app_id: int | None, max_pages: int | None):
    log_path = LOG_DIR / f"collect_{datetime.now(tz=KST).strftime('%Y%m%d_%H%M%S')}.log"
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        handlers=[logging.StreamHandler(), logging.FileHandler(log_path, encoding="utf-8")],
    )
    logging.info("수집 시작 | language=%s | max_pages=%s", config.LANGUAGE, max_pages)

    # 게임 목록 로드
    games: list[dict] = []
    with open(APP_IDS_CSV, encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            games.append({"game_name": row["game_name"], "app_id": int(row["app_id"])})

    if only_app_id:
        games = [g for g in games if g["app_id"] == only_app_id]
        if not games:
            print(f"app_id {only_app_id}가 app_ids.csv에 없습니다.")
            return

    client     = SteamClient()
    state      = State(STATE_DB)
    all_writer = CsvAppender(DATA_DIR / "reviews_all.csv", DATA_COLUMNS)
    results: list[dict] = []

    try:
        for game in games:
            result = collect_game(client, state, game["app_id"], game["game_name"],
                                  all_writer, max_pages)
            results.append(result)
    finally:
        all_writer.close()
        state.close()

    # summary.csv
    summary_path = DATA_DIR / "summary.csv"
    is_new = not summary_path.exists() or summary_path.stat().st_size == 0
    with open(summary_path, "a", encoding="utf-8-sig" if is_new else "utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=SUMMARY_COLUMNS, extrasaction="ignore", quoting=csv.QUOTE_ALL)
        if is_new:
            w.writeheader()
        for r in results:
            if r.get("skipped"):
                continue
            qs = r.get("query_summary", {})
            w.writerow({
                "app_id":            r["app_id"],
                "game_name":         r["game_name"],
                "total_reviews":     qs.get("total_reviews", ""),
                "total_positive":    qs.get("total_positive", ""),
                "total_negative":    qs.get("total_negative", ""),
                "review_score_desc": qs.get("review_score_desc", ""),
                "collected_count":   r.get("collected_count", ""),
                "collected_at":      now_kst(),
            })

    # 검증 리포트
    print("\n" + "═" * 72)
    print("  검증 리포트")
    print("═" * 72)
    print(f"  {'게임':<32} {'수집':>8}  {'API total':>10}  {'차이':>7}")
    print("  " + "─" * 68)
    for r in results:
        if r.get("skipped"):
            print(f"  {r['game_name']:<32} {'(건너뜀)':>8}")
            continue
        qs      = r.get("query_summary", {})
        total   = qs.get("total_reviews", "?")
        cnt     = r.get("collected_count", 0)
        diff    = (cnt - int(total)) if str(total).isdigit() else "?"
        flag    = "  ⚠" if isinstance(diff, int) and abs(diff) > 500 else ""
        print(f"  {r['game_name']:<32} {cnt:>8,}  {str(total):>10}  {str(diff):>7}{flag}")

    total_all = sum(r.get("collected_count", 0) for r in results)
    print("  " + "─" * 68)
    print(f"  {'합계':<32} {total_all:>8,}")
    print()

    # 언어별 집계
    all_lang: dict[str, int] = {}
    for r in results:
        for lang, cnt in r.get("lang_counts", {}).items():
            all_lang[lang] = all_lang.get(lang, 0) + cnt
    if all_lang:
        print("  언어별 수집")
        for lang, cnt in sorted(all_lang.items(), key=lambda x: -x[1])[:10]:
            print(f"    {lang:<15} {cnt:>8,}")

    print("═" * 72)
    print(f"  로그: {log_path}")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Steam 리뷰 수집기")
    p.add_argument("--game", type=int, default=None, help="특정 app_id만 수집")
    p.add_argument("--test", type=int, default=None, metavar="N",
                   help="게임별 최대 N 페이지 (테스트용, 100개 × N건)")
    args = p.parse_args()
    run(only_app_id=args.game, max_pages=args.test)
