const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const passport = require("passport");
const { saveRedirectUrl, isLoggedIn } = require("../middleware.js");
const userController = require("../controllers/users.js");

// Signup Routes
router
  .route("/signup")
  .get(userController.renderSignupForm)
  .post(wrapAsync(userController.signup));

// Login Routes
router
  .route("/login")
  .get(userController.renderLoginForm)
  .post(
    saveRedirectUrl,
    passport.authenticate("local", {
      failureRedirect: "/login",
      failureFlash: true,
    }),
    userController.login
  );

// Logout Route
router.route("/logout").get(userController.logout);

// Wishlist Routes (Login Required)
router
  .route("/wishlist/:id")
  .post(isLoggedIn, wrapAsync(userController.toggleWishlist));

router
  .route("/wishlist")
  .get(isLoggedIn, wrapAsync(userController.renderWishlist));

module.exports = router;