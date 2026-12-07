import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './qrcode.service.js'

export const generateController = asyncHandler(async (req, res) => {
  const result = await service.generateQR(req.params.id)
  res.json(new ApiResponse(200, result, 'QR généré'))
})