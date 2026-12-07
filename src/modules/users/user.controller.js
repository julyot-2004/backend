import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './user.service.js'

export const listController = asyncHandler(async (req, res) => {
  const result = await service.listUsers(req.query)
  res.json(new ApiResponse(200, result))
})

export const getController = asyncHandler(async (req, res) => {
  const user = await service.getUser(req.params.id)
  res.json(new ApiResponse(200, user))
})

export const createController = asyncHandler(async (req, res) => {
  const user = await service.createUser(req.body)
  res.status(201).json(new ApiResponse(201, user, 'Utilisateur créé'))
})

export const updateController = asyncHandler(async (req, res) => {
  const user = await service.updateUser(req.params.id, req.body)
  res.json(new ApiResponse(200, user, 'Utilisateur modifié'))
})

export const deleteController = asyncHandler(async (req, res) => {
  await service.deleteUser(req.params.id)
  res.json(new ApiResponse(200, null, 'Utilisateur supprimé'))
})

export const toggleStatusController = asyncHandler(async (req, res) => {
  const user = await service.toggleUserStatus(req.params.id)
  res.json(new ApiResponse(200, user, 'Statut modifié'))
})