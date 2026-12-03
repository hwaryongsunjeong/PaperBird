'use client';
import { useEffect, useRef, useState } from 'react';
import {
  emailAction,
  emailStatus,
  isEmailVerified,
  type EmailProof,
} from '../api/emailVerification';
import { ApiError } from '@/lib/api/client';

export function useEmailVerification(email?: string, fallbackEmail = '') {
  const [proof, setProof] = useState<EmailProof | null>(null);
  const [error, setError] = useState('');
  const [duplicate, setDuplicate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [now, setNow] = useState(0);
  const revision = useRef({ value: 0 });
  const locked = useRef(false);
  useEffect(() => {
    let active = true;
    const requestState = revision.current;
    const refresh = () => {
      const rev = revision.current.value;
      void emailStatus()
        .then((value) => {
          if (active && rev === revision.current.value && !locked.current)
            setProof(value);
        })
        .catch(() => {
          if (active && rev === revision.current.value)
            setError(
              '인증 상태를 확인하지 못했어요. 상태를 다시 확인해 주세요.',
            );
        });
    };
    refresh();
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      requestState.value++;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const effectiveEmail = email ?? proof?.email ?? fallbackEmail;
  const current =
    proof?.email === effectiveEmail.trim().toLowerCase() ? proof : null;
  async function action(
    kind: 'request' | 'verify' | 'status',
    submittedCode = code,
  ) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    setDuplicate(false);
    const rev = ++revision.current.value;
    try {
      const result =
        kind === 'status'
          ? await emailStatus()
          : await emailAction(
              kind,
              kind === 'request'
                ? { email: effectiveEmail.trim().toLowerCase() }
                : { challengeId: current?.challengeId, code: submittedCode },
            );
      if (rev === revision.current.value) {
        setProof(result);
        setNow(Date.now());
        if (kind === 'request') setCode('');
        return result;
      }
    } catch (e) {
      if (rev === revision.current.value) {
        setError(
          e instanceof Error ? e.message : '인증 요청을 처리하지 못했어요.',
        );
        setDuplicate(e instanceof ApiError && e.code === 'ALREADY_EXISTS');
        if (
          e instanceof ApiError &&
          ['EMAIL_VERIFICATION_EXPIRED', 'EMAIL_CODE_LIMIT'].includes(e.code)
        )
          setProof(null);
        if (
          kind === 'request' ||
          (e instanceof ApiError && e.code === 'EMAIL_VERIFICATION_EXPIRED')
        ) {
          // A failed/uncertain delivery may already have replaced the challenge.
          // Hide the old code immediately; never restore it if the status read fails.
          setProof(null);
          setCode('');
          const latest = await emailStatus().catch(() => null);
          if (rev === revision.current.value) {
            setProof(latest);
            setNow(Date.now());
          }
        }
      }
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function reset() {
    revision.current.value++;
    setProof(null);
    setCode('');
    setError('');
    setDuplicate(false);
  }
  return {
    proof: current,
    error,
    duplicate,
    busy,
    code,
    setCode,
    clearError: () => setError(''),
    reset,
    action,
    verified: now > 0 && isEmailVerified(current, effectiveEmail, now),
    seconds:
      Math.max(
        0,
        Math.ceil((Date.parse(current?.expiresAt ?? '') - now) / 1000),
      ) || 0,
    cooldown:
      Math.max(
        0,
        Math.ceil((Date.parse(current?.resendAfter ?? '') - now) / 1000),
      ) || 0,
  };
}
