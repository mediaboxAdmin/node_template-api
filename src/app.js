const express = require("express")
const https = require("https")
const http = require("http")
const fs = require("fs")
const dotenv = require("dotenv")
const path = require("path")
const cors = require("cors")
const fileUpload = require("express-fileupload")
const RESPONSE_CODES = require("./constants/RESPONSE_CODES")
const RESPONSE_STATUS = require("./constants/RESPONSE_STATUS")
const app = express()
const helmet = require("helmet")
const compression = require("compression")
const { rateLimit } = require("express-rate-limit")
const limiter = rateLimit({
   windowMs: 15 * 60 * 1000, // 15 minutes
   limit: 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes).
   standardHeaders: "draft-8", // draft-6: `RateLimit-*` headers; draft-7 & draft-8: combined `RateLimit` header
   legacyHeaders: false, // Disable the `X-RateLimit-*` headers.
   ipv6Subnet: 56, // Set to 60 or 64 to be less aggressive, or 52 or 48 to be more aggressive
   // store: ... , // Redis, Memcached, etc. See below.
})

dotenv.config({ path: path.join(__dirname, "./.env") })

const { Server } = require("socket.io")
const authRouter = require("./modules/auth/routes/authRouter")
const handleSocketEvents = require("./socket")
const i18n = require("i18n")
const { ALLOWED_ORIGINS } = require("./config/app")
const errorHandler = require("./middlewares/errorHandler")
const bindUserWithRefreshToken = require("./modules/auth/middlewares/bindUserWithRefreshToken")

i18n.configure({
   locales: ["fr", "en"],
   defaultLocale: "fr",
   retryInDefaultLocale: true,
   directory: path.join(__dirname, "/config/lang"),
   header: "accept-language",
   queryParameter: "lang",
   autoReload: process.env.NODE_ENV !== "TEST",
   syncFiles: false,
   updateFiles: false,
})

app.use(i18n.init)

const corsOptions = {
   origin: function (origin, callback) {
      if (!origin || (origin && ALLOWED_ORIGINS.indexOf(origin) !== -1)) {
         return callback(null, true)
      } else {
         return callback(new Error("Not allowed by CORS"))
      }
   },
}
app.use(helmet())
app.use(limiter)
app.use(compression())
app.use(cors(corsOptions))
app.set("view engine", "ejs")
app.use(express.static(__dirname + "/public"))
app.use(express.urlencoded({ extended: true }))
app.use(express.json())
app.use(fileUpload())

app.all("*", bindUserWithRefreshToken)

// mobile routes
app.use("/auth", authRouter)

app.all("*", (req, res) => {
   res.status(RESPONSE_CODES.NOT_FOUND).json({
      statusCode: RESPONSE_CODES.NOT_FOUND,
      httpStatus: RESPONSE_STATUS.NOT_FOUND,
      message: req.__("routeNotFound"),
      result: [],
   })
})
app.use(errorHandler)

const isHttps = process.env.ENABLE_HTTPS === 1

let server

if (isHttps) {
   const options = {
      key: fs.readFileSync("/var/www/html/api/https/privkey.pem"),
      cert: fs.readFileSync("/var/www/html/api/https/fullchain.pem"),
   }
   server = https.createServer(options, app)
} else {
   server = http.createServer(app)
}
const io = new Server(server, {
   cors: { origin: "*", methods: ["GET", "POST"] },
})
// sockets
handleSocketEvents(io)
io.on("disconnect", () => {
   // console.log("user disconnected")
})

app.io = io

module.exports = server
