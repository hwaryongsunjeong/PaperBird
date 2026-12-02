"""
=============================================================================
 Step 2: 텍스트 전처리 (Text Preprocessing)
=============================================================================

"Garbage In, Garbage Out" — 나쁜 데이터를 넣으면 나쁜 결과가 나옵니다.
텍스트 데이터는 특히 전처리가 중요합니다.

이 스크립트에서 배우는 것:
  1) 텍스트 정제 (HTML 태그, 특수문자 제거)
  2) 소문자 변환 (Lowercasing)
  3) 토큰화 (Tokenization) — 문장을 단어 단위로 쪼개기
  4) 불용어 제거 (Stopword Removal) — "the", "a", "is" 등 의미 없는 단어 제거
  5) 표제어 추출 (Lemmatization) — "playing" → "play", "games" → "game"
  6) TF-IDF 벡터화 — 텍스트를 숫자로 변환 (ML이 이해할 수 있게)
  7) 전처리 결과를 CSV로 저장

실행: python step2_preprocessing.py
=============================================================================
"""

import re
import pandas as pd
import numpy as np
from pathlib import Path

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# NLTK 준비
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# NLTK(Natural Language Toolkit): 자연어 처리의 기본 라이브러리
# 토큰화, 불용어, 표제어 추출 등 텍스트 처리의 기본 도구 제공
import nltk

# 필요한 데이터 다운로드 (최초 1회만 필요)
for resource in ["punkt_tab", "stopwords", "wordnet"]:
    nltk.download(resource, quiet=True)

from nltk.tokenize import word_tokenize       # 토큰화
from nltk.corpus import stopwords             # 불용어 사전
from nltk.stem import WordNetLemmatizer       # 표제어 추출

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 1. 데이터 로드
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

DATA_PATH = "../ai/absa/crawler/data/reviews_all.csv"
df = pd.read_csv(DATA_PATH, encoding="utf-8-sig")
print(f"원본 데이터: {len(df):,}행")

# voted_up을 0/1로 변환
df["voted_up"] = df["voted_up"].astype(str).str.strip().map({"True": 1, "False": 0})

# 영어 리뷰만 사용 (NLP 모델 대부분 영어가 성능 좋음)
# 한국어는 형태소 분석이 필요해서 별도 처리 필요 → Step 5에서 다룸
df_en = df[df["language"] == "english"].copy()
print(f"영어 리뷰만: {len(df_en):,}행")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 2. 텍스트 정제 (Text Cleaning)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 텍스트에는 ML에 불필요한 "노이즈"가 많음:
# - HTML 태그: <br>, <b> 등
# - URL: https://...
# - 특수문자: !@#$%^&*
# - 과도한 공백, 줄바꿈
# 이것들을 제거해야 모델이 "의미 있는 단어"에 집중할 수 있음


def clean_text(text: str) -> str:
    """텍스트에서 노이즈를 제거하는 함수"""
    if not isinstance(text, str):
        return ""

    # 2-1) HTML 태그 제거 — Steam 리뷰에 가끔 <br> 등이 포함됨
    text = re.sub(r"<[^>]+>", " ", text)

    # 2-2) URL 제거
    text = re.sub(r"https?://\S+", " ", text)

    # 2-3) 이메일 주소 제거
    text = re.sub(r"\S+@\S+", " ", text)

    # 2-4) 숫자 제거 (선택적 — 플레이타임 "100 hours" 등의 의미를 잃을 수 있음)
    # 여기서는 순수 숫자만 제거하고, 단어에 붙은 숫자는 유지
    text = re.sub(r"\b\d+\b", " ", text)

    # 2-5) 특수문자 제거 — 알파벳, 숫자, 공백만 남김
    text = re.sub(r"[^a-zA-Z\s]", " ", text)

    # 2-6) 과도한 공백 정리
    text = re.sub(r"\s+", " ", text).strip()

    return text


# 적용 전후 비교
print("=" * 60)
print("  텍스트 정제 예시")
print("=" * 60)
sample = df_en["review_text"].iloc[0]
cleaned = clean_text(sample)
print(f"  원본: {str(sample)[:150]}...")
print(f"  정제: {cleaned[:150]}...")
print()

# 전체 적용
df_en["clean_text"] = df_en["review_text"].apply(clean_text)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 3. 소문자 변환 (Lowercasing)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# "Game"과 "game"은 같은 단어인데 컴퓨터는 다르다고 인식
# → 모두 소문자로 통일하면 어휘 수가 줄어들고 학습이 효율적
df_en["clean_text"] = df_en["clean_text"].str.lower()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 4. 토큰화 (Tokenization)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 토큰화: 문장 → 단어 리스트로 변환
# "this game is great" → ["this", "game", "is", "great"]
# 왜 필요? ML 모델은 "문장"이 아니라 "단어 단위"로 처리하기 때문

print("=" * 60)
print("  토큰화 예시")
print("=" * 60)
sample_text = "This game is absolutely amazing! I love it."
tokens = word_tokenize(sample_text.lower())
print(f"  문장: {sample_text}")
print(f"  토큰: {tokens}")
print()

# 전체 적용
df_en["tokens"] = df_en["clean_text"].apply(
    lambda x: word_tokenize(x) if isinstance(x, str) and x else []
)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 5. 불용어 제거 (Stopword Removal)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 불용어(Stopwords): 의미를 담지 않는 고빈도 단어
# "the", "a", "is", "in", "to", "and" 등
# 이들을 제거하면:
#   1) 어휘 수 감소 → 학습 속도 향상
#   2) 중요한 단어에 더 집중 → 성능 향상 가능

# NLTK의 영어 불용어 사전
stop_words = set(stopwords.words("english"))

# 게임 리뷰에 특화된 불용어 추가 (너무 흔해서 의미 없는 단어들)
custom_stop_words = {"game", "play", "like", "get", "one", "would", "really", "much", "also"}
stop_words = stop_words | custom_stop_words

print("=" * 60)
print("  불용어 예시 (179개 중 일부)")
print("=" * 60)
print(f"  {sorted(list(stop_words))[:20]}")
print()


def remove_stopwords(tokens: list) -> list:
    """토큰 리스트에서 불용어를 제거"""
    return [t for t in tokens if t not in stop_words and len(t) > 2]


# 적용 전후 비교
sample_tokens = ["this", "game", "is", "absolutely", "amazing", "love", "it"]
filtered = remove_stopwords(sample_tokens)
print(f"  토큰:     {sample_tokens}")
print(f"  불용어 제거: {filtered}")
print()

df_en["tokens_clean"] = df_en["tokens"].apply(remove_stopwords)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 6. 표제어 추출 (Lemmatization)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# Lemmatization: 단어를 사전 기본형으로 변환
# "playing" → "play", "games" → "game", "better" → "good"
#
# vs Stemming (어간 추출): 더 거칠게 자름
# "playing" → "play", "games" → "game", "better" → "better" (실패)
# "university" → "univers" (과하게 자름)
#
# Lemmatization이 더 정확하지만 더 느림 → 대부분의 경우 Lemmatization 추천

lemmatizer = WordNetLemmatizer()

print("=" * 60)
print("  표제어 추출 예시")
print("=" * 60)
example_words = ["playing", "played", "games", "better", "running", "stories"]
for word in example_words:
    lemma = lemmatizer.lemmatize(word, pos="v")  # pos="v": 동사로 처리
    lemma_n = lemmatizer.lemmatize(word, pos="n")  # pos="n": 명사로 처리
    print(f"  {word:<15} → 동사: {lemma:<12} 명사: {lemma_n}")
print()


def lemmatize_tokens(tokens: list) -> list:
    """토큰 리스트를 표제어로 변환"""
    return [lemmatizer.lemmatize(t, pos="v") for t in tokens]


df_en["tokens_lemma"] = df_en["tokens_clean"].apply(lemmatize_tokens)

# 처리된 토큰을 다시 문장으로 합침 (TF-IDF 등에서 사용)
df_en["processed_text"] = df_en["tokens_lemma"].apply(lambda x: " ".join(x))

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 7. TF-IDF 벡터화 소개
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 머신러닝은 "숫자"만 이해함 → 텍스트를 숫자 벡터로 변환해야 함
#
# 방법 1: Bag of Words (BoW)
#   각 단어의 등장 횟수를 세서 벡터로 만듦
#   "I love this game" → [1, 1, 1, 1, 0, 0, ...] (어휘 순서에 따라)
#   단점: "the"처럼 모든 문서에 나오는 단어도 높은 값
#
# 방법 2: TF-IDF (Term Frequency - Inverse Document Frequency) ★★★
#   TF: 한 문서에서 단어가 얼마나 자주 나오는지
#   IDF: 전체 문서에서 얼마나 드문 단어인지 (드물수록 중요)
#   TF-IDF = TF × IDF → 특정 문서에서 중요한 단어일수록 높은 값
#
# 예: "fun"이 한 리뷰에 3번 나오고, 전체 리뷰의 10%에만 등장하면 → TF-IDF 높음
#     "the"가 모든 리뷰에 나오면 → IDF가 낮아서 TF-IDF도 낮음

from sklearn.feature_extraction.text import TfidfVectorizer

# TfidfVectorizer 주요 파라미터:
#   max_features: 사용할 최대 단어 수 (어휘 크기 제한)
#   min_df: 최소 이만큼의 문서에 나와야 포함 (희귀 단어 제거)
#   max_df: 이 비율 이상 문서에 나오면 제외 (너무 흔한 단어 제거)
#   ngram_range: (1,1)=단어, (1,2)=단어+2단어 조합

tfidf = TfidfVectorizer(
    max_features=10000,    # 상위 10,000개 단어만 사용
    min_df=5,              # 최소 5개 문서에 나와야 포함
    max_df=0.95,           # 95% 이상 문서에 나오면 제외
    ngram_range=(1, 2),    # 단어 + 바이그램 (예: "not good")
)

# 비어있는 텍스트 제거
df_en = df_en[df_en["processed_text"].str.len() > 0].copy()

# TF-IDF 행렬 생성
# fit_transform: 어휘 학습(fit) + 벡터 변환(transform)을 한 번에
tfidf_matrix = tfidf.fit_transform(df_en["processed_text"])

print("=" * 60)
print("  TF-IDF 벡터화 결과")
print("=" * 60)
print(f"  행렬 크기: {tfidf_matrix.shape}")
print(f"    → {tfidf_matrix.shape[0]:,}개 리뷰 × {tfidf_matrix.shape[1]:,}개 단어")
print(f"  희소 행렬 (Sparse Matrix): 대부분의 값이 0")
print(f"    → 메모리 효율적으로 0이 아닌 값만 저장")
print()

# TF-IDF가 높은 단어 = 중요한 단어 확인
feature_names = tfidf.get_feature_names_out()
print("  추천 리뷰에서 TF-IDF 높은 단어 (상위 15개):")
positive_idx = df_en[df_en["voted_up"] == 1].index
if len(positive_idx) > 0:
    pos_mask = df_en.index.isin(positive_idx)
    pos_tfidf = tfidf_matrix[pos_mask].mean(axis=0).A1
    top_pos = np.argsort(pos_tfidf)[-15:][::-1]
    for idx in top_pos:
        print(f"    {feature_names[idx]:<25} {pos_tfidf[idx]:.4f}")
print()

print("  비추천 리뷰에서 TF-IDF 높은 단어 (상위 15개):")
negative_idx = df_en[df_en["voted_up"] == 0].index
if len(negative_idx) > 0:
    neg_mask = df_en.index.isin(negative_idx)
    neg_tfidf = tfidf_matrix[neg_mask].mean(axis=0).A1
    top_neg = np.argsort(neg_tfidf)[-15:][::-1]
    for idx in top_neg:
        print(f"    {feature_names[idx]:<25} {neg_tfidf[idx]:.4f}")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 8. 전처리 결과 저장
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 전처리된 데이터를 저장해두면 다음 단계에서 재사용 가능
# → 매번 전처리를 다시 할 필요 없음

output_path = Path("preprocessed_reviews.csv")
save_cols = ["review_id", "app_id", "review_text", "processed_text", "voted_up",
             "votes_up", "playtime_at_review", "playtime_forever",
             "author_num_reviews", "language"]
df_en[save_cols].to_csv(output_path, index=False, encoding="utf-8-sig")

print("=" * 60)
print(f"  전처리 완료!")
print(f"  저장: {output_path} ({len(df_en):,}행)")
print(f"  → 다음 단계: step3_traditional_ml.py (전통 머신러닝)")
print("=" * 60)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 전처리 파이프라인 요약
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#
# 원본 텍스트
#   │
#   ├─ 1) 텍스트 정제: HTML 태그, URL, 특수문자 제거
#   ├─ 2) 소문자 변환: "Game" → "game"
#   ├─ 3) 토큰화: "great game" → ["great", "game"]
#   ├─ 4) 불용어 제거: ["the", "is", "a"] 삭제
#   ├─ 5) 표제어 추출: "playing" → "play"
#   └─ 6) 벡터화: TF-IDF로 숫자 변환
#         │
#         └─ ML 모델 입력 가능!
#
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
