const Review =  require('../models/review.js');
const Listing =  require('../models/listing.js');
const ExpressError = require("../utils/ExpressError.js");


module.exports.createReview = async(req,res)=>{
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ExpressError(404, "This stay could not be found.");
    const newReview = new Review(req.body.review);
    newReview.author = req.user._id;
    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();
    if (req.get("Accept")?.includes("application/json")) {
        await newReview.populate("author");
        return res.status(201).json({
            review: {
                id: String(newReview._id),
                author: newReview.author.username || newReview.author.name || "Guest",
                rating: newReview.rating,
                comment: newReview.comment,
                deleteUrl: `/listings/${listing._id}/reviews/${newReview._id}/delete`,
            },
            reviewCount: listing.reviews.length,
        });
    }
    req.flash("success" , "New Review Created");
    res.redirect(`/listings/${listing._id}`);
}

module.exports.destroyReview = async(req,res)=>{
    const { id, reviewId } = req.params;
    const listing = await Listing.findByIdAndUpdate(id, {$pull: {reviews: reviewId}}, {new: true});
    if (!listing) throw new ExpressError(404, "This stay or review could not be found.");
    await Review.findByIdAndDelete(reviewId);
    if (req.get("Accept")?.includes("application/json")) {
        return res.json({
            deletedReviewId: reviewId,
            reviewCount: listing.reviews.length,
        });
    }
    req.flash("success", "Your review has been removed.");
    res.redirect(`/listings/${id}`);
};