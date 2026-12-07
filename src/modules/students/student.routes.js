import { Router } from 'express'
import * as ctrl from './student.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'
import { validate } from '../../middlewares/validate.js'
import { uploadStudents } from '../logos/logo.upload.js'
import { createStudentSchema, updateStudentSchema } from './student.validation.js'

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('student:read'), ctrl.listController)
router.get('/:id', requirePermission('student:read'), ctrl.getController)
router.post('/', requirePermission('student:create'), validate(createStudentSchema), ctrl.createController)
router.post('/import', requirePermission('student:import'), uploadStudents.single('file'), ctrl.importController)
router.put('/:id', requirePermission('student:update'), validate(updateStudentSchema), ctrl.updateController)
router.delete('/:id', requirePermission('student:delete'), ctrl.deleteController)

export default router