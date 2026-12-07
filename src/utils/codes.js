import { customAlphabet } from 'nanoid'

const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const digits = '23456789'
const alphanumeric = customAlphabet(uppercase + digits, 8)

export function generateVerificationCode() {
  const code = alphanumeric()
  return `${code.slice(0, 4)}-${code.slice(4, 8)}`
}

export function generateSerialNumber(year = new Date().getFullYear()) {
  const num = Math.floor(Math.random() * 999999).toString().padStart(6, '0')
  return `${year}${num}`
}