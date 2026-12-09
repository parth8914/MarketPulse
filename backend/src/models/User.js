import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const ROLES = ["Admin", "Sales Manager", "Sales Representative", "Marketing Manager"];
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, default: "Sales Representative", required: true },
  // Set only by trusted administration; used to derive Sales Manager team scope.
  manager: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  isActive: { type: Boolean, default: true, index: true },
  passwordChangedAt: Date
}, { timestamps: true });

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};
userSchema.methods.toSafeJSON = function () {
  return { id: this._id.toString(), name: this.name, email: this.email, role: this.role, isActive: this.isActive, createdAt: this.createdAt };
};

export { ROLES };
export default mongoose.model("User", userSchema);
