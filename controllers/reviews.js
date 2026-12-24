
const Listing = require("../models/listing.js");
const Review = require("../models/reviews.js");
const Booking = require("../models/booking.js");

//------------ CREATE REVIEW   -------//

module.exports.createReview = async (req, res) => {
  const { id } = req.params;
  const { rating, comment } = req.body.review || {};

  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing does not exist!");
    return res.redirect("/listings");
  }

  // Validate rating and comment
  const numericRating = Number(rating);

  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5 ||
    typeof comment !== "string" ||
    comment.trim().length < 3 ||
    comment.trim().length > 1000
  ) {
    req.flash("error", "Please enter a valid rating and review comment!");
    return res.redirect(`/listings/${id}`);
  }

  // Check whether logged-in user is admin
  const isAdmin = req.user.role === "admin";

  let booking = null;

  // Normal users must have a completed booking
  if (!isAdmin) {
    booking = await Booking.findOne({
      listing: listing._id,
      user: req.user._id,
      status: "completed",
    });

    if (!booking) {
      req.flash(
        "error",
        "Only users with a completed booking can submit a review!"
      );
      return res.redirect(`/listings/${id}`);
    }

    // Prevent duplicate reviews for the same booking
    const existingReview = await Review.findOne({
      booking: booking._id,
    });

    if (existingReview) {
      req.flash(
        "error",
        "You have already submitted a review for this booking!"
      );
      return res.redirect(`/listings/${id}`);
    }
  } else {
    // Admin can review without a booking
    // Prevent admin from reviewing the same listing twice
    const existingAdminReview = await Review.findOne({
      _id: { $in: listing.reviews },
      author: req.user._id,
      booking: { $exists: false },
    });

    if (existingAdminReview) {
      req.flash("error", "You have already reviewed this listing!");
      return res.redirect(`/listings/${id}`);
    }
  }

  // Create new review
  const reviewData = {
    rating: numericRating,
    comment: comment.trim(),
    author: req.user._id,
  };

  // Attach booking only for normal users
  if (booking) {
    reviewData.booking = booking._id;
  }
  const newReview = new Review(reviewData);
  try {
    await newReview.save();
    listing.reviews.push(newReview._id);
    await listing.save();
  } catch (error) {
    if (error.code === 11000) {
      req.flash("error", "A review has already been submitted!");
      return res.redirect(`/listings/${id}`);
    }
    throw error;
  }

  req.flash(
    "success",
    isAdmin
      ? "Admin review added successfully!"
      : "Verified review added successfully!"
  );

  return res.redirect(`/listings/${listing._id}`);
};

//---------- DELETE REVIEW  --------------//

module.exports.destroyReview = async (req, res) => {
  const { id, reviewId } = req.params;

  const listing = await Listing.findById(id);
  const review = await Review.findById(reviewId);

  if (!listing || !review) {
    req.flash("error", "Listing or review not found!");
    return res.redirect("/listings");
  }

  const reviewExists = listing.reviews.some(
    (reviewRef) => String(reviewRef) === String(review._id)
  );

  if (!reviewExists) {
    req.flash("error", "Review does not belong to this listing!");
    return res.redirect(`/listings/${id}`);
  }

  if (String(review.author) !== String(req.user._id)) {
    req.flash("error", "You are not authorized to delete this review!");
    return res.redirect(`/listings/${id}`);
  }

  listing.reviews.pull(review._id);

  await review.deleteOne();
  await listing.save();

  req.flash("success", "Review deleted successfully!");
  return res.redirect(`/listings/${id}`);
};
