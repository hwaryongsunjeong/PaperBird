import { expect, it, vi } from 'vitest';
import type { Request } from 'express';
import type { Pool } from 'mysql2/promise';
import {
  cookies,
  cursor,
  page,
  parse,
  name,
  password,
  transaction,
} from './index.js';
it('형식이 잘못된 쿠키가 다른 세션 쿠키 읽기를 방해하지 않는다', () => {
  expect(
    cookies({
      headers: { cookie: 'bad=%ZZ; pb_session=valid; equals=a=b' },
    } as Request),
  ).toEqual({ pb_session: 'valid', equals: 'a=b' });
});
it('잘못된 입력과 커서를 거부하고 이름 공백을 정규화한다', () => {
  expect(parse(name, '  공간  ')).toBe('공간');
  expect(() => parse(name, '   ')).toThrow();
  expect(() => parse(password, 'short')).toThrow();
  expect(() => cursor('invalid')).toThrow();
});
it('추가 행이 있을 때만 다음 페이지 커서를 반환한다', () => {
  const id = 'b4af1f4e-59ed-4dd2-9eae-5ff1dfe180e1';
  const result = page([{ id }, { id: 'second' }], 1);
  expect(result.items).toEqual([{ id }]);
  expect(cursor(result.nextCursor!)).toBe(id);
  expect(page([{ id }], 1).nextCursor).toBeNull();
});
it('작업 실패 시 커밋하지 않고 롤백 후 연결을 반납한다', async () => {
  const tx = {
    beginTransaction: vi.fn(),
    commit: vi.fn(),
    rollback: vi.fn(),
    release: vi.fn(),
  };
  const db = { getConnection: async () => tx } as unknown as Pool;
  await expect(
    transaction(db, async () => {
      throw new Error('write failed');
    }),
  ).rejects.toThrow('write failed');
  expect(tx.commit).not.toHaveBeenCalled();
  expect(tx.rollback).toHaveBeenCalledOnce();
  expect(tx.release).toHaveBeenCalledOnce();
});
