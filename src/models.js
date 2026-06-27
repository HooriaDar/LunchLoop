const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "employee"], default: "employee" },
    department: { type: String, default: "General" },
    contact: { type: String, default: "", trim: true, maxlength: 40 },
    lunchStatus: { type: String, enum: ["IN", "OUT"], default: "OUT" },
    active: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const statusEventSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: { type: String, enum: ["IN", "OUT"], required: true },
    effectiveDate: { type: String, required: true, index: true },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    note: { type: String, maxlength: 200, default: "" },
  },
  { timestamps: true },
);

const billSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    month: { type: Number, min: 1, max: 12, required: true },
    year: { type: Number, required: true },
    lunchDays: { type: Number, required: true },
    pricePerLunch: { type: Number, required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    billedDates: [String],
    paidAt: Date,
    markedPaidBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
billSchema.index({ user: 1, month: 1, year: 1 }, { unique: true });

const suggestionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 1000,
    },
    status: { type: String, enum: ["new", "reviewed"], default: "new" },
  },
  { timestamps: true },
);

const pollSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, minlength: 5, maxlength: 250 },
    options: [
      {
        text: { type: String, required: true, trim: true, maxlength: 120 },
        votes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      },
    ],
    active: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    closedAt: Date,
  },
  { timestamps: true },
);

module.exports = {
  User: mongoose.models.User || mongoose.model("User", userSchema),
  StatusEvent:
    mongoose.models.StatusEvent ||
    mongoose.model("StatusEvent", statusEventSchema),
  Bill: mongoose.models.Bill || mongoose.model("Bill", billSchema),
  Suggestion:
    mongoose.models.Suggestion ||
    mongoose.model("Suggestion", suggestionSchema),
  Poll: mongoose.models.Poll || mongoose.model("Poll", pollSchema),
};
