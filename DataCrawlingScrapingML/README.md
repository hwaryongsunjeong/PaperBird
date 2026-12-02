# Steam 리뷰 데이터 ML 학습 가이드

Steam 게임 리뷰 데이터를 활용한 머신러닝 단계별 학습 자료입니다.

## 학습 순서

| 단계 | 파일 | 내용 | 핵심 개념 |
|------|------|------|-----------|
| 1 | `step1_eda.py` | 데이터 탐색 (EDA) | pandas, 시각화, 통계 |
| 2 | `step2_preprocessing.py` | 텍스트 전처리 | 토큰화, 불용어, TF-IDF |
| 3 | `step3_traditional_ml.py` | 전통 ML 감성 분류 | Logistic Regression, SVM, Random Forest |
| 4 | `step4_deep_learning.py` | 딥러닝 감성 분류 | LSTM, 워드 임베딩 |
| 5 | `step5_transformer.py` | Transformer 기반 분류 | BERT, Fine-tuning |
| 6 | `step6_absa_pipeline.py` | ABSA 파이프라인 | 관점 기반 감성 분석 |

## 데이터 위치

```
../ai/absa/crawler/data/reviews_all.csv
```

## 환경 설정

```bash
pip install -r requirements.txt
```

## 순서대로 실행

```bash
python step1_eda.py           # 데이터 먼저 이해하기
python step2_preprocessing.py # 전처리 방법 배우기
python step3_traditional_ml.py # 전통 ML로 감성 분류
python step4_deep_learning.py  # 딥러닝으로 업그레이드
python step5_transformer.py    # BERT로 최고 성능 달성
python step6_absa_pipeline.py  # 실전 ABSA 파이프라인
```
