// backend/src/modules/attestations/attestation.routes.js
import { Router } from 'express'
import * as ctrl from './attestation.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'
import { validate } from '../../middlewares/validate.js'
import {
  createAttestationSchema,
  updateAttestationSchema,
  revokeSchema,
} from './attestation.validation.js'

const router = Router()
router.use(authenticate)

router.get(
  '/export-all',
  requirePermission('attestation:read'),
  ctrl.exportAllPdfController
)


router.get('/', requirePermission('attestation:read'), ctrl.listController)
router.get('/:id', requirePermission('attestation:read'), ctrl.getController)
router.post(
  '/',
  requirePermission('attestation:create'),
  validate(createAttestationSchema),
  ctrl.createController
)
router.put(
  '/:id',
  requirePermission('attestation:update'),
  validate(updateAttestationSchema),
  ctrl.updateController
)


router.patch(
  '/:id/validate',
  requirePermission('attestation:validate'),
  ctrl.validateController
)
router.patch(
  '/:id/sign',
  requirePermission('attestation:sign'),
  ctrl.signController
)
router.patch(
  '/:id/deliver',
  requirePermission('attestation:deliver'),
  ctrl.deliverController
)
router.patch(
  '/:id/activate',
  requirePermission('attestation:deliver'),
  ctrl.activateController
)
router.patch(
  '/:id/archive',
  requirePermission('attestation:archive'),
  ctrl.archiveController
)
router.patch(
  '/:id/revoke',
  requirePermission('attestation:revoke'),
  validate(revokeSchema),
  ctrl.revokeController
)

export default router