import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
  lastName: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
  phone: { type: String, trim: true, maxlength: 32, default: null },
  designation: { type: String, trim: true, maxlength: 120, default: null },
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  isArchived: { type: Boolean, default: false, index: true },
  archivedAt: { type: Date, default: null },
  archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

contactSchema.index({ company: 1, isArchived: 1, lastName: 1, firstName: 1 });
contactSchema.index({ assignedTo: 1, isArchived: 1, updatedAt: -1 });
contactSchema.index({ company: 1, email: 1 }, { partialFilterExpression: { email: { $type: "string" }, isArchived: false } });

export default mongoose.model("Contact", contactSchema);
