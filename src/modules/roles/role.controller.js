import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './role.service.js'

export const listController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.listRoles()))
})

export const getController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.getRole(req.params.id)))
})

export const createController = asyncHandler(async (req, res) => {
  res.status(201).json(new ApiResponse(201, await service.createRole(req.body), 'Rôle créé'))
})

export const updateController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.updateRole(req.params.id, req.body), 'Rôle modifié'))
})

export const deleteController = asyncHandler(async (req, res) => {
  await service.deleteRole(req.params.id)
  res.json(new ApiResponse(200, null, 'Rôle supprimé'))
})