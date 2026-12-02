"""
=============================================================================
 Step 1b: 댓글 언어 감성 분류 (Text Sentiment Classification)
=============================================================================

voted_up(추천 버튼)과 별개로, 리뷰 텍스트 자체의 감성을 분석합니다.

3가지 감성 분류를 모두 수행:
  1) 한국어 리뷰 감성 분류 — 다국어 모델(XLM-RoBERTa 기반) 사용
  2) 텍스트 자체 감성 분석 — voted_up과 비교해서 불일치 케이스 발견
  3) 문장 단위 세분화 — "그래픽은 좋은데 버그가 많다" → 긍정 + 부정

사전학습 모델을 사용하므로 별도 학습 데이터 없이 바로 적용 가능합니다.

실행: python3 step1b_sentiment_classification.py
=============================================================================
"""

import pandas as pd
import numpy as np
import re
import glob
import matplotlib.pyplot as plt
from pathlib import Path

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Hugging Face의 pipeline: 사전학습 모델을 한 줄로 사용할 수 있는 고수준 API
#
# pipeline("sentiment-analysis") 한 줄이면:
#   1) 토크나이저 로드 (텍스트 → 토큰 ID)
#   2) 모델 로드 (토큰 ID → 예측)
#   3) 후처리 (예측 → 사람이 읽을 수 있는 결과)
# 를 모두 자동으로 해줍니다.
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

from transformers import pipeline

import torch

# 디바이스 자동 감지: MPS(Apple Silicon) > CUDA(NVIDIA) > CPU
if torch.backends.mps.is_available():
    device_id = "mps"
elif torch.cuda.is_available():
    device_id = 0      # CUDA 디바이스 번호
else:
    device_id = -1      # CPU
print(f"디바이스: {device_id}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 1. 데이터 로드 — 영어 + 한국어 모두
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

DATA_DIR = Path("../ai/absa/crawler/data")

# 영어 리뷰 (reviews_all.csv)
df_en = pd.read_csv(DATA_DIR / "reviews_all.csv", encoding="utf-8-sig")
df_en["voted_up"] = df_en["voted_up"].astype(str).str.strip().map({"True": 1, "False": 0})
print(f"영어 리뷰: {len(df_en):,}건")

# 한국어 리뷰 (web_reviews_*.csv 파일들에서 koreana만 추출)
ko_frames = []
for f in sorted(glob.glob(str(DATA_DIR / "web_reviews_*.csv"))):
    tmp = pd.read_csv(f, encoding="utf-8-sig")
    if "language" in tmp.columns:
        ko_part = tmp[tmp["language"] == "koreana"]
        if len(ko_part) > 0:
            ko_frames.append(ko_part)

if ko_frames:
    df_ko = pd.concat(ko_frames, ignore_index=True)
    df_ko["voted_up"] = df_ko["voted_up"].astype(str).str.strip().map({"True": 1, "False": 0})
else:
    df_ko = pd.DataFrame()
print(f"한국어 리뷰: {len(df_ko):,}건")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 2. 감성 분석 모델 로드
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 모델: nlptown/bert-base-multilingual-uncased-sentiment
#
# 왜 이 모델인가?
# - 다국어 지원: 영어, 한국어, 독일어, 프랑스어, 스페인어, 네덜란드어
# - 5단계 감성: 1점(매우 부정) ~ 5점(매우 긍정)
# - 리뷰 데이터로 학습됨 → 게임 리뷰에도 잘 맞음
# - 한국어 형태소 분석기 불필요 (서브워드 토큰화 사용)
#
# 한국어 처리 원리:
#   "재밌는 게임" → 서브워드 토큰: ["재", "##밌", "##는", "게", "##임"]
#   → 각 토큰의 임베딩을 조합해서 문장 의미 파악

print("=" * 60)
print("  모델 로딩 중... (최초 실행 시 다운로드)")
print("=" * 60)

sentiment_model = pipeline(
    "sentiment-analysis",
    model="nlptown/bert-base-multilingual-uncased-sentiment",
    device=device_id,
    truncation=True,     # 512 토큰 초과 시 잘라냄
    max_length=512,
)

print("  모델 로드 완료!")
print()


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 유틸리티 함수
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


def predict_sentiment(text: str) -> dict:
    """
    텍스트의 감성을 예측합니다.

    모델 출력: {"label": "4 stars", "score": 0.85}
    변환 후:
      stars: 1~5 (1=매우 부정, 5=매우 긍정)
      label: "positive" / "negative" / "neutral"
      confidence: 모델의 확신도 (0~1)

    분류 기준:
      4~5점 → positive (긍정)
      3점   → neutral  (중립)
      1~2점 → negative (부정)
    """
    if not isinstance(text, str) or len(text.strip()) < 3:
        return {"stars": 3, "label": "neutral", "confidence": 0.0}

    # 텍스트가 너무 길면 앞부분만 사용 (토크나이저의 512 제한보다 넉넉하게)
    text = text[:1000]

    result = sentiment_model(text)[0]
    stars = int(result["label"].split()[0])
    confidence = result["score"]

    if stars >= 4:
        label = "positive"
    elif stars <= 2:
        label = "negative"
    else:
        label = "neutral"

    return {"stars": stars, "label": label, "confidence": confidence}


def split_sentences(text: str) -> list[str]:
    """
    텍스트를 문장 단위로 분리합니다.
    영어와 한국어 모두 처리 가능합니다.

    분리 기준: 마침표, 물음표, 느낌표, 줄바꿈
    최소 길이 10자 이상인 문장만 반환 (너무 짧으면 감성 판단 불가)
    """
    if not isinstance(text, str):
        return []
    sentences = re.split(r'[.!?\n]+', text)
    return [s.strip() for s in sentences if len(s.strip()) >= 10]


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 3. [기능 1] 한국어 리뷰 감성 분류
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 한국어 리뷰를 다국어 BERT 모델로 감성 분류합니다.
# 한국어 전용 모델(KoBERT 등)이 아닌 다국어 모델을 쓰는 이유:
# - 설치/설정이 간단 (별도 형태소 분석기 불필요)
# - 영어와 한국어를 같은 모델로 처리 가능
# - 성능도 충분히 좋음 (특히 리뷰 도메인)

print("=" * 60)
print("  [1/3] 한국어 리뷰 감성 분류")
print("=" * 60)

if len(df_ko) > 0:
    # 먼저 샘플 10건으로 결과를 확인합니다
    ko_samples = df_ko.sample(min(10, len(df_ko)), random_state=42)

    print("\n  한국어 리뷰 감성 분석 샘플:")
    print(f"  {'감성':<10} {'별점':>4} {'확신도':>6}  리뷰")
    print(f"  {'─'*70}")

    for _, row in ko_samples.iterrows():
        text = str(row["review_text"])
        result = predict_sentiment(text)
        voted = "추천" if row.get("voted_up") == 1 else "비추"
        print(f"  {result['label']:<10} {result['stars']}점 {result['confidence']:.2f}  "
              f"[{voted}] {text[:55]}...")

    # 전체 한국어 리뷰 분석
    print(f"\n  전체 한국어 리뷰 {len(df_ko):,}건 분석 중...")
    ko_results = []
    for i, (_, row) in enumerate(df_ko.iterrows()):
        text = str(row["review_text"])
        result = predict_sentiment(text)
        ko_results.append(result)
        if (i + 1) % 500 == 0:
            print(f"    {i+1:,}/{len(df_ko):,} 완료...")

    df_ko["text_sentiment"] = [r["label"] for r in ko_results]
    df_ko["text_stars"] = [r["stars"] for r in ko_results]
    df_ko["text_confidence"] = [r["confidence"] for r in ko_results]

    # 집계
    print(f"\n  한국어 리뷰 감성 분포:")
    for label in ["positive", "neutral", "negative"]:
        cnt = (df_ko["text_sentiment"] == label).sum()
        pct = cnt / len(df_ko) * 100
        bar = "█" * int(pct / 2)
        print(f"    {label:<10} {cnt:>6,}건 ({pct:>5.1f}%) {bar}")

    # voted_up(추천 버튼)과 텍스트 감성이 얼마나 일치하는지 확인
    # 불일치가 많으면 → 사람들이 추천은 눌렀지만 불만도 있다는 뜻
    if "voted_up" in df_ko.columns:
        ko_agree = ((df_ko["voted_up"] == 1) & (df_ko["text_sentiment"] == "positive")) | \
                   ((df_ko["voted_up"] == 0) & (df_ko["text_sentiment"] == "negative"))
        agree_rate = ko_agree.sum() / len(df_ko) * 100
        print(f"\n  voted_up과 텍스트 감성 일치율: {agree_rate:.1f}%")
else:
    print("  한국어 리뷰 데이터가 없습니다.")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 4. [기능 2] 영어 리뷰 텍스트 감성 분석 (voted_up과 비교)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 핵심 질문: "추천 버튼과 실제 텍스트의 감성이 일치하는가?"
#
# 불일치 케이스가 중요한 이유:
# - 추천인데 부정적 텍스트 → "좋아하지만 불만도 있다" (개선 포인트 발견)
# - 비추천인데 긍정적 텍스트 → "원래 좋았는데 망했다" (이탈 원인 발견)

print("=" * 60)
print("  [2/3] 영어 리뷰 텍스트 감성 분석")
print("=" * 60)

# 전체 29,000건을 분석하면 오래 걸리므로 2,000건 샘플링
EN_SAMPLE_SIZE = 2000
df_en_sample = df_en.dropna(subset=["review_text"]).sample(
    min(EN_SAMPLE_SIZE, len(df_en)), random_state=42
)

print(f"  영어 리뷰 {len(df_en_sample):,}건 샘플 분석 중...")
en_results = []
for i, (_, row) in enumerate(df_en_sample.iterrows()):
    text = str(row["review_text"])
    result = predict_sentiment(text)
    en_results.append(result)
    if (i + 1) % 500 == 0:
        print(f"    {i+1:,}/{len(df_en_sample):,} 완료...")

df_en_sample["text_sentiment"] = [r["label"] for r in en_results]
df_en_sample["text_stars"] = [r["stars"] for r in en_results]
df_en_sample["text_confidence"] = [r["confidence"] for r in en_results]

# 텍스트 감성 분포
print(f"\n  영어 리뷰 텍스트 감성 분포:")
for label in ["positive", "neutral", "negative"]:
    cnt = (df_en_sample["text_sentiment"] == label).sum()
    pct = cnt / len(df_en_sample) * 100
    bar = "█" * int(pct / 2)
    print(f"    {label:<10} {cnt:>6,}건 ({pct:>5.1f}%) {bar}")

# 크로스탭: voted_up × 텍스트 감성
# 이 표를 보면 추천 버튼과 텍스트 감성의 관계를 한눈에 파악 가능
print(f"\n  voted_up vs 텍스트 감성 크로스탭:")
cross = pd.crosstab(
    df_en_sample["voted_up"].map({1: "추천(voted_up)", 0: "비추천(voted_up)"}),
    df_en_sample["text_sentiment"],
    margins=True,
)
print(cross.to_string())
print()

# 불일치 케이스 — 가장 흥미로운 데이터
mismatch_pos = df_en_sample[
    (df_en_sample["voted_up"] == 1) & (df_en_sample["text_sentiment"] == "negative")
]
mismatch_neg = df_en_sample[
    (df_en_sample["voted_up"] == 0) & (df_en_sample["text_sentiment"] == "positive")
]

print(f"  불일치 케이스:")
print(f"    추천인데 부정 텍스트: {len(mismatch_pos)}건")
print(f"    비추천인데 긍정 텍스트: {len(mismatch_neg)}건")

if len(mismatch_pos) > 0:
    print(f"\n  [추천인데 부정적 텍스트] 샘플:")
    for _, row in mismatch_pos.head(3).iterrows():
        print(f"    -> {str(row['review_text'])[:120]}...")

if len(mismatch_neg) > 0:
    print(f"\n  [비추천인데 긍정적 텍스트] 샘플:")
    for _, row in mismatch_neg.head(3).iterrows():
        print(f"    -> {str(row['review_text'])[:120]}...")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 5. [기능 3] 문장 단위 감성 세분화
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 하나의 리뷰가 100% 긍정이거나 100% 부정인 경우는 드물다.
# 대부분의 리뷰는 "이건 좋고, 저건 나쁘고" 식으로 혼합되어 있다.
#
# 문장 단위 분석을 하면:
# - 어떤 부분이 칭찬이고 어떤 부분이 불만인지 분리 가능
# - ABSA(관점 기반 분석)의 기초가 됨
# - 더 정확한 리스크 스코어링 가능


def analyze_sentences(text: str) -> dict:
    """
    리뷰를 문장별로 분리해서 각각 감성 분석합니다.

    반환값:
      sentences: [{text, sentiment, stars, confidence}, ...]
      mixed: True면 긍정+부정이 섞여있음
      summary: "mostly_positive" / "mostly_negative" / "mixed" / "neutral"
    """
    sentences = split_sentences(text)
    if not sentences:
        return {"sentences": [], "mixed": False, "summary": "unknown"}

    results = []
    for sent in sentences[:10]:  # 최대 10문장 (너무 많으면 느려짐)
        pred = predict_sentiment(sent)
        results.append({
            "text": sent[:100],
            "sentiment": pred["label"],
            "stars": pred["stars"],
            "confidence": pred["confidence"],
        })

    # 긍정과 부정이 모두 있으면 "혼합 감성"
    sentiments = set(r["sentiment"] for r in results)
    mixed = "positive" in sentiments and "negative" in sentiments

    pos_count = sum(1 for r in results if r["sentiment"] == "positive")
    neg_count = sum(1 for r in results if r["sentiment"] == "negative")

    if pos_count > neg_count:
        summary = "mostly_positive"
    elif neg_count > pos_count:
        summary = "mostly_negative"
    elif mixed:
        summary = "mixed"
    else:
        summary = "neutral"

    return {"sentences": results, "mixed": mixed, "summary": summary}


# 한국어 문장 단위 분석 샘플
print("=" * 60)
print("  [3/3] 문장 단위 감성 세분화")
print("=" * 60)

print("\n  [한국어] 문장 단위 분석 샘플:")
if len(df_ko) > 0:
    long_ko = df_ko[df_ko["review_text"].astype(str).str.len() > 100]
    if len(long_ko) > 0:
        ko_sentence_samples = long_ko.sample(min(5, len(long_ko)), random_state=42)
        for _, row in ko_sentence_samples.iterrows():
            text = str(row["review_text"])
            analysis = analyze_sentences(text)
            voted = "추천" if row.get("voted_up") == 1 else "비추"
            print(f"\n  [{voted}] {text[:80]}...")
            if analysis["mixed"]:
                print(f"    >> 혼합 감성 발견! (긍정+부정)")
            for s in analysis["sentences"]:
                mark = {"positive": "[+]", "negative": "[-]", "neutral": "[=]"}[s["sentiment"]]
                print(f"    {mark} [{s['sentiment']:<9} {s['stars']}점] {s['text']}")

# 영어 문장 단위 분석 샘플
print("\n  [영어] 문장 단위 분석 샘플:")
long_en = df_en[df_en["review_text"].astype(str).str.len() > 200].dropna(subset=["review_text"])
en_sentence_samples = long_en.sample(min(5, len(long_en)), random_state=42)
for _, row in en_sentence_samples.iterrows():
    text = str(row["review_text"])
    analysis = analyze_sentences(text)
    voted = "추천" if row.get("voted_up") == 1 else "비추"
    print(f"\n  [{voted}] {text[:80]}...")
    if analysis["mixed"]:
        print(f"    >> 혼합 감성 발견! (긍정+부정)")
    for s in analysis["sentences"]:
        mark = {"positive": "[+]", "negative": "[-]", "neutral": "[=]"}[s["sentiment"]]
        print(f"    {mark} [{s['sentiment']:<9} {s['stars']}점] {s['text']}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 6. 혼합 감성 리뷰 비율 집계
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("\n" + "=" * 60)
print("  혼합 감성 리뷰 비율 분석 (영어, 200자 이상)")
print("=" * 60)

long_en_sample = long_en.sample(min(500, len(long_en)), random_state=42)
summary_counts = {"mostly_positive": 0, "mostly_negative": 0, "mixed": 0, "neutral": 0, "unknown": 0}

for _, row in long_en_sample.iterrows():
    analysis = analyze_sentences(str(row["review_text"]))
    summary_counts[analysis["summary"]] = summary_counts.get(analysis["summary"], 0) + 1

mixed_count = summary_counts.get("mixed", 0)
print(f"  분석 대상: {len(long_en_sample)}건")
print(f"  혼합 감성 리뷰: {mixed_count}건 ({mixed_count/len(long_en_sample)*100:.1f}%)")
print(f"\n  리뷰 감성 요약:")
for summary, cnt in sorted(summary_counts.items(), key=lambda x: -x[1]):
    pct = cnt / len(long_en_sample) * 100
    bar = "█" * int(pct / 2)
    print(f"    {summary:<20} {cnt:>5}건 ({pct:>5.1f}%) {bar}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 7. 시각화
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

fig, axes = plt.subplots(2, 2, figsize=(14, 11))

# 7-1) 영어: voted_up vs 텍스트 감성
cross_data = pd.crosstab(
    df_en_sample["voted_up"].map({1: "Thumbs Up", 0: "Thumbs Down"}),
    df_en_sample["text_sentiment"],
    normalize="index",
)
cross_data.plot(kind="bar", stacked=True, ax=axes[0][0],
                color=["#dc2626", "#9e9e9e", "#16a34a"])
axes[0][0].set_title("English: voted_up vs Text Sentiment")
axes[0][0].set_ylabel("Ratio")
axes[0][0].set_xticklabels(axes[0][0].get_xticklabels(), rotation=0)
axes[0][0].legend(title="Text Sentiment")

# 7-2) 한국어 감성 분포
if len(df_ko) > 0 and "text_sentiment" in df_ko.columns:
    ko_counts = df_ko["text_sentiment"].value_counts()
    colors_map = {"positive": "#16a34a", "neutral": "#9e9e9e", "negative": "#dc2626"}
    ko_colors = [colors_map.get(l, "#999") for l in ko_counts.index]
    axes[0][1].pie(ko_counts.values, labels=ko_counts.index, colors=ko_colors,
                   autopct="%1.1f%%", startangle=90)
    axes[0][1].set_title(f"Korean Reviews Sentiment (n={len(df_ko):,})")
else:
    axes[0][1].text(0.5, 0.5, "No Korean data", ha="center", va="center")
    axes[0][1].set_title("Korean Reviews Sentiment")

# 7-3) 별점 분포 (영어)
star_counts = df_en_sample["text_stars"].value_counts().sort_index()
star_colors = ["#dc2626", "#f97316", "#eab308", "#84cc16", "#16a34a"]
axes[1][0].bar(star_counts.index, star_counts.values, color=star_colors)
axes[1][0].set_xlabel("Stars (1=Very Negative, 5=Very Positive)")
axes[1][0].set_ylabel("Count")
axes[1][0].set_title("English: Text Sentiment Star Distribution")
axes[1][0].set_xticks([1, 2, 3, 4, 5])

# 7-4) 혼합 감성 비율
summary_labels = list(summary_counts.keys())
summary_values = list(summary_counts.values())
sc = {"mostly_positive": "#16a34a", "mostly_negative": "#dc2626",
      "mixed": "#f97316", "neutral": "#9e9e9e", "unknown": "#d4d4d4"}
axes[1][1].bar(summary_labels, summary_values,
               color=[sc.get(l, "#999") for l in summary_labels])
axes[1][1].set_title("Sentence-Level Sentiment (Long Reviews)")
axes[1][1].set_ylabel("Count")
axes[1][1].tick_params(axis="x", rotation=20)

plt.tight_layout()
plt.savefig("step1b_sentiment_classification.png", dpi=150, bbox_inches="tight")
plt.close()
print("\n  -> step1b_sentiment_classification.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 8. 결과 CSV 저장
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 영어
save_cols = ["review_id", "app_id", "review_text", "voted_up",
             "text_sentiment", "text_stars", "text_confidence", "language"]
df_en_sample[[c for c in save_cols if c in df_en_sample.columns]].to_csv(
    "sentiment_english.csv", index=False, encoding="utf-8-sig"
)
print(f"  영어 감성 결과: sentiment_english.csv ({len(df_en_sample):,}건)")

# 한국어
if len(df_ko) > 0 and "text_sentiment" in df_ko.columns:
    df_ko[[c for c in save_cols if c in df_ko.columns]].to_csv(
        "sentiment_korean.csv", index=False, encoding="utf-8-sig"
    )
    print(f"  한국어 감성 결과: sentiment_korean.csv ({len(df_ko):,}건)")

print()
print("=" * 60)
print("  감성 분류 완료!")
print("=" * 60)
print("""
  수행한 분석:
  1) 한국어 리뷰 감성 분류 (다국어 BERT) -> sentiment_korean.csv
  2) 영어 리뷰 텍스트 감성 (voted_up 비교) -> sentiment_english.csv
  3) 문장 단위 세분화 (혼합 감성 탐지)

  다음 단계: step2_preprocessing.py
""")
