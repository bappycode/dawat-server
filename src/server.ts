import { app } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

const startServer = async () => {
  await connectDB();
  console.log("Database connected");

  app.listen(env.PORT, () => {
    console.log(`API running on http://localhost:${env.PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start the server:", error);
  process.exit(1);
});
