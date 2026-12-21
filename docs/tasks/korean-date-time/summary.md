# 한국어 일정 입력기 구현 보고

2026-12-21 · FE 담당 picker_fe · [승인 계획](../../plans/korean-date-time.md) · [업무표](README.md)

## 구현 및 완료 조건

- `src/features/server-workspace/SchedulePicker.tsx`에서 기존 Modal과 date-fns로 날짜·시각·일시를 입력한다. 선택값은 한국 시간의 연월일 및 24시간제 시·분으로 표시한다. 날짜를 고르는 동안 달력 일자는 현지 달력의 날짜로만 다루고 저장할 때 기존 한국 시간 변환을 유지한다. 빈 값은 선택할 수 없고 00시부터 23시, 00분부터 59분까지 지원한다.
- 방향키로 하루·일주일, Page Up/Down으로 한 달 이동하고 Enter로 선택한다. 이전 달·다음 달·오늘·취소·적용을 제공한다. 필드별 이름과 현재 값·오류를 연결한다. Esc는 선택만 취소하고 초점을 돌려준다. `src/styles.css`에서 중첩 모달의 배경이 부모 창도 가리게 했다.
- `Calendar.tsx`에서 확인·동기화 기간, 개인 일정 추가·수정 및 종일 종료일 제외를 지원한다. 선택기 내부의 임시 변경은 폼에 전파하지 않고 적용한 변경만 이탈 경고에 반영한다.
- `Scheduling.tsx`의 조율 생성·편집 기간과 반복 시간대, `Records.tsx`의 회차 변경에 적용했다. 종료 역전과 연습 길이 미달 시 필드에 안내하고 저장을 막는다. 중복 미리보기를 없애고 한국 시간과 확인 상태를 유지했다.
- `tests/e2e/ui-completion.spec.ts` 및 `tests/live/backend-integration.spec.ts`로 회귀와 실제 저장을 확인했다. 승인 계획과 업무표, 로컬 API 준비 기록도 함께 관리한다.

## 검증

- `pnpm typecheck`, `pnpm test` 105건, `pnpm build`, `git diff --check` 통과.
- `pnpm exec playwright test --workers=5` Chromium·Firefox·WebKit 146건 통과. 390px 영어/로스앤젤레스 및 1280px 한국어/서울에서 연말, 윤일, 자정, 선택 취소, 초점 복원, 미저장 경고와 가로 넘침을 검사했다. 종일 종료일 제외 요청과 조율 길이 경계도 검증했다. 로컬 캡처는 `output/playwright/picker-390.png`, `output/playwright/picker-1280.png`이다.
- `pnpm exec playwright test -c playwright.integration.config.ts -g "local picker"` 통과. 격리된 로컬 계정을 환경변수로 주입했다. 영어/로스앤젤레스 Chromium에서 개인 일정 10:00~11:00 저장·재열기, 기간 확인, 조율·추천·확정, 회차 19:07~20:00 변경·새로고침으로 값을 확인했다.

## 범위와 후속 검토

운영 접근·배포는 하지 않았다. 기존 회원가입부터 영상 링크까지의 별도 live 시나리오는 현재 파일 업로드 UI와 맞지 않아 실행하지 않았다. 영상 업로드 회귀는 일반 브라우저 테스트에 포함된다. 실기기와 스크린 리더 음성은 확인하지 않았다. PR HEAD 및 필수 CI는 루트 검토 기록에서 관리한다.
