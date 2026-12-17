// SPDX-License-Identifier: GPL-2.0-or-later

import type { HolidayId } from '../types.js';

/**
 * Chinese public holidays that DeepSeek excludes from peak pricing.
 *
 * Source: https://github.com/NateScarlet/holiday-cn (generated from the
 * official State Council notices at https://www.gov.cn/).
 *
 * Only days with `isOffDay: true` are listed: DeepSeek treats full Chinese
 * public holidays as off-peak. Make-up working days that fall on a weekend
 * stay off-peak anyway, because weekends are always off-peak.
 *
 * The next year's calendar is published around November. Add it here (and bump
 * HOLIDAY_DATA_UPDATED) when it becomes available. Missing years degrade
 * gracefully to weekday/weekend rules, and the menu warns about it.
 */
export interface HolidayPeriod {
  id: HolidayId;
  /** Inclusive calendar dates, sorted ascending. */
  dates: readonly string[];
}

export interface HolidayOccurrence {
  id: HolidayId;
  /** Inclusive first day, YYYY-MM-DD. */
  startDate: string;
  /** Inclusive last day, YYYY-MM-DD. */
  endDate: string;
}

const CN_HOLIDAYS: Readonly<Record<number, readonly HolidayPeriod[]>> = {
  2026: [
    {
      id: 'newYear',
      dates: ['2026-01-01', '2026-01-02', '2026-01-03'],
    },
    {
      id: 'springFestival',
      dates: [
        '2026-02-15',
        '2026-02-16',
        '2026-02-17',
        '2026-02-18',
        '2026-02-19',
        '2026-02-20',
        '2026-02-21',
        '2026-02-22',
        '2026-02-23',
      ],
    },
    {
      id: 'qingming',
      dates: ['2026-04-04', '2026-04-05', '2026-04-06'],
    },
    {
      id: 'labourDay',
      dates: [
        '2026-05-01',
        '2026-05-02',
        '2026-05-03',
        '2026-05-04',
        '2026-05-05',
      ],
    },
    {
      id: 'dragonBoat',
      dates: ['2026-06-19', '2026-06-20', '2026-06-21'],
    },
    {
      id: 'midAutumn',
      dates: ['2026-09-25', '2026-09-26', '2026-09-27'],
    },
    {
      id: 'nationalDay',
      dates: [
        '2026-10-01',
        '2026-10-02',
        '2026-10-03',
        '2026-10-04',
        '2026-10-05',
        '2026-10-06',
        '2026-10-07',
      ],
    },
  ],
  2027: [
    {
      id: 'newYear',
      dates: ['2027-01-01', '2027-01-02', '2027-01-03'],
    },
    {
      id: 'springFestival',
      dates: [
        '2027-02-05',
        '2027-02-06',
        '2027-02-07',
        '2027-02-08',
        '2027-02-09',
        '2027-02-10',
        '2027-02-11',
        '2027-02-12',
        '2027-02-13',
      ],
    },
    {
      id: 'qingming',
      dates: ['2027-04-03', '2027-04-04', '2027-04-05'],
    },
    {
      id: 'labourDay',
      dates: [
        '2027-05-01',
        '2027-05-02',
        '2027-05-03',
        '2027-05-04',
        '2027-05-05',
      ],
    },
    {
      id: 'dragonBoat',
      dates: ['2027-06-09'],
    },
    {
      id: 'midAutumn',
      dates: ['2027-09-15'],
    },
    {
      id: 'nationalDay',
      dates: [
        '2027-10-01',
        '2027-10-02',
        '2027-10-03',
        '2027-10-04',
        '2027-10-05',
        '2027-10-06',
        '2027-10-07',
      ],
    },
  ],
};

export const HOLIDAY_DATA_UPDATED = '2026-12-15';

const DAY_MS = 86_400_000;

const HOLIDAY_DATES = new Set<string>(
  Object.values(CN_HOLIDAYS).flatMap(periods =>
    periods.flatMap(period => period.dates),
  ),
);

function occurrenceFor(period: HolidayPeriod): HolidayOccurrence {
  return {
    id: period.id,
    startDate: period.dates[0],
    endDate: period.dates[period.dates.length - 1],
  };
}

export function isChineseHoliday(dateKey: string): boolean {
  return HOLIDAY_DATES.has(dateKey);
}

export function yearsWithData(): number[] {
  return Object.keys(CN_HOLIDAYS)
    .map(year => Number.parseInt(year, 10))
    .sort((a, b) => a - b);
}

/** Holiday periods that have not ended at `fromMs`, sorted chronologically. */
export function upcomingHolidays(
  fromMs: number,
  count: number,
): HolidayOccurrence[] {
  const today = new Date(fromMs).toISOString().slice(0, 10);
  const occurrences: HolidayOccurrence[] = [];

  for (const year of yearsWithData()) {
    for (const period of CN_HOLIDAYS[year] ?? []) {
      const occurrence = occurrenceFor(period);
      if (occurrence.endDate >= today)
        occurrences.push(occurrence);
    }
  }

  occurrences.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return occurrences.slice(0, Math.max(0, count));
}

/** Holiday periods overlapping [startMs, endMs). */
export function holidaysInRange(
  startMs: number,
  endMs: number,
): HolidayOccurrence[] {
  if (endMs <= startMs)
    return [];

  const occurrences: HolidayOccurrence[] = [];

  for (const year of yearsWithData()) {
    for (const period of CN_HOLIDAYS[year] ?? []) {
      const occurrence = occurrenceFor(period);
      const start = Date.parse(`${occurrence.startDate}T00:00:00Z`);
      const end = Date.parse(`${occurrence.endDate}T00:00:00Z`) + DAY_MS;
      if (start < endMs && end > startMs)
        occurrences.push(occurrence);
    }
  }

  return occurrences;
}