import express from 'express';
import Department from '../models/Department.js';

const router = express.Router();
const defaults = ['Engineering', 'Human Resources', 'Sales', 'Marketing', 'Finance', 'Operations', 'Support'];

router.get('/', async (req, res, next) => {
  try {
    for (const name of defaults) {
      await Department.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
    }
    res.json(await Department.find().sort({ name: 1 }));
  } catch (error) { next(error); }
});

export default router;
