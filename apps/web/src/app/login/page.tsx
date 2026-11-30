import Link from 'next/link';
import * as c from '../page.css';
export default function LoginPlaceholder() {
  return (
    <main className={c.section}>
      <h1>로그인</h1>
      <p>로그인은 #27에서 연결됩니다.</p>
      <Link className={c.cta} href="/">
        메인으로
      </Link>
    </main>
  );
}
