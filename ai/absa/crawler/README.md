# Steam 리뷰 수집기

Steam `IUserReviewsService/GetAppReviews` v1 API로 20개 게임의 리뷰를 수집합니다.

## 설치

```bash
# uv 사용 (권장 — 별도 환경 불필요)
brew install uv  # 또는 pip install uv

# pip 사용
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

## 환경변수

| 변수 | 필수 | 설명 |
|---|---|---|
| `HASH_SALT` | 권장 | steamid SHA-256 해시 salt. 없으면 salt 없이 해시 |
| `STEAM_API_KEY` | 선택 | 있으면 더 높은 호출 한도 |

```bash
export HASH_SALT="임의의-긴-문자열"
export STEAM_API_KEY="YOUR_KEY"  # 선택
```

## 실행

```bash
# 테스트 (게임별 2페이지 × 100건 = 최대 200건씩)
uv run collect_steam.py --test 2

# 특정 게임만 (Stardew Valley)
uv run collect_steam.py --game 413150

# 전체 수집 (20개 게임, 오래 걸림)
uv run collect_steam.py
```

## 재개

중단 후 같은 명령을 다시 실행하면 `state/collect_state.sqlite`에 저장된 cursor부터 이어받습니다.  
완료된 게임은 자동으로 건너뜁니다.

## 출력 파일

| 파일 | 설명 |
|---|---|
| `data/reviews_{app_id}.csv` | 게임별 리뷰 |
| `data/reviews_all.csv` | 전체 합본 |
| `data/summary.csv` | 게임별 요약 (total_reviews, 긍정/부정 수, 수집 수) |
| `raw/{app_id}/{날짜}/page_{n}.json` | API 응답 원본 (S3로 옮기기 전 로컬 보관) |
| `state/collect_state.sqlite` | cursor + 중복 제거 상태 |
| `logs/collect_{시각}.log` | 실행 로그 |

CSV는 UTF-8 BOM 인코딩 (Excel에서 한글 정상 표시).

## 설정 변경

`config.py`를 수정합니다.

```python
LANGUAGE = "all"       # "koreana" 로 바꾸면 한국어만 수집
REQUEST_DELAY_SEC = (1.0, 2.0)
COUNT_PER_REQUEST = 100
```
