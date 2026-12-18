import { createServer } from "node:http"
import handler from "serve-handler"

const port = Number(process.env.PORT ?? 8080)
createServer((request, response) =>
  handler(request, response, { public: "public", cleanUrls: true, directoryListing: false }),
).listen(port, "127.0.0.1", () => console.log(`HOBE.DEV → http://127.0.0.1:${port}/`))
