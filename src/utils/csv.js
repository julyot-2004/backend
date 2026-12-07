// backend/src/utils/csv.js

/**
 * Convertit un tableau en CSV (séparateur ;)
 */
export function toCsv(rows, cols) {
    const escape = (val) => {
      if (val === null || val === undefined) return ''
      const str = String(val)
      if (/[";\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`
      }
      return str
    }
  
    const header = cols.map((c) => escape(c.label)).join(';')
    const lines = rows.map((row) =>
      cols
        .map((c) => {
          const value = typeof c.get === 'function' ? c.get(row) : row[c.key]
          return escape(value)
        })
        .join(';')
    )
  
    return [header, ...lines].join('\r\n')
  }
  
  export function formatDateFr(value) {
    if (!value) return ''
    try {
      const d = new Date(value)
      if (isNaN(d.getTime())) return ''
      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const year = d.getFullYear()
      return `${day}/${month}/${year}`
    } catch {
      return ''
    }
  }