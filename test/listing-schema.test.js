const test = require("node:test");
const assert = require("node:assert/strict");
const { listingSchema } = require("../schema");

const validListing = {
  listing: {
    title: "A quiet guest room",
    description: "A bright room close to the city center.",
    location: "Lisbon",
    country: "Portugal",
    price: 120,
    category: "Rooms",
  },
};

test("accepts a listing with a supported category", () => {
  assert.equal(listingSchema.validate(validListing).error, undefined);
});

test("rejects a listing with an unsupported category", () => {
  const input = {
    ...validListing,
    listing: { ...validListing.listing, category: "Underwater" },
  };

  assert.ok(listingSchema.validate(input).error);
});

test("requires a listing category", () => {
  const input = {
    ...validListing,
    listing: { ...validListing.listing, category: undefined },
  };

  assert.ok(listingSchema.validate(input).error);
});
