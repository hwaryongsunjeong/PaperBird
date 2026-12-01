'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Brand } from '../AuthLayout';
import { Site } from './PublicLayout';
export function Missing() {
  return (
    <Site>
      <header>
        <Brand />
        <Link href="/login">로그인</Link>
      </header>
      <section
        style={{
          maxWidth: 630,
          margin: 'clamp(32px,8vh,100px) auto',
          padding: 16,
          textAlign: 'center',
        }}
      >
        <Image
          src="/images/not-found.webp"
          alt="지도를 들고 있는 오목이와 숫자 404"
          width={480}
          height={320}
          style={{ width: '100%', height: 'auto' }}
        />
        <h2>찾으시는 페이지가 접혀서 사라졌어요</h2>
        <p>페이지 주소를 확인하거나 홈으로 돌아가 주세요.</p>
        <Link className="btn primary" href="/">
          홈으로
        </Link>
      </section>
    </Site>
  );
}
