"""
=============================================================================
 Step 6: ABSA (Aspect-Based Sentiment Analysis) 파이프라인
=============================================================================

지금까지 배운 것: 리뷰 전체가 "추천" or "비추천" (문서 단위 감성 분석)

ABSA는 한 단계 더 나아감:
  리뷰 안의 "어떤 측면(aspect)에 대해 어떤 감정인지" 분석

  예: "The graphics are stunning but the gameplay is boring"
  → graphics: 긍정 ✓
  → gameplay: 부정 ✗

이것이 PaperBird의 핵심 AI 파이프라인에 해당합니다.
게임 리뷰에서 그래픽, 스토리, 가격, 버그 등 각 측면별 감성을 추출합니다.

이 스크립트에서 배우는 것:
  1) ABSA 개념 — Aspect Extraction + Sentiment Classification
  2) 규칙 기반 ABSA (키워드 사전 방식)
  3) Zero-shot 분류로 ABSA 구현
  4) 결과 집계 및 시각화
  5) 실전 분석 파이프라인

실행: python step6_absa_pipeline.py
      (../ai/absa/crawler/data/reviews_all.csv 사용)
=============================================================================
"""

import re
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from collections import defaultdict, Counter

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 1. 게임 리뷰의 주요 "관점(Aspect)" 정의
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# ABSA의 핵심: "어떤 관점들이 있는가?"
# 게임 리뷰에서 사람들이 주로 이야기하는 측면들:

ASPECT_KEYWORDS = {
    # 관점 이름: [관련 키워드들]
    # → 리뷰에 이 키워드가 있으면 해당 관점에 대한 의견으로 간주

    "gameplay": [
        "gameplay", "mechanics", "combat", "fighting", "controls",
        "movement", "battle", "skill", "difficulty", "challenging",
        "bosses", "enemies", "weapons", "abilities", "progression",
        "grinding", "grind", "repetitive", "balanced",
    ],
    "graphics": [
        "graphics", "visual", "art", "animation", "texture",
        "resolution", "fps", "framerate", "frame rate", "render",
        "beautiful", "ugly", "pixel", "aesthetic", "style",
    ],
    "story": [
        "story", "narrative", "plot", "character", "dialogue",
        "writing", "lore", "ending", "quest", "campaign",
        "protagonist", "villain", "emotional", "immersive",
    ],
    "performance": [
        "performance", "lag", "crash", "bug", "glitch", "freeze",
        "optimization", "loading", "fps drop", "stuttering",
        "stable", "unstable", "broken", "fix", "patch", "update",
    ],
    "price": [
        "price", "worth", "value", "expensive", "cheap", "money",
        "cost", "dollar", "sale", "discount", "free", "dlc",
        "microtransaction", "pay", "overpriced", "bargain",
    ],
    "sound": [
        "sound", "music", "audio", "soundtrack", "voice",
        "acting", "effect", "ambient", "noise", "ost",
    ],
    "multiplayer": [
        "multiplayer", "co-op", "coop", "online", "pvp", "pve",
        "matchmaking", "server", "lobby", "team", "squad",
        "competitive", "ranked", "player base", "community",
    ],
}

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 2. 감성 키워드 사전
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 감성 판단을 위한 키워드 사전
# 간단하지만 의외로 잘 작동하는 방법 (특히 도메인 특화 사전이면)

POSITIVE_WORDS = {
    "amazing", "awesome", "beautiful", "best", "brilliant",
    "enjoy", "excellent", "fantastic", "fun", "good", "great",
    "incredible", "love", "masterpiece", "nice", "outstanding",
    "perfect", "recommend", "smooth", "solid", "stunning",
    "superb", "wonderful", "worth",
}

NEGATIVE_WORDS = {
    "awful", "bad", "boring", "broken", "buggy", "crash",
    "disappointing", "disgusting", "dull", "frustrating", "garbage",
    "glitch", "hate", "horrible", "laggy", "mediocre", "mess",
    "overpriced", "poor", "refund", "repetitive", "terrible",
    "trash", "unplayable", "waste", "worse", "worst",
}

# 부정어: 감성을 뒤집는 단어 ("not good" → 부정)
NEGATION_WORDS = {"not", "no", "never", "dont", "doesn", "wasn", "isn", "aren",
                  "couldn", "wouldn", "shouldn", "hardly", "barely", "neither"}

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 3. 규칙 기반 ABSA 엔진
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 작동 방식:
# 1) 리뷰를 문장 단위로 분리
# 2) 각 문장에서 관점 키워드 찾기 → 어떤 관점에 대한 의견인지 판별
# 3) 같은 문장에서 감성 키워드 찾기 → 긍정/부정 판단
# 4) 부정어가 감성 키워드 앞에 있으면 감성 뒤집기


def split_sentences(text: str) -> list[str]:
    """텍스트를 문장 단위로 분리"""
    # 간단한 규칙: 마침표, 느낌표, 물음표, 줄바꿈으로 분리
    sentences = re.split(r'[.!?\n]+', text)
    return [s.strip().lower() for s in sentences if len(s.strip()) > 5]


def analyze_sentence(sentence: str) -> list[dict]:
    """한 문장에서 관점별 감성을 추출"""
    words = sentence.split()
    results = []

    # 1) 이 문장이 어떤 관점에 대한 것인지 확인
    detected_aspects = []
    for aspect, keywords in ASPECT_KEYWORDS.items():
        for kw in keywords:
            if kw in sentence:
                detected_aspects.append(aspect)
                break

    if not detected_aspects:
        return []

    # 2) 감성 점수 계산
    pos_count = 0
    neg_count = 0
    negated = False

    for i, word in enumerate(words):
        # 부정어 체크: 다음 3단어 내의 감성을 뒤집음
        if word in NEGATION_WORDS:
            negated = True
            continue

        if word in POSITIVE_WORDS:
            if negated:
                neg_count += 1
                negated = False
            else:
                pos_count += 1
        elif word in NEGATIVE_WORDS:
            if negated:
                pos_count += 1
                negated = False
            else:
                neg_count += 1
        else:
            # 부정어 효과는 3단어까지만 유지
            if negated and i > 0:
                negated = False

    # 3) 감성 결정
    if pos_count > neg_count:
        sentiment = "positive"
        score = pos_count / (pos_count + neg_count)
    elif neg_count > pos_count:
        sentiment = "negative"
        score = neg_count / (pos_count + neg_count)
    else:
        sentiment = "neutral"
        score = 0.5

    for aspect in detected_aspects:
        results.append({
            "aspect": aspect,
            "sentiment": sentiment,
            "score": score,
            "evidence": sentence[:100],
        })

    return results


def analyze_review(text: str) -> list[dict]:
    """리뷰 전체에 대한 ABSA 수행"""
    if not isinstance(text, str):
        return []
    sentences = split_sentences(text)
    all_results = []
    for sent in sentences:
        all_results.extend(analyze_sentence(sent))
    return all_results


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 4. 테스트
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("=" * 60)
print("  ABSA 테스트")
print("=" * 60)

test_reviews = [
    "The graphics are absolutely stunning and beautiful. "
    "However, the gameplay is repetitive and boring. "
    "The story was amazing, one of the best I've experienced. "
    "The price is a bit expensive for what you get.",

    "Terrible performance, constant crashes and lag. "
    "But the soundtrack is incredible, love every track. "
    "The combat mechanics are smooth and satisfying.",
]

for i, review in enumerate(test_reviews):
    print(f"\n  리뷰 {i+1}:")
    print(f"  {review[:100]}...")
    results = analyze_review(review)
    for r in results:
        icon = "✓" if r["sentiment"] == "positive" else "✗" if r["sentiment"] == "negative" else "−"
        print(f"    [{icon}] {r['aspect']:<15} → {r['sentiment']:<10} (신뢰도 {r['score']:.2f})")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 5. 전체 데이터셋에 ABSA 적용
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

DATA_PATH = "../ai/absa/crawler/data/reviews_all.csv"
df = pd.read_csv(DATA_PATH, encoding="utf-8-sig")
df["voted_up"] = df["voted_up"].astype(str).str.strip().map({"True": 1, "False": 0})

# 영어 리뷰만 (규칙 기반은 영어 사전 사용)
df_en = df[df["language"] == "english"].copy()

print("=" * 60)
print(f"  전체 데이터 ABSA 분석 ({len(df_en):,}건)")
print("=" * 60)

# 분석 실행
all_absa_results = []
for idx, row in df_en.iterrows():
    results = analyze_review(row["review_text"])
    for r in results:
        r["app_id"] = row["app_id"]
        r["review_id"] = row["review_id"]
        r["voted_up"] = row["voted_up"]
    all_absa_results.extend(results)

absa_df = pd.DataFrame(all_absa_results)
print(f"  추출된 관점-감성 쌍: {len(absa_df):,}건")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 6. 결과 집계 — 관점별 감성 분포
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("=" * 60)
print("  관점별 감성 분포")
print("=" * 60)

aspect_summary = absa_df.groupby(["aspect", "sentiment"]).size().unstack(fill_value=0)

for aspect in ASPECT_KEYWORDS:
    if aspect in aspect_summary.index:
        row = aspect_summary.loc[aspect]
        total = row.sum()
        pos = row.get("positive", 0)
        neg = row.get("negative", 0)
        neu = row.get("neutral", 0)
        pos_pct = pos / max(total, 1) * 100
        neg_pct = neg / max(total, 1) * 100
        print(f"  {aspect:<15} 총 {total:>6,}건 | "
              f"긍정 {pos:>5,} ({pos_pct:>5.1f}%) | "
              f"부정 {neg:>5,} ({neg_pct:>5.1f}%) | "
              f"중립 {neu:>5,}")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 7. 시각화 — 관점별 감성 차트
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

fig, axes = plt.subplots(1, 2, figsize=(16, 7))

# 7-1) 관점별 감성 비율 (Stacked Bar)
aspects_order = aspect_summary.sum(axis=1).sort_values(ascending=True).index
colors = {"positive": "#4CAF50", "negative": "#F44336", "neutral": "#9E9E9E"}

for sent in ["negative", "neutral", "positive"]:
    if sent in aspect_summary.columns:
        values = [aspect_summary.loc[a].get(sent, 0) for a in aspects_order]
        axes[0].barh(range(len(aspects_order)), values,
                     label=sent, color=colors[sent], alpha=0.8)

axes[0].set_yticks(range(len(aspects_order)))
axes[0].set_yticklabels(aspects_order)
axes[0].set_xlabel("리뷰 수")
axes[0].set_title("관점별 감성 분포")
axes[0].legend()

# 7-2) 관점별 긍정 비율 (추천/비추천 리뷰 비교)
aspects_list = list(ASPECT_KEYWORDS.keys())
pos_review_rates = []
neg_review_rates = []

for aspect in aspects_list:
    aspect_data = absa_df[absa_df["aspect"] == aspect]

    pos_reviews = aspect_data[aspect_data["voted_up"] == 1]
    neg_reviews = aspect_data[aspect_data["voted_up"] == 0]

    if len(pos_reviews) > 0:
        pos_rate = (pos_reviews["sentiment"] == "positive").mean()
    else:
        pos_rate = 0
    if len(neg_reviews) > 0:
        neg_rate = (neg_reviews["sentiment"] == "positive").mean()
    else:
        neg_rate = 0

    pos_review_rates.append(pos_rate)
    neg_review_rates.append(neg_rate)

x = np.arange(len(aspects_list))
width = 0.35

axes[1].bar(x - width/2, pos_review_rates, width, label="추천 리뷰", color="#4CAF50", alpha=0.8)
axes[1].bar(x + width/2, neg_review_rates, width, label="비추천 리뷰", color="#F44336", alpha=0.8)
axes[1].set_xticks(x)
axes[1].set_xticklabels(aspects_list, rotation=30, ha="right")
axes[1].set_ylabel("긍정 비율")
axes[1].set_title("추천/비추천 리뷰의 관점별 긍정 비율")
axes[1].legend()
axes[1].set_ylim(0, 1)

plt.tight_layout()
plt.savefig("step6_absa_results.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step6_absa_results.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 8. 게임별 ABSA 분석
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 게임별로 어떤 관점이 강점/약점인지 파악
# → PaperBird의 "리스크 스코어링"에 활용 가능

print("=" * 60)
print("  게임별 ABSA 요약 (상위 5개 게임)")
print("=" * 60)

# 게임 이름 매핑
app_ids_df = pd.read_csv("../ai/absa/crawler/app_ids.csv", encoding="utf-8-sig")
id_to_name = dict(zip(app_ids_df["app_id"], app_ids_df["game_name"]))

top_games = absa_df["app_id"].value_counts().head(5).index

for app_id in top_games:
    game_name = id_to_name.get(app_id, str(app_id))
    game_data = absa_df[absa_df["app_id"] == app_id]

    print(f"\n  🎮 {game_name} (app_id={app_id})")
    print(f"  {'관점':<15} {'긍정':>6} {'부정':>6} {'긍정률':>8}")
    print(f"  {'─'*40}")

    for aspect in ASPECT_KEYWORDS:
        asp_data = game_data[game_data["aspect"] == aspect]
        if len(asp_data) == 0:
            continue
        pos = (asp_data["sentiment"] == "positive").sum()
        neg = (asp_data["sentiment"] == "negative").sum()
        total = len(asp_data)
        rate = pos / max(total, 1) * 100
        bar = "█" * int(rate / 5) + "░" * (20 - int(rate / 5))
        print(f"  {aspect:<15} {pos:>6} {neg:>6} {rate:>7.1f}% {bar}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 9. 결과 저장
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

absa_df.to_csv("absa_results.csv", index=False, encoding="utf-8-sig")
print(f"\n  ABSA 결과 저장: absa_results.csv ({len(absa_df):,}건)")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 10. 다음 단계 가이드
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print()
print("=" * 60)
print("  전체 학습 완료!")
print("=" * 60)
print("""
  지금까지 배운 것:
  ┌────────────────────────────────────────────────────────┐
  │ Step 1: EDA           → 데이터 이해                     │
  │ Step 2: 전처리         → 텍스트를 ML이 이해할 수 있게     │
  │ Step 3: 전통 ML        → TF-IDF + LR/SVM/RF            │
  │ Step 4: 딥러닝         → LSTM + Word Embedding          │
  │ Step 5: Transformer   → BERT Fine-tuning               │
  │ Step 6: ABSA          → 관점 기반 감성 분석              │
  └────────────────────────────────────────────────────────┘

  PaperBird에서 활용하는 방법:
  ┌────────────────────────────────────────────────────────┐
  │ 1) ABSA 결과 → 리스크 스코어 계산                       │
  │    - 관점별 부정 비율이 높으면 위험도 ↑                   │
  │    - performance 부정 비율 60% 이상 → "기술 리스크"       │
  │                                                        │
  │ 2) RAG 연동 → 근거 기반 보고서 생성                      │
  │    - "이 게임의 그래픽 평가는?" → 관련 리뷰 검색          │
  │    - ABSA 결과 + 원본 리뷰 = 근거 있는 요약              │
  │                                                        │
  │ 3) LLM-Judge → ABSA 품질 평가                          │
  │    - 규칙 기반 결과 vs LLM 결과 비교                     │
  │    - 일치율로 ABSA 엔진의 신뢰도 측정                    │
  └────────────────────────────────────────────────────────┘

  더 나아가려면:
  - 규칙 기반 → Transformer 기반 ABSA (pyabsa 라이브러리)
  - 한국어 ABSA: KoBERT + 한국어 감성 사전
  - 실시간 파이프라인: FastAPI + 모델 서빙
""")
