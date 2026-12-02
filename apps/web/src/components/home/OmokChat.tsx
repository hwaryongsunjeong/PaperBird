'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronLeft, X } from 'lucide-react';
import { useStored } from '../workspace/useStored';
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';
import '../../styles/omok-chat.css';
const thinking = [
  '오목이가 답변을 적고 있어요..',
  '오목이가 몸에 묻은 물을 말리는 중',
  '오목이가 서가를 살펴보고 있어요..',
];
type Message = { id: string; role: 'user' | 'assistant'; text: string };
export function OmokChat({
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
      1000,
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
    }, 3200);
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
        aria-describedby={undefined}
      >
        <header>
          <button
            className="floatingOmokChatIdentity"
            onClick={() => setProfile(!profile)}
            aria-label={profile ? '대화로 돌아가기' : '오목이 프로필 보기'}
          >
            {profile && <ChevronLeft size={16} />}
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
        {profile ? (
          <section className="floatingOmokProfile">
            <span className="omokAvatar" />
            <h2>오목이</h2>
            <p>
              문서 사이를 부지런히 날아다니는
              <br />
              PaperBird의 작은 도우미예요.
            </p>
            <dl>
              <dt>특기</dt>
              <dd>문서 찾기 · 내용 정리하기</dd>
              <dt>좋아하는 것</dt>
              <dd>잘 정리된 보고서와 따뜻한 햇살</dd>
            </dl>
            <button onClick={() => setProfile(false)}>대화로 돌아가기</button>
          </section>
        ) : (
          <>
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
              {pending && (
                <div className="floatingOmokThinking" role="status">
                  <span className="omokAvatar" />
                  <span>
                    {thinking[phase]}
                    <i>•••</i>
                  </span>
                </div>
              )}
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
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
