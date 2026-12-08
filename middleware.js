const Listing = require("./models/listing");
const Review = require("./models/review");
const ExpressError = require("./utils/ExpressError.js");
const {listingSchema,reviewSchema } = require("./schema.js");

module.exports.isLoggedIn = (req,res,next)=>{
    if(!req.isAuthenticated()){ 
        if (req.get("Accept")?.includes("application/json")) {
            return res.status(401).json({
                error: "Your session has expired. Log in again before continuing.",
                loginUrl: "/login",
            });
        }
        req.session.redirectUrl = req.originalUrl;
        req.flash("error" , "you must be logged in to create listing!");
        return res.redirect("/login");
    }
    next();
}
module.exports.saveRedirectUrl = (req,res,next)=>{
    if(req.session.redirectUrl){
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
}

module.exports.isOwner = async(req,res,next)=>{
     let {id} = req.params;
    let listing = await Listing.findById(id);
    if (!listing || !listing.owner || !res.locals.currUser || !listing.owner.equals(res.locals.currUser._id)) {
        req.flash("error", "You do not have permission to change this stay.");
        return res.redirect(`/listings/${id}`);
    }
    next();
}


module.exports.validateListing = (req,res,next) =>{
    let {error} = listingSchema.validate(req.body);
    if(error){
        let errMsg = error.details.map((el) => el.message).join(",");
        throw new ExpressError(400,errMsg);
    }else{
        next();
    }
}

module.exports.validateReview = (req,res,next) =>{
    let {error} = reviewSchema.validate(req.body);
    if(error){
        let errMsg = error.details.map((el) => el.message).join(",");
        throw new ExpressError(400,errMsg);
    }else{
        next();
    }
}


module.exports.isReviewAuthor = async(req,res,next)=>{
    const { id, reviewId } = req.params;
    const wantsJson = req.get("Accept")?.includes("application/json");
    const review = await Review.findById(reviewId);

    if (!review) {
        if (wantsJson) return res.status(404).json({ error: "This review could not be found." });
        req.flash("error", "This review could not be found.");
        return res.redirect(`/listings/${id}`);
    }

    const isAuthor = review.author && req.user && review.author.equals(req.user._id);
    if (!isAuthor) {
        if (wantsJson) return res.status(403).json({ error: "You can only delete your own review." });
        req.flash("error", "You can only delete your own review.");
        return res.redirect(`/listings/${id}`);
    }

    const belongsToListing = await Listing.exists({ _id: id, reviews: reviewId });
    if (!belongsToListing) {
        if (wantsJson) return res.status(404).json({ error: "This review is not part of this stay." });
        req.flash("error", "This review is not part of this stay.");
        return res.redirect(`/listings/${id}`);
    }

    next();
}
