const Joi = require("joi");

//----- LISTING VALIDATION  ------//

module.exports.listingSchema = Joi.object({
  listing: Joi.object({
    title: Joi.string()
      .trim()
      .min(3)
      .max(100)
      .required()
      .messages({
        "string.min": "Title must contain at least 3 characters.",
        "string.max": "Title cannot exceed 100 characters.",
        "any.required": "Title is required.",
      }),

    description: Joi.string()
      .trim()
      .min(10)
      .max(2000)
      .required()
      .messages({
        "string.min": "Description must contain at least 10 characters.",
        "string.max": "Description cannot exceed 2000 characters.",
        "any.required": "Description is required.",
      }),

    location: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .required(),

    country: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .required(),

    price: Joi.number()
      .positive()
      .max(10000000)
      .required()
      .messages({
        "number.positive": "Price must be greater than 0.",
        "number.max": "Price cannot exceed 10000000.",
        "number.base": "Price must be a valid number.",
      }),

    category: Joi.string()
      .valid(
        "trending",
        "rooms",
        "iconic-cities",
        "mountains",
        "castles",
        "amazing-pools",
        "camping",
        "farms",
        "arctic",
        "domes",
        "boats"
      )
      .required()
      .messages({
        "any.only": "Invalid category selected.",
      }),

    image: Joi.object({
      url: Joi.string().allow("", null),
      filename: Joi.string().allow("", null),
    }).allow(null, {}),
  }).required(),
});

// REVIEW VALIDATION
module.exports.reviewSchema = Joi.object({
  review: Joi.object({
    rating: Joi.number()
      .integer()
      .min(1)
      .max(5)
      .required(),

    comment: Joi.string()
      .trim()
      .min(3)
      .max(1000)
      .required(),
  }).required(),
});

// BOOKING VALIDATION  
module.exports.bookingSchema = Joi.object({
  checkIn: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required(),

  checkOut: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required(),

  guests: Joi.number()
    .integer()
    .min(1)
    .max(20)
    .default(1),
});