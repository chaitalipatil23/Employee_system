import express from 'express';
import mongoose from 'mongoose';
import Employee from '../models/Employee.js';

const router = express.Router();
const validId = id => mongoose.Types.ObjectId.isValid(id);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get('/', async (req, res, next) => {
  try {
    const { search = '', department = '', status = '', page = 1, limit = 8 } = req.query;
    const filter = {};
    if (search.trim()) {
      const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safe, 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }
    if (department) {
      if (!validId(department)) return res.status(400).json({ message: 'Invalid department.' });
      filter.department = department;
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 8));
    const [employees, total] = await Promise.all([
      Employee.find(filter).populate('department', 'name').sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageSize).limit(pageSize),
      Employee.countDocuments(filter)
    ]);
    res.json({ employees, total, page: currentPage, pages: Math.ceil(total / pageSize) });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid employee ID.' });
    const employee = await Employee.findById(req.params.id).populate('department', 'name');
    if (!employee) return res.status(404).json({ message: 'Employee not found.' });
    res.json(employee);
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, email, jobTitle, department, joiningDate, isActive = true } = req.body;
    if (!name?.trim() || !email?.trim() || !jobTitle?.trim() || !department || !joiningDate)
      return res.status(400).json({ message: 'Please fill in all required fields.' });
    if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (!validId(department)) return res.status(400).json({ message: 'Select a valid department.' });
    const employee = await Employee.create({ name, email, jobTitle, department, joiningDate, isActive });
    await employee.populate('department', 'name');
    res.status(201).json(employee);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'This email address is already registered.' });
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid employee ID.' });
    const { name, email, jobTitle, department, joiningDate, isActive } = req.body;
    if (!name?.trim() || !email?.trim() || !jobTitle?.trim() || !department || !joiningDate)
      return res.status(400).json({ message: 'Please fill in all required fields.' });
    if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (!validId(department)) return res.status(400).json({ message: 'Select a valid department.' });
    const employee = await Employee.findByIdAndUpdate(
      req.params.id, { name, email, jobTitle, department, joiningDate, isActive },
      { new: true, runValidators: true }
    ).populate('department', 'name');
    if (!employee) return res.status(404).json({ message: 'Employee not found.' });
    res.json(employee);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'This email address is already registered.' });
    next(error);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid employee ID.' });
    if (typeof req.body.isActive !== 'boolean')
      return res.status(400).json({ message: 'isActive must be true or false.' });
    const employee = await Employee.findByIdAndUpdate(
      req.params.id, { isActive: req.body.isActive }, { new: true }
    ).populate('department', 'name');
    if (!employee) return res.status(404).json({ message: 'Employee not found.' });
    res.json(employee);
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid employee ID.' });
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found.' });
    res.json({ message: 'Employee deleted successfully.' });
  } catch (error) { next(error); }
});

export default router;
