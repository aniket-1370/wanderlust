const mongoose = require("mongoose");
const Listing = require("../models/listing");
const Review = require("../models/reviews.js");
const User = require("../models/user.js");
const Booking = require("../models/booking.js");
const BookingSlot = require("../models/bookingSlot.js");

const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");

const mapToken = process.env.MAP_TOKEN;

const geocodingClient = mbxGeocoding({
  accessToken: mapToken,
});

// INDEX ROUTE
// Category Filter + Search + Sort + Rating + Pagination ------//
module.exports.index = async (req, res) => {
  const { category, search, sort, page: pageQuery } = req.query;
  let query = {};
  if (category) {
    query.category = category;
  }

  if (search && search.trim() !== "") {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { location: { $regex: search, $options: "i" } },
      { country: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];
  }

  // Pagination setup
  const limit = 9; 
  let page = parseInt(pageQuery) || 1;
  if (page < 1) page = 1;

  const totalListings = await Listing.countDocuments(query);
  const totalPages = Math.ceil(totalListings / limit) || 1;
  if (page > totalPages) page = totalPages;

  const skip = (page - 1) * limit;

  let allListings = await Listing.find(query)
    .populate("reviews")
    .skip(skip)
    .limit(limit);

  // Calculate averageRating + numReviews 
  allListings = allListings.map((listing) => {
    const numReviews = listing.reviews.length;

    const averageRating = numReviews
      ? Number(
          (
            listing.reviews.reduce((sum, r) => sum + r.rating, 0) /
            numReviews
          ).toFixed(1)
        )
      : 0;

    return {
      ...listing._doc,
      averageRating,
      numReviews,
    };
  });

  // Sort after pagination 
  if (sort === "price_asc") {
    allListings.sort((a, b) => a.price - b.price);
  } else if (sort === "price_desc") {
    allListings.sort((a, b) => b.price - a.price);
  } else if (sort === "rating") {
    allListings.sort((a, b) => b.averageRating - a.averageRating);
  }

  res.render("listings/index.ejs", {
    allListings,
    search: search || "",
    sort: sort || "",
    category: category || "",
    currentPage: page,
    totalPages,
    totalListings,
  });
};

//------ SEARCH SUGGESTIONS -------//

module.exports.suggestions = async (req, res) => {
  const { search } = req.query;
  if (!search || search.trim() === "") {
    return res.json([]);
  }

  const listings = await Listing.find({
    $or: [
      { title: { $regex: search, $options: "i" } },
      { location: { $regex: search, $options: "i" } },
      { country: { $regex: search, $options: "i" } },
    ],
  })
    .select("title location country")
    .limit(5);

  res.json(listings);
};
 
//------ NEW LISTING FORM  -------//

module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs");
};

//--------- SHOW LISTING  ---------//
//------ Listing Details + Wishlist + Booked Dates --------//
module.exports.showListing = async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id)
    .populate({
      path: "reviews",
      populate: {
        path: "author",
      },
    })
    .populate("owner");

  if (!listing) {
    req.flash("error", "Listing you requested for does not exist!");
    return res.redirect("/listings");
  }
  let userWishlist = [];
  if (req.user) {
    const user = await User.findById(req.user._id);
    if (user && Array.isArray(user.wishlist)) {
      userWishlist = user.wishlist.map((w) => w.toString());
    }
  }

  const bookedDatesSet = new Set(
    (listing.bookedDates || [])
      .filter((date) => !isNaN(new Date(date).getTime()))
      .map((date) => new Date(date).toISOString().split("T")[0])
  );

  const bookings = await Booking.find({
    listing: listing._id,
    status: {
      $in: ["pending", "confirmed"],
    },
  }).select("checkIn checkOut");

  for (const booking of bookings) {
    const current = new Date(booking.checkIn);
    const end = new Date(booking.checkOut);
    while (current < end) {
      bookedDatesSet.add(current.toISOString().split("T")[0]);
      current.setUTCDate(current.getUTCDate() + 1);
    }
  }

  const bookedDates = [...bookedDatesSet].sort();
  res.render("listings/show.ejs", {
    listing,
    userWishlist,
    bookedDates,
  });
};

//--------- CREATE LISTING  ------------//
module.exports.createlisting = async (req, res) => {
  const listingData = req.body.listing;

  if (!listingData) {
    req.flash("error", "Please provide listing details!");
    return res.redirect("/listings/new");
  }

  const query = `${listingData.location}, ${listingData.country}`;
  const response = await geocodingClient
    .forwardGeocode({
      query,
      limit: 1,
    })
    .send();

  if (!response.body.features || response.body.features.length === 0) {
    req.flash("error", "Could not find this location. Please check it!");
    return res.redirect("/listings/new");
  }

  const newListing = new Listing(listingData);
  newListing.owner = req.user._id;
  newListing.geometry = response.body.features[0].geometry;
  if (req.file) {
    newListing.image = {
      url: req.file.path,
      filename: req.file.filename,
    };
  }

  await newListing.save();

  req.flash("success", "New Listing Created!");
  res.redirect("/listings");
};

//--------- EDIT LISTING FORM   ---------//

module.exports.renderEditForm = async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing you requested for does not exist!");
    return res.redirect("/listings");
  }

  res.render("listings/edit.ejs", {
    listing,
  });
};

//------------- UPDATE LISTING --------------//

module.exports.renderUpdateForm = async (req, res) => {
  const { id } = req.params;
  const listingData = req.body.listing;

  if (!listingData) {
    req.flash("error", "Please provide listing details!");
    return res.redirect(`/listings/${id}/edit`);
  }
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing does not exist!");
    return res.redirect("/listings");
  }

  const query = `${listingData.location}, ${listingData.country}`;

  const response = await geocodingClient
    .forwardGeocode({
      query,
      limit: 1,
    })
    .send();

  if (!response.body.features || response.body.features.length === 0) {
    req.flash("error", "Could not find this location. Please check it!");
    return res.redirect(`/listings/${id}/edit`);
  }

  listing.set(listingData);
  listing.geometry = response.body.features[0].geometry;

  if (req.file) {
    listing.image = {
      url: req.file.path,
      filename: req.file.filename,
    };
  }
  await listing.save(); 
  req.flash("success", "Successfully updated the listing!");
  res.redirect(`/listings/${id}`);
};

//---------------- DELETE LISTING ----------------//

module.exports.renderDeleteForm = async (req, res) => {
  let { id } = req.params;
  const deletedListing = await Listing.findByIdAndDelete(id);
  if (!deletedListing) {
    req.flash("error", "Listing you requested for does not exist!");
    return res.redirect("/listings");
  }

  if (deletedListing.reviews.length > 0) {
    await Review.deleteMany({
      _id: {
        $in: deletedListing.reviews,
      },
    });
  }
  await Booking.deleteMany({
    listing: deletedListing._id,
  });

  await BookingSlot.deleteMany({
    listing: deletedListing._id,
  });

  req.flash("success", "Successfully deleted the listing!");
  res.redirect("/listings");
};

//   
// BOOK LISTING
// Atomic Double Booking Prevention
// MongoDB Transaction + Unique Booking Slots
// 

module.exports.bookListing = async (req, res) => {
  const { id } = req.params;
  const { checkIn, checkOut, guests = 1 } = req.body;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing you requested for does not exist!");
    return res.redirect("/listings");
  }

  const guestCount = Number(guests);

  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {
    req.flash("error", "Guests must be between 1 and 20!");
    return res.redirect(`/listings/${id}`);
  }

  // Date format 
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  if (!datePattern.test(checkIn || "") || !datePattern.test(checkOut || "")) {
    req.flash("error", "Please select valid check-in and check-out dates!");
    return res.redirect(`/listings/${id}`);
  }

  const start = new Date(`${checkIn}T00:00:00.000Z`);
  const end = new Date(`${checkOut}T00:00:00.000Z`);

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const validCheckIn =
    !isNaN(start.getTime()) &&
    start.toISOString().split("T")[0] === checkIn;

  const validCheckOut =
    !isNaN(end.getTime()) &&
    end.toISOString().split("T")[0] === checkOut;

  if (!validCheckIn || !validCheckOut || start < today || start >= end) {
    req.flash("error", "Please select valid future check-in and check-out dates!");
    return res.redirect(`/listings/${id}`);
  }

  // Validate listing price
  if (
    typeof listing.price !== "number" ||
    !Number.isFinite(listing.price) ||
    listing.price < 0
  ) {
    req.flash("error", "This listing does not have a valid price.");
    return res.redirect(`/listings/${id}`);
  }

  // Calculate number of nights
  const nights = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);

  // Check old booked dates stored in Listing
  const legacyDateConflict = (listing.bookedDates || []).some((date) => {
    const savedDate = new Date(date);

    if (isNaN(savedDate.getTime())) {
      return false;
    }
    const savedDateString = savedDate.toISOString().split("T")[0];
    return savedDateString >= checkIn && savedDateString < checkOut;
  });

  if (legacyDateConflict) {
    req.flash("error", "Some of the selected dates are already booked!");
    return res.redirect(`/listings/${id}`);
  }

  // Calculate total price including estimated 18% tax
  const totalPrice = Math.round(listing.price * nights * 1.18);

  // Prepare unique date slots
  const slotDates = [];

  const currentDate = new Date(start);

  while (currentDate < end) {
    slotDates.push(new Date(currentDate));
    currentDate.setUTCDate(currentDate.getUTCDate() + 1);
  }

  // Start MongoDB transaction
  const session = await mongoose.startSession();
  let bookingConflict = false;
  try {
    await BookingSlot.init();

    await session.withTransaction(async () => {
      const existingBooking = await Booking.findOne({
        listing: listing._id,
        status: {
          $in: ["pending", "confirmed"],
        },
        checkIn: {
          $lt: end,
        },
        checkOut: {
          $gt: start,
        },
      }).session(session);

      if (existingBooking) {
        bookingConflict = true;
        return;
      }

      const newBooking = new Booking({
        listing: listing._id,
        user: req.user._id,
        checkIn: start,
        checkOut: end,
        guests: guestCount,
        totalPrice,
        status: "pending",
        paymentStatus: "pending",
      });

      await newBooking.save({ session });
      const slotDocuments = slotDates.map((date) => ({
        listing: listing._id,
        date,
        booking: newBooking._id,
      }));
      await BookingSlot.insertMany(slotDocuments, {
        session,
        ordered: true,
      });
    });
  } catch (err) {
    if (err.code === 11000 || err.code === 11001) {
      bookingConflict = true;
    } else {
      throw err;
    }
  } finally {
    await session.endSession();
  }

  if (bookingConflict) {
    req.flash("error", "Some of the selected dates are already booked!");
    return res.redirect(`/listings/${id}`);
  }

  req.flash(
    "success",
    `Booking request created for ${nights} night(s), ${guestCount} guest(s)! Total: ₹ ${totalPrice.toLocaleString("en-IN")} (including estimated 18% tax).`
  );

  res.redirect(`/listings/${id}`);
};