"""
=============================================================================
 Step 3: 전통 머신러닝으로 감성 분류
=============================================================================

드디어 ML 모델을 학습합니다!
"전통 ML"이라 부르는 이유: 딥러닝 이전부터 있던 알고리즘들이기 때문.
하지만 여전히 강력하고, 학습 속도가 빠르고, 해석이 쉬워서 첫 번째 시도로 최적.

이 스크립트에서 배우는 것:
  1) 학습/테스트 데이터 분리 (Train/Test Split)
  2) Logistic Regression — 가장 기본적인 분류 모델
  3) SVM (Support Vector Machine) — 고차원 텍스트에 강한 모델
  4) Random Forest — 여러 결정 트리의 앙상블
  5) 모델 평가 (Accuracy, Precision, Recall, F1-Score)
  6) 혼동 행렬 (Confusion Matrix) 시각화
  7) 모델 비교 및 최적 모델 선택

실행: python step3_traditional_ml.py
      (step2에서 생성한 preprocessed_reviews.csv 필요)
=============================================================================
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path

# scikit-learn: 전통 ML의 사실상 표준 라이브러리
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 1. 데이터 로드
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

df = pd.read_csv("preprocessed_reviews.csv", encoding="utf-8-sig")

# 빈 텍스트, NaN 제거
df = df.dropna(subset=["processed_text", "voted_up"])
df = df[df["processed_text"].str.strip().str.len() > 0]
df["voted_up"] = df["voted_up"].astype(int)

print(f"데이터: {len(df):,}행")
print(f"추천: {(df['voted_up']==1).sum():,} | 비추천: {(df['voted_up']==0).sum():,}")
print()

# X: 입력 (텍스트) → 모델에 넣는 것
# y: 타겟 (추천 여부) → 모델이 맞추려는 것
X = df["processed_text"]
y = df["voted_up"]

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 2. Train/Test Split (학습/테스트 데이터 분리)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 왜 분리하나?
# → 학습에 쓴 데이터로 평가하면 "시험 문제를 미리 본 것"과 같음 (과적합/오버피팅)
# → 모델이 "새로운 데이터"에서도 잘 동작하는지 확인하려면 별도 테스트셋 필요
#
# 보통 80% 학습, 20% 테스트 (또는 70:30)
# stratify=y: 학습/테스트셋에서 추천/비추천 비율을 동일하게 유지
# random_state=42: 재현성을 위해 랜덤 시드 고정

X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.2,         # 20%를 테스트로
    stratify=y,            # 클래스 비율 유지
    random_state=42        # 랜덤 시드 (같은 결과 재현)
)

print("=" * 60)
print("  데이터 분리")
print("=" * 60)
print(f"  학습 데이터: {len(X_train):,}행")
print(f"  테스트 데이터: {len(X_test):,}행")
print(f"  학습셋 추천 비율: {y_train.mean():.3f}")
print(f"  테스트셋 추천 비율: {y_test.mean():.3f}")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 3. TF-IDF + 모델 파이프라인 구성
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# Pipeline: 전처리 → 모델 학습을 하나로 연결
# 장점:
#   1) 코드가 깔끔 — fit(), predict() 한 번으로 전체 흐름 실행
#   2) 데이터 누수 방지 — TF-IDF를 테스트셋에서 미리 학습하는 실수 방지
#   3) 교차 검증 시에도 안전하게 작동

tfidf = TfidfVectorizer(
    max_features=10000,
    min_df=5,
    max_df=0.95,
    ngram_range=(1, 2),
    sublinear_tf=True,     # TF에 로그 적용 → 극단적 빈도 완화
)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 4. 모델 정의 및 학습
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 여러 모델을 한 번에 비교하는 것이 ML의 정석
# "어떤 모델이 최고인지"는 데이터마다 다르므로, 실험으로 확인해야 함

models = {
    # ─── Logistic Regression ────────────────────────────────────
    # 가장 기본적이고 가장 먼저 시도해야 할 모델
    # 작동 원리: 각 단어에 "가중치"를 곱해서 합산 → 시그모이드 함수로 확률 변환
    #   P(추천) = sigmoid(w1×"fun" + w2×"boring" + w3×"great" + ...)
    # C: 정규화 강도 (높을수록 복잡한 모델 허용, 낮을수록 단순한 모델)
    # class_weight="balanced": 클래스 불균형 자동 보정
    "Logistic Regression": Pipeline([
        ("tfidf", TfidfVectorizer(max_features=10000, min_df=5, max_df=0.95,
                                   ngram_range=(1, 2), sublinear_tf=True)),
        ("clf", LogisticRegression(C=1.0, max_iter=1000, class_weight="balanced",
                                    random_state=42)),
    ]),

    # ─── Linear SVM ─────────────────────────────────────────────
    # Support Vector Machine: 클래스 사이의 "마진"을 최대화하는 경계선을 찾음
    # 텍스트 분류에서 전통적으로 성능이 좋음 (고차원 데이터에 강함)
    # LinearSVC: SVM의 선형 버전 (커널 SVM보다 빠르고, 텍스트에선 충분)
    "Linear SVM": Pipeline([
        ("tfidf", TfidfVectorizer(max_features=10000, min_df=5, max_df=0.95,
                                   ngram_range=(1, 2), sublinear_tf=True)),
        ("clf", LinearSVC(C=1.0, max_iter=1000, class_weight="balanced",
                           random_state=42)),
    ]),

    # ─── Random Forest ──────────────────────────────────────────
    # 여러 개의 결정 트리(Decision Tree)를 만들어서 "다수결 투표"
    # 각 트리는 데이터의 일부만 보고 판단 → 개별 트리는 약하지만 모이면 강함
    # n_estimators: 트리 개수 (많을수록 좋지만 느려짐)
    # 장점: 과적합에 강함, 피처 중요도 확인 가능
    "Random Forest": Pipeline([
        ("tfidf", TfidfVectorizer(max_features=5000, min_df=5, max_df=0.95,
                                   ngram_range=(1, 1))),
        ("clf", RandomForestClassifier(n_estimators=200, max_depth=50,
                                        class_weight="balanced",
                                        random_state=42, n_jobs=-1)),
    ]),

    # ─── Gradient Boosting ──────────────────────────────────────
    # 약한 모델을 "순차적으로" 쌓아서 이전 모델의 실수를 보정
    # Random Forest는 "병렬", Gradient Boosting은 "직렬"
    # 보통 RF보다 성능 좋지만 학습이 느림
    # XGBoost, LightGBM이 이것의 최적화 버전 (실무에서 더 많이 사용)
    "Gradient Boosting": Pipeline([
        ("tfidf", TfidfVectorizer(max_features=5000, min_df=5, max_df=0.95,
                                   ngram_range=(1, 1))),
        ("clf", GradientBoostingClassifier(n_estimators=100, max_depth=5,
                                            learning_rate=0.1,
                                            random_state=42)),
    ]),
}

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 5. 학습 및 평가
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

results = {}

print("=" * 60)
print("  모델 학습 및 평가")
print("=" * 60)

for name, pipeline in models.items():
    print(f"\n  {'─'*50}")
    print(f"  🔧 {name}")
    print(f"  {'─'*50}")

    # 학습 (fit): 학습 데이터로 모델의 파라미터를 조정
    pipeline.fit(X_train, y_train)

    # 예측 (predict): 테스트 데이터에 대한 예측값 생성
    y_pred = pipeline.predict(X_test)

    # ── 평가 지표 설명 ──
    # Accuracy (정확도): 전체 예측 중 맞힌 비율
    #   → 클래스 불균형이 있으면 의미 없을 수 있음
    #
    # Precision (정밀도): "추천이라고 예측한 것" 중 실제 추천인 비율
    #   → 높을수록 "거짓 양성(False Positive)"이 적음
    #   → "비추천을 추천이라고 잘못 예측"하는 것이 위험할 때 중요
    #
    # Recall (재현율): "실제 추천" 중 모델이 찾아낸 비율
    #   → 높을수록 "거짓 음성(False Negative)"이 적음
    #   → "추천인데 비추천이라고 놓치는 것"이 위험할 때 중요
    #
    # F1-Score: Precision과 Recall의 조화 평균
    #   → 두 지표의 균형을 보여줌 (가장 많이 사용하는 종합 지표)

    acc = accuracy_score(y_test, y_pred)
    report = classification_report(y_test, y_pred, target_names=["비추천", "추천"],
                                    output_dict=True)

    results[name] = {
        "accuracy": acc,
        "f1_positive": report["추천"]["f1-score"],
        "f1_negative": report["비추천"]["f1-score"],
        "f1_macro": report["macro avg"]["f1-score"],
    }

    print(f"  Accuracy: {acc:.4f}")
    print(f"  F1 (추천):  {report['추천']['f1-score']:.4f}")
    print(f"  F1 (비추천): {report['비추천']['f1-score']:.4f}")
    print(f"  F1 (Macro): {report['macro avg']['f1-score']:.4f}")
    print()
    print(classification_report(y_test, y_pred, target_names=["비추천", "추천"]))

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 6. 혼동 행렬 (Confusion Matrix) 시각화
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 혼동 행렬: 모델이 "무엇을 맞히고, 무엇을 틀렸는지" 한눈에 보여줌
#
#                 예측: 비추천    예측: 추천
# 실제: 비추천     TN (정답)     FP (거짓양성) ← Type I Error
# 실제: 추천       FN (거짓음성)  TP (정답)    ← Type II Error
#
# TN: True Negative (비추천을 비추천으로 맞춤)
# FP: False Positive (비추천인데 추천이라 함) — "오탐"
# FN: False Negative (추천인데 비추천이라 함) — "미탐"
# TP: True Positive (추천을 추천으로 맞춤)

fig, axes = plt.subplots(2, 2, figsize=(14, 12))
axes = axes.flatten()

for idx, (name, pipeline) in enumerate(models.items()):
    y_pred = pipeline.predict(X_test)
    cm = confusion_matrix(y_test, y_pred)

    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", ax=axes[idx],
                xticklabels=["비추천", "추천"], yticklabels=["비추천", "추천"])
    axes[idx].set_title(f"{name}\nAccuracy: {results[name]['accuracy']:.4f}")
    axes[idx].set_ylabel("실제값")
    axes[idx].set_xlabel("예측값")

plt.tight_layout()
plt.savefig("step3_confusion_matrices.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step3_confusion_matrices.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 7. 모델 비교 차트
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("\n" + "=" * 60)
print("  모델 비교 결과")
print("=" * 60)
print(f"  {'모델':<25} {'Accuracy':>10} {'F1(Macro)':>10}")
print(f"  {'─'*50}")
for name, scores in sorted(results.items(), key=lambda x: -x[1]["f1_macro"]):
    best = " ★" if scores["f1_macro"] == max(r["f1_macro"] for r in results.values()) else ""
    print(f"  {name:<25} {scores['accuracy']:>10.4f} {scores['f1_macro']:>10.4f}{best}")
print()

fig, ax = plt.subplots(figsize=(10, 6))
model_names = list(results.keys())
metrics = ["accuracy", "f1_positive", "f1_negative", "f1_macro"]
x = np.arange(len(model_names))
width = 0.2

for i, metric in enumerate(metrics):
    values = [results[name][metric] for name in model_names]
    ax.bar(x + i * width, values, width, label=metric)

ax.set_xlabel("모델")
ax.set_ylabel("점수")
ax.set_title("모델별 성능 비교")
ax.set_xticks(x + width * 1.5)
ax.set_xticklabels(model_names, rotation=15)
ax.legend()
ax.set_ylim(0, 1)
ax.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.savefig("step3_model_comparison.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step3_model_comparison.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 8. 피처 중요도 분석 (Logistic Regression)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# Logistic Regression의 가중치(coefficient)를 보면
# 어떤 단어가 추천/비추천 예측에 가장 큰 영향을 주는지 알 수 있음
# → 모델의 "해석 가능성" — 왜 이런 예측을 했는지 설명 가능

lr_pipeline = models["Logistic Regression"]
lr_model = lr_pipeline.named_steps["clf"]
tfidf_model = lr_pipeline.named_steps["tfidf"]
feature_names = tfidf_model.get_feature_names_out()
coefs = lr_model.coef_[0]

# 양수 가중치 → 추천과 연관, 음수 가중치 → 비추천과 연관
top_positive = np.argsort(coefs)[-15:][::-1]
top_negative = np.argsort(coefs)[:15]

print("=" * 60)
print("  Logistic Regression 피처 중요도")
print("=" * 60)
print("\n  추천과 가장 관련된 단어:")
for idx in top_positive:
    print(f"    {feature_names[idx]:<25} 가중치: {coefs[idx]:>+.4f}")

print("\n  비추천과 가장 관련된 단어:")
for idx in top_negative:
    print(f"    {feature_names[idx]:<25} 가중치: {coefs[idx]:>+.4f}")
print()

# 시각화
fig, axes = plt.subplots(1, 2, figsize=(14, 6))

# 추천 키워드
pos_words = [feature_names[i] for i in top_positive[:10]]
pos_scores = [coefs[i] for i in top_positive[:10]]
axes[0].barh(pos_words[::-1], pos_scores[::-1], color="#4CAF50")
axes[0].set_title("추천과 관련된 단어 Top 10")
axes[0].set_xlabel("가중치")

# 비추천 키워드
neg_words = [feature_names[i] for i in top_negative[:10]]
neg_scores = [coefs[i] for i in top_negative[:10]]
axes[1].barh(neg_words[::-1], neg_scores[::-1], color="#F44336")
axes[1].set_title("비추천과 관련된 단어 Top 10")
axes[1].set_xlabel("가중치")

plt.tight_layout()
plt.savefig("step3_feature_importance.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step3_feature_importance.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 9. 교차 검증 (Cross Validation)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 한 번의 Train/Test 분리로는 "운이 좋았을 수도" 있음
# 교차 검증: 데이터를 K등분 → 돌아가면서 테스트 → 평균 성능 계산
# → 모델 성능의 "안정성"을 확인할 수 있음
#
# 5-Fold 예시:
#   Fold 1: [테스트 | 학습 | 학습 | 학습 | 학습]
#   Fold 2: [학습 | 테스트 | 학습 | 학습 | 학습]
#   Fold 3: [학습 | 학습 | 테스트 | 학습 | 학습]
#   ...

print("=" * 60)
print("  5-Fold 교차 검증 (Logistic Regression)")
print("=" * 60)

cv_pipeline = Pipeline([
    ("tfidf", TfidfVectorizer(max_features=10000, min_df=5, max_df=0.95,
                               ngram_range=(1, 2), sublinear_tf=True)),
    ("clf", LogisticRegression(C=1.0, max_iter=1000, class_weight="balanced",
                                random_state=42)),
])

# cross_val_score: 교차 검증 수행
# cv=5: 5-Fold
# scoring="f1_macro": 매크로 F1으로 평가
cv_scores = cross_val_score(cv_pipeline, X, y, cv=5, scoring="f1_macro", n_jobs=-1)

print(f"  각 Fold F1: {cv_scores.round(4)}")
print(f"  평균 F1: {cv_scores.mean():.4f} (±{cv_scores.std():.4f})")
print(f"  → 표준편차가 작을수록 모델이 안정적")
print()

print("=" * 60)
print("  Step 3 완료!")
print("  → 다음 단계: step4_deep_learning.py (딥러닝 감성 분류)")
print("=" * 60)
