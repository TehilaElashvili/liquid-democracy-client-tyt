import { useSyncExternalStore } from 'react'

function subscribe(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

/** הכתובת אחרי ה-#. כך לכל הצבעה יש קישור, ואפשר לפתוח אותה בשני חלונות. */
export function useHash() {
  return useSyncExternalStore(subscribe, () => window.location.hash.slice(1))
}
