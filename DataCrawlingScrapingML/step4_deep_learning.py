"""
=============================================================================
 Step 4: 딥러닝으로 감성 분류 (LSTM)
=============================================================================

전통 ML의 한계:
  - TF-IDF는 단어의 "순서"를 무시 → "not good"과 "good not"을 구분 못함
  - 단어 간의 의미적 유사성을 모름 → "great"와 "awesome"이 비슷하다는 것을 모름

딥러닝의 장점:
  - 단어 임베딩(Embedding): 단어를 의미 공간의 벡터로 변환
  - RNN/LSTM: 단어의 순서를 반영해서 "not good"을 이해
  - 더 복잡한 패턴 학습 가능

이 스크립트에서 배우는 것:
  1) 워드 임베딩 (Word Embedding) — 단어를 벡터로
  2) 시퀀스 패딩 (Sequence Padding) — 길이 통일
  3) LSTM (Long Short-Term Memory) — 순서 있는 텍스트 처리
  4) PyTorch로 모델 학습
  5) 학습 곡선 (Learning Curve) 분석

실행: python step4_deep_learning.py
      (step2에서 생성한 preprocessed_reviews.csv 필요)
=============================================================================
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from collections import Counter

import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 0. 디바이스 설정
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# GPU가 있으면 GPU 사용 (학습이 훨씬 빠름)
# MPS: Apple Silicon (M1/M2/M3) GPU
# CUDA: NVIDIA GPU
if torch.backends.mps.is_available():
    device = torch.device("mps")
elif torch.cuda.is_available():
    device = torch.device("cuda")
else:
    device = torch.device("cpu")
print(f"사용 디바이스: {device}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 1. 데이터 로드 및 준비
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

df = pd.read_csv("preprocessed_reviews.csv", encoding="utf-8-sig")
df = df.dropna(subset=["processed_text", "voted_up"])
df = df[df["processed_text"].str.strip().str.len() > 0]
df["voted_up"] = df["voted_up"].astype(int)

texts = df["processed_text"].tolist()
labels = df["voted_up"].tolist()

print(f"데이터: {len(texts):,}행")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 2. 어휘 사전 구축 (Vocabulary)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 딥러닝에서는 단어를 "정수 인덱스"로 변환해야 함
# "fun" → 42, "boring" → 137, "great" → 23 ...
#
# 특수 토큰:
#   <PAD> (0): 패딩 — 짧은 문장의 빈 자리를 채움
#   <UNK> (1): 미등록 단어 — 어휘 사전에 없는 단어

# 단어 빈도 계산
word_counts = Counter()
for text in texts:
    word_counts.update(text.split())

# 빈도 상위 20,000개만 사용 (희귀 단어는 UNK 처리)
VOCAB_SIZE = 20000
most_common = word_counts.most_common(VOCAB_SIZE - 2)  # PAD, UNK 자리 빼기

# 단어 → 인덱스 매핑
word2idx = {"<PAD>": 0, "<UNK>": 1}
for word, _ in most_common:
    word2idx[word] = len(word2idx)

print(f"어휘 크기: {len(word2idx):,}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 3. 텍스트를 정수 시퀀스로 변환
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# "fun great recommend" → [42, 23, 108]
#
# MAX_LEN: 모든 시퀀스를 같은 길이로 맞춤 (텐서 연산에 필요)
# - 짧은 문장: 뒤에 0(PAD) 추가 → [42, 23, 0, 0, 0]
# - 긴 문장: 뒤를 잘라냄 → [42, 23, 108, 55, 72]

MAX_LEN = 200  # 최대 200단어 (Step 1의 텍스트 길이 분석 결과 참고)


def encode_text(text: str) -> list:
    """텍스트를 정수 시퀀스로 변환"""
    tokens = text.split()
    indices = [word2idx.get(t, 1) for t in tokens]  # 없는 단어는 UNK(1)

    # 패딩 or 잘라내기
    if len(indices) < MAX_LEN:
        indices += [0] * (MAX_LEN - len(indices))   # 뒤에 PAD 추가
    else:
        indices = indices[:MAX_LEN]                   # 뒤를 잘라냄

    return indices


# 전체 변환
encoded = [encode_text(t) for t in texts]

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 4. PyTorch Dataset & DataLoader
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# Dataset: 데이터 한 건을 반환하는 객체
# DataLoader: 미니배치를 만들어서 모델에 공급
#   - batch_size=64: 한 번에 64개씩 모델에 넣음
#   - shuffle=True: 에포크마다 데이터 순서를 섞음 (과적합 방지)


class ReviewDataset(Dataset):
    """PyTorch Dataset: 각 리뷰를 (텍스트 시퀀스, 레이블) 쌍으로 반환"""

    def __init__(self, sequences, labels):
        self.sequences = torch.tensor(sequences, dtype=torch.long)
        self.labels = torch.tensor(labels, dtype=torch.float32)

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, idx):
        return self.sequences[idx], self.labels[idx]


# Train/Test 분리
X_train, X_test, y_train, y_test = train_test_split(
    encoded, labels, test_size=0.2, stratify=labels, random_state=42
)

BATCH_SIZE = 64

train_dataset = ReviewDataset(X_train, y_train)
test_dataset = ReviewDataset(X_test, y_test)

train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False)

print(f"학습 배치 수: {len(train_loader)}, 테스트 배치 수: {len(test_loader)}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 5. LSTM 모델 정의
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# LSTM (Long Short-Term Memory): RNN의 개선 버전
#
# 왜 RNN? 텍스트는 "순서"가 중요함
#   "not bad" ≠ "bad not" — 순서에 따라 의미가 달라짐
#   RNN은 단어를 순서대로 처리하면서 "기억"을 유지
#
# 왜 LSTM? 기본 RNN은 긴 문장에서 앞부분을 잊어버림 (기울기 소실)
#   LSTM은 "게이트" 메커니즘으로 중요한 정보를 오래 기억
#   - Forget Gate: 이전 정보 중 버릴 것 결정
#   - Input Gate: 새 정보 중 저장할 것 결정
#   - Output Gate: 현재 출력에 사용할 정보 결정
#
# 모델 구조:
#   Embedding → LSTM → Dropout → FC(Linear) → Sigmoid
#
#   1) Embedding: 단어 인덱스 → 벡터 (학습 가능한 행렬)
#      "fun"(42) → [0.2, -0.1, 0.8, ...] (128차원 벡터)
#   2) LSTM: 시퀀스를 순서대로 처리, 최종 hidden state 출력
#   3) Dropout: 랜덤으로 뉴런을 꺼서 과적합 방지
#   4) FC: hidden state → 1개 값 (추천 확률)
#   5) Sigmoid: 0~1 사이 확률로 변환


class LSTMClassifier(nn.Module):
    def __init__(self, vocab_size, embed_dim, hidden_dim, num_layers, dropout):
        super().__init__()

        # Embedding Layer: 단어를 밀집 벡터(dense vector)로 변환
        # vocab_size: 어휘 크기 (20,000)
        # embed_dim: 임베딩 차원 (128) — 각 단어를 128차원 벡터로 표현
        # padding_idx=0: PAD 토큰은 항상 영벡터
        self.embedding = nn.Embedding(vocab_size, embed_dim, padding_idx=0)

        # LSTM Layer
        # input_size: 입력 차원 (임베딩 차원)
        # hidden_size: LSTM의 숨겨진 상태 크기
        # num_layers: LSTM을 몇 겹 쌓을지 (깊을수록 복잡한 패턴)
        # batch_first=True: 입력 형태를 (배치, 시퀀스, 피처)로
        # bidirectional=True: 양방향 LSTM
        #   → 앞→뒤 + 뒤→앞 양쪽으로 읽음 (문맥 이해력 향상)
        #   → hidden_dim이 2배가 됨
        self.lstm = nn.LSTM(
            input_size=embed_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            bidirectional=True,
            dropout=dropout if num_layers > 1 else 0,
        )

        # Dropout: 과적합 방지
        # 학습 시 랜덤으로 50%의 뉴런을 비활성화
        # → 특정 뉴런에 의존하지 않게 만듦
        self.dropout = nn.Dropout(dropout)

        # Fully Connected Layer: 최종 분류
        # hidden_dim * 2: 양방향이므로 2배
        self.fc = nn.Linear(hidden_dim * 2, 1)

    def forward(self, x):
        # x: (batch_size, seq_len) — 정수 시퀀스

        embedded = self.embedding(x)        # (batch, seq_len, embed_dim)
        lstm_out, (hidden, _) = self.lstm(embedded)
        # hidden: (num_layers*2, batch, hidden_dim) — 양방향이므로 *2

        # 양방향 LSTM의 마지막 hidden state를 연결
        # hidden[-2]: 순방향의 마지막, hidden[-1]: 역방향의 마지막
        hidden_cat = torch.cat((hidden[-2], hidden[-1]), dim=1)

        dropped = self.dropout(hidden_cat)
        output = self.fc(dropped)           # (batch, 1)
        return output.squeeze(1)            # (batch,)


# 하이퍼파라미터 설정
EMBED_DIM = 128     # 임베딩 차원
HIDDEN_DIM = 128    # LSTM hidden 차원
NUM_LAYERS = 2      # LSTM 레이어 수
DROPOUT = 0.3       # 드롭아웃 비율
LEARNING_RATE = 0.001
NUM_EPOCHS = 10

model = LSTMClassifier(
    vocab_size=len(word2idx),
    embed_dim=EMBED_DIM,
    hidden_dim=HIDDEN_DIM,
    num_layers=NUM_LAYERS,
    dropout=DROPOUT,
).to(device)

# 모델 구조 출력
print("\n" + "=" * 60)
print("  LSTM 모델 구조")
print("=" * 60)
print(model)
total_params = sum(p.numel() for p in model.parameters())
print(f"\n  총 파라미터 수: {total_params:,}")
print()

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 6. 손실 함수 & 옵티마이저 설정
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 손실 함수 (Loss Function): 모델의 예측이 얼마나 틀렸는지 측정
# BCEWithLogitsLoss: Binary Cross-Entropy (이진 분류용)
#   → Sigmoid + BCE를 합친 것 (수치적으로 더 안정적)
#   pos_weight: 클래스 불균형 보정 (비추천이 적으면 비추천에 더 큰 가중치)

n_pos = sum(y_train)
n_neg = len(y_train) - n_pos
pos_weight = torch.tensor([n_neg / max(n_pos, 1)]).to(device)

criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight)

# 옵티마이저 (Optimizer): 손실을 줄이는 방향으로 가중치 업데이트
# Adam: 가장 널리 쓰이는 옵티마이저
#   - 학습률(learning rate) 자동 조절
#   - 모멘텀 사용으로 빠른 수렴
optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 7. 학습 루프
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 에포크(Epoch): 전체 학습 데이터를 한 번 다 본 것
# 미니배치(Mini-batch): 전체 데이터를 쪼개서 한 번에 일부만 학습
#   → 메모리 효율적 + 일반화 성능 향상
#
# 학습 과정:
#   1) Forward: 입력 → 예측값 계산
#   2) Loss: 예측값과 정답의 차이 계산
#   3) Backward: 손실의 기울기(gradient) 계산 → 역전파
#   4) Update: 기울기 방향으로 가중치 조정 → 옵티마이저

train_losses = []
test_losses = []
train_accs = []
test_accs = []

print("=" * 60)
print("  학습 시작")
print("=" * 60)

for epoch in range(NUM_EPOCHS):
    # ── 학습 모드 ──
    model.train()  # Dropout 활성화, BatchNorm 학습 모드
    running_loss = 0.0
    correct = 0
    total = 0

    for batch_x, batch_y in train_loader:
        batch_x = batch_x.to(device)
        batch_y = batch_y.to(device)

        # Forward pass
        outputs = model(batch_x)
        loss = criterion(outputs, batch_y)

        # Backward pass
        optimizer.zero_grad()   # 이전 기울기 초기화 (안 하면 누적됨)
        loss.backward()         # 기울기 계산 (역전파)
        optimizer.step()        # 가중치 업데이트

        running_loss += loss.item() * batch_x.size(0)
        preds = (torch.sigmoid(outputs) > 0.5).float()
        correct += (preds == batch_y).sum().item()
        total += batch_y.size(0)

    train_loss = running_loss / total
    train_acc = correct / total
    train_losses.append(train_loss)
    train_accs.append(train_acc)

    # ── 평가 모드 ──
    model.eval()  # Dropout 비활성화, BatchNorm 평가 모드
    running_loss = 0.0
    correct = 0
    total = 0
    all_preds = []
    all_labels = []

    with torch.no_grad():  # 기울기 계산 안 함 (메모리 절약 + 속도 향상)
        for batch_x, batch_y in test_loader:
            batch_x = batch_x.to(device)
            batch_y = batch_y.to(device)

            outputs = model(batch_x)
            loss = criterion(outputs, batch_y)

            running_loss += loss.item() * batch_x.size(0)
            preds = (torch.sigmoid(outputs) > 0.5).float()
            correct += (preds == batch_y).sum().item()
            total += batch_y.size(0)
            all_preds.extend(preds.cpu().numpy())
            all_labels.extend(batch_y.cpu().numpy())

    test_loss = running_loss / total
    test_acc = correct / total
    test_losses.append(test_loss)
    test_accs.append(test_acc)

    print(f"  Epoch {epoch+1:>2}/{NUM_EPOCHS} | "
          f"Train Loss: {train_loss:.4f} Acc: {train_acc:.4f} | "
          f"Test Loss: {test_loss:.4f} Acc: {test_acc:.4f}")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 8. 최종 평가
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("\n" + "=" * 60)
print("  최종 테스트 결과")
print("=" * 60)
print(classification_report(
    all_labels, all_preds,
    target_names=["비추천", "추천"]
))

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 9. 학습 곡선 시각화
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 학습 곡선: 에포크별 손실/정확도 추이
# 이것으로 "과적합 여부"를 판단할 수 있음:
# - Train Loss↓ + Test Loss↓ → 아직 학습 여지가 있음
# - Train Loss↓ + Test Loss↑ → 과적합! 학습을 멈춰야 함
# - 둘 다 높으면 → 과소적합 (모델이 너무 단순)

fig, axes = plt.subplots(1, 2, figsize=(14, 5))

# Loss 곡선
axes[0].plot(train_losses, label="Train Loss", marker="o")
axes[0].plot(test_losses, label="Test Loss", marker="s")
axes[0].set_xlabel("Epoch")
axes[0].set_ylabel("Loss")
axes[0].set_title("Loss Curve")
axes[0].legend()
axes[0].grid(alpha=0.3)

# Accuracy 곡선
axes[1].plot(train_accs, label="Train Accuracy", marker="o")
axes[1].plot(test_accs, label="Test Accuracy", marker="s")
axes[1].set_xlabel("Epoch")
axes[1].set_ylabel("Accuracy")
axes[1].set_title("Accuracy Curve")
axes[1].legend()
axes[1].grid(alpha=0.3)

plt.tight_layout()
plt.savefig("step4_learning_curves.png", dpi=150, bbox_inches="tight")
plt.close()
print("  → step4_learning_curves.png 저장됨")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 10. 모델 저장
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# 학습된 모델을 저장해두면 나중에 불러와서 바로 예측 가능
torch.save({
    "model_state_dict": model.state_dict(),
    "word2idx": word2idx,
    "config": {
        "vocab_size": len(word2idx),
        "embed_dim": EMBED_DIM,
        "hidden_dim": HIDDEN_DIM,
        "num_layers": NUM_LAYERS,
        "dropout": DROPOUT,
        "max_len": MAX_LEN,
    }
}, "lstm_model.pt")

print("\n  모델 저장: lstm_model.pt")

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 11. 새 리뷰 예측 테스트
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

print("\n" + "=" * 60)
print("  새 리뷰 예측 테스트")
print("=" * 60)

test_reviews = [
    "absolutely amazing game love every second",
    "terrible waste money buggy unplayable garbage",
    "decent game nothing special okay time",
    "best game ever play highly recommend everyone",
    "refund broken mess developer abandon",
]

model.eval()
for text in test_reviews:
    seq = encode_text(text)
    tensor = torch.tensor([seq], dtype=torch.long).to(device)
    with torch.no_grad():
        prob = torch.sigmoid(model(tensor)).item()
    sentiment = "추천" if prob > 0.5 else "비추천"
    print(f"  [{sentiment}] ({prob:.3f}) {text}")

print()
print("=" * 60)
print("  Step 4 완료!")
print("  → 다음 단계: step5_transformer.py (BERT Fine-tuning)")
print("=" * 60)
