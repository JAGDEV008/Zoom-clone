"use client";

import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import FormField from "@/components/ui/FormField";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import {
  todayLocal,
  toUtcIso,
  validateScheduleForm,
  type ScheduleErrors,
  type ScheduleFormValues,
} from "@/lib/validators";
import styles from "./Form.module.css";
import { loadPreferences } from "@/lib/preferences";

const DURATIONS = [15, 30, 45, 60, 90, 120, 180];

interface ScheduleFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export default function ScheduleForm({ onSuccess, onCancel }: ScheduleFormProps) {
  const toast = useToast();
  const [values, setValues] = useState<ScheduleFormValues>({
    title: "",
    description: "",
    date: "",
    time: "",
    // duration: "30",
    duration: String(loadPreferences().defaultDuration),
  });
  const [errors, setErrors] = useState<ScheduleErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof ScheduleFormValues>(key: K, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    const found = validateScheduleForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await api.scheduleMeeting({
        title: values.title.trim(),
        description: values.description.trim() || undefined,
        scheduled_start: toUtcIso(values.date, values.time),
        duration_minutes: Number(values.duration),
      });
      toast.success("Meeting scheduled");
      onSuccess();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not schedule the meeting.");
      setSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError && <div className={styles.alert}>{serverError}</div>}

      <FormField label="Title" htmlFor="sch-title" error={errors.title}>
        <input
          id="sch-title"
          className="control"
          value={values.title}
          maxLength={150}
          onChange={(e) => update("title", e.target.value)}
          aria-invalid={!!errors.title}
          autoFocus
        />
      </FormField>

      <FormField label="Description (optional)" htmlFor="sch-desc" error={errors.description}>
        <textarea
          id="sch-desc"
          className="control"
          value={values.description}
          maxLength={1000}
          onChange={(e) => update("description", e.target.value)}
          aria-invalid={!!errors.description}
        />
      </FormField>

      <div className={styles.row}>
        <FormField label="Date" htmlFor="sch-date" error={errors.date}>
          <input
            id="sch-date"
            type="date"
            className="control"
            min={todayLocal()}
            value={values.date}
            onChange={(e) => update("date", e.target.value)}
            aria-invalid={!!errors.date}
          />
        </FormField>
        <FormField label="Time" htmlFor="sch-time" error={errors.time}>
          <input
            id="sch-time"
            type="time"
            className="control"
            value={values.time}
            onChange={(e) => update("time", e.target.value)}
            aria-invalid={!!errors.time}
          />
        </FormField>
      </div>

      <FormField label="Duration" htmlFor="sch-duration" error={errors.duration}>
        <select
          id="sch-duration"
          className="control"
          value={values.duration}
          onChange={(e) => update("duration", e.target.value)}
        >
          {DURATIONS.map((m) => (
            <option key={m} value={m}>
              {m >= 60 && m % 60 === 0 ? `${m / 60} hour${m > 60 ? "s" : ""}` : `${m} minutes`}
            </option>
          ))}
        </select>
      </FormField>

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Schedule
        </Button>
      </div>
    </form>
  );
}