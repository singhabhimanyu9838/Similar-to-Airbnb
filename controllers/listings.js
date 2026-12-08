const Listing = require("../models/listing");
const ExpressError = require("../utils/ExpressError");
const listingCategories = require("../utils/listingCategories");

module.exports.index = async (req, res) => {
    const searchQuery = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    const selectedCategory = listingCategories.includes(req.query.category) ? req.query.category : "";
    const filters = {};

    if (searchQuery) {
        const escapedQuery = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const searchRegex = new RegExp(escapedQuery, "i");
        filters.$or = [
            { title: searchRegex },
            { location: searchRegex },
            { country: searchRegex },
            { description: searchRegex },
        ];
    }
    if (selectedCategory) filters.category = selectedCategory;

    const allListing = await Listing.find(filters).sort({ _id: -1 });
    res.render("listings/index.ejs", {
        allListing,
        listingCategories,
        searchQuery,
        selectedCategory,
    });
};

module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs", { listingCategories });
}

module.exports.showListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id).populate({
        path:"reviews",
        populate:{
            path:"author",
        },
    }).populate("owner"); 
    if(!listing){
        req.flash("error" , "Listing you requested for does not exist");
        return res.redirect("/listings");
    }
    res.render("listings/show.ejs", { listing });
}

module.exports.createListing = async (req, res) => {
    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    if (req.file) {
        newListing.image = { url: req.file.path, filename: req.file.filename };
    }
    await newListing.save();
    req.flash("success", "Your stay is now listed.");
    res.redirect(`/listings/${newListing._id}`);
}


module.exports.renderEditForm = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "This stay could not be found.");
        return res.redirect("/listings");
    }
    const originalImageUrl = listing.image.url.replace("/upload", "/upload/w_600");
    res.render("listings/edit.ejs", { listing, originalImageUrl, listingCategories });
}


module.exports.updateListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findByIdAndUpdate(id, req.body.listing, {
        new: true,
        runValidators: true,
    });
    if (!listing) {
        req.flash("error", "This stay could not be found.");
        return res.redirect("/listings");
    }

    if (req.file) {
        listing.image = { url: req.file.path, filename: req.file.filename };
        await listing.save();
    }

    req.flash("success", "Your stay has been updated.");
    res.redirect(`/listings/${id}`);
}

module.exports.destroyListing = async (req, res) => {
    const { id } = req.params;
    const deletedListing = await Listing.findByIdAndDelete(id);
    if (!deletedListing) {
        req.flash("error", "This stay could not be found.");
        return res.redirect("/listings");
    }
    req.flash("success", "The stay has been removed.");
    res.redirect("/listings");
}