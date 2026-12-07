// backend/src/modules/audit/audit.controller.js
import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './audit.service.js'

export const listController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.listAuditLogs(req.query)))
})

export const getController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.getAuditLog(req.params.id)))
})

export const deleteController = asyncHandler(async (req, res) => {
  await service.deleteAuditLog(req.params.id)
  res.json(new ApiResponse(200, null, 'Log supprimé'))
})

export const deleteAllController = asyncHandler(async (req, res) => {
  const result = await service.deleteAllAuditLogs()
  res.json(
    new ApiResponse(200, result, `${result.deleted} log(s) supprimé(s)`)
  )
})