import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './logo.service.js'

export const uploadController = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { side } = req.params
  if (!req.file) throw new Error('Fichier requis')

  const logo = await service.uploadLogo(id, req.file, side, req.user.id)
  res.status(201).json(new ApiResponse(201, logo, 'Logo uploadé'))
})

export const listController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.listLogos(req.params.id)))
})

export const deleteController = asyncHandler(async (req, res) => {
  await service.deleteLogo(req.params.logoId)
  res.json(new ApiResponse(200, null, 'Logo supprimé'))
})