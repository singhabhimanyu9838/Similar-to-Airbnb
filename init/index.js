require("dotenv").config();

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

const MONGO_URL = process.env.ATLASDB_URL;

const initDB = async () => {
  if (!MONGO_URL) {
    throw new Error("ATLASDB_URL is missing. Add it to your .env file before seeding.");
  }

  await mongoose.connect(MONGO_URL);
  console.log("✅ Connected to DB");

  const configuredOwner = mongoose.isValidObjectId(process.env.SEED_OWNER_ID)
    ? await User.findById(process.env.SEED_OWNER_ID)
    : null;
  const owner = configuredOwner || await User.findOne();
  const ownerId = owner ? owner._id : null;

  if (!ownerId) {
    console.warn("⚠️ No user account found; sample listings will have a generic host label.");
  }

  const listings = initData.data.map((listing) => ({
    ...listing,
    owner: ownerId,
  }));

  const result = await Listing.bulkWrite(
    listings.map((listing) => ({
      updateOne: {
        filter: {
          title: listing.title,
          location: listing.location,
        },
        update: { $set: listing },
        upsert: true,
      },
    }))
  );

  console.log(`✅ Data initialized: ${result.upsertedCount} new listings inserted`);
};

initDB()
  .catch((err) => {
    console.error("❌ DB initialization error:", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
