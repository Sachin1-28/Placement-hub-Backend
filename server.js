const express = require("express");
const connectDB = require("./config/db");
const cors = require("cors");
const app = express();
const cookieParser = require("cookie-parser");
const fileUpload = require("express-fileupload");
const userAuth = require("./routes/userAuth");
const accessuser = require("./routes/addUserRoutes");
const moduleRoutes = require("./routes/moduleRoutes");
const roleRoutes = require("./routes/roleRoutes");
const institutionRoutes = require("./routes/institutionRoutes");
const studentRoutes = require("./routes/studentRoutes");
const educationInfoRoutes = require("./routes/educationInfoRoutes");
const placementRegisterRoutes = require("./routes/placementRegisterRoutes");
const driveRoutes = require("./routes/driveRoutes");
const requestIp = require('request-ip');
const useragent = require('useragent');
const scheduleRemoval = require("./controllers/scheduleDateAndTime");
const path = require('path');


// Connect Database
connectDB().then(() => {
  scheduleRemoval(); // Initialize the scheduler
  app.listen(5335, () => console.log(`Server started on port 5335`));
});
// Init Middleware
app.use(express.json({ extended: false }));
app.use(
  cors({
    //origin: ["http://localhost:3000", "http://localhost:3535"],
    origin: [
      "http://localhost:3000",
      // "https://smart-cliff-next-js-fkpr-roobankrs-projects.vercel.app",
      "http://localhost:3535",
    ],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
    exposedHeaders: ["Content-Length", "Authorization"],
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(fileUpload());
app.set('trust proxy', true); // Trust the proxy

app.use(requestIp.mw()); // Middleware to get client IP

//Home route
app.get("/", (req, res) => res.send("API Running"));
app.use(express.static(path.join(__dirname, 'uploads')));

// Set Pug as the view engine
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// Define Routes
app.use("/", userAuth);
app.use("/", accessuser);
app.use("/", institutionRoutes);

app.use("/", moduleRoutes);
app.use("/", roleRoutes);
app.use("/", studentRoutes);

app.use("/", educationInfoRoutes);

app.use("/", placementRegisterRoutes);
app.use("/", driveRoutes)



// const PORT = process.env.PORT || 5335;

// app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
