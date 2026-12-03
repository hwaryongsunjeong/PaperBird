import { api, ApiError, type Account } from '@/lib/api/client';

type Signup = {
  name: string;
  email: string;
  password: string;
  emailVerificationId: string;
};

// Only resume a matching, authenticated founder's incomplete onboarding.
// A company name or submitted password alone is never proof of ownership.
async function resumeCompany(
  account: Account,
  email: string,
  companyName: string,
) {
  if (account.user?.email.toLowerCase() !== email.trim().toLowerCase()) return;
  const matches = account.companies?.filter(
    (company) =>
      company.name.trim().normalize('NFC') ===
        companyName.trim().normalize('NFC') && company.role === 'executive',
  );
  if (matches?.length !== 1) return;
  const setup = await api<{ canInvite: boolean; state: string }>(
    'identity',
    '/companies/' + matches[0].id + '/administrator-setup',
  );
  if (setup.canInvite && ['required', 'invited'].includes(setup.state))
    return { companyId: matches[0].id };
}

export async function registerCompany(draft: Signup, companyName: string) {
  const current = await api<Account>('identity', '/auth/me');
  const existing = await resumeCompany(current, draft.email, companyName);
  if (existing) return existing;
  try {
    return await api<{ companyId: string }>('identity', '/auth/signup', {
      method: 'POST',
      csrf: current.csrfToken,
      body: { ...draft, companyName },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const duplicate = error.status === 409 && error.code === 'ALREADY_EXISTS';
    if (
      duplicate ||
      error.status === 0 ||
      error.status >= 500 ||
      error.code === 'INVALID_RESPONSE'
    ) {
      try {
        const account = await api<Account>('identity', '/auth/me');
        const recovered = await resumeCompany(
          account,
          draft.email,
          companyName,
        );
        if (recovered) return recovered;
      } catch {
        // Preserve the original result. Never retry the registration POST.
      }
    }
    if (duplicate)
      throw new ApiError(
        409,
        'ALREADY_EXISTS',
        '회원가입에 사용한 이메일이 이미 등록되어 있어요. 기존 계정으로 로그인하거나 이메일을 수정해 주세요. 최초 관리자 등록이 남아 있다면 로그인 후 홈의 관리자 등록 알림에서 이어갈 수 있어요.',
      );
    throw error;
  }
}
