const User = require("../models/user.js");
const Listing = require("../models/listing.js");

// Render Signup Form
module.exports.renderSignupForm = (req, res) => {
  res.render("users/signup.ejs");
};

// Signup User
module.exports.signup = async (req, res, next) => {
  try {
    let { username, email, password } = req.body;
    const newUser = new User({ email, username });
    const registeredUser = await User.register(newUser, password);

    req.login(registeredUser, (err) => {
      if (err) {
        return next(err);
      }
      req.flash("success", "Welcome to Wanderlust!");
      res.redirect("/listings");
    });
  } catch (e) {
    req.flash("error", e.message);
    res.redirect("/signup");
  }
};

// Render Login Form
module.exports.renderLoginForm = (req, res) => {
  res.render("users/login.ejs");
};

// Login User
module.exports.login = (req, res) => {
  req.flash("success", "Welcome back to Wanderlust!");
  let redirectUrl = res.locals.redirectUrl || "/listings";
  res.redirect(redirectUrl);
};

// Logout User
module.exports.logout = (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    req.flash("success", "You are logged out!");
    res.redirect("/listings");
  });
};

// Toggle Wishlist
module.exports.toggleWishlist = async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(req.user._id);

  if (!user) {
    return res.status(401).json({ added: false, error: "User not found" });
  }

  const isPresent = user.wishlist.some(
    (wishId) => wishId.toString() === id
  );

  if (isPresent) {
    user.wishlist = user.wishlist.filter(
      (wishId) => wishId.toString() !== id
    );
  } else {
    user.wishlist.push(id);
  }

  await user.save();
  res.json({ added: !isPresent });
};

// Render Wishlist Page
module.exports.renderWishlist = async (req, res) => {
  const user = await User.findById(req.user._id).populate("wishlist");

  if (!user) {
    req.flash("error", "Please login first!");
    return res.redirect("/login");
  }

  res.render("users/wishlist.ejs", {
    wishlist: user.wishlist || [],
  });
};