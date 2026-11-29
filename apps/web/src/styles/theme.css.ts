import {createGlobalTheme} from '@vanilla-extract/css';
const color={background:'#FFFFFF',text:'#1A1A1A',muted:'#4D4D4D',ink40:'#999999',line:'#E6E6E6',surface:'#F5F4F2',burgundy:'#7A1F2E',burgundyDark:'#5E1723',selected:'#F3E6E8',slate:'#5B6B7A',paper:'#F1ECE3',bar:'#E7E0D4',paperLine:'#B5A892',softLine:'#D9D0C1',paperText:'#4A3F35',success:'#2E7D4F',warning:'#C97A1A',error:'#C0392B',info:'#3B6EA5'};
export const vars=createGlobalTheme(':root',{
 color,status:{writing:color.ink40,written:color.muted,pending_review:color.surface,in_review:color.slate,confirmed:color.burgundy},
 font:{body:'"Pretendard Variable", SUIT, sans-serif',display:'"Noto Serif KR Variable", 리디바탕, serif',number:'"Inter Variable", "Pretendard Variable", SUIT, sans-serif',code:'"JetBrains Mono Variable", "IBM Plex Mono", monospace'},
 fontSize:{display:'32px',heading:'20px',md:'15px',sm:'12px'},leading:{display:'40px',heading:'28px',body:'24px',caption:'18px'},weight:{display:'700',heading:'700',body:'400',caption:'500'},
 // DESIGN.md 미정 — 임시: 편집 도구와 탐색 행의 밀도 및 대화상자 부상 깊이.
 space:{xs:'4px',sm:'8px',md:'16px',lg:'32px',xl:'48px'},radius:{sm:'5px',md:'9px',lg:'14px',pill:'999px'},size:{top:'64px',side:'252px',main:'1080px',page:'870px',control:'36px'},shadow:{panel:'0 12px 44px rgb(26 26 26 / 15%)',paper:'0 2px 7px rgb(26 26 26 / 6%)'},overlay:'rgb(26 26 26 / 38%)'
});
