export const STATUS_LABELS = { OPEN: 'פתוחה', SCHEDULED: 'מתוכננת', CLOSED: 'סגורה' }

export function formatTime(iso) {
  return new Date(iso).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' })
}
