import mongoose from "mongoose";

const visitorSessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true, select: false },
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  origin: { type: String, required: true, maxlength: 300 },
  firstSeenAt: { type: Date, required: true, default: Date.now },
  lastSeenAt: { type: Date, required: true, default: Date.now },
  visitCount: { type: Number, min: 1, default: 1 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: { type: Date, default: null }
}, { timestamps: true });

visitorSessionSchema.index({ company: 1, lastSeenAt: -1 });
export default mongoose.model("VisitorSession", visitorSessionSchema);
