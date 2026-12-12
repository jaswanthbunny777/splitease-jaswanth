import express from 'express';
import {
  getPeople,
  createPerson,
  deletePerson,
} from '../controllers/personController.js';

const router = express.Router();

router.get('/', getPeople);
router.post('/', createPerson);
router.delete('/:id', deletePerson);

export default router;
