/**
 * Normalise un objet pour garantir un hash déterministe.
 * Trie les clés alphabétiquement, gère les tableaux, dates, etc.
 */
export function normalizeObject(obj) {
    // Null / primitives
    if (obj === null || obj === undefined) return null
    if (typeof obj !== 'object') return obj
  
    // Dates → ISO string
    if (obj instanceof Date) return obj.toISOString()
  
    // Tableaux → normalise chaque élément
    if (Array.isArray(obj)) {
      return obj.map((item) => normalizeObject(item))
    }
  
    // Objets → trie les clés
    const keys = Object.keys(obj).sort()
    const normalized = {}
  
    for (const key of keys) {
      const value = obj[key]
      // Ignore undefined
      if (value !== undefined) {
        normalized[key] = normalizeObject(value)
      }
    }
  
    return normalized
  }
  
  /**
   * Convertit un objet en chaîne JSON canonique
   * (déterministe, pour hashing)
   */
  export function canonicalize(obj) {
    return JSON.stringify(normalizeObject(obj))
  }
  
  /**
   * Vérifie si un objet est vide après normalisation
   */
  export function isEmptyObject(obj) {
    const normalized = normalizeObject(obj)
    return (
      normalized &&
      typeof normalized === 'object' &&
      Object.keys(normalized).length === 0
    )
  }
  
  export default {
    normalizeObject,
    canonicalize,
    isEmptyObject,
  }