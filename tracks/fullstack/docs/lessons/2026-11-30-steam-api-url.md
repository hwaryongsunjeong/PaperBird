---
issue: 35
date: 2026-11-30
level: L0
---

# Steam IUserReviewsService API 도메인 오류

## 사건

`PaperBird_유저반응모니터링_수집데이터.md`에 API 도메인이 명시되지 않았고, 직관적으로 `store.steampowered.com/IUserReviewsService/GetAppReviews/v1/`을 사용했다. 실제로는 Steam 스토어 홈 HTML(HTTP 200)이 반환되어 JSON 파싱 오류가 발생했다.

## 올바른 URL

```
https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/
```

## 추가 발견

스펙 문서에 "지원 종료 예정"으로 표기된 `/appreviews` 엔드포인트는 이미 HTML을 반환하고 있어 사실상 종료된 상태다.

## 적용 규칙

Steam Web API(IUserReviewsService 포함)는 `api.steampowered.com`을 사용한다. `store.steampowered.com`은 스토어 웹 페이지 전용이다. API 엔드포인트는 반드시 단건 호출로 JSON 응답을 확인한 뒤 전체 수집으로 진행한다.
