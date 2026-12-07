import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './template.service.js'

export const listController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.listTemplates()))
})

export const getDefaultController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.getDefault()))
})

export const getController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.getTemplate(req.params.id)))
})

export const updateController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.updateTemplate(req.params.id, req.body), 'Modèle modifié'))
})