import express from 'express';
import multer from 'multer';
import {
  getLeads,
  createLead,
  updateLeadStatus,
  addLeadNote,
  logWhatsAppMessage,
  createLeadProposal,
  updateLeadDealValue,
  assignLeads,
  autoDistributeLeads,
  uploadCsvLeads,
  deleteLead,
  clearAllLeads,
  toggleStarLead,
} from '../controllers/leadController.js';
import { protect, authorize } from '../middleware/auth.js';

const upload = multer({ dest: 'uploads/' });
const router = express.Router();

router.use(protect);

router.get('/', getLeads);
router.post('/', createLead);
router.patch('/:id/status', updateLeadStatus);
router.patch('/:id/note', addLeadNote);
router.post('/:id/whatsapp', logWhatsAppMessage);
router.post('/:id/proposal', createLeadProposal);
router.patch('/:id/deal', updateLeadDealValue);
router.patch('/:id/star', toggleStarLead);
router.post('/assign', authorize('Super Admin'), assignLeads);
router.post('/auto-distribute', authorize('Super Admin'), autoDistributeLeads);
router.post('/upload-csv', authorize('Super Admin'), upload.single('file'), uploadCsvLeads);
router.delete('/clear-all', authorize('Super Admin'), clearAllLeads);
router.delete('/:id', authorize('Super Admin', 'Caller', 'Employee'), deleteLead);

export default router;
