import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './notification.service.js'

// ═══ LIST ═══
export const listController = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unreadOnly === 'true'
  const { type, page, limit } = req.query

  const result = await service.listNotifications(req.user.id, {
    unreadOnly,
    type,
    page,
    limit,
  })

  res.json(new ApiResponse(200, result))
})

// ═══ MARK ONE AS READ ═══
export const markReadController = asyncHandler(async (req, res) => {
  const notif = await service.markAsRead(req.params.id, req.user.id)
  res.json(new ApiResponse(200, notif, 'Notification lue'))
})

// ═══ MARK ALL AS READ ═══
export const markAllReadController = asyncHandler(async (req, res) => {
  await service.markAllAsRead(req.user.id)
  res.json(new ApiResponse(200, null, 'Toutes les notifications lues'))
})

// ═══ DELETE ═══
export const deleteController = asyncHandler(async (req, res) => {
  await service.deleteNotification(req.params.id, req.user.id)
  res.json(new ApiResponse(200, null, 'Notification supprimée'))
})