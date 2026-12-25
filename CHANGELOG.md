# 포트폴리오 변경 기록

## V59 · 2026-12-26

- sealife-v47.css에서 SEA LIFE 랜딩 페이지와 배경 모티프를 담은 이미지(8719:11898)만 마우스 오버 확대에서 제외했다. 맥북 프레임과 이미지의 상대 위치를 유지한다.
- 클릭 확대와 다른 이미지의 호버 효과는 유지했다. README.txt에 버전을 반영했다.
- Chrome 1400px 및 900px에서 화면 중앙과 양쪽 배경 호버 전후 이미지와 프레임 위치 및 크기가 동일함을 확인했다.

## V58 · 2026-12-21

- [Figma 원본](https://www.figma.com/design/hjaR44nRtJsf42Dgc8LhLL/?node-id=9125-45965)과 대조해 YouTube Music의 남은 스마트폰과 분홍 그라데이션을 제거했다.
- projects/youtube-music/index.html에서 기존 8초 콜라주를 y=9179로 옮기고 PROJECT GOAL 제목과 본문을 각각 x=240, 996 및 y=11083에 맞췄다. 이후 콘텐츠는 기존 간격을 유지하면서 1102px 위로 이동했다.
- youtube-v51.css의 캔버스 높이를 같은 만큼 줄였다. README.txt 버전을 갱신했다. 두 스마트폰 제거와 제목 및 본문 좌표를 확인했다. GitHub main을 통한 Cloudflare 자동 배포 대상 버전이다. • [a69dbdb](https://github.com/wooseok0205/wooseok-portfolio/commit/a69dbdb4e5af6a5d8fdd6d257785321de254a22c) 배포 후 운영 HTML과 CSS가 V58과 일치함을 확인했다.

## V57 · 2026-12-21

- YouTube Music 상세 페이지에서 PROJECT GOAL 바로 위의 오른쪽 스마트폰과 내부 영상만 제거했다. 왼쪽 스마트폰과 배경, 본문 위치는 유지했다.
- [피그마 프레임](https://www.figma.com/design/hjaR44nRtJsf42Dgc8LhLL/?node-id=9125-45965)은 로그인 제한으로 직접 대조하지 못했다. V56의 위치와 노드 정보로 대상 9125:46174를 식별했다.
- projects/youtube-music/index.html에서 해당 요소 외의 내용은 V56과 동일함을 확인했다. README.txt의 버전 표기를 갱신했다.

## V56 · 2026-12-21

- V55를 보존하고 [38bd0c6](https://github.com/wooseok0205/wooseok-portfolio/commit/38bd0c6a3a7fd0554fae6bb8e0caabcfe311913c)의 navigation.js를 적용했다.
- 홈이나 Projects에서 SEA LIFE로 이동할 때 본문 교체 전에 대상 페이지에 필요한 스타일시트 로드를 기다리도록 수정했다.
- 배포된 navigation.js와 커밋의 Git 파일 해시가 일치함을 확인했다. 기존 Cloudflare 배포는 유지했다.

## 버전 관리

이후 수정은 직전 폴더를 보존하고 다음 번호의 폴더에서 진행한다. 이 기록을 이어받아 날짜, 변경 파일, 변경 이유, 검증 결과와 관련 커밋을 추가한다. 요청 범위 밖의 디자인과 기능은 유지한다.
