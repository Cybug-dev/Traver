import { useRef, useState } from "react";
import { TripPickerDialog, TravelDatePicker, travelDateFormat } from "../../components/search/TripPickers";
import AppIcon from "./AppIcon";
import { formatPlanTime, type PlanDraft } from "./plan";

type ScheduleField = "date" | "time";
const hours = Array.from({ length: 12 }, (_, index) => index + 1);
const minuteOptions = [0, 15, 30, 45];

function twoDigits(value: number) {
  return String(value).padStart(2, "0");
}

function PlanTimePicker({ value, onSelect }: { value: string; onSelect: (time: string) => void }) {
  const [hour, setHour] = useState(() => Number(value.slice(0, 2)) % 12 || 12);
  const [minute, setMinute] = useState(() => Number(value.slice(3)));
  const [afternoon, setAfternoon] = useState(() => !value || Number(value.slice(0, 2)) >= 12);
  const time = `${twoDigits(hour % 12 + (afternoon ? 12 : 0))}:${twoDigits(minute)}`;

  return (
    <div className="plan-time-picker">
      <div className="plan-time-face">
        <div className="plan-time-preview">
          <AppIcon name="clock" />
          <output aria-live="polite">{formatPlanTime(time)}</output>
        </div>
        <fieldset className="plan-time-period">
          <legend className="sr-only">AM or PM</legend>
          {[false, true].map((period) => (
            <label key={String(period)}>
              <input checked={afternoon === period} className="sr-only" data-picker-focus={afternoon === period || undefined} name="plan-period" onChange={() => setAfternoon(period)} type="radio" />
              <span>{period ? "PM" : "AM"}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <fieldset className="plan-time-hours">
        <legend>Hour</legend>
        {hours.map((choice) => (
          <label key={choice}>
            <input checked={hour === choice} className="sr-only" name="plan-hour" onChange={() => setHour(choice)} type="radio" />
            <span>{choice}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="plan-time-minutes">
        <legend>Minute</legend>
        <div className="plan-option-row">
          {minuteOptions.map((choice) => (
            <button aria-pressed={minute === choice} className="plan-option" key={choice} onClick={() => setMinute(choice)} type="button">
              {twoDigits(choice)}
            </button>
          ))}
        </div>
        <div aria-label="Adjust by one minute" className="plan-stepper" role="group">
          <button aria-label="Decrease minute" onClick={() => setMinute((current) => (current + 59) % 60)} type="button">−</button>
          <span className="plan-time-minute">{twoDigits(minute)}</span>
          <button aria-label="Increase minute" onClick={() => setMinute((current) => (current + 1) % 60)} type="button">+</button>
        </div>
      </fieldset>
      <div className="plan-picker-actions">
        {value ? <button className="calendar-today" onClick={() => onSelect("")} type="button">Clear time</button> : null}
        <button className="pill-button dark-button" onClick={() => onSelect(time)} type="button">Set time</button>
      </div>
    </div>
  );
}

export function PlanSchedulePicker({ field, value, onSelect, onClose }: {
  field: ScheduleField;
  value: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  return (
    <TripPickerDialog id="plan-schedule-picker" onClose={onClose} title={field === "date" ? "Choose a date" : "Choose a time"}>
      {(close) => {
        function select(next: string) {
          onSelect(next);
          close();
        }
        return field === "date" ? (
          <>
            <TravelDatePicker onSelect={select} value={value} />
            {value ? <button className="calendar-today plan-clear-date" onClick={() => select("")} type="button">Clear date</button> : null}
          </>
        ) : <PlanTimePicker onSelect={select} value={value} />;
      }}
    </TripPickerDialog>
  );
}

export default function PlanSchedule({ date, time, onChange }: Pick<PlanDraft, ScheduleField> & {
  onChange: (field: ScheduleField, value: string) => void;
}) {
  const [picker, setPicker] = useState<ScheduleField | null>(null);
  const dateButton = useRef<HTMLButtonElement>(null);
  const timeButton = useRef<HTMLButtonElement>(null);
  const dateText = date ? travelDateFormat.format(new Date(`${date}T00:00:00Z`)) : "Choose a date";

  return (
    <div className="plan-schedule">
      <button aria-controls={picker === "date" ? "plan-schedule-picker" : undefined} aria-expanded={picker === "date"} aria-haspopup="dialog" className="plan-schedule-button" data-tour="plan-date" id="plan-date" onClick={() => setPicker("date")} ref={dateButton} type="button">
        <AppIcon name="calendar" /><span><strong>Date</strong><span>{dateText}</span></span>
      </button>
      <button aria-controls={picker === "time" ? "plan-schedule-picker" : undefined} aria-expanded={picker === "time"} aria-haspopup="dialog" className="plan-schedule-button" onClick={() => setPicker("time")} ref={timeButton} type="button">
        <AppIcon name="clock" /><span><strong>Time</strong><span>{formatPlanTime(time) || "Choose a time"}</span></span>
      </button>
      {picker ? (
        <PlanSchedulePicker
          field={picker}
          onClose={() => {
            setPicker(null);
            (picker === "date" ? dateButton : timeButton).current?.focus({ preventScroll: true });
          }}
          onSelect={(value) => onChange(picker, value)}
          value={picker === "date" ? date : time}
        />
      ) : null}
    </div>
  );
}
