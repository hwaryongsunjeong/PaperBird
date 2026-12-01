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
      <div className={profile ? 'profileLayout' : ''}>
        {profile && (
          <aside className="profileCard">
            <UserAvatar name={name} size="profile" />
            <h2>{name}</h2>
            <small>라온게임즈</small>
            <hr />
            <b>내 스페이스</b>
            {['테트리스RPG', '블록퍼즐 모바일', '신규 IP 프로토타입'].map(
              (n) => (
                <p key={n}>{n}</p>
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
          <section className="panel" style={{ maxWidth: 820 }}>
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
                    const local = space === 'local' && readSpace();
                    if (local) saveSpace({ ...local, name, color });
                    if (!persist({ name, game, notices, color })) return;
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
                    <UserAvatar name={name} size="profile" />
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
                      <p>소속 · 라온게임즈</p>
                    ) : (
                      <Field name="게임">
                        <input
                          value={game}
                          onChange={(e) => G(e.target.value)}
                        />
                      </Field>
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
                <Button type="submit">저장</Button>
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
