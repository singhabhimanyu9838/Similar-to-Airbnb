const express = require("express");
const router = express.Router({mergeParams : true});
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const {validateReview,isLoggedIn,isReviewAuthor} = require("../middleware.js");


const reviewController = require("../controllers/reviews.js");

//Reviews
//Post review route
router.post("/",isLoggedIn,validateReview,
   wrapAsync(reviewController.createReview)
);

//Delete review route
router.delete("/:reviewId",isLoggedIn,isReviewAuthor,wrapAsync(reviewController.destroyReview));
router.post("/:reviewId/delete",isLoggedIn,isReviewAuthor,wrapAsync(reviewController.destroyReview));


module.exports = router;
