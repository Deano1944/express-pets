const dotenv = require("dotenv")
dotenv.config()
const { MongoClient } = require("mongodb")

const client = new MongoClient(process.env.CONNECTIONSTRING)
module.exports = client

async function start() {
  await client.connect()
  const app = require("./app")
  app.listen(process.env.PORT || 3000)
}

if (require.main === module) {
  start()
}
