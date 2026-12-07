// backend/src/modules/attestations/attestation.controller.js
import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './attestation.service.js'



export const listController = asyncHandler(async (req, res) => {
  const result = await service.listAttestations(req.query)
  res.json(new ApiResponse(200, result))
})

export const getController = asyncHandler(async (req, res) => {
  const att = await service.getAttestation(req.params.id)
  res.json(new ApiResponse(200, att))
})

export const createController = asyncHandler(async (req, res) => {
  const att = await service.createAttestation(req.body, req.user.id)
  res.status(201).json(new ApiResponse(201, att, 'Attestation créée'))
})

export const updateController = asyncHandler(async (req, res) => {
  const att = await service.updateAttestation(req.params.id, req.body, req.user.id)
  res.json(new ApiResponse(200, att, 'Attestation modifiée'))
})



export const validateController = asyncHandler(async (req, res) => {
  const att = await service.validateAttestation(req.params.id, req.user.id)
  res.json(new ApiResponse(200, att, 'Attestation validée'))
})

export const signController = asyncHandler(async (req, res) => {
  const att = await service.signAttestation(req.params.id, req.user.id)
  res.json(new ApiResponse(200, att, 'Attestation signée'))
})

export const deliverController = asyncHandler(async (req, res) => {
  const att = await service.deliverAttestation(req.params.id, req.user.id)
  res.json(new ApiResponse(200, att, 'Attestation délivrée'))
})

export const activateController = asyncHandler(async (req, res) => {
  const att = await service.activateAttestation(req.params.id, req.user.id)
  res.json(new ApiResponse(200, att, 'Attestation activée'))
})

export const archiveController = asyncHandler(async (req, res) => {
  const att = await service.archiveAttestation(req.params.id, req.user.id)
  res.json(new ApiResponse(200, att, 'Attestation archivée'))
})

export const revokeController = asyncHandler(async (req, res) => {
  const att = await service.revokeAttestation(
    req.params.id,
    req.user.id,
    req.body.reason
  )
  res.json(new ApiResponse(200, att, 'Attestation révoquée'))
})


export const exportAllPdfController = asyncHandler(async (req, res) => {
  const { generateAllAttestationsPdfGrouped } = await import(
    '../../services/attestationPdf.service.js'
  )

  const { formation, academicYear, status } = req.query

  const { buffer, count, groups } = await generateAllAttestationsPdfGrouped({
    formation,
    academicYear,
    status,
  })

  if (!buffer) {
    return res.status(404).json({
      statusCode: 404,
      success: false,
      message: 'Aucune attestation trouvée',
    })
  }

  const filename = `attestations_${new Date().toISOString().slice(0, 10)}.pdf`

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  res.setHeader('X-Total-Count', String(count))
  res.setHeader('X-Groups-Count', String(groups.length))
  res.setHeader(
    'Access-Control-Expose-Headers',
    'X-Total-Count, X-Groups-Count'
  )

  res.send(buffer)
})