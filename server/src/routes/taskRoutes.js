import express from 'express';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

// Get tasks
router.get('/', async (req, res) => {
  try {
    let query = {};
    if (req.user.role !== 'Super Admin') {
      query.$or = [{ assignedTo: req.user._id }, { assignedToName: req.user.name }];
    }
    const tasks = await Task.find(query).sort({ dueDate: 1 });
    res.status(200).json({ success: true, count: tasks.length, tasks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Create task
router.post('/', async (req, res) => {
  try {
    const { title, priority, assignedTo, assignedToName, dueDate, deliverableUrl } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required' });
    }
    let targetAssigneeId = assignedTo || req.user._id;
    let targetAssigneeName = assignedToName;
    if (!targetAssigneeName && targetAssigneeId) {
      const u = await User.findById(targetAssigneeId);
      if (u) targetAssigneeName = u.name;
    }
    if (!targetAssigneeName) {
      targetAssigneeName = req.user.name;
    }
    const task = await Task.create({
      title: title.trim(),
      priority: priority || 'Medium',
      assignedTo: targetAssigneeId,
      assignedToName: targetAssigneeName,
      dueDate: dueDate || new Date(),
      deliverableUrl: deliverableUrl || '',
    });
    res.status(201).json({ success: true, task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update task status
router.patch('/:id', async (req, res) => {
  try {
    const existing = await Task.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const isOwner =
      String(existing.assignedTo) === String(req.user._id) ||
      (req.user.name && existing.assignedToName?.toLowerCase() === req.user.name.toLowerCase());
    if (req.user.role !== 'Super Admin' && !isOwner) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this task' });
    }

    const allowedFields = ['title', 'priority', 'status', 'assignedTo', 'assignedToName', 'dueDate', 'deliverableUrl'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const task = await Task.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    res.status(200).json({ success: true, task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete task
router.delete('/:id', async (req, res) => {
  try {
    const existing = await Task.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const isOwner =
      String(existing.assignedTo) === String(req.user._id) ||
      (req.user.name && existing.assignedToName?.toLowerCase() === req.user.name.toLowerCase());
    if (req.user.role !== 'Super Admin' && !isOwner) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this task' });
    }

    await Task.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;

