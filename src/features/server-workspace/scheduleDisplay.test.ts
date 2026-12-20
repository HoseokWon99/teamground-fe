import { describe, expect, it } from "vitest";
import {
  confirmationStatus,
  displaySlot,
  displayTime,
  selectionSummary,
} from "./scheduleDisplay";

describe("한국 시간과 선택 요약", () => {
  it("한국 자정과 다른 날짜의 종료를 초 없이 표시한다", () => {
    expect(displayTime("2026-12-31T15:00:59Z")).toBe("2027. 01. 01. 00:00");
    expect(
      displaySlot({
        startsAt: "2026-12-31T14:30:00Z",
        endsAt: "2026-12-31T15:30:00Z",
      }),
    ).toBe("2026. 12. 31. 목요일 23:30 ~ 2027. 01. 01. 00:30");
  });

  it("같은 요일과 시간은 한 번만 표시하고 실제 회차를 센다", () => {
    const slots = ["23", "30"].map((day) => ({
      startsAt: `2026-12-${day}T10:00:00Z`,
      endsAt: `2026-12-${day}T12:00:00Z`,
    }));
    expect(selectionSummary(slots)).toBe("수요일 19:00 ~ 21:00 · 총 2회");
  });
});

describe("개인 일정 입력 확인", () => {
  const from = "2026-12-30";
  const to = "2027-01-01";
  const first = { dateFrom: from, dateTo: from };
  const last = { dateFrom: to, dateTo: to };

  it("겹치지 않으면 미확인, 하루라도 비면 부분 확인이다", () => {
    expect(confirmationStatus(from, from, [last])).toBe("미확인");
    expect(confirmationStatus(from, to, [first, last])).toBe("부분 확인");
  });
  it("순서와 무관하게 인접하거나 겹치는 확인 기간을 합친다", () => {
    expect(
      confirmationStatus(from, to, [
        last,
        first,
        { dateFrom: from, dateTo: "2026-12-31" },
      ]),
    ).toBe("확인 완료");
  });
});
