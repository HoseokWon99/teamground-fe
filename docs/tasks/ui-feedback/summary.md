# 일정 조율과 캘린더 사용성 개선 보고

FE 서브에이전트 fe가 [승인 계획](../../plans/ui-feedback.md)의 서버 화면 7개 항목과 연동 검증을 담당했다.

## 변경과 완료 조건

1. Scheduling.tsx, types.ts에서 조율 상세의 confirmedOccurrences로 확정 시간과 취소 여부를 먼저 표시하고 조율 범위를 분리했다. 회차 링크로 상세에 진입할 수 있다.
2. selectedSlots로 선택 요약과 확인 창을 구성했다. 상세를 다시 읽어 선택 ID나 버전이 바뀌면 확정을 중단한다. 요약이 없는 구버전 API에서는 확정 버튼을 제공하지 않는다.
3. Scheduling.tsx, Calendar.tsx에 일정이 없어도 기간 확인이 필요한 이유와 이동 링크를 넣었다. 개인 일정 입력 확인은 기간의 합집합을 기준으로 하며 조회 실패와 미확인을 구분한다.
4. scheduleDisplay.ts, shared.tsx, CalendarView.tsx와 입력 화면에서 한국 시간 기준 날짜와 시·분을 표시한다. 기본 입력기는 실시간 미리보기를 함께 제공한다.
5. Workspace.tsx, Teams.tsx, Calendar.tsx에서 팀 맥락을 전달하고 팀 목록으로 검증한다. 소속 팀이 여러 개면 선택하고 없으면 가입·생성 경로를 안내한다.
6. Scheduling.tsx, Records.tsx에서 일정상 참석 가능과 실제 참석 응답을 구분하고 확인 필요 상태를 유지한다.
7. Records.tsx의 영상이 없는 활성 회차에 등록 후 영상을 열어 피드백을 남기는 절차를 안내했다. 파일 제한은 유지했다.

## 검증

- scheduleDisplay.test.ts 추가 및 tests/live/backend-integration.spec.ts의 날짜·재조회 기대값 갱신. pnpm typecheck, pnpm test(9개 파일 105개), pnpm build, git diff --check 통과. 빌드 중 Zod 주석 경고 2건.
- TEAMGROUND_API_TARGET=http://127.0.0.1:28096 pnpm dev --host 127.0.0.1 --port 5173 --strictPort 실행 후 로컬 BE 임시 세션으로 Playwright Chromium 검사(node qa.cjs, 임시 파일 제거). 미국 LA 시간대와 en-US 환경, 데스크톱과 390×844에서 검증했다.
- 미확인 → 확인 완료 → 기간 연장 시 부분 확인, 양방향 이동과 여러 팀 선택, 요청 차단 시 조회 실패 문구를 확인했다.
- 수요일 18~22시 범위에서 18시 후보를 19~21시로 변경하고 새로고침했다. Enter로 확인 창을 열고 Esc로 취소했다. 별도 탭에서 후보를 변경하면 확정을 중단했다. 다시 선택해 확정하고 새로고침한 결과 2026년 12월 23일과 30일 19~21시가 팀 캘린더 목록과 일치했다. 모바일 완료 화면 가로 넘침이 없었다.
- 회차 상세 참석 안내와 빈 영상 절차, 첫 회차 시간 변경(19시 30분~21시 30분)과 둘째 회차 취소 후 조율 상세 반영을 확인했다.

## 남은 범위

메일 가입부터 영상 업로드까지의 통합 스위트는 임시 세션을 사용해 실행하지 않았다. 다른 팀 멤버 계정으로 같은 상세를 읽는 브라우저 검증은 별도로 수행하지 않았다. 상세 재조회와 확정 POST 사이의 동시 변경까지 차단하려면 서버의 원자적 선택 검증이 필요하다. 운영 환경은 변경하지 않았다. PR과 검토 SHA는 [루트 검토 기록](review.md)에 연결한다.

## [PR #18](https://github.com/HoseokWon99/teamground-fe/pull/18) 브라우저 회귀 수정

- 최초 보고 HEAD `1a1d5f95683c68e582b9237ddd225a3eea1f7bf4`의 [CI 로그](https://github.com/HoseokWon99/teamground-fe/actions/runs/50621531730)에서 Chromium, Firefox, WebKit 모두 종일 일정 목록의 이전 날짜 표기 기대값 한 건만 실패했다.
- fe가 tests/e2e/ui-completion.spec.ts의 해당 기대값을 변경했다. 월 경계와 종료일 제외 검사는 유지했다.
- `pnpm exec playwright test --workers=3 --grep "personal calendar honors"`로 세 브라우저에서 모두 통과했다. 전체 검사는 새 HEAD의 CI에서 확인한다.
