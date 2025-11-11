// middlewares/errorHandler.js
const errorHandler = (err, req, res) => {
   const status = err.status || 500
   const message = err.message || "Erreur serveur"

   res.status(status).json({
      success: false,
      message,
      ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
   })
}

module.exports = errorHandler
