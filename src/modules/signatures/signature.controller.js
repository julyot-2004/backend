import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './signature.service.js'

export const getController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.getSignature(req.params.attestationId)))
})

export const verifyController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.verifyAttestationSignature(req.params.attestationId)))
})