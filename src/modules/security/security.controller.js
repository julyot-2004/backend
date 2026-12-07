// backend/src/modules/security/security.controller.js
import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './security.service.js'

// ─── LIST ───
export const listEventsController = asyncHandler(async (req, res) => {
  const result = await service.listEvents(req.query)
  res.json(new ApiResponse(200, result))
})

// ─── RESOLVE ───
export const resolveEventController = asyncHandler(async (req, res) => {
  const event = await service.resolveEvent(req.params.id, req.user.id)
  res.json(new ApiResponse(200, event, 'Événement résolu'))
})

// ─── REOPEN ───
export const reopenEventController = asyncHandler(async (req, res) => {
  const event = await service.reopenEvent(req.params.id)
  res.json(new ApiResponse(200, event, 'Événement réouvert'))
})

// ⭐ DELETE — ZAVA-DEHIBE
export const deleteEventController = asyncHandler(async (req, res) => {
  await service.deleteEvent(req.params.id)
  res.json(new ApiResponse(200, null, 'Événement supprimé'))
})

// ─── STATS ───
export const statsController = asyncHandler(async (req, res) => {
  const stats = await service.getStats()
  res.json(new ApiResponse(200, stats))
})