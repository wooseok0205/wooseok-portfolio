# WOOSEOK JIN — Portfolio

Figma WEB01–WEB05를 바탕으로 만든 React / TypeScript / Vite 포트폴리오와 작업 자료입니다.

- `CODEX/`: 웹사이트 소스, 폰트, 이미지, 수정 전 백업과 구현 문서
- `Image/`: 포트폴리오 작업용 이미지 자료
- `홈페이지 실행.command`: Mac 로컬 미리보기 실행

## 개발 및 빌드

Node.js 22 이상에서 실행합니다.

```sh
cd CODEX
corepack enable
pnpm install --frozen-lockfile
pnpm build
```

## Cloudflare 배포

GitHub 연동 시 저장소의 루트 디렉터리를 `CODEX`로 지정합니다.
빌드 명령은 `pnpm build`, Workers 배포 명령은 `npx wrangler deploy`입니다.
정적 웹사이트 파일은 `CODEX/dist`에 생성되고 `wrangler.jsonc`가 이 디렉터리만 배포합니다.
`Image/`, 백업 및 작업 문서는 웹사이트 배포 대상에 포함되지 않습니다.

Workers 기본 주소 또는 사용자가 연결한 도메인으로 접속합니다.

## 접근성

이미지 8개에 한국어 대체 텍스트를 적용했습니다. 메뉴와 이미지 확대창은 키보드 및 Escape를 지원하며, 모션 감소 설정에서는 패럴랙스를 끕니다.

## 링크

- 공개 홈페이지: https://wooseok-portfolio.tata3891.workers.dev/
- 비공개 GitHub 저장소: https://github.com/wooseok0205/wooseok-portfolio

현재 Cloudflare 배포는 빌드 파일 직접 업로드 방식입니다. GitHub에 코드를 변경하는 것만으로 자동 배포되지는 않습니다.
