export function formatDate(date, locale = 'fr-FR') {
    if (!date) return '—'
    return new Date(date).toLocaleDateString(locale, {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }
  
  export function formatDateTime(date, locale = 'fr-FR') {
    if (!date) return '—'
    return new Date(date).toLocaleString(locale)
  }
  
  export function isExpired(date) {
    if (!date) return false
    return new Date(date) < new Date()
  }