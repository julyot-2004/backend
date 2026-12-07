import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './dashboard.service.js'

export const statsController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.getStats()))
})

export const activityController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.getRecentActivity()))
})

export const chartsController = asyncHandler(async (req, res) => {
  const [attestations, verifications] = await Promise.all([
    service.getAttestationsByMonth(),
    service.getVerificationsByMonth(),
  ])
  res.json(new ApiResponse(200, { attestations, verifications }))
})