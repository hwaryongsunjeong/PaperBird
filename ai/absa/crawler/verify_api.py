# /// script
# requires-python = ">=3.11"
# dependencies = ["requests"]
# ///
"""
Steam IUserReviewsService/GetAppReviews API 단건 호출 검증.

실행: uv run verify_api.py [--app_id APP_ID] [--lang LANG]
기본값: Stardew Valley(413150), 한국어(koreana)

확인 항목
  - HTTP 200
  - response.reviews 배열 존재 및 1건 이상
  - 스펙 문서(PaperBird_유저반응모니터링_수집데이터.md 1장) 필수 필드 존재 여부
  - cursor 존재 (페이지네이션 가능 확인)
  - query_summary 필드 확인
"""

import argparse
import json
import os
import sys
import time

import requests

API_URL = "https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/"

# 스펙 문서 1장 기준 필수 필드 (author 하위 포함)
REQUIRED_REVIEW_FIELDS = [
    "recommendationid",
    "language",
    "review",
    "timestamp_created",
    "voted_up",
]
REQUIRED_AUTHOR_FIELDS = [
    "steamid",
    "playtime_at_review",
    "playtime_forever",
    "num_reviews",
]
OPTIONAL_REVIEW_FIELDS = [
    "timestamp_updated",
    "votes_up",
    "votes_funny",
    "weighted_vote_score",
    "comment_count",
    "steam_purchase",
    "received_for_free",
    "written_during_early_access",
    "refunded",
]


def call_api(app_id: int, language: str, cursor: str = "*") -> dict:
    input_json = json.dumps({
        "appid": app_id,
        "filter": "all",
        "language": language,
        "cursor": cursor,
        "count": 10,  # 검증용이므로 10개만
        "filter_offtopic_activity": 1,
    })
    headers = {"User-Agent": "PaperBird-verify/1.0"}
    api_key = os.environ.get("STEAM_API_KEY", "")
    params = {"input_json": input_json}
    if api_key:
        params["key"] = api_key

    resp = requests.get(API_URL, params=params, headers=headers, timeout=15)
    resp.raise_for_status()
    return resp.json()


def check_fields(review: dict) -> tuple[list[str], list[str], list[str]]:
    missing_required = [f for f in REQUIRED_REVIEW_FIELDS if f not in review]
    missing_author = [f for f in REQUIRED_AUTHOR_FIELDS if f not in review.get("author", {})]
    missing_optional = [f for f in OPTIONAL_REVIEW_FIELDS if f not in review]
    return missing_required, missing_author, missing_optional


def print_separator(char="─", width=60):
    print(char * width)


def run(app_id: int, language: str):
    print_separator("═")
    print(f"  Steam API 검증 — app_id={app_id}, language={language}")
    print_separator("═")

    # 1. API 호출
    print("\n[1] API 호출 중...")
    start = time.time()
    try:
        data = call_api(app_id, language)
    except requests.HTTPError as e:
        print(f"  ✗ HTTP 오류: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"  ✗ 오류: {e}")
        sys.exit(1)
    elapsed = time.time() - start
    print(f"  ✓ HTTP 200  ({elapsed:.2f}s)")

    response = data.get("response", {})

    # 2. reviews 배열 확인
    print("\n[2] reviews 배열")
    reviews = response.get("reviews", [])
    if not reviews:
        print("  ✗ reviews 배열이 비어 있음 (해당 언어 리뷰 없거나 app_id 오류)")
        sys.exit(1)
    print(f"  ✓ {len(reviews)}건 수신")

    # 3. cursor 확인
    print("\n[3] cursor (페이지네이션)")
    cursor = response.get("cursor", "")
    if cursor:
        print(f"  ✓ cursor 존재: {cursor[:40]}...")
    else:
        print("  ✗ cursor 없음 — 페이지네이션 불가")

    # 4. query_summary 확인
    print("\n[4] query_summary")
    qs = response.get("query_summary", {})
    if qs:
        print(f"  ✓ total_reviews     : {qs.get('total_reviews', 'N/A')}")
        print(f"  ✓ total_positive    : {qs.get('total_positive', 'N/A')}")
        print(f"  ✓ total_negative    : {qs.get('total_negative', 'N/A')}")
        print(f"  ✓ review_score_desc : {qs.get('review_score_desc', 'N/A')}")
    else:
        print("  ✗ query_summary 없음")

    # 5. 첫 번째 리뷰 필드 검증
    print("\n[5] 필드 검증 (첫 번째 리뷰 기준)")
    r = reviews[0]
    missing_req, missing_auth, missing_opt = check_fields(r)

    if missing_req:
        print(f"  ✗ 필수 필드 없음: {missing_req}")
    else:
        print(f"  ✓ 필수 필드 모두 존재: {REQUIRED_REVIEW_FIELDS}")

    if missing_auth:
        print(f"  ✗ author 필수 필드 없음: {missing_auth}")
    else:
        print(f"  ✓ author 필수 필드 모두 존재: {REQUIRED_AUTHOR_FIELDS}")

    if missing_opt:
        print(f"  △ 선택 필드 없음: {missing_opt}")
    else:
        print(f"  ✓ 선택 필드 모두 존재")

    # 6. 리뷰 샘플 출력
    print("\n[6] 리뷰 샘플 (첫 번째)")
    print_separator()
    print(f"  recommendationid : {r.get('recommendationid')}")
    print(f"  language         : {r.get('language')}")
    print(f"  voted_up         : {r.get('voted_up')}")
    print(f"  timestamp_created: {r.get('timestamp_created')}")
    print(f"  steamid          : {'[존재]' if r.get('author', {}).get('steamid') else '[없음]'}")
    review_text = r.get("review", "")
    preview = review_text[:80].replace("\n", " ")
    print(f"  review (앞 80자) : {preview}...")
    print_separator()

    # 7. 종합
    ok = not missing_req and not missing_auth and bool(reviews) and bool(cursor)
    print(f"\n{'✓ 검증 통과 — 수집 스크립트 구현으로 진행 가능' if ok else '✗ 검증 실패 — 위 항목 확인 필요'}")
    print_separator("═")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Steam API 단건 호출 검증")
    parser.add_argument("--app_id", type=int, default=413150, help="Steam App ID (기본: Stardew Valley 413150)")
    parser.add_argument("--lang", default="koreana", help="언어 코드 (기본: koreana)")
    args = parser.parse_args()
    run(args.app_id, args.lang)
