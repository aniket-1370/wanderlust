
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookingSlotSchema = new Schema(
  {
    listing: {
      type: Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },

    date: {
      type: Date,
      required: true,
    },

    booking: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
  },
  { timestamps: true }
);

bookingSlotSchema.index(
  { listing: 1, date: 1 },
  { unique: true }
);

const BookingSlot = mongoose.model(
  "BookingSlot",
  bookingSlotSchema
);

module.exports = BookingSlot;
