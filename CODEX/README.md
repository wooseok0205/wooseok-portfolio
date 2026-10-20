# WOOSEOK JIN — Portfolio

React 19 / TypeScript / Vite / Tailwind CSS 4.
Figma의 WEB01–WEB05를 하나의 반응형 웹사이트로 구현했습니다.

- 7361:258 — Hero
- 7387:295 — About
- 7355:275 — Selected Projects
- 7355:289 — Image Gallery
- 7355:328 — CTA

`src/main.tsx`에서 콘텐츠와 이미지 대체 텍스트를, `src/styles.css`에서 레이아웃을 편집합니다.
원본 이미지는 `public/assets/web-frames/`에 저장되어 있으며 외부 임시 URL을 사용하지 않습니다.

개발: `npm run dev -- --port 5180`
빌드: `npm run build`
미리보기: `npm run preview -- --port 5180`

부모 폴더의 `홈페이지 실행.command`를 실행하면 빌드 결과를 열람할 수 있습니다.
로컬 미리보기는 해당 컴퓨터에서 서버가 실행 중인 동안 접속 가능합니다.

데스크톱은 Figma의 1920px 레이아웃을 기준으로 비례 배치하며 모바일에서는 카드, 설명문, 내비게이션을 재배치합니다.
히어로 패럴랙스는 모션 감소 설정을 존중합니다. 메뉴/이미지 확대는 키보드와 Escape를 지원하는 네이티브 dialog로 구현했습니다.
