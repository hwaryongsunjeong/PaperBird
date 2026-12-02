'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { driver, type DriveStep, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';

type Hint = [string, string, string];
function hints(path: string): Hint[] {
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
        '[data-radix-scroll-area-viewport]',
        '문서 진행 상태',
        '각 열에서 초안·검토·확정·반려 상태를 확인하세요. 카드 메뉴에서 가능한 상태 변경을 선택할 수 있어요.',
      ],
    ];
  if (path.includes('/members'))
    return [
      [
        '[role="tablist"]',
        '구성원 관리',
        '구성원 목록과 관리 메뉴에서 소속과 역할을 살펴보세요.',
      ],
      [
        'table',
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
      '.pb-home-styles-spaces',
      '스페이스 선택',
      '참여 중인 스페이스를 열어 문서 작업을 시작하세요.',
    ],
    [
      '.documents-table-scroll',
      '내 문서 확인',
      '문서 제목을 선택해 본문을 읽고 현재 검토 상태를 확인하세요.',
    ],
    [
      '.pb-home-styles-main .right',
      '보고서 확인',
      '유저 반응과 전달받은 보고서를 살펴보세요.',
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
      animate: false,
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
