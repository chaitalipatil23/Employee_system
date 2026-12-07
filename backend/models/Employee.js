import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  jobTitle: { type: String, required: true, trim: true, maxlength: 80 },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  joiningDate: { type: Date, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Employee', employeeSchema);
