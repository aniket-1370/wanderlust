
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const reviewSchema = new Schema({
  comment: {
    type: String,
    required: true,
    trim: true,
    minlength: [3, "Comment must be at least 3 characters"],
    maxlength: [1000, "Comment cannot exceed 1000 characters"],
  },

  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },

  author: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  booking: {
    type: Schema.Types.ObjectId,
    ref: "Booking",
  },
});

reviewSchema.index(
  { booking: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model("Review", reviewSchema);
