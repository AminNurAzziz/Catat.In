require('dotenv').config();

const express = require('express')
const path = require('path')
const mongoose = require('mongoose')
const ejsMate = require('ejs-mate')
const session = require('express-session');
const app = express()
const flash = require('connect-flash');
const ExpressError = require('./utils/ExpressError')
const methodOverride = require('method-override')
const passport = require('passport');
const LocalStrategy = require('passport-local');
const User = require('./models/userSchema');


//connecting to mongoose
const url = process.env.MONGO_URL;
if (!url) {
    console.log('MONGO_URL belum di-set. Salin .env.example jadi .env lalu isi nilainya.');
    process.exit(1);
}


mongoose.connect(url, {
    useNewUrlParser: true,
    useUnifiedTopology: true
});
const db = mongoose.connection;
db.once('open', () => {
    console.log('CONNECTION OPEN!!!');
});
db.on('error', err => {
    console.log('OH NO ERROR!!!');
    console.log(err);
});

app.engine('ejs', ejsMate);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, '/public')));

const secret = process.env.SESSION_SECRET;
if (!secret) {
    console.log('SESSION_SECRET belum di-set. Salin .env.example jadi .env lalu isi nilainya.');
    process.exit(1);
}

const sessionConfig = {
    secret,
    resave: false,
    saveUninitialized: true,
    cookie: {
        httpOnly: true,
        expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
        maxAge: 1000 * 60 * 60 * 24 * 7
    }
}
app.use(session(sessionConfig));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

const expenseRouter = require('./routes/expense');
const userRouter = require('./routes/user');
//middleware to pass flash message to all template
app.use((req, res, next) => {
    res.locals.currentUser = req.user;
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    next();
})
//user route
app.use('/', userRouter);
app.use('/', expenseRouter);


//error route
app.all('*', (req, res, next) => {
    next(new ExpressError('Page Not Found', 404))
})

//error handler
app.use((err, req, res, next) => {
    const { statusCode = 500 } = err;
    if (!err.message) err.message = 'Oh No, Something Went Wrong!';
    res.status(statusCode).render('error', { err });
})

//listen to port dari environment, default 3005
const port = process.env.PORT || 3005;
app.listen(port, () => {
    console.log(`LISTENING ON PORT ${port}`)
})
