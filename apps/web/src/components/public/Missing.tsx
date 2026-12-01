'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Brand } from '../AuthLayout';
import { Site } from './PublicLayout';
export function Missing() {
  const router = useRouter();
  return (
    <Site className="missingPage">
      <header>
        <Brand />
        <Link href="/login">로그인</Link>
      </header>
      <section
        style={{
          maxWidth: 792,
          margin: 'clamp(32px,6vh,64px) auto',
          padding: 16,
          textAlign: 'center',
        }}
      >
        <Image
          src="/images/not-found.webp"
          alt="지도를 들고 있는 오목이와 숫자 404"
          width={760}
          height={507}
          sizes="(max-width: 800px) calc(100vw - 32px), 760px"
          style={{ width: '100%', height: 'auto' }}
        />
        <h1>찾으시는 페이지가 접혀서 사라졌어요</h1>
        <p>
          주소가 바뀌었거나 삭제된 페이지일 수 있어요.
          <br />
          오목이가 지도를 들고 같이 찾아볼게요.
        </p>
        <div className="missingActions">
          <Link className="btn primary" href="/">
            홈으로 가기
          </Link>{' '}
          <button
            onClick={() => {
              if (history.length > 1) history.back();
              else router.push('/');
            }}
          >
            이전 페이지
          </button>
        </div>
      </section>
    </Site>
  );
}
