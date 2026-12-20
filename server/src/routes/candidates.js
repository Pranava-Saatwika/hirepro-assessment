import { Router } from 'express';
import mongoose from 'mongoose';
import { Candidate, CANDIDATE_STATUSES } from '../models/Candidate.js';

export const candidatesRouter = Router();

function validateCandidate(input, { partial = false } = {}) {
  const errors = {};
  const allowed = ['name', 'email', 'role', 'status', 'experience', 'location', 'notes'];
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) errors[key] = 'This field is not supported.';
  }

  if (!partial || input.name !== undefined) {
    if (typeof input.name !== 'string' || !input.name.trim()) errors.name = 'Name is required.';
    else if (input.name.trim().length > 80) errors.name = 'Name must be 80 characters or fewer.';
  }
  if (!partial || input.email !== undefined) {
    const email = typeof input.email === 'string' ? input.email.trim() : '';
    if (!email) errors.email = 'Email is required.';
    else if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
  }
  if (!partial || input.role !== undefined) {
    if (typeof input.role !== 'string' || !input.role.trim()) errors.role = 'Role is required.';
    else if (input.role.trim().length > 100) errors.role = 'Role must be 100 characters or fewer.';
  }
  if (input.status !== undefined && !CANDIDATE_STATUSES.includes(input.status)) {
    errors.status = `Status must be one of: ${CANDIDATE_STATUSES.join(', ')}.`;
  }
  if (input.experience !== undefined && (!Number.isFinite(Number(input.experience)) || Number(input.experience) < 0 || Number(input.experience) > 60)) {
    errors.experience = 'Experience must be a number from 0 to 60.';
  }
  if (input.location !== undefined && (typeof input.location !== 'string' || input.location.trim().length > 100)) {
    errors.location = 'Location must be 100 characters or fewer.';
  }
  if (input.notes !== undefined && (typeof input.notes !== 'string' || input.notes.length > 1000)) {
    errors.notes = 'Notes must be 1000 characters or fewer.';
  }

  return errors;
}

candidatesRouter.get('/', async (req, res, next) => {
  try {
    const { q = '', status } = req.query;
    const filter = {};
    if (status && status !== 'All') {
      if (!CANDIDATE_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Unknown candidate status.' });
      }
      filter.status = status;
    }
    const search = typeof q === 'string' ? q.trim() : '';
    if (req.query.role && typeof req.query.role === 'string') filter.role = req.query.role;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = ['name', 'email', 'role', 'location'].map((field) => ({ [field]: { $regex: escaped, $options: 'i' } }));
    }
    const candidates = await Candidate.find(filter).sort({ appliedAt: -1, createdAt: -1 }).limit(200).lean();
    res.json({ candidates });
  } catch (error) {
    next(error);
  }
});

candidatesRouter.post('/', async (req, res, next) => {
  try {
    const input = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const errors = validateCandidate(input);
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Please check the highlighted fields.', errors });
    const candidate = await Candidate.create(input);
    res.status(201).json({ candidate });
  } catch (error) {
    next(error);
  }
});

candidatesRouter.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Candidate ID is invalid.' });
    const input = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const errors = validateCandidate(input, { partial: true });
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Please check the highlighted fields.', errors });
    const candidate = await Candidate.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true });
    if (!candidate) return res.status(404).json({ message: 'Candidate was not found.' });
    res.json({ candidate });
  } catch (error) {
    next(error);
  }
});

candidatesRouter.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Candidate ID is invalid.' });
    const candidate = await Candidate.findByIdAndDelete(req.params.id);
    if (!candidate) return res.status(404).json({ message: 'Candidate was not found.' });
    res.json({ message: 'Candidate removed.' });
  } catch (error) {
    next(error);
  }
});
