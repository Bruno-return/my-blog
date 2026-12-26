# My Office (나만의 AI 오피스 껍데기) — 기획서 (spec.md)

> 위치: `apps/my-office/` · 순수 HTML/CSS/JavaScript(ES 모듈) · 빌드 도구·npm·JS 라이브러리 없음
> 로컬 실행: 저장소 루트에서 `node serve.mjs` → `http://localhost:8000/apps/my-office/`
> 원본: 갓생맘(@godseng.mom) AI OFFICE (Next.js + React). 이 문서의 "원본"은 압축을 푼 `ai-office/` 폴더를 가리킨다.

---

## 1. 개요와 기능 목록

원본 화면을 그대로 옮긴다. 직원 32명이 출근해서 일하고, 회의하고, 대표실로 보고하러 오는 픽셀 사무실이다. 서버와 외부 연동은 없다. 새 디자인은 넣지 않는다. 바꾸는 곳은 7절에 전부 적는다.

### 1.1 그대로 옮김
| # | 기능 | 원본 위치 |
|---|---|---|
| F1 | 사무실 지도: 방 15개, 가구, 직원 32명 + 대표, 말풍선, 진행 막대 | `OfficeWorld.tsx`, `world.ts` |
| F2 | 하루 시나리오(출근 → 조사 → 회의 → 승인 → 제작 → 브리핑), A* 이동, 자율 행동 | `sim.ts`, `pathfinding.ts` |
| F3 | 업무 시작, 일시정지, 1x/2x/4x, "⏭ 결정까지", 자동 추적, 전체 보기/가까이, 드래그 | `page.tsx` `LiveView`, `OfficeWorld.tsx` |
| F4 | 대표 지시창: 빠른 지시 6개, 자유 입력, 부서·직원 지목, 보고 | `CeoConsole`, `Company.command()` |
| F5 | 결재 카드, 라이브 피드, 직원 명단 | `LiveView` |
| F6 | 대시보드: 지표 5칸, 자동화 단계, 연동 목록, 팀 카드와 필터, 결재, 브리핑, 결과물 창고 | `DashboardView` |
| F7 | 직원 프로필 모달, 브리핑 모달, 토스트 | `ProfileModal`, `BriefingModal` |
| F8 | 푸터 크레딧 | `page.tsx` `<footer>` |

### 1.2 껍데기로 바꿈
| # | 원본 | 껍데기 |
|---|---|---|
| S1 | `POST /api/report` (Notion·Discord 발행) | 요청 없이 "연동 없음" 결과를 돌려주는 함수(5절) |
| S2 | `GET /api/integrations` | 모두 미설정인 고정 목록(5절) |
| S3 | 저장·예약 실행을 사실처럼 말하는 문구 | 사실에 맞는 문구(5.3절) |

### 1.3 뺌
`worker/`, `db/`, `drizzle/`, `examples/`, `build/`, `chatgpt-auth.ts`, 테스트와 빌드 설정, `og.png`(1.7MB)와 OG/Twitter 메타 태그. 화면에 보이지 않는 것들이다.

---

## 2. 화면 구성

문구, 이모지, 요소 순서, 클래스 이름은 `page.tsx`와 `OfficeWorld.tsx`의 JSX를 기준으로 한다. 창 버튼 장식 `—　▢　✕`의 전각 공백(U+3000)도 유지한다.

### 2.1 공통
`main.page-shell > div.wrap` 안에 `nav.app-nav`(로고, 회사 이름, 탭 3개) → 현재 화면 → `footer` 순서다. `.wrap` 밖에 모달 2개와 `div.toast[role=status]`가 온다.
- "📋 대표 할 일" 탭: 라이브로 전환하고 결재 카드(`#ceo-approval`)로 스크롤한다. 결재 대기면 숫자 1과 `urgent` 클래스를 붙인다.

### 2.2 라이브 (첫 화면)
1. `header.live-hero`: 제목과 SEOUL 시계(사내 시각, 현재 단계)
2. `section.live-bar`: 시작, 일시정지, 재생 속도, 자동 추적, 보고 발행, 진행률, 인원·완료·진행·연동대기 수
3. `section.live-grid`: 왼쪽 지도, 오른쪽 330px `aside.live-rail`(지시창 → 결재 → 피드 → 명단)

### 2.3 대시보드
`header.win.hero` → `section.summary-grid` → `section.workspace`(왼쪽 자동화·연동, 오른쪽 팀 카드·결재·브리핑) → `section.win.storage` → `p.dash-note`

### 2.4 모달
- **프로필**: 지도의 직원, 명단 칩, 팀 카드(팀장)를 누르면 열린다. 열린 동안 상태, 하는 일, 진행 막대, 한마디가 갱신된다. "지금 뭐 하는지 물어보기"는 모달을 닫고 라이브로 전환한 뒤 `engine.command('{이름} 지금 뭐해?')`를 실행하고 지시창으로 스크롤한다.
- **브리핑**: 하루 끝 브리핑 때 저절로 열린다. 어느 화면에 있든 열린다.
- 바깥 클릭, ✕, 닫기/확인으로 닫는다.

### 2.5 모바일
원본 미디어 쿼리(1100, 1040, 900, 680px)를 그대로 쓴다. 680px 이하에서는 내비가 2열 격자가 되고 sticky가 풀린다. 모든 패널은 1열, 지도는 높이 58vh다. 손보는 것은 6.3절에 있다.

---

## 3. 파일 구조와 책임

```
apps/my-office/
├── index.html            정적 뼈대(내비, 두 화면, 모달, 푸터)
├── favicon.svg           원본 public/favicon.svg 복사
├── css/
│   ├── reset.css         Tailwind preflight 중 필요한 부분
│   ├── globals.css       원본 app/globals.css (맨 위 @import 2줄만 제거)
│   ├── office.css        원본 app/office.css (수정 없음)
│   └── shell.css         껍데기에서 달라지는 스타일만
└── js/
    ├── config.js         사용자가 고치는 유일한 파일
    ├── integrations.js   연동 자리
    ├── report.js         하루 결과 → 보고서 객체
    ├── dom.js            작은 DOM 도우미
    ├── live-view.js      라이브 화면(지도 제외)
    ├── dashboard-view.js 대시보드
    ├── modals.js         프로필·브리핑 모달, 토스트
    ├── main.js           진입점: 상태, 루프, 이벤트 연결
    └── game/
        ├── staff.js  world.js  pathfinding.js  sim.js
        └── office-world.js   지도 DOM, 카메라, 드래그
```

| 원본 | 새 파일 | 내보낼 이름 | 비고 |
|---|---|---|---|
| `company.config.ts` | `js/config.js` | `COMPANY`, `CEO_PROFILE`, `DEPARTMENTS`, `STAFF_LIST`, `PENDING_INTEGRATIONS`, `STORAGE_LINK`, `PROPOSAL`, `SAMPLE_OUTPUTS` | 뒤 2개는 신설(3.1절) |
| `game/staff.ts` | `js/game/staff.js` | `CEO`, `STAFF`, `DEPT_LEAD`, `DEPT_BRIEF`, `BLOCK_NEED`, `validateConfig` | 직원 id 규칙 유지 |
| `game/world.ts` | `js/game/world.js` | 원본과 같음 | 좌표·격자 수정 금지 |
| `game/pathfinding.ts` | `js/game/pathfinding.js` | `findPath` | 타입만 제거 |
| `game/sim.ts` | `js/game/sim.js` | `Company`, `PHASES` | 3.2절만 변경 |
| `game/report.ts` | `js/report.js` | `buildReport` | 네트워크 함수 제거 |
| `worker/report.ts`의 상태 표시 | `js/integrations.js` | `INTEGRATIONS`, `publish` | 5절 |
| `game/OfficeWorld.tsx` | `js/game/office-world.js` | `createOfficeWorld` | 4.4절 |
| `page.tsx` `Home` | `js/main.js` | 없음 | |
| `page.tsx` `LiveView`, `CeoConsole` | `js/live-view.js` | `createLiveView` | |
| `page.tsx` `DashboardView` | `js/dashboard-view.js` | `createDashboardView` | |
| `page.tsx` 모달, 토스트 | `js/modals.js` | `createProfileModal`, `createBriefingModal`, `createToast` | |
| `page.tsx` `PixelEmployee`, `statusClass` | `js/dom.js` | `setText`, `setClass`, `setAttr`, `el`, `pixelEmployee`, `STATUS_CLASS` | |

`js/game/`에서 `office-world.js`를 뺀 네 파일과 `config.js`, `report.js`, `integrations.js`는 DOM을 쓰지 않는다. Node에서 바로 import해 검증할 수 있어야 한다.

### 3.1 `config.js`
- 원본 값과 설명 주석을 옮긴다. 주석에 넣을 규칙:
  - 부서 `id`는 바꾸지 않는다. 부서는 12개를 유지한다(지도가 4열 3행 고정).
  - 팀마다 `rank: 'lead'`는 정확히 1명이다.
  - 책상은 방마다 3개다. 4번째 직원부터는 자리가 없어 입구 쪽에 선다(원본 동작).
  - `PENDING_INTEGRATIONS`에는 `brand`, `partner`, `finance`만 쓸 수 있다.
- 파일 머리에 원작자와 "재판매 금지, 하단 크레딧 유지"를 적는다.
- `PROPOSAL`: 결재 안건. 원본에서 세 군데에 박혀 있던 제목, 대사용 짧은 제목, 점수(92), 설명, 이유 3개를 모은다.
- `SAMPLE_OUTPUTS`: 결과물 창고의 예시 2줄(결과물, 담당 부서 id, 상태).
- `validateConfig()`가 부서 수·id·팀장 수·없는 부서를 가리키는 직원을 검사한다. 문제가 있으면 빈 화면 대신 무엇을 고칠지 화면에 글로 보여주고 멈춘다.

### 3.2 `sim.js`에서 바꾸는 것
이동 속도, 시간 배율, 장면 순서, 대기 시간, 확률은 바꾸지 않는다. 타입과 `private`만 지우고 제너레이터 구조를 유지한다. 아래만 고친다.
1. **박혀 있는 이름을 설정에서 읽는다.** 직원 수 32, 비서실장 이름(김세리), 승인 회의 참석자(최아름·한도빈·김세리), 로그 속 부서 이름이 대상이다. 고치지 않으면 설정을 바꿔도 옛 이름이 계속 나온다.
2. **`BLOCKED_DEPTS`를 `PENDING_INTEGRATIONS`의 키로 만든다.** 원본은 따로 박혀 있어서 "빈 객체로 두면 전부 초록불"이라는 주석대로 되지 않는다. 대기에서 빠진 팀은 일하게 한다.
   - `brand`: ③ 단계에서 `runDept('brand', DEPT_BRIEF.brand.task, 5, DEPT_BRIEF.brand.report)`
   - `partner`, `finance`: ⑪ 단계에서 `startDept`로 함께 시작하고, 완료 대기 조건에 넣는다.
   - 대기 안내 로그는 실제로 대기 중인 팀이 있을 때만 남긴다.
3. **`matchDept()`가 설정의 부서 이름을 먼저 찾는다.** 원본은 "기획 2팀 뭐해?"를 "기획" 키워드 때문에 1팀으로 보낸다. 순서는 부서 이름 → 키워드 → 직원 이름·호칭이다. 키워드 목록에서 기본 팀장 이름은 지운다(직원 이름 찾기가 대신한다).
4. **5.3절의 문구를 바꾼다.**

---

## 4. 렌더링·이벤트 설계

### 4.1 원칙
React의 "다시 그리기"를 **한 번 만들고, 바뀐 값만 쓰기**로 바꾼다.
- 고정된 뼈대는 `index.html`에 둔다. 방, 가구, 직원, 명단, 팀 카드, 단계 목록은 시작할 때 한 번만 만든다.
- 이후 `innerHTML`로 통째로 갈아 끼우지 않는다. `setText`, `setClass`, `setAttr`는 이전 값과 다를 때만 DOM에 쓴다.
- 버튼은 만든 뒤 교체하지 않는다. 0.18초 갱신이 mousedown과 mouseup 사이에 와도 클릭이 살아 있다.
- 내용이 갈리는 곳(결재 카드의 대기/비대기)은 두 블록을 모두 두고 `hidden`으로 바꾼다. 필터에 걸린 팀 카드도 `hidden`으로 숨긴다.
- 사용자 입력과 설정 값은 `textContent`로만 넣는다. `STORAGE_LINK`는 `https:`나 `http:`로 시작할 때만 링크로 만든다.

### 4.2 상태와 루프 (`main.js`)
UI 상태는 모듈 안의 객체 하나에 둔다: `view`, `selectedId`, `follow`, `filter`, `publishBusy`, `published`. 나머지는 엔진이 가진다.

rAF 루프는 **하나만** 돈다(원본은 2개).
1. `engine.tick(dt)`
2. 누적 0.18초마다 `render(engine.snapshot())`. 지금 보이는 화면과 열린 모달만 갱신한다.
3. 라이브 화면이고 지도가 보일 때만 `world.paint()`

사용자가 버튼을 누르면 0.18초를 기다리지 않고 바로 `render()`를 부른다. 루프를 다시 시작할 때는 `last`를 새로 잡는다.

**화면 밖 비용**
- `IntersectionObserver`로 `.page-shell`을 본다. 블로그에서 iframe이 화면 밖이면 루프를 멈추고, 보이면 이어서 돈다. 멈춘 동안 시뮬레이션도 멈춘다. CSS 애니메이션은 `body.is-asleep`으로 정지한다.
- 지도만 화면 밖이면 `paint()`만 건너뛰고 시뮬레이션은 계속한다.

### 4.3 목록 (피드, 대화)
- **항목 객체를 키로** `Map<entry, node>`를 유지한다. 새 항목만 넣고 사라진 항목만 지운다.
- `entry.id`를 키로 쓰지 않는다. 다시 출근하면 `reset()`이 번호를 0부터 다시 매겨서 옛 글이 남는다.
- 피드는 새 항목이 위에 온다. 다른 노드는 건드리지 않아 스크롤 위치와 `rise` 애니메이션이 유지된다.
- 대화는 **마지막 항목이 바뀌었을 때만** `scrollTop`을 맨 아래로 내린다.

### 4.4 지도 (`office-world.js`)
`createOfficeWorld({ engine, viewport, onSelect })` → `{ update(snap, ui), paint() }`
- 직원 노드는 `data-id`로 묶는다. `engine.start()`가 직원 객체를 새로 만들므로 객체를 붙잡아 두지 말고 매번 `engine.agents`에서 읽는다.
- `paint()`는 원본 페인트 루프를 옮긴다. 카메라 보간(0.07, 0.07, 0.08), `compact` 기준(0.62), 클래스 문자열, 말풍선, 진행 막대가 같아야 한다. 뷰포트 크기는 매 프레임 재지 않고 `ResizeObserver` 값을 쓴다.
- 카메라 목표는 `zoom`, `follow`, `초점 방 + phaseIndex`, 크기가 **바뀔 때만** 다시 계산한다. 매번 계산하면 드래그한 위치가 0.18초마다 되돌아간다.
- 대시보드에 가려 크기가 0이면 계산과 페인트를 건너뛴다(배율 0 방지).
- 포인터 캡처는 쓰지 않는다. HUD 위에서 시작한 동작은 드래그로 보지 않는다.
- **직원 선택은 `click`으로 처리한다.** 원본은 `pointerup`에서 모달을 여는데, 터치에서는 뒤따르는 click이 새로 뜬 배경에 떨어져 모달이 바로 닫힐 수 있다. 4px 넘게 움직였으면 무시하고, 움직임 표시는 다음 `pointerdown`에서 지운다. 걷는 직원은 누르는 사이 자리를 옮기므로, click 대상에 직원이 없으면 `pointerdown` 때의 직원을 쓴다.

### 4.5 입력창
- 입력값은 DOM이 갖는다. `render()`는 입력창을 건드리지 않는다.
- `form`의 `submit`만 쓴다. `keydown` Enter 처리는 넣지 않는다(한글 조합 중 두 번 전송되는 문제 방지).
- `maxlength="200"`

### 4.6 화면 전환·포커스·스크롤
- 두 화면은 모두 DOM에 두고 `hidden`으로 바꾼다. 다시 보일 때 `.win`의 등장 애니메이션은 원본처럼 재생된다.
- 로드할 때 `focus()`와 페이지 스크롤을 하지 않는다.
- `scrollIntoView`를 쓰지 않는다. iframe 안에서 부르면 블로그 본문까지 스크롤된다. 대상 위치를 계산해 자기 문서의 `window.scrollTo`만 부른다.
- 프로필 모달은 사용자가 연 것이므로 닫기 버튼에 `focus({ preventScroll: true })`를 주고, 닫으면 원래 자리로 돌린다. 저절로 뜨는 브리핑 모달은 포커스를 옮기지 않는다. 둘 다 Esc로 닫힌다.

---

## 5. 연동 자리 처리

원칙: 연결되지 않은 것을 연결됐다고 표시하지 않는다. `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`을 코드에 두지 않는다.

### 5.1 "📤 보고 발행"
버튼 모양과 자리는 그대로다. 누르면 `publish(buildReport(snap))`을 부르고, `publish`는 요청 없이 항상 미설정 결과를 돌려준다. 결과 표시는 원본에서 키를 넣지 않았을 때와 같은 흐름이다.
- 피드: `⚠️ 완료 보고 발행 안 됨 — Notion 연동 없음 / Discord 연동 없음`
- 지시창(비서실장): 같은 내용을 줄로 나눠 표시
- 토스트: `발행되지 않았어요 — 연결된 서비스가 없어요`
- `sent` 클래스는 붙지 않는다. `title`은 `지금은 껍데기라 외부로 보내지 않습니다`로 바꾼다.

원본처럼 하루가 끝나면 한 번 자동으로 부른다. 이때는 토스트 없이 피드와 지시창에만 남긴다.

나중에 진짜로 붙일 때는 `integrations.js`의 `publish`와 `INTEGRATIONS`만 바꾸면 된다. 비밀 키를 이 폴더에 넣으면 공개되므로 서버가 따로 필요하다는 주석을 남긴다.

### 5.2 대시보드 `integrations.link`
5줄을 원본의 미설정 상태로 고정하고 배지는 모두 `lav`로 한다.

| 이름 | 표시 |
|---|---|
| Notion 저장 | 키 미설정 |
| Discord 전송 | 웹훅 미설정 |
| Instagram | Meta 비즈니스 앱 + 장기 액세스 토큰 |
| Gmail | Google OAuth 클라이언트 + 리프레시 토큰 |
| 재무 파일 | 대표가 현황 파일 업로드 |

아래 3개는 원본이 "필요한 것"을 보여주는 문구라서 앞에 `필요:`를 붙인다. `STORAGE_LINK`를 채우면 원본처럼 맨 위에 "결과물 보관함 / 링크 연결" 줄과 "보관함 열기" 버튼이 생긴다.

### 5.3 사실과 다른 문구
시뮬레이션 안의 연기(출근, 회의, 대사)는 그대로 둔다. 실제 외부 동작으로 읽히는 것만 바꾼다.

| 위치 | 원본 | 변경 |
|---|---|---|
| 단계 이름 | Notion 저장 | 결과물 저장 |
| 저장 작업 이름 | Notion 결과물 저장·자동화 로그 | 결과물 정리·자동화 로그 |
| 저장 로그 | Notion 결과물 창고에 오늘 산출물 2건 저장 완료 | 오늘 산출물 2건 정리 완료 (시뮬레이션) |
| 제작 작업 이름 | Drive 원본 접수… / Canva 페이지 복제… | 영상 원본 접수… / 템플릿 복제… |
| 대시보드 눈썹 문구 | TODAY · 07:00 AUTO START | TODAY · 07:00 START |
| 자동화 카드 | 매일 오전 7:00 / 컴퓨터 지시 없이 하루 업무 시작 / ON | 매일 오전 7:00 / 자동 실행은 연결 전이에요. 버튼으로 시작해요 / OFF(흰 배경) |
| 결과물 창고 | RECENT OUTPUTS | RECENT OUTPUTS · 예시 |
| 브리핑 날짜 | 2026.07.26 (고정값) | 오늘 날짜(`YYYY.MM.DD`) |

---

## 6. 스타일 이식

### 6.1 방법
- `globals.css`와 `office.css`는 원본을 복사한다. `globals.css` 맨 위의 `@import` 2줄만 지운다. 지금 쓰이지 않는 옛 규칙(`.office-shell`, `.office-room` 등)도 남긴다. 원본과 diff로 바로 검증하기 위해서다.
- 불러오는 순서: `reset.css` → `globals.css` → `office.css` → `shell.css`. `.done`, `.working` 같은 공용 클래스가 방과 점에도 걸리므로 순서를 바꾸면 색과 애니메이션이 달라진다.

### 6.2 Tailwind 의존
`page.tsx`와 `OfficeWorld.tsx`에는 Tailwind 유틸리티 클래스가 없다. 의존하는 것은 `@import "tailwindcss"`(4.2.1)가 넣는 **preflight 리셋**뿐이다. `reset.css`에 `@layer base { … }`로 감싸 필요한 규칙만 적는다. 레이어로 감싸야 원본처럼 다른 모든 규칙이 리셋을 이긴다.

| 규칙 | 없으면 생기는 차이 |
|---|---|
| `*, ::before, ::after`: `margin: 0; padding: 0; border: 0 solid` | 문단·목록·버튼의 기본 여백과 테두리가 나타난다 |
| `html { line-height: 1.5; -webkit-text-size-adjust: 100% }` | 줄 간격이 전부 달라진다 |
| `h1`–`h6`: `font-size: inherit; font-weight: inherit` | 모달 제목과 결재·브리핑 제목이 원본보다 크거나 굵어진다 |
| `ol, ul { list-style: none }` | 브리핑 모달 목록에 글머리표가 생긴다 |
| `a { color: inherit; text-decoration: inherit }` | 밑줄이 생긴다 |
| `b, strong { font-weight: bolder }`, `small { font-size: 80% }` | 작은 글자 크기가 달라진다 |
| `button, input`: `font`·`color`·`letter-spacing` 상속, `background-color: transparent`, `border-radius: 0` | 버튼 글자가 검정이 되고 회색 배경이 생긴다 |
| `::placeholder`: 불투명도 1, 현재 색의 50% | 안내 문구 색이 달라진다 |
| `[hidden] { display: none !important }` | `display`를 지정한 요소가 숨지 않는다(4.1절에 필수) |

### 6.3 `shell.css`에 넣는 것
- `html, body { min-width: 0 }`: 원본의 320px 최소 폭 때문에 310px 카드에서 가로 스크롤이 생긴다.
- 1100px 이하 `.live-grid`, 900px 이하 `.workspace`, `.live-rail`, `.main-stack`의 열을 `minmax(0, 1fr)`로: 긴 글이 열을 밀어내지 않게 한다.
- `.console-line p { overflow-wrap: anywhere }`: 띄어쓰기 없는 긴 입력 대비
- `.world-viewport.is-fit { touch-action: pan-y }`: "전체 보기"에서 지도를 위아래로 쓸면 페이지가 스크롤된다. 원본의 `touch-action: none`은 화면의 58%를 차지하는 지도 위에서 페이지 스크롤을 막는다. "가까이"에서는 원본대로 `none`이라 모든 방향으로 끌 수 있다. 휠은 원본도 가로채지 않는다.
- `@media (pointer: coarse) { .console-input input { font-size: 16px } }`: iOS가 입력창을 누를 때 화면을 확대하지 않게 한다.
- `.modal-backdrop { overflow-y: auto }`: 낮은 iframe에서 모달이 잘리지 않게 한다.
- `.toggle-on.off { background: #fff }`, `body.is-asleep`의 애니메이션 정지

### 6.4 폰트
원본은 Google Fonts에서 Archivo, Noto Sans KR, Noto Serif KR을 받는다. 같은 URL을 `index.html`의 `<link>`로 넣는다(`preconnect` 포함). 앱이 외부로 보내는 요청은 이것뿐이고, 받지 못하면 시스템 글꼴로 보인다. 대안은 10절에 있다.

---

## 7. 원본과 달라지는 점

**보이는 것**
1. 5.1–5.3절의 발행 결과와 문구
2. 로그와 대사 속 부서·직원 이름이 설정과 같아진다. 예: 로그의 "콘텐츠 전략 1팀" → "기획 1팀", "브랜드 인텔리전스팀" → "브랜드 분석팀"
3. 터치 기기의 지시창 글자 12px → 16px
4. 탭을 오가도 입력하던 글, 확대 상태, 스크롤 위치가 남는다(원본은 초기화)

**동작**

5. "전체 보기"에서 세로 터치는 지도 이동 대신 페이지 스크롤
6. 직원 선택을 `click`으로 처리, Esc로 모달 닫기, 프로필 모달 포커스 처리
7. 대화가 24개를 넘어도 맨 아래로 스크롤된다. 원본은 개수로 판단해 24개부터 멈춘다.
8. 토스트를 연달아 띄우면 이전 타이머를 지운다. 원본은 두 번째 토스트가 일찍 사라진다.
9. 3.2절의 `PENDING_INTEGRATIONS` 반영과 부서 이름 찾기
10. iframe이 화면 밖이면 시뮬레이션이 멈춘다.
11. 스크롤 이동이 iframe 안에서만 일어난다.

**설정**

12. `PROPOSAL`, `SAMPLE_OUTPUTS` 신설, 직원 수 자동 계산, 설정 오류 안내
13. OG 이미지와 메타 태그 없음

새로고침하면 처음 상태로 돌아가는 것은 원본과 같다.

---

## 8. 검증 체크리스트 (Review 단계용)

### 8.1 엔진 (Node에서 import)
- [ ] `new Company()`에 `tick(0.05)`를 반복하면 승인 대기에서 멈추고, `approve()` 뒤 `dayComplete`가 된다. 50회 반복해 한 번도 멈춰 서지 않는다.
- [ ] 하루가 끝나면 완료 9팀, 연동 대기 3팀이다. 사내 시각이 원본 주석의 약 17:00 근처다.
- [ ] `PENDING_INTEGRATIONS`를 비우면 완료 12팀, 연동 대기 0팀으로 끝난다.
- [ ] "기획 2팀 뭐해?"는 2팀이, "기획 1팀 뭐해?"는 1팀이 답한다. 직원 32명 각각의 "{이름} 지금 뭐해?"가 자기 부서로 간다.
- [ ] 진행 중 회의 소집, 즉시 브리핑, 집중 모드, 자리 복귀를 섞어도 하루가 끝난다. 막히면 원본에서도 막히는지 코드로 확인해 구분한다.
- [ ] 비서실장·팀장·부서 이름을 바꾼 설정에서 로그와 대화에 옛 이름이 남지 않는다.
- [ ] 부서 11개, 팀장 0명, 팀장 2명인 설정에서 안내문이 나온다.

### 8.2 원본과 비교
- [ ] `globals.css`는 `@import` 2줄만, `office.css`는 0줄이 원본과 다르다.
- [ ] `world.js`의 좌표, `sim.js`의 상수·대기 시간·확률이 원본과 같다.
- [ ] 화면 문구를 JSX와 대조해 7절에 없는 차이가 없다.
- [ ] 브리핑 모달 제목이 16px 보통 굵기이고 목록에 글머리표가 없다(리셋 확인).
- [ ] 푸터 문구와 링크가 원본과 같다.

원본은 실행하지 않는다. 비교는 코드 기준이다.

### 8.3 화면 동작
- [ ] 시작 → 승인 → 브리핑 모달 → 다시 출근까지 콘솔 오류 없이 된다. 다시 출근한 뒤 피드와 대화에 옛 글이 없다.
- [ ] 4x로 도는 중 입력창의 글자, 커서, 포커스가 유지된다. 한글을 입력하고 Enter를 치면 한 번만 전송된다.
- [ ] 도는 중 피드와 명단의 스크롤이 튀지 않고, 버튼을 20번 눌러 한 번도 씹히지 않는다.
- [ ] `<img src=x onerror=alert(1)>`를 지시하면 글자 그대로 보인다.
- [ ] "가까이"에서 끈 위치가 다음 초점 변경까지 유지된다. 끌고 나서 프로필이 열리지 않는다.
- [ ] 걷고 있는 직원도 눌러서 열 수 있다. 터치에서 모달이 열리자마자 닫히지 않는다.
- [ ] 대시보드에 다녀와도 지도가 정상 배율로 보인다.
- [ ] 필터 5개, 팀 카드 → 프로필, 물어보기 → 지시창 이동이 된다.

### 8.4 정직한 표시·네트워크
- [ ] 폰트와 자기 파일 외에 네트워크 요청이 없다(하루가 끝나고 발행 버튼을 누른 뒤에도).
- [ ] 저장, 전송, 연결이 실제로 됐다고 읽히는 문구가 없다.

### 8.5 모바일·iframe
- [ ] 375px과 310px에서 두 화면 모두 `scrollWidth <= clientWidth`다. 모달과 토스트도 넘치지 않는다.
- [ ] 1280, 1000, 800px에서 배치가 깨지지 않는다.
- [ ] 모바일 "전체 보기"에서 지도 위 세로 쓸기로 페이지가 스크롤되고, "가까이"에서는 지도가 끌린다.
- [ ] 블로그에 넣은 iframe이 로드될 때 포커스와 스크롤이 움직이지 않는다. "대표 할 일"을 눌러도 바깥 페이지가 움직이지 않는다.
- [ ] iframe이 화면 밖이면 루프가 멈추고, 돌아오면 튀지 않고 이어진다.

### 8.6 코드
- [ ] `const`/`let`, ES 모듈, 세미콜론, 2칸 들여쓰기, 작은따옴표, 전역 변수 없음, 경로는 `./`
- [ ] `apps/my-office/` 밖의 파일이 바뀌지 않았다(Build 단계 기준).

---

## 9. 범위 밖
- 실제 연동(Notion, Discord, Instagram, Gmail), AI 호출, 서버, 예약 실행
- 상태 저장(localStorage), 화면에서 설정을 고치는 편집기
- 지도 배치 변경, 부서 추가, 핀치·휠 확대, 다크 모드, 키보드로 지도 안 직원 고르기(명단 버튼으로 가능)
- 블로그 카드 추가와 커밋은 Embed 단계에서 한다. 권장 높이는 `--frame-height: 700px`이다. 좁은 카드의 첫 화면에는 내비와 제목이 먼저 보이고 지도는 조금 스크롤해야 나온다.

---

## 10. 사용자가 정할 것

| # | 질문 | 기본값 |
|---|---|---|
| Q1 | 회사 이름, 대표 이름, 부서·직원 구성을 지금 바꿀까요? | 원본 예시 그대로(MY AI COMPANY, 김대표). 나중에 `js/config.js`만 고치면 된다 |
| Q2 | 글꼴을 Google Fonts에서 받아도 될까요? | 받는다. 원본과 같은 모습이 된다. 받지 않으면 외부 요청이 0이 되는 대신 글자 모양이 달라진다 |

5.3절의 문구 변경은 "연결되지 않은 것을 연결됐다고 하지 않는다"는 조건에 따른 것이라 기본으로 적용한다.
