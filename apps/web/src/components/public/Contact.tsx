'use client';
import { useState } from 'react';
import { Public } from './PublicLayout';
export function Contact() {
  const [done, D] = useState(false);
  const [kind,setKind]=useState('사용 방법');
  return (
    <Public lightFooter>
      <div className="columns">
        <div>
          <h1>문의하기</h1>
          <p>사용하다 막히거나 오류를 발견했다면 알려 주세요. 평일 10:00–18:00에 확인하고, 보통 하루 안에 답장해요.</p>
          <aside className="contactInfo">
            이메일 · support@paperbird.example<br/>응답 시간 · 평일 10:00–18:00
          </aside>
        </div>
        <form
          className="card"
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            D(true);
          }}
        >
          {done ? (
            <p role="status">문의 입력을 확인했어요.</p>
          ) : (
            <>
              <fieldset className="contactKinds"><legend>문의 유형</legend>{['사용 방법','오류 신고','계정 · 권한','기능 제안','기타'].map(v=><button type="button" aria-pressed={kind===v} onClick={()=>setKind(v)} key={v}>{v}</button>)}</fieldset>
              <label>답장 받을 이메일<input type="email" required placeholder="name@company.com" /></label>
              <label>제목<input required placeholder="한 줄로 요약해 주세요" /></label>
              <label>
                내용
                <textarea required placeholder="어떤 화면에서 무엇을 하려다 막혔는지 적어 주세요"/>
              </label>
              <label className="attachment">스크린샷 첨부 (PNG, JPG · 최대 10MB)<input type="file" accept="image/png,image/jpeg" onChange={e=>{const file=e.target.files?.[0];e.target.setCustomValidity(file && file.size>10*1024*1024 ? '10MB 이하 이미지를 선택해 주세요.' : '');}} /></label>
              <label>
                <span>
                  <input type="checkbox" required /> 개인정보 수집 및 이용에
                  동의합니다
                </span>
              </label>
              <button className="primary">문의 보내기</button>
            </>
          )}
        </form>
      </div>
    </Public>
  );
}
