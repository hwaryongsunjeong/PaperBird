'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
type SignupDraft = {
  name: string;
  email: string;
  password: string;
  emailVerificationId: string;
};
const Context = createContext<{
  draft: SignupDraft | null;
  setDraft: (draft: SignupDraft | null) => void;
} | null>(null);
// Passwords stay in React memory for the two-step form; never browser storage.
export function SignupDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<SignupDraft | null>(null);
  return (
    <Context.Provider value={{ draft, setDraft }}>{children}</Context.Provider>
  );
}
export function useSignupDraft() {
  const value = useContext(Context);
  if (!value) throw new Error('SignupDraftProvider required');
  return value;
}
