# GitHub → Cloudflare 자동 배포

- 저장소: `wooseok0205/wooseok-portfolio`
- 운영 브랜치: `main`
- 배포 기준 폴더: `site-v24`
- 실제 홈페이지 파일: `site-v24/public/`
- 빌드 명령: 없음 (정적 홈페이지)
- 배포 명령: `npx wrangler@4.163.0 deploy`
- 공개 주소: https://wooseok-portfolio.tata3891.workers.dev/

`main`에 변경을 커밋하고 푸시하면 Cloudflare Workers Builds가 자동으로 배포합니다. 로컬 파일 저장만으로는 배포되지 않습니다.

홈페이지 수정 파일은 `site-v24/public/`에 반영해 주세요. 이전 작업 보관용 `CODEX/`와 `Image/` 폴더는 현재 배포 대상이 아닙니다. 새 버전 폴더로 옮기는 경우 Cloudflare의 배포 기준 폴더도 함께 변경해야 합니다.

연결 범위는 Cloudflare 공식 GitHub 앱의 이 저장소 하나로 제한했습니다. 자동 배포용 인증키는 Cloudflare에서 관리하며 저장소에 포함하지 않습니다.

Cloudflare 대시보드의 이 Worker → 배포에서 각 커밋의 결과와 오류를 확인할 수 있습니다.
