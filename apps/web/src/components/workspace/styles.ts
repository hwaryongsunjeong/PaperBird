import styled from '@emotion/styled';
export const Surface = styled.div`
  min-width: 0;
  .bulletin {
    display: flex;
    align-items: center;
    gap: 14px;
    background: var(--pb-brand-soft);
    color: var(--pb-brand);
    padding: 10px 40px;
    margin: -32px -40px 30px;
    text-decoration: none;
    font-size: 13px;
  }
  .bulletin strong {
    background: var(--pb-brand);
    color: white;
    padding: 1px 7px;
    border-radius: 5px;
    font-size: 11px;
  }
  .bulletin small {
    margin-left: auto;
  }
  .omokStage {
    background: var(--pb-surface-muted);
    min-height: calc(100dvh - 200px);
  }
  .omokStage > section {
    background: transparent;
    border: 0;
    padding: clamp(12px, 3vw, 62px);
  }
  .omokStage article {
    padding: clamp(18px, 3vw, 42px);
  }
  .omokStage aside {
    align-self: stretch;
    display: flex;
    flex-direction: column;
  }
  .omokStage aside form {
    margin-top: auto;
  }
  .chatBubble {
    border-radius: 18px 18px 4px 18px;
    background: var(--pb-brand);
    color: white;
    padding: 14px;
    margin: 14px 0;
  }
  .loadingPaper {
    background: white;
    padding: 32px;
    border-radius: 14px;
  }
  .loadingPaper div {
    height: 14px;
    background: var(--pb-surface-muted);
    border-radius: 8px;
    margin: 12px 0;
  }
  .loadingPaper div:last-of-type {
    width: 60%;
  }
  &[data-view='문서 작성'],
  &[data-view='문서 열람'],
  &[data-view='오목이'] {
    margin: -32px -40px;
  }
  &[data-view='문서 작성'] > h1,
  &[data-view='문서 열람'] > h1 {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
  .editorActions {
    margin: 0;
    padding: 12px 24px;
    min-height: 64px;
  }
  .editorActions > a:first-child {
    margin-right: auto;
    text-decoration: none;
  }
  .editorSplit {
    grid-template-columns: minmax(0, 3fr) minmax(260px, 1fr);
  }
  .priority {
    display: flex;
    gap: 6px;
    border: 0;
    padding: 0;
    flex-wrap: wrap;
  }
  .priority legend {
    margin: 12px 0;
    font-weight: bold;
  }
  .priority label {
    display: flex;
    align-items: center;
    gap: 5px;
    border: 1px solid var(--pb-border);
    border-radius: 10px;
    padding: 9px;
  }
  .referencePeople {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .referencePeople label {
    background: var(--pb-surface-muted);
    border-radius: 12px;
    padding: 5px;
  }
  &[data-view='오목이'] > h1 {
    margin: 0;
    padding: 18px 28px;
    font-size: 20px;
  }
  .omokStage .tabs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .omokStage .tabs button {
    padding: 18px 10px;
    border-radius: 12px;
    background: white;
    color: var(--pb-text-primary);
  }
  .omokStage .tabs button[aria-pressed='true'] {
    border-color: var(--pb-brand);
    background: var(--pb-brand-soft);
  }
  .comparison {
    display: grid;
    grid-template-columns: minmax(250px, 1fr) minmax(0, 2fr);
    gap: 18px;
  }
  @media (max-width: 780px) {
    .comparison {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 1440px) {
    &[data-view='문서 작성'],
    &[data-view='문서 열람'],
    &[data-view='오목이'] {
      margin: 0;
    }
  }
  .reportCharts {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    gap: 16px;
    margin: 16px 0;
  }
  @media (max-width: 780px) {
    .reportCharts {
      grid-template-columns: 1fr;
    }
  }
  .profileLayout {
    display: grid;
    grid-template-columns: minmax(180px, 24%) minmax(0, 1fr);
    gap: 24px;
  }
  .profileCard {
    background: var(--pb-surface-muted);
    border-radius: 16px;
    padding: 24px;
    text-align: center;
    align-self: start;
  }
  .profilePicture {
    display: inline-grid;
    place-items: center;
    width: 78px;
    height: 78px;
    background: var(--pb-avatar-lee);
    color: white;
    border-radius: 50%;
    font-size: 30px;
  }
  .profileCard hr {
    border: 0;
    border-top: 1px solid var(--pb-border);
    margin: 24px 0;
  }
  @media (max-width: 680px) {
    .profileLayout {
      grid-template-columns: 1fr;
    }
  }
  .person {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .person small {
    display: block;
  }
  .initial {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--pb-avatar-jeong);
    color: white;
    font-weight: bold;
  }
  tr:nth-child(3n) .initial {
    background: var(--pb-avatar-kim);
  }
  tr:nth-child(3n + 1) .initial {
    background: var(--pb-avatar-lee);
  }
  .libraryHead {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin: -12px 0 16px;
  }
  .libraryHead p {
    color: var(--pb-text-muted);
  }
  .libraryHead > div {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .newTemplate {
    min-height: 160px;
    border-style: dashed;
    font-weight: bold;
  }
  .gallery {
    display: grid;
    gap: 22px;
  }
  .gallery.templates {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
  .gallery.blocks {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (max-width: 1250px) {
    .gallery.templates {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (max-width: 700px) {
    .gallery.templates,
    .gallery.blocks {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .bulletin {
      margin: 0 0 12px;
      padding: 10px;
    }
    .bulletin small {
      display: none;
    }
  }
  @media (max-width: 450px) {
    .gallery.templates,
    .gallery.blocks {
      grid-template-columns: 1fr;
    }
  }
  .scroll {
    border: 1px solid var(--pb-border);
    border-radius: 16px;
  }
  .scroll th {
    background: var(--pb-surface-muted);
  }
  .tabs {
    gap: 6px;
  }
  .tabs button {
    border-radius: 999px;
  }
  .templateChoices {
    position: relative;
  }
  .choicePreview {
    position: absolute;
    right: 100%;
    top: 0;
    width: min(320px, 35vw);
    background: white;
    border: 1px solid var(--pb-border);
    border-radius: 12px;
    padding: 18px;
    box-shadow: 0 8px 28px #18181b24;
    z-index: 1;
    pointer-events: none;
    max-height: 360px;
    overflow: hidden;
  }
  @media (max-width: 800px) {
    .choicePreview {
      position: static;
      width: auto;
      max-height: 140px;
    }
  }
  .editorToolbar {
    border: 1px solid var(--pb-border-subtle);
    border-radius: 12px;
    display: flex;
    gap: 10px;
    margin: 10px 0 20px;
  }
  .editorToolbar button {
    border: 0;
    gap: 8px;
  }
  .prose {
    white-space: normal;
  }
  .prose p {
    white-space: pre-line;
    line-height: 1.8;
  }
  .prose section {
    margin: 20px 0;
  }
  .prose table {
    font-size: 13px;
  }
  .editorSplit {
    gap: 0 !important;
  }
  .editorSplit > .panel {
    border: 0;
  }
  .documentStage {
    background: var(--pb-surface-muted);
    padding: 28px clamp(12px, 4vw, 80px);
    min-height: calc(100vh - 164px);
  }
  .documentStage article.paper {
    padding: clamp(18px, 3vw, 54px);
    box-shadow: 0 8px 28px #18181b0a;
    min-height: 620px;
  }
  .documentStage input,
  .documentStage textarea {
    border: 0 !important;
  }
  .documentStage input {
    font-size: 28px !important;
    font-weight: 750;
  }
  .documentStage textarea {
    line-height: 1.9;
  }
  .documentStage h3 {
    margin: 20px 0 8px;
  }
  .list {
    max-width: 1040px;
    border: 1px solid var(--pb-border);
    border-radius: 14px;
    overflow: hidden;
  }
  &[data-view='통합 검색'] h1 {
    font-size: 18px;
    color: var(--pb-text-muted);
  }
  &[data-view='통합 검색'] .toolbar,
  [data-view='알림'] .toolbar {
    max-width: 1080px;
  }
  &[data-view='통합 검색'] .toolbar input {
    flex: 1;
    height: 52px;
    border: 1px solid var(--pb-text-primary);
  }
  &[data-view='통합 검색'] .panel {
    max-width: 1040px;
    border: 0;
    padding: 0;
  }
  .discoveryRow {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .discoveryRow svg {
    box-sizing: content-box;
    padding: 10px;
    border-radius: 10px;
    background: var(--pb-surface-muted);
  }
  .list li {
    padding: 16px 24px !important;
  }
  .list h3 {
    margin: 4px 0;
  }

  display: block;
  * {
    min-width: 0;
  }
  a {
    color: inherit;
  }
  h1 {
    font-size: 32px;
    line-height: 1.2;
    letter-spacing: -0.035em;
    margin: 12px 0 24px;
  }
  h2 {
    font-size: 19px;
  }
  h3 {
    font-size: 16px;
  }
  p {
    line-height: 1.65;
  }
  .toolbar,
  .tabs,
  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin: 16px 0;
  }
  .actions {
    justify-content: flex-end;
  }
  .tabs button[aria-pressed='true'] {
    background: var(--pb-text-primary);
    color: white;
  }
  button,
  .button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 38px;
    padding: 7px 14px;
    border: 1px solid var(--pb-border);
    border-radius: 10px;
    background: white;
    color: var(--pb-text-primary);
    font: inherit;
    cursor: pointer;
    text-decoration: none;
  }
  button:hover,
  .button:hover {
    background: var(--pb-surface-muted);
  }
  button:disabled {
    opacity: 0.48;
    cursor: default;
  }
  .primary,
  .primary:hover {
    background: var(--pb-brand);
    color: white;
    border-color: var(--pb-brand);
  }
  input:not([type='checkbox']):not([type='radio']),
  select,
  textarea {
    font: inherit;
    max-width: 100%;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--pb-border);
    background: white;
    color: inherit;
  }
  textarea {
    width: 100%;
    min-height: 110px;
    resize: vertical;
  }
  input[type='checkbox'] {
    accent-color: var(--pb-brand);
  }
  label.field {
    display: grid;
    gap: 6px;
    margin: 14px 0;
    font-weight: 600;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
    gap: 16px;
  }
  .card,
  .panel,
  article.paper {
    border: 1px solid var(--pb-border);
    border-radius: 14px;
    padding: 20px;
    background: white;
  }
  .card {
    display: grid;
    align-content: start;
    text-align: left;
    justify-content: stretch;
    gap: 8px;
  }
  .card h3,
  .card p {
    margin: 0;
  }
  .muted,
  small {
    color: var(--pb-text-muted);
  }
  .chip {
    width: fit-content;
    background: var(--pb-brand-soft);
    color: var(--pb-brand);
    border-radius: 999px;
    font-size: 12px;
    padding: 3px 10px;
    font-weight: 600;
  }
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(280px, 32%);
    gap: 20px;
    align-items: start;
  }
  .stack {
    display: grid;
    gap: 12px;
  }
  .list {
    list-style: none;
    padding: 0;
  }
  .list li {
    padding: 12px 0;
    border-bottom: 1px solid var(--pb-border-subtle);
  }
  .scroll {
    max-width: 100%;
    overflow: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }
  td,
  th {
    padding: 12px 8px;
    border-bottom: 1px solid var(--pb-border-subtle);
  }
  th {
    font-size: 12px;
    color: var(--pb-text-muted);
  }
  .paper {
    min-height: 340px;
    white-space: pre-wrap;
  }
  .bar {
    display: block;
    height: 10px;
    background: var(--pb-positive);
    border-radius: 4px;
  }
  dialog {
    width: min(480px, 90vw);
    border: 0;
    border-radius: 18px;
    padding: 28px;
    box-shadow: var(--pb-modal-shadow);
    color: var(--pb-text-primary);
  }
  dialog.exportDialog {
    width: min(850px, 94vw);
    max-height: 90dvh;
    overflow: auto;
  }
  .exportGrid {
    margin: 20px 0;
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 24px;
  }
  .printPreview {
    background: var(--pb-surface-muted);
    padding: 24px 14px;
    display: grid;
    align-items: center;
  }
  .printPreview > div {
    background: white;
    box-shadow: 0 4px 16px #18181b16;
    padding: 14px;
  }
  .printPreview p {
    font-size: 10px;
    border-bottom: 3px solid #94bfb5;
  }
  @media (max-width: 600px) {
    .exportGrid {
      grid-template-columns: 1fr;
    }
    .printPreview {
      display: none;
    }
  }
  dialog::backdrop {
    background: var(--pb-overlay);
  }
  @media (max-width: 1100px) {
    padding: 8px;
    .split {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (max-width: 600px) {
    h1 {
      font-size: 26px;
    }
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .panel,
    .card,
    article.paper {
      padding: 14px;
    }
  }
  @media print {
    display: block;
    background: white;
    padding: 0;
    aside.sidebar,
    .rail,
    .mobileMenu,
    .actions,
    .tabs,
    dialog {
      display: none !important;
    }
    main {
      padding: 0;
    }
  }
`;
