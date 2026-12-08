
if(process.env.NODE_ENV != "production"){
    require('dotenv').config();
}


const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const MongoStore = require('connect-mongo');
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");
const ExpressError = require("./utils/ExpressError.js");


const listingsRouter = require("./routes/listing.js");
const reviewsRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

// const MONGO_URL = 'mongodb://127.0.0.1:27017/wanderlust'
const dbUrl = process.env.ATLASDB_URL;
const missingEnv = ["ATLASDB_URL", "SECRET"].filter((key) => !process.env[key]);

if (missingEnv.length > 0) {
    console.error(`Missing required environment variable(s): ${missingEnv.join(", ")}. Add them to your .env file or hosting environment.`);
    process.exit(1);
}


async function main() {
    await mongoose.connect(dbUrl);
}

app.set("view engine","ejs");
app.set("views",path.join(__dirname,"views"));
app.use(express.urlencoded({extended: true}));
app.use(methodOverride((req) => req.body?._method || req.query?._method));
app.engine('ejs' ,ejsMate);
app.use(express.static(path.join(__dirname,"/public")));


// app.get("/",(req,res)=>{
//     res.send("Hi,I am root");
// });

let sessionMiddleware;

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

app.use((req, res, next) => {
    if (!sessionMiddleware) {
        return next(new Error("Session store is not ready."));
    }
    sessionMiddleware(req, res, next);
});
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req,res,next)=>{
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user || null;
    next();
})


// app.get("/demouser", async (req,res)=>{
//     let fakeUser = new User({
//         email : "student@gmail.com",
//         username: "delta-student"
//     });

//     let registerUser =  await User.register(fakeUser , "helloworld");
//     res.send(registerUser);
// })


//listing routes
app.use("/listings", listingsRouter);

app.get("/", (req, res) => {
    res.redirect("/listings"); 
});


//review
app.use("/listings/:id/reviews" ,reviewsRouter);

//user routes
app.use("/" ,userRouter);

app.use((req, res, next) => {
    next(new ExpressError(404, "We couldn't find that page."));
});

// app.get("/testListing",async (req,res) =>{
//     let sampleListing = new Listing({
//         title:"My New Villa",
//         description:"By the beach",
//         price:1200,
//         location:"Calangute,Goa",
//         country:"India",
//     });
//     await sampleListing.save();
//     console.log("sample ");
//     res.send("successful testing");
// });

// app.all("*",(req,res,next)=>{
//     next(new ExpressError(404,"Page not found"));
// });

app.use((err,req,res,next)=>{
    if (res.headersSent) {
        return next(err);
    }
    const statusCode = err.statusCode || err.status || 500;
    if (statusCode >= 500) console.error(err);
    if (req.get("Accept")?.includes("application/json")) {
        return res.status(statusCode).json({
            error: statusCode >= 500 ? "Something went wrong. Please try again." : err.message,
        });
    }
    res.status(statusCode).render("error.ejs", {
        err: { message: err.message || "Something went wrong." },
        pageTitle: "Page error",
        currUser: req.user || null,
    });
})


const port = process.env.PORT || 8080;

main()
    .then(() => {
        const store = MongoStore.create({
            client: mongoose.connection.getClient(),
            crypto: { secret: process.env.SECRET },
            touchAfter: 24 * 3600,
        });
        store.on("error", (err) => {
            console.error("ERROR in MONGO SESSION STORE:", err.message);
        });
        sessionMiddleware = session({
            store,
            secret: process.env.SECRET,
            resave: false,
            saveUninitialized: false,
            cookie: {
                maxAge: 7 * 24 * 60 * 60 * 1000,
                httpOnly: true,
                sameSite: "lax",
                secure: process.env.NODE_ENV === "production",
            },
        });
        console.log("Connected to database");
        app.listen(port, () => {
            console.log(`Server is listening at http://localhost:${port}`);
        });
    })
    .catch((err) => {
        console.error("Database connection failed:", err.message);
        process.exit(1);
    });