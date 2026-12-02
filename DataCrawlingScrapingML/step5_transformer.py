"""
=============================================================================
 Step 5: Transformer (BERT) 기반 감성 분류
=============================================================================

BERT (Bidirectional Encoder Representations from Transformers):
  - Google이 2018년 발표한 사전학습 언어 모델
  - 대규모 텍스트로 "언어를 이해하는 방법"을 미리 학습
  - 우리 데이터에 맞게 미세조정(Fine-tuning)하면 최고 성능 달성

BERT가 LSTM보다 좋은 이유:
  1) Self-Attention: 문장의 모든 단어 쌍을 동시에 고려 (순서 제한 없음)
  2) 사전학습: 수십억 단어로 미리 학습 → 적은 데이터로도 높은 성능
  3) 양방향 문맥: "not good"에서 "not"이 "good"을 수식함을 이해

이 스크립트에서 배우는 것:
  1) Hugging Face transformers 라이브러리 사용법
  2) BERT 토크나이저 — 서브워드 토큰화
  3) Fine-tuning — 사전학습 모델을 우리 데이터에 맞게 조정
  4) 학습률 스케줄러 (Learning Rate Scheduler)
  5) 다국어 BERT로 한국어 리뷰도 처리

실행: python step5_transformer.py
      (step2에서 생성한 preprocessed_reviews.csv 필요)
      ※ GPU 권장 (CPU에서는 매우 느림)
=============================================================================
"""

import pandas as pd
import numpy as np
import torch
from torch.utils.data import Dataset, DataLoader
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import matplotlib.pyplot as plt

# Hugging Face transformers: 사전학습 모델의 사실상 표준 라이브러리
from transformers import (
    AutoTokenizer,          # 모델에 맞는 토크나이저 자동 로드
    AutoModelForSequenceClassification,  # 분류용 모델 자동 로드
    get_linear_schedule_with_warmup,      # 학습률 스케줄러
)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 0. 디바이스 & 설정
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

if torch.backends.mps.is_available():
    device = torch.device("mps")
elif torch.cuda.is_available():
    device = torch.device("cuda")
else:
    device = torch.device("cpu")
print(f"디바이스: {device}")

# 사전학습 모델 선택
# - "bert-base-uncased": 영어 전용, 1.1억 파라미터 (가장 기본)
# - "bert-base-multilingual-cased": 다국어 (104개 언어, 한국어 포함)
# - "distilbert-base-uncased": BERT의 경량 버전 (40% 작지만 97% 성능)
# → 학습용으로는 distilbert 추천 (빠르고 메모리 적게 사용)
MODEL_NAME = "distilbert-base-uncased"

# 하이퍼파라미터
MAX_LEN = 128          # BERT 입력 최대 길이 (보통 128 or 256)
BATCH_SIZE = 32        # 배치 크기 (GPU 메모리에 따라 조절)
NUM_EPOCHS = 3         # Fine-tuning은 보통 2~4 에포크면 충분
LEARNING_RATE = 2e-5   # BERT Fine-tuning의 황금 학습률
MAX_SAMPLES = 5000     # 학습용 샘플 제한 (전체 사용하면 너무 오래 걸림)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 1. 데이터 로드
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

df = pd.read_csv("preprocessed_reviews.csv", encoding="utf-8-sig")
df = df.dropna(subset=["review_text", "voted_up"])  # 원본 텍스트 사용 (BERT가 자체 토큰화)
df["voted_up"] = df["voted_up"].astype(int)
df["review_text"] = df["review_text"].astype(str)

# 샘플링 (학습 시간 단축)
if len(df) > MAX_SAMPLES:
    df = df.groupby("voted_up", group_keys=False).apply(
        lambda x: x.sample(min(len(x), MAX_SAMPLES // 2), random_state=42)
    )
    print(f"샘플링: {len(df):,}행 사용")

texts = df["review_text"].tolist()
labels = df["voted_up"].tolist()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 2. BERT 토크나이저
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# BERT는 자체 토크나이저를 사용 — Step 2의 전처리와 다름!
#
# 서브워드 토큰화 (WordPiece):
#   일반 토큰화: "unplayable" → ["unplayable"] (사전에 없으면 UNK)
#   서브워드:    "unplayable" → ["un", "##play", "##able"]
#   → 모든 단어를 처리할 수 있음 (OOV 문제 해결)
#
# BERT 특수 토큰:
#   [CLS]: 문장의 시작 — 이 토큰의 출력이 "문장 전체의 의미"를 담음
#   [SEP]: 문장의 끝 (또는 두 문장 사이 구분)
#   [PAD]: 패딩
#
# 예: "great game" → [CLS] great game [SEP] [PAD] [PAD] ...

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

# 토큰화 예시
print("=" * 60)
print("  BERT 토크나이저 예시")
print("=" * 60)
example = "This game is unplayable and terribly disappointing."
tokens = tokenizer.tokenize(example)
ids = tokenizer.encode(example)
print(f"  원문: {example}")
print(f"  토큰: {tokens}")
print(f"  ID: {ids[:15]}...")
print(f"  서브워드 토큰 수: {len(tokens)}")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 3. Dataset 클래스
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# BERT는 3가지 입력이 필요:
# 1) input_ids: 토큰의 정수 ID
# 2) attention_mask: 실제 토큰(1) vs 패딩(0) 구분
#    → Attention에서 PAD를 무시하게 함


class BertDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_len):
        self.texts = texts
        self.labels = labels
        self.tokenizer = tokenizer
        self.max_len = max_len

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, idx):
        # tokenizer()가 토큰화 + 패딩 + attention_mask 생성을 한 번에 해줌
        encoding = self.tokenizer(
            self.texts[idx],
            max_length=self.max_len,
            padding="max_length",       # max_len까지 패딩
            truncation=True,            # max_len 초과 시 잘라냄
            return_tensors="pt",        # PyTorch 텐서 반환
        )
        return {
            "input_ids": encoding["input_ids"].squeeze(0),
            "attention_mask": encoding["attention_mask"].squeeze(0),
            "label": torch.tensor(self.labels[idx], dtype=torch.long),
        }


# Train/Test 분리
X_train, X_test, y_train, y_test = train_test_split(
    texts, labels, test_size=0.2, stratify=labels, random_state=42
)

train_dataset = BertDataset(X_train, y_train, tokenizer, MAX_LEN)
test_dataset = BertDataset(X_test, y_test, tokenizer, MAX_LEN)

train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False)

print(f"학습: {len(X_train):,}행, 테스트: {len(X_test):,}행")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 4. BERT 모델 로드 (Fine-tuning용)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# Fine-tuning이란?
# 1) 사전학습된 BERT를 가져옴 (이미 "영어를 이해"하는 상태)
# 2) 위에 분류 레이어를 붙임 (추천/비추천 분류)
# 3) 우리 데이터로 전체 모델을 약간만 조정 (학습률을 아주 낮게)
#
# 왜 처음부터 학습하지 않나?
# → BERT를 처음부터 학습하려면 TPU 수백 대 × 며칠 필요
# → Fine-tuning은 GPU 1대로 수십 분이면 충분

# num_labels=2: 이진 분류 (비추천, 추천)
model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_NAME,
    num_labels=2,
).to(device)

print(f"\n모델 파라미터: {sum(p.numel() for p in model.parameters()):,}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 5. 옵티마이저 & 스케줄러
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# AdamW: Adam에 Weight Decay(가중치 감쇠) 추가
# → 큰 가중치에 패널티를 줘서 과적합 방지
optimizer = torch.optim.AdamW(model.parameters(), lr=LEARNING_RATE, weight_decay=0.01)

# 학습률 스케줄러: Warm-up + Linear Decay
# 1) Warm-up: 처음에는 학습률을 천천히 올림 (불안정한 초기 학습 방지)
# 2) Linear Decay: 그 후 학습률을 서서히 줄임 (미세하게 조정)
#
#  학습률
#  │   /\
#  │  /  \
#  │ /    \
#  │/      \_____
#  └──────────────── step
#    warm-up  decay

total_steps = len(train_loader) * NUM_EPOCHS
warmup_steps = total_steps // 10  # 처음 10%는 warm-up

scheduler = get_linear_schedule_with_warmup(
    optimizer,
    num_warmup_steps=warmup_steps,
    num_training_steps=total_steps,
)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 6. 학습 루프
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

train_losses = []
test_losses = []
test_accs = []

print("\n" + "=" * 60)
print("  Fine-tuning 시작")
print("=" * 60)

for epoch in range(NUM_EPOCHS):
    # ── 학습 ──
    model.train()
    running_loss = 0.0
    n_batches = 0

    for batch in train_loader:
        input_ids = batch["input_ids"].to(device)
        attention_mask = batch["attention_mask"].to(device)
        labels_batch = batch["label"].to(device)

        # BERT 모델은 input_ids, attention_mask, labels를 넣으면
        # 자동으로 loss를 계산해줌
        outputs = model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            labels=labels_batch,
        )
        loss = outputs.loss

        optimizer.zero_grad()
        loss.backward()

        # Gradient Clipping: 기울기가 너무 커지는 것 방지
        # → 학습이 불안정해지는 "기울기 폭발" 문제 해결
        torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)

        optimizer.step()
        scheduler.step()  # 학습률 업데이트

        running_loss += loss.item()
        n_batches += 1

    avg_train_loss = running_loss / n_batches
    train_losses.append(avg_train_loss)

    # ── 평가 ──
    model.eval()
    running_loss = 0.0
    n_batches = 0
    all_preds = []
    all_labels = []

    with torch.no_grad():
        for batch in test_loader:
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels_batch = batch["label"].to(device)

            outputs = model(
                input_ids=input_ids,
                attention_mask=attention_mask,
                labels=labels_batch,
            )

            running_loss += outputs.loss.item()
            n_batches += 1

            # logits: 소프트맥스 전의 원시 출력값
            # argmax: 가장 큰 값의 인덱스 → 예측 클래스
            preds = outputs.logits.argmax(dim=1)
            all_preds.extend(preds.cpu().numpy())
            all_labels.extend(labels_batch.cpu().numpy())

    avg_test_loss = running_loss / n_batches
    test_acc = np.mean(np.array(all_preds) == np.array(all_labels))
    test_losses.append(avg_test_loss)
    test_accs.append(test_acc)

    current_lr = scheduler.get_last_lr()[0]
    print(f"  Epoch {epoch+1}/{NUM_EPOCHS} | "
          f"Train Loss: {avg_train_loss:.4f} | "
          f"Test Loss: {avg_test_loss:.4f} | "
          f"Test Acc: {test_acc:.4f} | "
          f"LR: {current_lr:.2e}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 7. 최종 결과
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("\n" + "=" * 60)
print("  BERT Fine-tuning 최종 결과")
print("=" * 60)
print(classification_report(
    all_labels, all_preds,
    target_names=["비추천", "추천"],
))

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 8. 학습 곡선
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

fig, axes = plt.subplots(1, 2, figsize=(12, 5))

axes[0].plot(range(1, NUM_EPOCHS + 1), train_losses, marker="o", label="Train")
axes[0].plot(range(1, NUM_EPOCHS + 1), test_losses, marker="s", label="Test")
axes[0].set_xlabel("Epoch")
axes[0].set_ylabel("Loss")
axes[0].set_title("BERT Fine-tuning Loss")
axes[0].legend()
axes[0].grid(alpha=0.3)

axes[1].plot(range(1, NUM_EPOCHS + 1), test_accs, marker="s", color="green")
axes[1].set_xlabel("Epoch")
axes[1].set_ylabel("Accuracy")
axes[1].set_title("BERT Test Accuracy")
axes[1].grid(alpha=0.3)

plt.tight_layout()
plt.savefig("step5_bert_training.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step5_bert_training.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 9. 새 리뷰 예측
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("\n" + "=" * 60)
print("  새 리뷰 예측 (BERT)")
print("=" * 60)

test_reviews = [
    "Absolutely amazing game, I love every second of it!",
    "Terrible, waste of money. Buggy and unplayable garbage.",
    "It's okay. Nothing special but not terrible either.",
    "One of the best games I've ever played. Highly recommend!",
    "The developers abandoned this game. No updates, full of bugs.",
]

model.eval()
for text in test_reviews:
    encoding = tokenizer(
        text, max_length=MAX_LEN, padding="max_length",
        truncation=True, return_tensors="pt"
    )
    input_ids = encoding["input_ids"].to(device)
    attention_mask = encoding["attention_mask"].to(device)

    with torch.no_grad():
        outputs = model(input_ids=input_ids, attention_mask=attention_mask)
        # softmax: logits → 확률 (합이 1)
        probs = torch.softmax(outputs.logits, dim=1)
        pred = probs.argmax(dim=1).item()
        confidence = probs[0][pred].item()

    label = "추천" if pred == 1 else "비추천"
    print(f"  [{label}] (신뢰도 {confidence:.3f}) {text}")

# 모델 저장
model.save_pretrained("bert_model")
tokenizer.save_pretrained("bert_model")
print("\n  모델 저장: bert_model/")

print()
print("=" * 60)
print("  Step 5 완료!")
print("  → 다음 단계: step6_absa_pipeline.py (ABSA 파이프라인)")
print("=" * 60)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 모델 발전 과정 요약
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#
# Step 3: TF-IDF + Logistic Regression
#   장점: 빠르고, 해석 가능
#   단점: 단어 순서 무시, 단어 의미 무시
#
# Step 4: Word Embedding + LSTM
#   장점: 단어 의미 반영, 순서 고려
#   단점: 직접 임베딩 학습, 긴 문장에서 약함
#
# Step 5: BERT Fine-tuning  ← 현재 최고 성능
#   장점: 사전학습된 언어 이해, 양방향 문맥, 서브워드 토큰화
#   단점: 느리고 무거움 (GPU 필요)
#
# 실무 팁:
# 1) 먼저 TF-IDF + LR로 베이스라인 잡기
# 2) 성능이 부족하면 BERT 시도
# 3) 더 좋은 성능이 필요하면: RoBERTa, DeBERTa, GPT-4 등
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
