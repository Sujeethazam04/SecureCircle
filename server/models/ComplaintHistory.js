
const mongoose = require("mongoose");

const complaintHistorySchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Complaint",
      required: true,
      index: true
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

complaintHistorySchema.index({
  complaint: 1,
  createdAt: 1
});

module.exports =
  mongoose.models.ComplaintHistory ||
  mongoose.model("ComplaintHistory", complaintHistorySchema);
