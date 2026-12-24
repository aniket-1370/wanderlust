
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookingSchema = new Schema(
  {
    listing: {
      type: Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },

    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    checkIn: {
      type: Date,
      required: true,
    },

    checkOut: {
      type: Date,
      required: true,
      validate: {
        validator: function (checkOut) {
          return !this.checkIn || !checkOut || checkOut > this.checkIn;
        },
        message: "Check-out date must be after check-in date",
      },
    },

    guests: {
      type: Number,
      default: 1,
      min: [1, "At least 1 guest required"],
      max: [20, "Maximum 20 guests allowed"],
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending",
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
  },
  { timestamps: true }
);

bookingSchema.index({
  listing: 1,
  status: 1,
  checkIn: 1,
  checkOut: 1,
});

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
