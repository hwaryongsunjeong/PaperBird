import { expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { Identity } from './auth.js';
vi.mock('@paperbird/server', async (original) => ({
  ...(await original<typeof import('@paperbird/server')>()),
  database: () => ({}),
}));

it('비필수 청소가 실패해도 필수 IP 제한을 실행하고 청소 재시도는 제한한다', async () => {
  const identity = new Identity();
  const cleanup = vi
    .spyOn(identity.rateLimit, 'cleanup')
    .mockRejectedValue(new Error('cleanup failed'));
  const consume = vi.spyOn(identity.rateLimit, 'consume').mockResolvedValue();
  const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
  try {
    await expect(
      identity.throttle({ ip: '127.0.0.1' } as Request),
    ).resolves.toBeUndefined();
    await identity.throttle({ ip: '127.0.0.1' } as Request);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(consume).toHaveBeenCalledTimes(2);
    now.mockReturnValue(61000);
    await identity.throttle({ ip: '127.0.0.1' } as Request);
    expect(cleanup).toHaveBeenCalledTimes(2);
    consume.mockRejectedValue(new Error('required limiter unavailable'));
    await expect(
      identity.throttle({ ip: '127.0.0.1' } as Request),
    ).rejects.toThrow('required limiter unavailable');
  } finally {
    now.mockRestore();
  }
});
