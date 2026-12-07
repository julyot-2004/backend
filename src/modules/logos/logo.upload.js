import multer from 'multer'
import { ApiError } from '../../utils/ApiError.js'

const storage = multer.memoryStorage()

function fileFilter(req, file, cb) {
  const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp']
  if (!allowed.includes(file.mimetype)) {
    return cb(new ApiError(400, 'Format image non supporté'), false)
  }
  cb(null, true)
}

export const uploadLogo = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
})

export const uploadStudents = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
})