import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import {
  login,
  me,
  changePassword,
  logout,
} from './auth.service.js'

function getClientInfo(req) {
  const ipAddress =
    req.ip ||
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    req.connection?.remoteAddress ||
    null
  const userAgent = req.headers['user-agent'] || null

  return { ipAddress, userAgent }
}
export const loginController = asyncHandler(async (req, res) => {
  const { email, password } = req.body
  const { ipAddress, userAgent } = getClientInfo(req)

  const result = await login(email, password, ipAddress, userAgent)

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })

  res.json(
    new ApiResponse(
      200,
      {
        user: result.user,
        accessToken: result.accessToken,
      },
      'Connexion réussie'
    )
  )
})

export const logoutController = asyncHandler(async (req, res) => {
  const { ipAddress, userAgent } = getClientInfo(req)

  if (req.user?.id) {
    await logout(req.user.id, ipAddress, userAgent)
  }
  res.clearCookie('refreshToken')
  res.json(new ApiResponse(200, null, 'Déconnexion réussie'))
})

export const meController = asyncHandler(async (req, res) => {
  const user = await me(req.user.id)
  res.json(new ApiResponse(200, user))
})

export const changePasswordController = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body
  const { ipAddress, userAgent } = getClientInfo(req)

  await changePassword(
    req.user.id,
    currentPassword,
    newPassword,
    ipAddress,
    userAgent
  )

  res.json(new ApiResponse(200, null, 'Mot de passe modifié'))
})