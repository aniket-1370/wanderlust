if (process.env.NODE_ENV != "production") {
  require("dotenv").config();
}

const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");     
const methodOverride = require("method-override");    
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");   
const flash = require("connect-flash");

// Passport imports
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
 
// SECURITY MIDDLEWARE IMPORTS
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const User = require("./models/user.js");
const Listing = require("./models/listing.js");

// Import Routers
const listingRouter = require("./routes/listings.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

const dbUrl = process.env.ATLASDB_URL;

main()
  .then(() => {
    console.log("Connected to DB");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect(dbUrl);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ADDED: Trust proxy for Render/Railway deployment
app.set("trust proxy", 1);

// SECURITY: HELMET (HTTP Headers)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "https://api.mapbox.com",
          "https://cdn.jsdelivr.net",
          "https://cdnjs.cloudflare.com",
          "'unsafe-inline'",
        ],
        styleSrc: [
          "'self'",
          "https://api.mapbox.com",
          "https://cdn.jsdelivr.net",
          "https://cdnjs.cloudflare.com",
          "https://fonts.googleapis.com",
          "'unsafe-inline'",
        ],
        fontSrc: [
          "'self'",
          "https://fonts.gstatic.com",
          "https://cdnjs.cloudflare.com",
        ],
        imgSrc: [
          "'self'",
          "data:",
          "blob:",
          "https://res.cloudinary.com",
          "https://images.unsplash.com",
          "https://api.mapbox.com",
        ],
        connectSrc: [
          "'self'",
          "https://api.mapbox.com",
          "https://events.mapbox.com",
        ],
        workerSrc: ["'self'", "blob:"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// SECURITY: RATE LIMITING

// General limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict auth limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many attempts, please try again after 15 minutes.",
});

app.use(generalLimiter);
app.use("/login", authLimiter);
app.use("/signup", authLimiter);

// BODY PARSING & SANITIZATION
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "public")));

// CUSTOM SAFE MONGO SANITIZER
app.use((req, res, next) => {
  const sanitize = (obj) => {
    if (!obj || typeof obj !== "object") return;
    for (const key in obj) {
      if (key.startsWith("$") || key.includes(".")) {
        delete obj[key];
      } else {
        sanitize(obj[key]);
      }
    }
  };

  if (req.body) sanitize(req.body);
  if (req.params) sanitize(req.params);
  if (req.query) sanitize(req.query);

  next();
});

// SESSION SETUP (Secure Cookies)
const sessionOptions = {
  secret: process.env.SESSION_SECRET || "mysupersecretstring",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
};

app.use(session(sessionOptions));
app.use(flash());

// Passport Setup
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Flash messages AND Current User
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;
  next();
});

// Ignore favicon requests
app.get("/favicon.ico", (req, res) => res.status(204).end());

// ROUTES
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

// Catch-All Route
app.all("*splat", (req, res, next) => {
  if (req.originalUrl === "/favicon.ico") {
    return res.status(204).end();
  }
  next(new ExpressError(404, "Page Not Found"));
});

// ERROR HANDLER
app.use((err, req, res, next) => {
  console.log("--- ERROR CAUGHT ---");
  console.log(err.message);
  console.log("--------------------");

  // Multer file size error
  if (err.code === "LIMIT_FILE_SIZE") {
    if (typeof req.flash === "function") {
      req.flash("error", "File too large! Maximum 5 MB allowed.");
    }
    return res.redirect("back");
  }

  // Multer file type error
  if (err.message && err.message.includes("Only JPG, PNG and WEBP")) {
    if (typeof req.flash === "function") {
      req.flash("error", err.message);
    }
    return res.redirect("back");
  }

  let { statusCode = 500, message = "Something went wrong!" } = err;

  if (err.name === "ValidationError") {
    statusCode = 400;
    message =
      "Invalid Data: " +
      Object.values(err.errors)
        .map((e) => e.message)
        .join(", ");
  }

  if (err.name === "CastError") {
    statusCode = 400;
    message = "Listing you requested for does not exist!";
  }

  if (typeof req.flash === "function") {
    req.flash("error", message);
  }

  res.status(statusCode).render("error.ejs", { message });
});

// Start Server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});