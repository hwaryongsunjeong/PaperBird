'use client';
import { WorkspaceDialog } from './WorkspaceDialog';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { UserAvatar } from '../UserAvatar';
import { useStored } from './useStored';
import { readSpace, saveSpace, deleteSpace, type Color } from './spacePreview';
import { SpaceColorPicker } from './SpaceColorPicker';
import { sampleName } from '../home/sample';
import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Workspace, Field, Tabs } from './UI';

const subscribe = () => () => {};
export function Account({ space }: { space?: string }) {
  const localName = useSyncExternalStore(
    subscribe,
    () => (space === 'local' ? readSpace()?.name : null),
    () => null,
  );
  const profile = !space,
    key = profile ? 'profile' : space + '/settings',
    tabs = profile
      ? ['프로필', '보안', '알림']
      : ['일반', '유저 반응 보고서', '위험 구역'];
  const [saved, persist] = useStored(key, {
    name: profile ? '이승열' : localName || sampleName(space || ''),
    game: localName || sampleName(space || 'demo'),
    photo: '',
    job: '대표 · PD',
    description: '라이브 운영 팀의 보고서 공간이에요.',
    color: '차콜' as Color,
    notices: [true, true, true],
  });
  const localColor = useSyncExternalStore(
    subscribe,
    () => (space === 'local' ? readSpace()?.color : null),
    () => null,
  );
  const [editedColor, setColor] = useState<Color | null>(null),
    color = editedColor ?? localColor ?? saved.color ?? '차콜';
  const [tab, T] = useState(tabs[0]),
    [editedName, N] = useState<string | null>(null),
    [photo, setPhoto] = useState<string | null>(null),
    [job, setJob] = useState<string | null>(null),
    [description, setDescription] = useState<string | null>(null),
    [editedGame, G] = useState<string | null>(null),
    [editedNotices, S] = useState<boolean[] | null>(null),
    [confirm, C] = useState(''),
    [msg, M] = useState('');
  const name = editedName ?? localName ?? saved.name,
    game = editedGame ?? saved.game,
    notices = editedNotices ?? saved.notices;
  const [dialogOpen, setDialogOpen] = useState(false),
    router = useRouter();
  return (
    <Workspace space={space} title={profile ? '마이페이지' : '스페이스 설정'}>
      <p className="viewSubtitle">
        {profile
          ? '내 계정과 알림을 관리해요'
          : name + ' 스페이스의 이름과 보고서 자동화를 관리해요'}
      </p>
      <div className={profile ? 'profileLayout' : ''}>
        {profile && (
          <aside className="profileCard">
            <UserAvatar
              name={name}
              size="portrait"
              photo={photo ?? saved.photo}
            />
            <h2>{name}</h2>
            <small>seungyeol@raongames.io</small>
            <p className="chip">임원</p>
            <hr />
            <b>회사</b>
            <p>라온게임즈</p>
            <hr />
            <b>소속 스페이스</b>
            {['테트리스RPG', '블록퍼즐 모바일', '신규 IP 프로토타입'].map(
              (n) => (
                <p className="profileSpace" key={n}>
                  {n}
                </p>
              ),
            )}
          </aside>
        )}
        <div>
          <Tabs
            items={tabs}
            value={tab}
            onChange={(s) => {
              T(s);
              M('');
            }}
          />
          <section
            className="panel"
            style={{ maxWidth: profile ? undefined : 880 }}
          >
            <h2>{tab}</h2>
            {tab === '위험 구역' ? (
              <>
                <p>스페이스 삭제</p>
                <Button variant="outline" onClick={() => setDialogOpen(true)}>
                  삭제
                </Button>
              </>
            ) : (
              <form
                key={tab}
                method="post"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (tab === '보안') {
                    const d = new FormData(e.currentTarget);
                    if (d.get('password') !== d.get('confirmation')) {
                      M('새 비밀번호가 일치하지 않아요.');
                      return;
                    }
                    e.currentTarget.reset();
                    M('비밀번호 변경 입력을 확인했어요.');
                    return;
                  }
                  try {
                    const changes =
                      tab === '프로필'
                        ? {
                            name,
                            photo: photo ?? saved.photo,
                            job: job ?? saved.job,
                          }
                        : tab === '일반'
                          ? {
                              name,
                              game,
                              color,
                              description: description ?? saved.description,
                            }
                          : { notices };
                    const local =
                      tab === '일반' && space === 'local' && readSpace();
                    if (local) saveSpace({ ...local, name, color });
                    if (!persist({ ...saved, ...changes })) {
                      if (local) saveSpace(local);
                      return;
                    }
                  } catch {
                    M('저장하지 못했어요. 다시 시도해 주세요.');
                    return;
                  }
                  M('저장했어요.');
                }}
              >
                {tab === '일반' && (
                  <SpaceColorPicker
                    name={name}
                    color={color}
                    onChange={setColor}
                  />
                )}
                {tab === '프로필' && (
                  <section>
                    <h3>프로필 사진</h3>
                    <div className="photoActions">
                      <UserAvatar
                        name={name}
                        size="editor"
                        photo={photo ?? saved.photo}
                      />
                      <label className="button">
                        사진 변경
                        <input
                          className="sr-only"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            try {
                              const bitmap = await createImageBitmap(file);
                              const canvas = document.createElement('canvas');
                              canvas.width = canvas.height = 128;
                              const edge = Math.min(
                                bitmap.width,
                                bitmap.height,
                              );
                              canvas
                                .getContext('2d')
                                ?.drawImage(
                                  bitmap,
                                  (bitmap.width - edge) / 2,
                                  (bitmap.height - edge) / 2,
                                  edge,
                                  edge,
                                  0,
                                  0,
                                  128,
                                  128,
                                );
                              bitmap.close();
                              setPhoto(canvas.toDataURL('image/png'));
                              M('');
                            } catch {
                              M('이미지를 열지 못했어요.');
                            }
                          }}
                        />
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setPhoto('')}
                      >
                        삭제
                      </Button>
                    </div>
                  </section>
                )}
                {tab === '프로필' || tab === '일반' ? (
                  <>
                    <Field name={profile ? '이름' : '스페이스 이름'}>
                      <input
                        required
                        value={name}
                        onChange={(e) => N(e.target.value)}
                      />
                    </Field>
                    {profile ? (
                      <>
                        <Field name="직함 · 직무">
                          <input
                            value={job ?? saved.job ?? ''}
                            onChange={(e) => setJob(e.target.value)}
                          />
                        </Field>
                        <Field name="이메일">
                          <input readOnly value="seungyeol@raongames.io" />
                        </Field>
                        <small>이메일은 가입 계정이라 바꿀 수 없어요.</small>
                      </>
                    ) : (
                      <>
                        <Field name="게임">
                          <input
                            value={game}
                            onChange={(e) => G(e.target.value)}
                          />
                        </Field>
                        <Field name="설명">
                          <textarea
                            value={description ?? saved.description ?? ''}
                            onChange={(e) => setDescription(e.target.value)}
                          />
                        </Field>
                        <Field name="소속 회사">
                          <input readOnly value="라온게임즈" />
                        </Field>
                      </>
                    )}
                  </>
                ) : tab === '보안' ? (
                  <>
                    {['현재 비밀번호', '새 비밀번호', '새 비밀번호 확인'].map(
                      (l, i) => (
                        <Field key={l} name={l}>
                          <input
                            type="password"
                            required
                            minLength={i ? 8 : 1}
                            autoComplete={
                              i ? 'new-password' : 'current-password'
                            }
                            name={['current', 'password', 'confirmation'][i]}
                          />
                        </Field>
                      ),
                    )}
                  </>
                ) : (
                  <>
                    {!profile && <p>매주 금요일 18:00 자동 생성</p>}
                    {(profile
                      ? ['문서 상태 변경', '보고서 도착', '코멘트']
                      : [
                          '보고서 자동 생성',
                          '팀장에게 전달',
                          '신규 구성원 열람',
                        ]
                    ).map((s, i) => (
                      <p key={s}>
                        <label>
                          <Switch
                            checked={notices[i]}
                            onCheckedChange={(checked) =>
                              S(notices.map((v, j) => (j === i ? checked : v)))
                            }
                          />
                          {s}
                        </label>
                      </p>
                    ))}
                  </>
                )}
                <div className="actions">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(e) => {
                      e.currentTarget.form?.reset();
                      if (tab === '프로필') {
                        N(null);
                        setJob(null);
                        setPhoto(null);
                      } else if (tab === '일반') {
                        N(null);
                        G(null);
                        setDescription(null);
                        setColor(null);
                      } else if (tab !== '보안') {
                        S(null);
                      }
                      M('');
                    }}
                  >
                    취소
                  </Button>
                  <Button type="submit">저장</Button>
                </div>
              </form>
            )}
            <p role="status">{msg}</p>
          </section>
        </div>
      </div>
      <WorkspaceDialog
        title="스페이스 삭제"
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      >
        <Field name={'확인하려면 ' + name + ' 입력'}>
          <input value={confirm} onChange={(e) => C(e.target.value)} />
        </Field>
        <div className="actions">
          <Button variant="outline" onClick={() => setDialogOpen(false)}>
            취소
          </Button>
          <Button
            variant="outline"
            disabled={!name || confirm !== name}
            onClick={() => {
              try {
                sessionStorage.removeItem('pb-ui-' + key);
                if (space === 'local') deleteSpace();
              } catch {
                window.dispatchEvent(new Event('pb-save-error'));
                return;
              }
              setDialogOpen(false);
              router.push('/');
            }}
          >
            삭제
          </Button>
        </div>
      </WorkspaceDialog>
    </Workspace>
  );
}
