'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { driver, type DriveStep, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';

type Hint = [string, string, string];
function hints(path: string): Hint[] {
  if (path === '/verify-email')
    return [
      [
        '.pb-components-account-steps-steps',
        '계정 인증 단계',
        '계정 인증을 마치면 회사 정보를 입력해요.',
      ],
      [
        '.pb-verify-email-page-content',
        '이메일 확인',
        '가입한 주소와 스팸함을 확인해 주세요. 현재 화면은 인증 안내 프리뷰이며 실제 메일 전송은 아직 연결되지 않았어요.',
      ],
    ];
  if (path === '/spaces/new' || path === '/onboarding/space')
    return [
      [
        '.spaceAvatarPicker',
        '스페이스 이미지',
        '사진을 업로드하고 프레임에 맞게 자르세요. 사진을 적용하면 색상 선택이 잠기고 삭제하면 다시 선택할 수 있어요.',
      ],
      [
        'form',
        '스페이스 만들기',
        '스페이스 이름을 입력하세요. 게임 연결은 선택 사항이고, 첫 스페이스는 건너뛸 수 있어요.',
      ],
    ];
  if (
    path === '/login' ||
    path.startsWith('/login/') ||
    path === '/signup' ||
    path === '/forgot-password' ||
    path === '/reset-password'
  )
    return [
      [
        'form',
        '계정 정보 입력',
        path === '/signup'
          ? '이름·이메일·비밀번호와 필수 동의를 입력하세요. 작성 내용은 다음 단계로 이어집니다.'
          : '화면의 안내에 따라 계정 정보를 입력하세요. 비밀번호 옆 눈 아이콘으로 입력 내용을 확인할 수 있어요.',
      ],
    ];
  if (path.startsWith('/onboarding/') || path.startsWith('/invite/'))
    return [
      [
        'form',
        '팀과 함께 시작하기',
        '회사나 초대 정보를 확인하고 필요한 항목을 입력하세요. 표시된 필수 입력을 완료한 뒤 다음 단계로 이동해요.',
      ],
      [
        'main h1',
        '현재 단계',
        '현재 화면의 안내를 확인하세요. 뒤로 이동하거나 초대를 건너뛰어 나중에 이어갈 수도 있어요.',
      ],
    ];
  if (path === '/workspace')
    return [
      [
        'main aside',
        '서버 스페이스',
        '참여 중인 스페이스를 선택하세요. 관리자 계정은 회사 구성원과 초대를 관리할 수 있어요.',
      ],
      [
        'main section',
        '문서와 양식',
        '문서 작성·검토·코멘트와 회사 템플릿을 서버에 저장합니다. 저장 실패 안내가 있으면 입력을 유지한 채 다시 시도하세요.',
      ],
      [
        'form',
        '계정으로 연결',
        '계정으로 로그인하거나 회사를 생성해 실제 서버 데이터를 사용하세요.',
      ],
    ];
  if (path === '/contact')
    return [
      [
        '.contactTypeChoices',
        '문의 분류',
        '사용 방법·오류·계정 등 문의할 주제를 선택하세요.',
      ],
      [
        '.contactFormFields',
        '문의 내용',
        '재현 상황과 스크린샷을 첨부할 수 있어요. 현재는 화면 프리뷰이며 실제 문의를 전송하지 않아요.',
      ],
    ];
  if (path === '/welcome')
    return [
      [
        '.welcomeCopy',
        'PaperBird 시작하기',
        '문서 작성·검토·공유를 연결하는 팀 협업 플랫폼이에요. 시작하기로 가입하거나 소개에서 실제 화면을 살펴보세요.',
      ],
      [
        '.marketWorkflow',
        '하나로 이어지는 작업',
        '작성, 검토, 전달, 발견 순서로 문서의 흐름을 확인하세요.',
      ],
      [
        '.marketBento',
        '기능 둘러보기',
        '보드, 템플릿과 블록, 오목이의 역할을 알아볼 수 있어요.',
      ],
    ];
  if (path === '/about')
    return [
      [
        '.aboutHero',
        '서비스 이해하기',
        'PaperBird가 문서를 팀의 지식으로 연결하는 과정을 소개해요.',
      ],
      [
        '.aboutAnchorNav',
        '원하는 기능으로 이동',
        '작성·검토·공유·발견을 눌러 실제 제품 화면과 설명을 함께 살펴보세요.',
      ],
    ];
  if (path === '/pricing')
    return [
      [
        '.billingSwitch',
        '결제 주기',
        '월간·연간 예시 금액을 비교할 수 있어요.',
      ],
      [
        '.pricingCards',
        '팀에 맞는 플랜',
        '팀 규모별 제공량을 비교하세요. 결제 버튼은 준비 중 안내만 표시하며 결제하지 않아요.',
      ],
      [
        '.planComparison',
        '상세 비교',
        '각 플랜의 기능과 수량을 한눈에 확인하세요.',
      ],
    ];
  if (path === '/terms' || path === '/privacy')
    return [
      [
        '.policyNav',
        '필요한 조항 찾기',
        '목차에서 조항을 누르면 해당 내용으로 이동해요.',
      ],
      [
        '.policyBody',
        '정책 읽기',
        '현재 정책은 검토용 초안이에요. 확정 문서는 출시 전에 안내합니다.',
      ],
    ];
  if (path === '/guide')
    return [
      [
        '.guideSearch',
        '사용법 검색',
        '궁금한 기능 이름으로 가이드를 찾아보세요.',
      ],
      [
        '.guideFilters',
        '주제 선택',
        '시작하기·문서 작성·검토·보고서로 범위를 좁혀보세요.',
      ],
      [
        '.guideGrid',
        '따라 해보기',
        '단계별로 알아보기를 펼친 뒤 제품 화면으로 이동해 직접 사용해 보세요.',
      ],
    ];
  if (path === '/calendar')
    return [
      [
        '.calendarMain > header',
        '일정의 범위',
        '이전·다음 달로 이동하거나 오늘로 돌아오세요.',
      ],
      [
        '.calendarGrid, .calendarPage',
        '날짜별 일정',
        '날짜를 선택하면 해당 일의 검토 마감·보고서·팀 일정을 확인할 수 있어요.',
      ],
    ];
  if (path.includes('/templates') || path.includes('/blocks'))
    return [
      [
        '.librarySearch input, input[type="search"]',
        '양식 찾기',
        '검색어와 분류를 사용해 필요한 양식을 찾아보세요.',
      ],
      [
        '.gallery',
        '양식 미리보기',
        '카드를 선택하면 오른쪽에서 실제 본문 구성을 확인할 수 있어요.',
      ],
      [
        '.libraryPreview',
        '양식 사용',
        '내용을 확인한 뒤 사용 버튼으로 문서를 시작하세요. 별표로 자주 쓰는 양식을 모을 수 있어요.',
      ],
    ];
  if (path.includes('/docs/') && path.endsWith('/edit'))
    return [
      [
        '.bn-editor',
        '본문 작성',
        '슬래시(/)로 표·체크리스트·패널 등 필요한 블록을 추가하세요.',
      ],
      [
        '.writeSidebarContent',
        '문서 정보와 양식',
        '리뷰어와 참조자를 지정하거나 템플릿·블록을 선택할 수 있어요.',
      ],
    ];
  if (path.endsWith('/board'))
    return [
      [
        'input[placeholder]',
        '문서 찾기',
        '검색과 필터로 확인할 문서를 좁혀보세요.',
      ],
      [
        '.boardLanes',
        '문서 진행 상태',
        '각 열에서 초안·검토·확정·반려 상태를 확인하세요. 카드 메뉴에서 가능한 상태 변경을 선택할 수 있어요.',
      ],
    ];
  if (path.includes('/members'))
    return [
      [
        '.memberToolbar',
        '구성원 관리',
        '구성원 목록과 관리 메뉴에서 소속과 역할을 살펴보세요.',
      ],
      [
        '.memberOrgChart, .memberTable:not([hidden])',
        '구성원 목록',
        '이름과 역할을 확인하고 권한에 맞게 관리하세요.',
      ],
    ];
  if (path.includes('/reports'))
    return [
      [
        '[role="tablist"]',
        '보고서 범위',
        '주차와 분류를 선택해 보고 싶은 보고서를 찾아보세요.',
      ],
      [
        '.pb-home-styles-main',
        '보고서 읽기',
        '지표의 변화와 근거를 확인하고 비교·내보내기 기능을 이용하세요.',
      ],
    ];
  if (path.endsWith('/settings') || path === '/me')
    return [
      ['[role="tablist"]', '설정 항목', '변경할 설정 탭을 선택하세요.'],
      [
        'form',
        '변경 저장',
        '값을 수정한 뒤 저장하세요. 취소하면 현재 탭의 입력을 되돌릴 수 있어요.',
      ],
    ];
  if (path.includes('/docs/'))
    return [
      [
        '.pb-home-styles-main',
        '문서 열람과 검토',
        '본문과 문서 정보를 읽고 코멘트를 남기세요. 지정된 리뷰어에게만 확정·반려 작업이 표시돼요.',
      ],
    ];
  if (path.includes('/omok'))
    return [
      [
        'textarea, input[type="text"]',
        '오목이에게 질문',
        '찾고 싶은 내용이나 작성할 문서의 목적을 구체적으로 입력하세요.',
      ],
    ];
  if (path === '/search')
    return [
      [
        'input[type="search"], input',
        '검색',
        '검색어를 입력하고 필터로 원하는 문서나 양식을 찾아보세요.',
      ],
    ];
  if (path === '/notifications')
    return [
      [
        '.pb-home-styles-main',
        '알림 확인',
        '검토 요청·반려·보고서 알림을 선택해 관련 문서로 이동하세요.',
      ],
    ];
  return [
    [
      '.folderShelf',
      '스페이스 선택',
      '참여 중인 스페이스를 열어 문서 작업을 시작하세요.',
    ],
    [
      '.homeV3Recent, .documents-table-scroll',
      '내 문서 확인',
      '문서 제목을 선택해 본문을 읽고 현재 검토 상태를 확인하세요.',
    ],
    [
      '.homeMonth',
      '일정 확인',
      '날짜를 선택해 검토 마감과 팀 일정을 확인하세요. 월 제목으로 전체 캘린더를 열 수 있어요.',
    ],
  ];
}
export function usePageGuide() {
  const path = usePathname();
  const active = useRef<Driver | null>(null);
  useEffect(
    () => () => {
      active.current?.destroy();
      active.current = null;
    },
    [path],
  );
  return () => {
    active.current?.destroy();
    const trigger = document.activeElement as HTMLElement | null;
    const steps: DriveStep[] = hints(path).flatMap(
      ([selector, title, description]) => {
        const element = document.querySelector(selector);
        return element && element.getBoundingClientRect().width > 0
          ? [{ element, popover: { title, description } }]
          : [];
      },
    );
    if (!steps.length)
      steps.push({
        popover: {
          title: '현재 페이지 이용하기',
          description:
            '메뉴에서 작업할 영역을 선택하고, 화면의 입력과 작업 버튼을 이용하세요.',
        },
      });
    active.current = driver({
      steps,
      animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      showProgress: true,
      nextBtnText: '다음',
      prevBtnText: '이전',
      doneBtnText: '닫기',
      progressText: '{{current}} / {{total}}',
      popoverClass: 'pb-page-guide',
      overlayOpacity: 0.4,
      stagePadding: 6,
      stageRadius: 12,
      popoverOffset: 16,
      disableActiveInteraction: true,
      onDestroyed: () => {
        trigger?.focus({ preventScroll: true });
      },
    });
    active.current.drive();
  };
}
