// backend/src/modules/students/student.controller.js
import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import * as service from './student.service.js'
import { importStudentsFromCSV } from './student.import.js'

// ⭐ VAOVAO
export const nextMatriculeController = asyncHandler(async (req, res) => {
  const matricule = await service.getNextMatricule()
  res.json(new ApiResponse(200, { matricule }))
})

export const listController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.listStudents(req.query)))
})

export const getController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.getStudent(req.params.id)))
})

export const createController = asyncHandler(async (req, res) => {
  res.status(201).json(new ApiResponse(201, await service.createStudent(req.body), 'Étudiant créé'))
})

export const updateController = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, await service.updateStudent(req.params.id, req.body), 'Étudiant modifié'))
})

export const deleteController = asyncHandler(async (req, res) => {
  await service.deleteStudent(req.params.id)
  res.json(new ApiResponse(200, null, 'Étudiant supprimé'))
})

export const importController = asyncHandler(async (req, res) => {
  if (!req.file) throw new Error('Fichier CSV requis')
  const result = await importStudentsFromCSV(req.file.buffer, req.user.id)
  res.json(new ApiResponse(200, result, `${result.created} étudiants importés`))
})