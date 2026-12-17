// SPDX-License-Identifier: GPL-2.0-or-later

import GLib from 'gi://GLib';

import type { Language } from '../types.js';
import { weekdayShort } from '../i18n/messages.js';
import { type ClockFormat, formatClockTime } from './clock.js';

function local(ms: number): GLib.DateTime {
  return GLib.DateTime.new_from_unix_local(Math.floor(ms / 1000));
}

function utc(ms: number): GLib.DateTime {
  return GLib.DateTime.new_from_unix_utc(Math.floor(ms / 1000));
}

function clockText(
  dt: GLib.DateTime,
  clock: ClockFormat,
  language: Language,
): string {
  return formatClockTime(dt.get_hour(), dt.get_minute(), clock, language);
}

/** Local weekday and time, e.g. "Fri 02:00" or "vie 09:00 p. m.". */
export function formatLocalDateTime(
  ms: number,
  clock: ClockFormat,
  language: Language,
): string {
  const dt = local(ms);
  return `${weekdayShort(language, dt.get_day_of_week())} ${clockText(dt, clock, language)}`;
}

/**
 * Local time range, e.g. "Fri 02:00 – 04:00" or "Fri 22:00 – Sat 06:00".
 * The end repeats the weekday only when it falls on another day.
 */
export function formatLocalRange(
  startMs: number,
  endMs: number,
  clock: ClockFormat,
  language: Language,
): string {
  const start = local(startMs);
  const end = local(endMs);
  const sameDay = start.get_year() === end.get_year() &&
    start.get_day_of_year() === end.get_day_of_year();
  const startText =
    `${weekdayShort(language, start.get_day_of_week())} ${clockText(start, clock, language)}`;
  const endText = sameDay
    ? clockText(end, clock, language)
    : `${weekdayShort(language, end.get_day_of_week())} ${clockText(end, clock, language)}`;
  return `${startText} – ${endText}`;
}

/** UTC wall-clock time, e.g. "08:00" or "08:00 AM". */
export function formatUtcTime(
  ms: number,
  clock: ClockFormat,
  language: Language,
): string {
  return clockText(utc(ms), clock, language);
}

/** Compact duration, e.g. "3 h 12 min" or "45 min". */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0)
    return `${minutes} min`;
  if (minutes === 0)
    return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

const MONTHS: Record<Language, readonly string[]> = {
  en: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ],
  es: [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ],
};

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function parseDateKey(dateKey: string): DateParts {
  const [year, month, day] = dateKey.split('-').map(Number);
  return { year, month, day };
}

function dayMonth(parts: DateParts, language: Language): string {
  const month = MONTHS[language][parts.month - 1];
  return language === 'es' ? `${parts.day} ${month}` : `${month} ${parts.day}`;
}

/** Calendar date without timezone conversion, e.g. "Jan 1, 2027" / "1 ene 2027". */
export function formatDateKey(dateKey: string, language: Language): string {
  const parts = parseDateKey(dateKey);
  const text = dayMonth(parts, language);
  return language === 'es' ? `${text} ${parts.year}` : `${text}, ${parts.year}`;
}

/** Compact inclusive calendar range, e.g. "Jan 1–3, 2027" / "1–3 ene 2027". */
export function formatHolidayRange(
  startDate: string,
  endDate: string,
  language: Language,
): string {
  if (startDate === endDate)
    return formatDateKey(startDate, language);

  const start = parseDateKey(startDate);
  const end = parseDateKey(endDate);

  if (start.year === end.year) {
    const startMonth = MONTHS[language][start.month - 1];
    const endMonth = MONTHS[language][end.month - 1];
    if (language === 'es') {
      if (start.month === end.month)
        return `${start.day}–${end.day} ${startMonth} ${start.year}`;
      return `${start.day} ${startMonth} – ${end.day} ${endMonth} ${end.year}`;
    }
    if (start.month === end.month)
      return `${startMonth} ${start.day}–${end.day}, ${start.year}`;
    return `${startMonth} ${start.day} – ${endMonth} ${end.day}, ${end.year}`;
  }

  return `${formatDateKey(startDate, language)} – ${formatDateKey(endDate, language)}`;
}
