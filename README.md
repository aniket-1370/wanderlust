#  Wanderlust – Full-Stack Vacation Rental Platform

**Find Your Stay. Discover Your World.**

Wanderlust is a full-stack vacation rental web application where users can  explore properties, create listings, make bookings, and share reviews based on completed stays. Built with Node.js, Express, MongoDB Atlas, and EJS.

The application includes role-based access control, booking availability protection, server-side validation, pagination, and security enhancements.

## Features   

### Authentication & Authorization
- Passport.js (Local Strategy) based Signup/Login/Logout
- Session-based auth with `express-session` + `connect-flash`
- Role-based access control: `user`, `host`, `admin`
- Middleware: `isLoggedIn`, `isOwner`, `isHostOrAdmin`, `isReviewAuthor`

### Listing Management
- Full CRUD operations for listings
- Cloudinary image uploads with Multer (file type & size validation)
- 11 categories: Trending, Rooms, Iconic Cities, Mountains, Castles, Amazing Pools, Camping, Farms, Arctic, Domes, Boats
- Geocoding via Mapbox SDK (GeoJSON Point stored in MongoDB)

### Search & Discovery
- Real-time autocomplete search (debounced fetch)
- Category filters, pagination (9 per page), sort options
- Average rating calculation per listing

### Booking System
- Date picker with live price calculator (nights × price + 18% GST)
- Backend validation: future dates, checkOut > checkIn, guests 1–20
- Double-booking prevention using **MongoDB transactions** + unique `BookingSlot` index
- Booking statuses: `pending`, `confirmed`, `completed`, `cancelled`

### Reviews & Ratings
- Interactive star rating (1–5)
- Verified reviews only after completed booking
- One review per booking (unique index)
- Author-only delete

### Additional Features
- Pagination for listing pages.
- Interactive property maps using Mapbox.
- Backend validation using Joi.
- Image management using Cloudinary.
- Security improvements and protected routes.
- Responsive user interface.

### Security
- Helmet (CSP, security headers)
- express-rate-limit (auth abuse protection)
- express-mongo-sanitize (NoSQL injection prevention)
- Secure session cookies (`httpOnly`, `sameSite`)
- Multi-layer validation (HTML5 + Joi + Mongoose)

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB Atlas + Mongoose |
| **Views** | EJS + ejs-mate |
| **Auth** | Passport.js (Local), express-session |
| **File Upload** | Multer + Cloudinary |
| **Maps** | Mapbox GL JS + Geocoding SDK |
| **Validation** | Joi + Mongoose + HTML5 |
| **Frontend** | Bootstrap 5.3, Font Awesome, Custom CSS |
| **Security** | Helmet, express-rate-limit, express-mongo-sanitize |


## Project Structure

```text
airbnb/
├── controllers/
│   ├── listings.js
│   ├── reviews.js
│   └── users.js
│
├── init/
│   ├── data.js
│   └── index.js
│
├── models/
│   ├── booking.js
│   ├── bookingSlot.js
│   ├── listing.js
│   ├── reviews.js
│   └── user.js
│
├── public/
│
├── routes/
│   ├── listings.js
│   ├── review.js
│   └── user.js
│
├── screenshots/
│   ├── homepage.png
│   ├── listings.png
│   ├── property-details.png
│   ├── booking.png
│   ├── login.png
│   └── admin-dashboard.png
│
├── utils/
│   ├── ExpressError.js
│   └── wrapAsync.js
│
├── views/
│   ├── includes/
│   ├── layouts/
│   ├── listings/
│   ├── users/
│   └── error.ejs
│
├── .env.example
├── .gitignore
├── app.js
├── cloudConfig.js
├── middleware.js
├── package.json
├── package-lock.json
└── Schema.js
```

## Installation & Setup

Follow these steps to run Stayora locally.

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
```

### 2. Navigate to the project directory

```bash
cd YOUR_REPOSITORY
```

### 3. Install dependencies

```bash
npm install --legacy-peer-deps
```

### 4. Configure environment variables

ATLASDB_URL=mongodb+srv://username:password@cluster.mongodb.net/wanderlust
CLOUD_NAME=your_cloud_name
CLOUD_API_KEY=your_cloud_api_key
CLOUD_API_SECRET=your_cloud_api_secret
MAP_TOKEN=your_mapbox_token
SESSION_SECRET=your_session_secret
NODE_ENV=development

**Never share or upload your actual `.env` file.**

### 5. Start the application

```bash
node app.js
```

Alternatively, if you have Nodemon installed:

```bash
nodemon app.js
```

### 6. Open the application

```text
http://localhost:8080
```

## Database

wanderlust uses MongoDB with Mongoose for database management.

The application has separate models for:
- Users
- Listings
- Bookings
- Booking Slots
- Reviews

## Screenshots

Add your actual project screenshots inside a `screenshots/` directory and update these image paths.

| Page | Screenshot |
|---|---|
| Home Page | `screenshots/homepage.png` |
| Listings Page | `screenshots/listings.png` |
| Property Details | `screenshots/property-details.png` |
| Booking Page | `screenshots/booking.png` |
| Login Page | `screenshots/login.png` |
| Admin Dashboard | `screenshots/admin-dashboard.png` |

Example:

```markdown
![Home Page](screenshots/homepage.png)
```

## Future Improvements

- Payment gateway integration.
- Booking confirmation emails.
- Advanced user dashboard.
- More comprehensive admin analytics.
- Deployment and production monitoring.

## Author

**Aniket Kumar**

- GitHub: https://github.com/aniket-1370
- LinkedIn: https://linkedin.com/in/aniket-kumar-5387942a3/

## License

This project is developed for educational and portfolio purposes.
