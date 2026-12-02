"""
=============================================================================
 Step 1: 탐색적 데이터 분석 (EDA - Exploratory Data Analysis)
=============================================================================

ML을 하기 전에 반드시 데이터를 이해해야 합니다.
"데이터를 모르면 모델도 모른다" — 이 단계를 건너뛰면 나중에 고생합니다.

이 스크립트에서 배우는 것:
  1) CSV 데이터 로드 및 기본 구조 파악
  2) 결측치/이상치 확인
  3) 타겟 변수(voted_up) 분포 확인
  4) 텍스트 길이 분석
  5) 게임별/시간별 리뷰 패턴 분석
  6) 워드클라우드로 핵심 키워드 시각화

실행: python step1_eda.py
=============================================================================
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from collections import Counter

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 1. 데이터 로드
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# pandas의 read_csv로 CSV 파일을 DataFrame(표 형태)으로 불러옵니다.
# encoding="utf-8-sig": 한글이 포함된 CSV를 읽을 때 BOM 처리
DATA_PATH = "../ai/absa/crawler/data/reviews_all.csv"
df = pd.read_csv(DATA_PATH, encoding="utf-8-sig")

# .shape: (행 수, 열 수) — 데이터의 크기를 한눈에 파악
print(f"📊 데이터 크기: {df.shape[0]:,}행 × {df.shape[1]}열")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 2. 기본 정보 확인
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# .info(): 각 컬럼의 타입, non-null 개수 → 결측치가 어디에 있는지 파악
print("=" * 60)
print("  컬럼 정보")
print("=" * 60)
df.info()
print()

# .head(): 처음 5행 출력 — 실제 데이터가 어떻게 생겼는지 확인
# ML에서 가장 먼저 할 일: "내 데이터가 뭔지 눈으로 보기"
print("=" * 60)
print("  처음 3행 미리보기")
print("=" * 60)
print(df.head(3).to_string())
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 3. 결측치 확인
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 결측치(빈 값)가 있으면 모델 학습에 문제가 생김
# .isnull().sum(): 각 컬럼별 결측치 개수
# 결측치 처리 방법: 삭제 / 대체(평균, 중앙값, 최빈값) / 별도 카테고리 처리
missing = df.isnull().sum()
missing_pct = (missing / len(df) * 100).round(2)
print("=" * 60)
print("  결측치 현황")
print("=" * 60)
for col in df.columns:
    if missing[col] > 0:
        print(f"  {col:<30} {missing[col]:>6}개 ({missing_pct[col]}%)")
if missing.sum() == 0:
    print("  결측치 없음! ✓")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 4. 타겟 변수 분석: voted_up (추천 여부)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# ML에서 "예측하고 싶은 것" = 타겟 변수 (y)
# 여기서는 voted_up이 True(추천) / False(비추천) → 이진 분류 문제
#
# 클래스 불균형 체크가 중요!
# 예: 추천 90%, 비추천 10%면 모델이 "무조건 추천"이라고만 해도 90% 정확도
#     → 이건 의미 없는 모델. 불균형을 어떻게 처리할지 미리 파악해야 함

print("=" * 60)
print("  타겟 변수 분포: voted_up (추천 여부)")
print("=" * 60)

# voted_up 컬럼이 문자열 "True"/"False"일 수 있으므로 변환
df["voted_up"] = df["voted_up"].astype(str).str.strip().map({"True": 1, "False": 0})

target_counts = df["voted_up"].value_counts()
target_pct = df["voted_up"].value_counts(normalize=True) * 100

print(f"  추천 (1): {target_counts.get(1, 0):>8,}건 ({target_pct.get(1, 0):.1f}%)")
print(f"  비추천(0): {target_counts.get(0, 0):>8,}건 ({target_pct.get(0, 0):.1f}%)")
print(f"  비율: 추천:비추천 = {target_pct.get(1, 0)/max(target_pct.get(0, 1), 0.01):.1f}:1")
print()

# 시각화: 막대 그래프
fig, axes = plt.subplots(1, 2, figsize=(12, 5))

# 4-1) 추천/비추천 비율 파이차트
axes[0].pie(
    target_counts.values,
    labels=["Positive (추천)", "Negative (비추천)"],
    autopct="%1.1f%%",         # 퍼센트 표시
    colors=["#4CAF50", "#F44336"],
    startangle=90
)
axes[0].set_title("추천 vs 비추천 비율")

# 4-2) 게임별 추천 비율
game_sentiment = df.groupby("app_id")["voted_up"].mean().sort_values()
axes[1].barh(
    range(len(game_sentiment)),
    game_sentiment.values,
    color=["#F44336" if v < 0.5 else "#4CAF50" for v in game_sentiment.values]
)
axes[1].set_yticks(range(len(game_sentiment)))
axes[1].set_yticklabels([str(aid) for aid in game_sentiment.index], fontsize=7)
axes[1].set_xlabel("추천 비율")
axes[1].set_title("게임별 추천 비율")
axes[1].axvline(x=0.5, color="gray", linestyle="--", alpha=0.5)

plt.tight_layout()
plt.savefig("step1_target_distribution.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step1_target_distribution.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 5. 텍스트 길이 분석
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 텍스트 길이는 ML 성능에 큰 영향을 줌
# - 너무 짧은 리뷰("good", "bad"): 정보가 부족
# - 너무 긴 리뷰: 계산 비용 증가, 패딩 낭비
# → 적절한 길이 범위를 찾아서 필터링하면 성능 향상 가능

df["text_length"] = df["review_text"].astype(str).str.len()     # 문자 수
df["word_count"] = df["review_text"].astype(str).str.split().str.len()  # 단어 수

print("=" * 60)
print("  텍스트 길이 통계")
print("=" * 60)
# .describe(): 평균, 중앙값, 최소/최대, 사분위수 등 한눈에 보여주는 함수
print(df[["text_length", "word_count"]].describe().round(1).to_string())
print()

# 추천/비추천별 텍스트 길이 비교
# → 비추천 리뷰가 보통 더 길다 (불만을 자세히 적는 경향)
print("=" * 60)
print("  추천/비추천별 평균 텍스트 길이")
print("=" * 60)
for label, name in [(1, "추천"), (0, "비추천")]:
    subset = df[df["voted_up"] == label]
    if len(subset) > 0:
        print(f"  {name}: 평균 {subset['text_length'].mean():.0f}자, "
              f"중앙값 {subset['text_length'].median():.0f}자, "
              f"평균 {subset['word_count'].mean():.0f}단어")
print()

# 시각화: 텍스트 길이 분포
fig, axes = plt.subplots(1, 2, figsize=(14, 5))

# 5-1) 전체 텍스트 길이 히스토그램
# 대부분의 리뷰가 짧고, 극소수만 매우 길다 → 로그 스케일 고려
axes[0].hist(df["word_count"].clip(upper=500), bins=50, color="#2196F3", alpha=0.7, edgecolor="white")
axes[0].set_xlabel("단어 수 (500 이상은 500으로 클리핑)")
axes[0].set_ylabel("리뷰 수")
axes[0].set_title("리뷰 길이 분포")

# 5-2) 추천/비추천별 비교 (박스 플롯)
# 박스 플롯: 중앙값, 사분위수, 이상치를 한눈에 보여줌
df_box = df[df["word_count"] <= 500].copy()
df_box["sentiment"] = df_box["voted_up"].map({1: "Positive", 0: "Negative"})
df_box.boxplot(column="word_count", by="sentiment", ax=axes[1])
axes[1].set_title("추천/비추천별 리뷰 길이")
axes[1].set_xlabel("감성")
axes[1].set_ylabel("단어 수")
plt.suptitle("")  # 자동 제목 제거

plt.tight_layout()
plt.savefig("step1_text_length.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step1_text_length.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 6. 수치형 변수 분석
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 텍스트 외에도 수치형 피처(feature)들이 있음
# 이것들도 모델의 입력으로 쓸 수 있음 → 텍스트 + 수치 멀티모달 모델
numeric_cols = ["votes_up", "votes_funny", "playtime_at_review",
                "playtime_forever", "author_num_reviews", "comment_count"]

print("=" * 60)
print("  수치형 변수 통계")
print("=" * 60)

for col in numeric_cols:
    if col in df.columns:
        # pd.to_numeric: 문자열을 숫자로 변환 (변환 불가한 값은 NaN)
        df[col] = pd.to_numeric(df[col], errors="coerce")
        vals = df[col].dropna()
        if len(vals) > 0:
            print(f"  {col:<25} 평균={vals.mean():>12,.1f}  "
                  f"중앙값={vals.median():>10,.1f}  "
                  f"최대={vals.max():>12,.1f}")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 7. 상관관계 분석
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 상관관계(correlation): 두 변수 사이의 선형 관계 강도 (-1 ~ 1)
# +1에 가까울수록 같이 증가, -1에 가까울수록 반대로 움직임, 0은 관계 없음
# → 어떤 피처가 타겟(voted_up)과 관련이 있는지 미리 파악

corr_cols = ["voted_up", "text_length", "word_count"] + numeric_cols
corr_df = df[corr_cols].apply(pd.to_numeric, errors="coerce")
correlation = corr_df.corr()

print("=" * 60)
print("  voted_up과의 상관관계 (높을수록 추천과 관련)")
print("=" * 60)
voted_up_corr = correlation["voted_up"].drop("voted_up").sort_values(ascending=False)
for feat, corr_val in voted_up_corr.items():
    bar = "█" * int(abs(corr_val) * 50)
    sign = "+" if corr_val > 0 else "-"
    print(f"  {feat:<25} {sign}{abs(corr_val):.4f}  {bar}")
print()

# 히트맵 시각화
plt.figure(figsize=(10, 8))
sns.heatmap(correlation, annot=True, fmt=".2f", cmap="RdBu_r",
            center=0, square=True, linewidths=0.5)
plt.title("Feature Correlation Heatmap")
plt.tight_layout()
plt.savefig("step1_correlation.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step1_correlation.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 8. 언어 분포
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("=" * 60)
print("  언어 분포 (상위 10개)")
print("=" * 60)
lang_counts = df["language"].value_counts().head(10)
for lang, cnt in lang_counts.items():
    pct = cnt / len(df) * 100
    print(f"  {lang:<20} {cnt:>8,}건 ({pct:.1f}%)")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 9. 핵심 키워드 미리보기 (빈도 기반)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 가장 자주 등장하는 단어 → 어떤 토픽이 많은지 감 잡기
# 아직 전처리 전이라 "the", "a" 같은 불용어가 많겠지만, 대략적인 감을 잡는 용도
print("=" * 60)
print("  가장 많이 등장하는 단어 (상위 20개)")
print("=" * 60)

all_words = " ".join(df["review_text"].dropna().astype(str)).lower().split()
word_freq = Counter(all_words).most_common(20)
for word, count in word_freq:
    print(f"  {word:<20} {count:>8,}회")
print()

# 추천/비추천별 대표 리뷰 샘플 보기
print("=" * 60)
print("  리뷰 샘플")
print("=" * 60)

for label, name in [(1, "추천"), (0, "비추천")]:
    subset = df[df["voted_up"] == label]
    if len(subset) > 0:
        # 너무 짧지도, 길지도 않은 중간 길이 리뷰 샘플
        medium = subset[(subset["word_count"] >= 20) & (subset["word_count"] <= 100)]
        if len(medium) > 0:
            sample = medium.sample(2, random_state=42)
            print(f"\n  [{name}] 리뷰 예시:")
            for _, row in sample.iterrows():
                text = str(row["review_text"])[:200]
                print(f"    → {text}...")
print()

print("=" * 60)
print("  EDA 완료!")
print("  → 다음 단계: step2_preprocessing.py (텍스트 전처리)")
print("=" * 60)
