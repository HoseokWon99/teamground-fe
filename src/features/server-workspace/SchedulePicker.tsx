import {
  addDays,
  addMonths,
  format,
  getDaysInMonth,
  startOfMonth,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { displayDate, displayLocal } from "./scheduleDisplay";
import { dateToday, Field } from "./shared";

type Props = {
  label: string;
  kind: "date" | "time" | "datetime";
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export function SchedulePicker({ label, kind, value, onChange, error }: Props) {
  const [open, setOpen] = useState(false);
  const valueId = useId();
  const errorId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const text = kind === "time" ? value.slice(0, 5) : displayLocal(value);
  const Icon = kind === "time" ? Clock : CalendarDays;
  return (
    <>
      <Field label={label}>
        <button
          type="button"
          className="input flex items-center justify-between tabular-nums"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={!!error}
          aria-describedby={error ? valueId + " " + errorId : valueId}
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true });
            setOpen(true);
          }}
        >
          <span id={valueId}>{text}</span>
          <Icon size={18} aria-hidden />
        </button>
      </Field>
      {error && (
        <p id={errorId} role="alert" className="error-notice">
          {error}
        </p>
      )}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={label + " 선택"}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          panel.current
            ?.querySelector<HTMLElement>('button[tabindex="0"], select')
            ?.focus();
        }}
      >
        <div ref={panel} onChange={(event) => event.stopPropagation()}>
          <PickerBody
            kind={kind}
            value={value}
            cancel={() => setOpen(false)}
            apply={(next) => {
              if (next !== value) onChange(next);
              setOpen(false);
            }}
          />
        </div>
      </Modal>
    </>
  );
}

function PickerBody({
  kind,
  value,
  cancel,
  apply,
}: Pick<Props, "kind" | "value"> & {
  cancel: () => void;
  apply: (next: string) => void;
}) {
  const [date, setDate] = useState(value.slice(0, 10));
  const [hour, setHour] = useState(value.split("T").at(-1)!.slice(0, 2));
  const [minute, setMinute] = useState(value.split("T").at(-1)!.slice(3, 5));
  const time = hour + ":" + minute;
  const next =
    kind === "date" ? date : kind === "time" ? time : date + "T" + time;
  return (
    <div className="stack tabular-nums">
      <div className="flex items-center justify-between rounded-lg bg-[#eff5ee] p-3">
        <strong aria-live="polite">
          {kind === "time" ? time : displayLocal(next)}
        </strong>
        <span className="muted">한국 시간</span>
      </div>
      {kind !== "time" && <DatePanel date={date} select={setDate} />}
      {kind !== "date" && (
        <div className="flex items-center gap-3">
          <TimePart label="시" count={24} value={hour} change={setHour} />
          <span aria-hidden>:</span>
          <TimePart label="분" count={60} value={minute} change={setMinute} />
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={cancel}>
          취소
        </Button>
        <Button onClick={() => apply(next)}>적용</Button>
      </div>
    </div>
  );
}

function TimePart({
  label,
  count,
  value,
  change,
}: {
  label: string;
  count: number;
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label className="flex flex-1 items-center gap-2">
      <select
        aria-label={label}
        className="input"
        value={value}
        onChange={(event) => change(event.target.value)}
      >
        {Array.from({ length: count }, (_, index) => {
          const digits = String(index).padStart(2, "0");
          return <option key={digits}>{digits}</option>;
        })}
      </select>
      {label}
    </label>
  );
}

const iso = (day: Date) => format(day, "yyyy-MM-dd");
function DatePanel({
  date,
  select,
}: {
  date: string;
  select: (value: string) => void;
}) {
  // Keep civil days separate from instants, including across DST transitions.
  const [cursor, setCursor] = useState(() => new Date(date + "T12:00:00"));
  const grid = useRef<HTMLDivElement>(null);
  const month = startOfMonth(cursor);
  const today = dateToday();
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const delta: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const next =
      event.key === "PageUp"
        ? addMonths(cursor, -1)
        : event.key === "PageDown"
          ? addMonths(cursor, 1)
          : delta[event.key]
            ? addDays(cursor, delta[event.key])
            : null;
    if (!next) return;
    event.preventDefault();
    setCursor(next);
    requestAnimationFrame(() =>
      grid.current
        ?.querySelector<HTMLButtonElement>('button[tabindex="0"]')
        ?.focus(),
    );
  }
  return (
    <div>
      <div className="mb-2 flex items-center gap-1">
        <strong className="mr-auto" aria-live="polite">
          {format(month, "yyyy년 M월")}
        </strong>
        <Button
          variant="ghost"
          size="icon"
          aria-label="이전 달"
          onClick={() => setCursor(addMonths(cursor, -1))}
        >
          <ChevronLeft size={18} />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setCursor(new Date(today + "T12:00:00"));
            select(today);
          }}
        >
          오늘
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="다음 달"
          onClick={() => setCursor(addMonths(cursor, 1))}
        >
          <ChevronRight size={18} />
        </Button>
      </div>
      <div className="grid grid-cols-7 text-center" ref={grid}>
        {Array.from("일월화수목금토", (day) => (
          <span className="muted py-1" key={day}>
            {day}
          </span>
        ))}
        {Array.from({ length: getDaysInMonth(month) }, (_, index) => {
          const day = addDays(month, index);
          const key = iso(day);
          return (
            <button
              key={key}
              type="button"
              style={
                index === 0
                  ? { gridColumnStart: month.getDay() + 1 }
                  : undefined
              }
              className="min-h-11 rounded-lg hover:bg-[#eff5ee] aria-pressed:bg-[#255b43] aria-pressed:text-white aria-[current=date]:underline"
              aria-label={
                displayDate(key) + " " + "일월화수목금토"[day.getDay()] + "요일"
              }
              aria-pressed={key === date}
              aria-current={key === today ? "date" : undefined}
              tabIndex={key === iso(cursor) ? 0 : -1}
              onKeyDown={navigate}
              onClick={(event) => {
                event.currentTarget.focus();
                setCursor(day);
                select(key);
              }}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
