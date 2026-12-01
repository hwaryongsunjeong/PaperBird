import styled from '@emotion/styled';
export const Shell = styled.div`
  background: var(--pb-bg-app);
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr) 76px;
  height: 100dvh;
  color: var(--pb-text-primary);
  &[data-compact='true'] {
    grid-template-columns: 84px minmax(0, 1fr) 76px;
  }
  .menuToggle {
    display: none;
  }
  &[data-compact='true'] .menuToggle {
    display: block;
    align-self: flex-start;
  }
  @media (max-width: 1440px) {
    .menuToggle {
      display: block;
      align-self: flex-start;
      border: 1px solid var(--pb-border);
      border-radius: 8px;
      padding: 8px 14px;
      background: white;
    }
  }
  dialog nav {
    display: grid;
    gap: 8px;
    margin-bottom: 16px;
  }
  dialog nav a {
    padding: 6px 14px;
  }
  dialog {
    border: 1px solid var(--pb-border);
    border-radius: 18px;
    padding: 24px;
    max-width: min(440px, 90vw);
    overflow-wrap: anywhere;
  }
  dialog::backdrop {
    background: var(--pb-overlay);
  }
  .textButton {
    border: 0;
    background: none;
    color: inherit;
    padding: 0;
    text-align: left;
    font-weight: 600;
  }
  .action {
    width: 100%;
    border: 0;
  }
  button,
  select {
    cursor: pointer;
  }
  a {
    color: inherit;
  }
  button {
    color: inherit;
  }
  @media (max-width: 1440px) {
    grid-template-columns: 84px minmax(0, 1fr) 64px;
  }
  @media (max-width: 680px) {
    &,
    &[data-compact='true'] {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;
export const Side = styled.aside`
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  color: white;
  min-height: 0;
  overflow: auto;
  header,
  .workspace,
  .profile,
  summary,
  .navitem {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  header {
    font-size: 18px;
    height: 44px;
  }
  a {
    text-decoration: none;
  }
  details p a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-right: 12px;
  }
  .adminTag {
    border: 1px solid #535359;
    border-radius: 6px;
    padding: 1px 6px;
    font-size: 10px;
  }
  .roleTag {
    white-space: nowrap;
    flex: none;
    margin-left: auto;
    align-self: flex-start;
    background: #ffe99c;
    color: #66491e;
    border-radius: 7px;
    padding: 2px 6px;
    font-size: 11px;
  }
  .disclosure {
    margin-left: auto;
  }
  details:not([open]) .disclosure {
    transform: rotate(180deg);
  }
  .profileAvatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--pb-avatar-lee);
    position: relative;
  }
  .profileAvatar::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: 0;
    width: 10px;
    height: 10px;
    border: 2px solid var(--pb-surface-rail);
    border-radius: 50%;
    background: var(--pb-success);
  }
  header button {
    margin-left: auto;
    border: 0;
    background: none;
  }
  .workspace,
  .profile {
    background: var(--pb-surface-rail);
    padding: 12px;
    border-radius: 14px;
    min-width: 0;
  }
  small {
    display: block;
    color: #c1c1c6;
  }
  b {
    overflow-wrap: anywhere;
  }
  nav {
    display: grid;
    gap: 4px;
  }
  .navitem,
  summary {
    padding: 10px 14px;
    min-height: 42px;
    border-radius: 10px;
  }
  summary {
    cursor: pointer;
    list-style: none;
  }
  .active {
    background: var(--pb-surface-rail);
    font-weight: 700;
    text-decoration: none;
  }
  details p {
    padding-left: 46px;
    color: #ccc;
  }
  nav a[aria-current='page'] {
    background: var(--pb-surface-rail);
    border-radius: 8px;
  }
  .workspace .wide {
    min-width: 0;
  }
  .profile {
    margin-top: auto;
  }
  [data-compact='true'] & .wide {
    display: none;
  }
  [data-compact='true'] & {
    padding: 18px 8px;
    align-items: center;
    header {
      flex-direction: column;
      height: auto;
    }
  }
  @media (max-width: 1440px) {
    padding: 18px 8px;
    align-items: center;
    .wide,
    header button {
      display: none;
    }
  }
  @media (max-width: 680px) {
    display: none;
  }
`;
export const Main = styled.main`
  margin: 20px 0;
  background: var(--pb-surface);
  border-radius: 18px;
  overflow: auto;
  min-width: 0;
  padding: 32px 40px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  h1,
  h2,
  h3,
  p {
    margin: 0;
  }
  > header {
    margin-bottom: -8px;
  }
  h1 {
    line-height: 1.25;
    font-size: 32px;
    letter-spacing: -0.02em;
  }
  h2 {
    font-size: 17px;
  }
  header p,
  small {
    color: var(--pb-text-muted);
  }
  header p {
    margin-bottom: 4px;
  }
  @media (max-width: 680px) {
    margin: 8px;
    padding: 20px 16px;
  }
`;
export const Rail = styled.aside`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 24px 0;
  color: white;
  .tool,
  button {
    background: var(--pb-surface-rail);
    width: 48px;
    height: 48px;
    border: 0;
    border-radius: 14px;
    display: grid;
    place-items: center;
    font-size: 18px;
  }
  button {
    margin-top: auto;
  }
  .tool:first-child {
    position: relative;
  }
  .tool:first-child::after {
    position: absolute;
    content: '';
    top: 8px;
    right: 9px;
    width: 8px;
    height: 8px;
    background: #ef4444;
    border-radius: 50%;
  }
  .mascot {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: url('/images/login.webp') 46% 57% / 280% auto;
  }
  .brand {
    background: white;
  }
  @media (max-width: 680px) {
    display: none;
  }
`;
export const Spaces = styled.div`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 20px;
  margin-top: 12px;
  @media (max-width: 1250px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
`;
export const Card = styled.button`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border: 2px solid transparent;
  border-radius: 18px;
  background: var(--pb-surface-muted);
  text-align: left;
  min-width: 0;
  b,
  small {
    display: block;
    overflow-wrap: anywhere;
  }
  i {
    margin-left: auto;
    font-style: normal;
    color: var(--pb-text-muted);
  }
  &:hover {
    background: var(--pb-border-subtle);
  }
`;
export const Badge = styled.span`
  display: inline-grid;
  place-items: center;
  flex: none;
  color: white;
  width: var(--pb-size-44);
  height: var(--pb-size-44);
  border-radius: 14px;
  font-weight: 700;
  font-size: 13px;
`;
export const Columns = styled.div`
  flex: 1;
  display: grid;
  grid-template-columns: minmax(0, 1.94fr) minmax(0, 1fr);
  gap: 28px;
  min-height: min-content;
  .right {
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-width: 0;
  }
  @media (max-width: 1120px) {
    grid-template-columns: 1fr;
  }
`;
export const Box = styled.section`
  border: 1px solid var(--pb-border);
  border-radius: 18px;
  padding: 24px;
  min-width: 0;
  .heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  select {
    max-width: 100%;
    padding: 6px;
    border: 1px solid var(--pb-border);
    border-radius: 10px;
    background: white;
  }
  .reportLink {
    font-size: 13px;
    color: var(--pb-text-muted);
  }
  .delta {
    color: var(--pb-improvement-fg);
    font-weight: 700;
  }
  .table {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    text-align: left;
  }
  th {
    white-space: nowrap;
    color: var(--pb-text-muted);
    font-size: 12px;
  }
  td,
  th {
    padding: 10px 5px;
    border-bottom: 1px solid var(--pb-border-subtle);
  }
  td {
    height: 58px;
  }
  th {
    padding-block: 5px;
  }
  td:first-child {
    width: 46%;
  }
  td:last-child,
  th:last-child {
    white-space: nowrap;
  }
  .action svg {
    vertical-align: middle;
  }
  td small {
    display: block;
  }
  .pill {
    display: inline-block;
    white-space: nowrap;
    border-radius: 99px;
    padding: 3px 8px;
    font-weight: 600;
    font-size: 12px;
  }
  .avatar {
    display: inline-grid;
    place-items: center;
    background: var(--pb-avatar-lee);
    color: white;
    border-radius: 50%;
    width: 28px;
    height: 28px;
  }
  .empty {
    margin: 20px 0;
    color: var(--pb-text-muted);
  }
  .score {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 12px 0;
  }
  .score strong {
    font-size: 40px;
    line-height: 1.2;
  }
  .bar {
    display: grid;
    grid-template-columns: 64px 1fr 42px;
    align-items: center;
    gap: 8px;
    margin: 4px 0;
    font-size: 13px;
  }
  .track {
    height: 8px;
    background: var(--pb-border-subtle);
    border-radius: 8px;
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
  }
  .reports {
    list-style: none;
    padding: 0;
  }
  .reports li {
    background: white;
    border-radius: 12px;
    margin: 6px 0;
    padding: 12px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .reports li::before {
    content: '•';
    color: var(--pb-brand);
  }
  .reports small {
    display: block;
  }
  .action {
    display: block;
    text-align: center;
    background: var(--pb-brand-soft);
    color: var(--pb-brand);
    border-radius: 12px;
    padding: 10px;
    margin-top: 16px;
    text-decoration: none;
    font-weight: 600;
  }
`;
