
import app from "./app";
import config from "./app/config";
import transporter from "./app/lib/nodemailer";
import { prisma } from "./app/lib/prisma";
import { redisClient } from "./app/lib/redis";
import {
  seedSuperAdmin,
} from "./app/utils/seed";

const PORT = Number(process.env.PORT) || Number(config.port) || 5000;

const main = async () => {
  try {
    // 1. Database connection
    console.log("Connecting to Database...");

    await prisma.$connect();

    console.log("Connected to the database successfully.");

    // 2. Redis connection
    console.log("Connecting to Redis...");

    if (!redisClient.isOpen) {
      await redisClient.connect();
    }

    console.log("Redis Connected Successfully.");

    // 3. Seed data
    await seedSuperAdmin();
    console.log("Super Admin seed completed.");

    transporter.verify();
    console.log("nodemailer is connected")
    // Uncomment if you want these seeds on startup too.
    // await seedManagerAdmin();
    // await seedTesterTechnician();

    // 4. Start HTTP server
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Error starting the server:", error);

    try {
      if (redisClient.isOpen) {
        await redisClient.quit();
      }

      await prisma.$disconnect();
    } catch (cleanupError) {
      console.error("Cleanup error:", cleanupError);
    }

    process.exit(1);
  }
};

main();
