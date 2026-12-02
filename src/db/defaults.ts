import type { Profile, Settings } from './types'

// Значения по умолчанию из ТЗ (раздел 2, F1, раздел 3).
// Даты муниципального этапа в СПб не проверены, поэтому поле пустое: пользователь вводит сам.
export function defaultProfile(): Profile {
  return {
    id: 'me',
    weeklyHours: 8,
    studyDays: [0, 1, 2, 3, 4, 5],
    restDays: [6],
    busySlots: [],
    quietHoursStart: '23:00',
    quietHoursEnd: '08:00',
    loadLimitHours: 20,
    stageDates: {
      municipal: {
        start: null,
        end: null,
        note: 'Окно 2 ноября – 25 декабря 2026, точная дата в СПб не уточнена',
      },
      regional: {
        start: '2027-01-23',
        end: '2027-01-25',
        note: '',
      },
      final: {
        start: null,
        end: null,
        note: 'Март 2027, дата не объявлена',
      },
    },
  }
}

export function defaultSettings(): Settings {
  return {
    id: 'settings',
    notifications: false,
    theme: 'system',
    backupReminderDay: 6,
  }
}
