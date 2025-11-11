const express = require("express")
const auth_utilisateurs_routes = require("./authUtilisateurRoutes")
const authRouter = express.Router()

authRouter.use("/utilisateurs", auth_utilisateurs_routes)

module.exports = authRouter
