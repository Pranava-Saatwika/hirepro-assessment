import mongoose from 'mongoose';

export const CANDIDATE_STATUSES = [
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Hired',
];

const candidateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: CANDIDATE_STATUSES, default: 'Applied' },
    experience: { type: Number, min: 0, max: 60, default: 0 },
    location: { type: String, trim: true, maxlength: 100, default: 'Not provided' },
    appliedAt: { type: Date, default: Date.now },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true },
);

candidateSchema.index({ email: 1 }, { unique: true });
candidateSchema.index({ status: 1, appliedAt: -1 });
candidateSchema.index({ name: 'text', email: 'text', role: 'text' });

export const Candidate = mongoose.model('Candidate', candidateSchema);
