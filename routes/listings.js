const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");

const { listingSchema, bookingSchema } = require("../Schema.js");
const { isLoggedIn, isOwner, isHostOrAdmin } = require("../middleware.js");
const listingController = require("../controllers/listings.js");

const multer = require("multer");
const { storage } = require("../cloudConfig.js");

//------ MULTER CONFIGURATION (File Type + Size) -------//

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new ExpressError(400, "Only JPG, PNG and WEBP images are allowed!")
      );
    }
    cb(null, true);
  },
});


//------ LISTING VALIDATION MIDDLEWARE -------//

const validateListing = (req, res, next) => {
  const { error, value } = listingSchema.validate(req.body, {
    abortEarly: false,
    convert: true,
  });

  if (error) {
    const errMsg = error.details.map((el) => el.message).join(", ");
    req.flash("error", errMsg);
    return res.redirect("back");
  }

  req.body = value;
  return next();
};

//------ BOOKING VALIDATION MIDDLEWARE (FIXED)    ------//

const validateBooking = (req, res, next) => {
  const { error, value } = bookingSchema.validate(req.body, {
    abortEarly: false,
    convert: true,
  });

  if (error) {
    const errMsg = error.details.map((el) => el.message).join(", ");
    req.flash("error", errMsg);
    return res.redirect("back");
  }

  req.body = {
    checkIn: value.checkIn,
    checkOut: value.checkOut,
    guests: value.guests ?? 1,
  };

  return next();
};

// ROUTES
router.get("/", wrapAsync(listingController.index));
router.get("/suggestions", wrapAsync(listingController.suggestions));
router.get("/new", isLoggedIn, isHostOrAdmin, listingController.renderNewForm);
router.get("/:id", wrapAsync(listingController.showListing));

router.post(
  "/",
  isLoggedIn,
  isHostOrAdmin,
  upload.single("listing[image]"),
  validateListing,
  wrapAsync(listingController.createlisting)
);

router.get(
  "/:id/edit",
  isLoggedIn,
  isHostOrAdmin,
  isOwner,
  wrapAsync(listingController.renderEditForm)
);

router.put(
  "/:id",
  isLoggedIn,
  isHostOrAdmin,
  isOwner,
  upload.single("listing[image]"),
  validateListing,
  wrapAsync(listingController.renderUpdateForm)
);

router.delete(
  "/:id",
  isLoggedIn,
  isHostOrAdmin,
  isOwner,
  wrapAsync(listingController.renderDeleteForm)
);

router.post(
  "/:id/book",
  isLoggedIn,
  validateBooking,
  wrapAsync(listingController.bookListing)
);

module.exports = router;