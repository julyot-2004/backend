// src/utils/attestationLifecycle.js



export const LIFECYCLE = [
  'DRAFT',
  'VALIDATED',
  'SIGNED',
  'DELIVERED',
  'ACTIVE',
]


export function canTransition(from, to) {
  const transitions = {
    DRAFT: ['VALIDATED', 'REVOKED'],
    VALIDATED: ['SIGNED', 'DRAFT', 'REVOKED'],
    SIGNED: ['DELIVERED', 'REVOKED'],
    DELIVERED: ['ACTIVE', 'REVOKED'],
    ACTIVE: ['ARCHIVED', 'REVOKED'],
    ARCHIVED: [],
    REVOKED: [],
  }
  return transitions[from]?.includes(to) || false
}


export function getStatusLabel(status) {
  const labels = {
    DRAFT: 'Brouillon',
    VALIDATED: 'Validée',
    SIGNED: 'Signée',
    DELIVERED: 'Délivrée',
    ACTIVE: 'Active',
    ARCHIVED: 'Archivée',
    REVOKED: 'Révoquée',
  }
  return labels[status] || status
}


export function getStatusIndex(status) {
  if (status === 'ARCHIVED') return LIFECYCLE.length - 1
  if (status === 'REVOKED') return -1
  return LIFECYCLE.indexOf(status)
}

export function isTerminal(status) {
  return status === 'ARCHIVED' || status === 'REVOKED'
}

export function getNextStatuses(status) {
  const transitions = {
    DRAFT: ['VALIDATED', 'REVOKED'],
    VALIDATED: ['SIGNED', 'DRAFT', 'REVOKED'],
    SIGNED: ['DELIVERED', 'REVOKED'],
    DELIVERED: ['ACTIVE', 'REVOKED'],
    ACTIVE: ['ARCHIVED', 'REVOKED'],
    ARCHIVED: [],
    REVOKED: [],
  }
  return transitions[status] || []
}