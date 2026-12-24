
require("dotenv").config();

const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");

const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");

//------ MAPBOX GEOCODING SETUP ----------//

const geocodingClient = mbxGeocoding({
  accessToken: process.env.MAP_TOKEN,
});

//------ MONGODB Connection--------- //
const dbUrl = process.env.ATLASDB_URL;

//---------- MAIN FUNCTION  -------------//

async function main() {
  try {
    await mongoose.connect(dbUrl);
    console.log("Connected to MongoDB Atlas");
    await initDB();
  } catch (err) {
    console.error("ERROR:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed");
  }
}

//------- INITIALIZE DATABASE  ---------//

const initDB = async () => {

  // Delete existing listings
  await Listing.deleteMany({});
  console.log("Old listings deleted");
  const listingsWithGeometry = [];

  // Geocode listings one by on
  for (const obj of initData.data) {
    const query = `${obj.location}, ${obj.country}`;
    console.log(`Geocoding: ${query}`);
    const geoData = await geocodingClient
      .forwardGeocode({
        query,
        limit: 1,
      })
      .send();

    // Check location
    if (!geoData.body.features.length) {
      throw new Error(`Location not found: ${query}`);
    }

    listingsWithGeometry.push({
      ...obj,
      owner: "652d0081ae547c5d37e56b5f",
      geometry: geoData.body.features[0].geometry,
    });
  }

  // Insert listings into Atlas
  await Listing.insertMany(listingsWithGeometry);

  console.log(
    `${listingsWithGeometry.length} Listings inserted successfully!`
  );
};

main();
