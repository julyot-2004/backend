import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './pdf.service.js'
import fs from 'fs'

export const generateController = asyncHandler(async (req, res) => {
  const result = await service.generatePDF(req.params.id)
  res.json(new ApiResponse(200, result, 'PDF généré'))
})

export const downloadController = asyncHandler(async (req, res) => {
  const { filepath } = await service.generatePDF(req.params.id)
  res.download(filepath)
})