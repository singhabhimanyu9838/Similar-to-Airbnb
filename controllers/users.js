const User = require("../models/user.js");


module.exports.renderSignupForm = (req,res)=>{
    res.render("users/signup.ejs"); 
}


module.exports.signup = async(req,res,next)=>{
    try{
    let {username , email ,password} = req.body;
    const newUser = new User({email , username});
    const registeredUser = await User.register(newUser ,password);
    req.login(registeredUser , (err)=>{
        if(err){
            return next(err);
        }
        req.flash("success","Welcome to WanderLust");
        res.redirect("/listings");
    })
    }catch(e){
        if (e.code === 11000) {
            const duplicateField = Object.keys(e.keyPattern || e.keyValue || {})[0];
            const duplicateMessages = {
                email: "An account with this email already exists. Please log in or use another email.",
                username: "That username is already taken. Please choose another one.",
            };
            req.flash("error", duplicateMessages[duplicateField] || "An account with these details already exists.");
        } else {
            req.flash("error",e.message);
        }
        res.redirect("/signup");
    }
}


module.exports.renderLoginForm = (req,res)=>{
    res.render("users/login.ejs");
}

module.exports.login =  async(req,res)=>{
    req.flash("success","welcome back to Wanderlust!");
    let redirectUrl = res.locals.redirectUrl || "/listings";
    res.redirect(redirectUrl);
}


module.exports.logout = (req,res ,next)=>{

    req.logout((err)=>{
        if(err){
            return next(err);
        }
        req.flash("success","you are logged out!");
        res.redirect("/listings");
    })
}