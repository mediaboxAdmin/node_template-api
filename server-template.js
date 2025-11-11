const ip = require("ip")
const path = require("path")
const dotenv = require("dotenv")
dotenv.config({ path: path.join(__dirname, "./.env") })
const server = require("./src/app")

const port = process.env.PORT || 8000
server.listen(port, async () => {
   try {
      // eslint-disable-next-line no-console
      console.log(`${process.env.NODE_ENV.toUpperCase()} - Server is running on : http://${ip.address()}:${port}/`)
   } catch (error) {
      // eslint-disable-next-line no-console
      console.log(error)
   }
})
