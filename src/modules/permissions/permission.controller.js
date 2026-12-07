import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './permission.service.js'

export const listController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.listPermissions()))
})

export const groupedController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.listGrouped()))
})