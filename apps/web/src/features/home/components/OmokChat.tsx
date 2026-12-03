'use client';
import Link from 'next/link';
import { useProduct } from '@/features/workspace/model/ProductProvider';
import { useEffect, useRef, useState } from 'react';
import { ArrowUp, X } from 'lucide-react';
import { useStored } from '@/features/workspace/model/useStored';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import '@/styles/omok-chat.css';
import { OmokProfileSheet } from '@/features/home/components/OmokProfileSheet';
import { OmokThinking } from '@/features/home/components/OmokThinking';
const thinking = [
  '오목이가 답변을 적고 있어요..',
  '오목이가 몸에 묻은 물을 말리는 중',
  '오목이가 서가를 살펴보고 있어요..',
];
type Message = { id: string; role: 'user' | 'assistant'; text: string };
function PreviewOmokChat({
  open,
  onClose,
  space,
}: {
  open: boolean;
  onClose: () => void;
  space: string;
}) {
  const [messages, saveMessages] = useStored<Message[]>('chat/' + space, []);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [phase, setPhase] = useState(0);
  const [profile, setProfile] = useState(false);
  const [error, setError] = useState('');
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.scrollTo({
      top: list.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages.length, pending]);
  useEffect(() => {
    if (!pending) return;
    const interval = setInterval(
      () => setPhase((n) => (n + 1) % thinking.length),
      1600,
    );
    const timer = setTimeout(() => {
      const saved = saveMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: '어떤 문서를 찾고 계신지 알려주셔서 고마워요! 문서 제목, 작성자, 기억나는 내용을 함께 알려주시면 더 정확하게 찾을 수 있어요.\n\n지금은 화면 미리보기라 실제 문서 검색은 아직 연결되지 않았어요.',
        },
      ]);
      if (!saved) setError('대화를 저장하지 못했어요. 다시 시도해 주세요.');
      setPending(false);
    }, 5000);
    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
    // A pending response belongs to this mounted space, not a newly opened one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);
  function send() {
    if (!draft.trim() || pending) return;
    if (
      !saveMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'user', text: draft.trim() },
      ])
    ) {
      setError('대화를 저장하지 못했어요.');
      return;
    }
    setDraft('');
    setError('');
    setPhase(0);
    setPending(true);
  }
  return (
    <Dialog
      modal={false}
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent
        className="floatingOmokChat"
        showOverlay={false}
        showCloseButton={false}
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(event) => {
          if (profile) {
            event.preventDefault();
            setProfile(false);
          }
        }}
        aria-describedby={undefined}
      >
        <div className="floatingOmokConversation" inert={profile}>
          <header>
            <button
              className="floatingOmokChatIdentity"
              onClick={() => setProfile(!profile)}
              aria-label={profile ? '대화로 돌아가기' : '오목이 프로필 보기'}
            >
              <span className="omokAvatar" />
              <span>
                <DialogTitle>오목이</DialogTitle>
                <small>문서를 찾아주는 작은 동료</small>
              </span>
            </button>
            <button onClick={onClose} aria-label="오목이 대화 닫기">
              <X size={18} />
            </button>
          </header>
          <div
            ref={list}
            className="floatingOmokMessages"
            role="log"
            aria-live="polite"
          >
            {!messages.length && (
              <div className="floatingOmokWelcome">
                <span className="omokAvatar" />
                <h2>
                  안녕하세요.
                  <br />
                  무엇을 도와드릴까요?
                </h2>
                <p>찾고 싶은 문서나 궁금한 내용을 물어보세요.</p>
              </div>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={'floatingOmokMessage ' + message.role}
              >
                {message.role === 'assistant' && (
                  <span className="omokAvatar" />
                )}
                <p>{message.text}</p>
              </div>
            ))}
            {pending && <OmokThinking message={thinking[phase]} />}
          </div>
          {error && <p role="alert">{error}</p>}
          <footer>
            <div className="floatingOmokComposer">
              <textarea
                aria-label="오목이에게 메시지"
                placeholder="궁금한 문서를 물어보세요!"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              <button
                aria-label="메시지 전송"
                disabled={!draft.trim() || pending}
                onClick={send}
              >
                <ArrowUp size={18} />
              </button>
            </div>
            <small>Enter 전송 · Shift+Enter 줄바꿈</small>
          </footer>
        </div>
        {profile && <OmokProfileSheet onClose={() => setProfile(false)} />}
      </DialogContent>
    </Dialog>
  );
}

export function OmokChat(props: React.ComponentProps<typeof PreviewOmokChat>) {
  const product = useProduct();
  return product ? (
    <Dialog
      open={props.open}
      onOpenChange={(v) => {
        if (!v) props.onClose();
      }}
    >
      <DialogContent className="floatingOmokChat">
        <DialogTitle>오목이</DialogTitle>
        <div className="floatingOmokWelcome">
          <span className="omokAvatar" />
          <h2>문서 답변 서비스를 준비하고 있어요</h2>
          <p>
            AI 답변이 연결되기 전에는 통합 검색에서 접근 가능한 문서의 제목과
            본문을 찾아볼 수 있어요.
          </p>
          <Link className="underline" href="/search" onClick={props.onClose}>
            문서 검색으로 이동
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  ) : (
    <PreviewOmokChat {...props} />
  );
}
