import http from "node:http";
import { createApp } from "./app.ts";
import { env } from "./lib/env.ts";
import { attachSocketServer } from "./ws.ts";

const app = createApp();
const httpServer = http.createServer(app);
attachSocketServer(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`Flashcards server running at http://localhost:${env.PORT}`);
});
