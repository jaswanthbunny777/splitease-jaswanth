import express from 'express';
import {
  getGroupState,
  updateGroupName,
  recordSettlement,
  clearGroupExpenses,
  resetAllData,
} from '../controllers/groupController.js';

const router = express.Router();

router.get('/', getGroupState);
router.put('/', updateGroupName);
router.post('/settlements', recordSettlement);
router.delete('/expenses', clearGroupExpenses);
router.post('/reset', resetAllData);

export default router;
