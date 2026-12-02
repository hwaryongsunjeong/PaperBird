import { HttpException } from '@nestjs/common';
import {
  rows,
  write,
  transaction,
  fail,
  type database,
} from '@paperbird/server';

type Pool = ReturnType<typeof database>;
type Scope = 'auth-ip' | 'login-failure' | 'password-failure';
const limits: Record<Scope, number> = {
  'auth-ip': 100,
  'login-failure': 10,
  'password-failure': 10,
};
const limited = () =>
  fail(429, 'AUTH_RATE_LIMIT', '잠시 후 다시 시도해 주세요.');

/** Shared fixed windows use the database clock, never a process-wide capacity cap. */
export class AuthRateLimiter {
  constructor(private readonly db: Pool) {}

  async check(scope: Scope, key: string) {
    const [bucket] = await rows<{ count: number }>(
      this.db,
      'SELECT count FROM auth_rate_buckets WHERE scope=? AND key_hash=? AND expires_at>UTC_TIMESTAMP(3)',
      [scope, key],
    );
    if (bucket && bucket.count >= limits[scope]) limited();
  }

  async consume(scope: Scope, key: string) {
    await transaction(this.db, async (db) => {
      // The upsert obtains an exclusive key lock, including first-use races.
      await write(
        db,
        'INSERT INTO auth_rate_buckets (scope,key_hash,window_start,count,expires_at) VALUES (?,?,UTC_TIMESTAMP(3),0,DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 15 MINUTE)) ON DUPLICATE KEY UPDATE key_hash=key_hash',
        [scope, key],
      );
      const [bucket] = await rows<{ count: number; expired: number }>(
        db,
        'SELECT count,expires_at<=UTC_TIMESTAMP(3) AS expired FROM auth_rate_buckets WHERE scope=? AND key_hash=? FOR UPDATE',
        [scope, key],
      );
      if (!bucket.expired && bucket.count >= limits[scope]) limited();
      if (bucket.expired) {
        await write(
          db,
          'UPDATE auth_rate_buckets SET count=1,window_start=UTC_TIMESTAMP(3),expires_at=DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 15 MINUTE) WHERE scope=? AND key_hash=?',
          [scope, key],
        );
      } else {
        await write(
          db,
          'UPDATE auth_rate_buckets SET count=count+1 WHERE scope=? AND key_hash=?',
          [scope, key],
        );
      }
    });
  }

  async clear(scope: Scope, key: string) {
    await write(
      this.db,
      'DELETE FROM auth_rate_buckets WHERE scope=? AND key_hash=?',
      [scope, key],
    );
  }

  async cleanup() {
    await write(
      this.db,
      'DELETE FROM auth_rate_buckets WHERE expires_at<=UTC_TIMESTAMP(3) ORDER BY expires_at LIMIT 100',
    );
  }

  async failures<T>(
    scope: Exclude<Scope, 'auth-ip'>,
    key: string,
    failureCode: string,
    action: () => Promise<T>,
  ): Promise<T> {
    await this.check(scope, key);
    let result: T;
    try {
      result = await action();
    } catch (error) {
      const response =
        error instanceof HttpException ? error.getResponse() : null;
      if (
        response &&
        typeof response === 'object' &&
        'code' in response &&
        response.code === failureCode
      )
        await this.consume(scope, key);
      throw error;
    }
    await this.clear(scope, key);
    return result;
  }
}
