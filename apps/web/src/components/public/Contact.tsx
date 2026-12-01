'use client';
import { useState } from 'react';
import { Public } from './PublicLayout';
export function Contact() {
  const [done, D] = useState(false);
  return (
    <Public>
      <div className="columns">
        <div>
          <h1>문의하기</h1>
          <p>PaperBird 사용 중 궁금한 점을 알려 주세요.</p>
          <aside className="contactInfo">
            서비스 이용과 요금제, 기술 지원 문의를 접수해요.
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
              <label>
                문의 유형
                <select>
                  <option>서비스 이용</option>
                  <option>요금제</option>
                  <option>기술 지원</option>
                </select>
              </label>
              <label>
                이름
                <input required />
              </label>
              <label>
                이메일
                <input type="email" required />
              </label>
              <label>
                내용
                <textarea required />
              </label>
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
