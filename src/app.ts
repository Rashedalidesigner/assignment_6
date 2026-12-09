
import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
  type Application,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import httpStatus from "http-status";
import helmet from "helmet";

import config from "./app/config";
import { getBkashIdToken } from "./app/lib/bkash";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler";
import { notFound } from "./app/middleware/notFound";

import { UserRoutes } from "./app/module/user/user.route";
import { AuthRoutes } from "./app/module/auth/auth.route";
import { LocationRouter } from "./app/module/location/location.route";
import { StaffRouter } from "./app/module/staff/staff.route";
import { TechnicianRoute } from "./app/module/technician/technician.route";
import { FeedbackRouter } from "./app/module/feedback/feedback.route";
import { DepartmentRouter } from "./app/module/department/department.route";
import { ComplaintRouter } from "./app/module/complaint/complaint.route";
import { categoryRouter } from "./app/module/category/category.route";
import { AddAttchment } from "./app/module/attachment/attachment.route";
import { AsiignementRouter } from "./app/module/assignment/assignment.route";

const app: Application = express();

// 1. CORS must be registered before routes and body parsers.
app.use(
  cors({
    origin: config.frontend_url,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);


app.get("/api/test/brevo", async (req, res) => {
  try {
    const response = await fetch(
      "https://api.brevo.com/v3/account",
      {
        method: "GET",
        headers: {
          "api-key": process.env.BREVO_API_KEY!,
          Accept: "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: "Brevo connection failed",
        error: data.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Brevo connected successfully!",
      companyName: data.companyName,
      email: data.email,
    });
  } catch (error) {
    console.error("Brevo connection error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to connect to Brevo",
    });
  }
});
// 2. Security headers.
app.use(
  helmet({
    crossOriginOpenerPolicy: {
      policy: "same-origin-allow-popups",
    },
  })
);

// 3. Body parsers.
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// 4. Cookie parser.
app.use(cookieParser());

// 5. API routes.
app.use("/api/auth", AuthRoutes);
app.use("/api/user", UserRoutes);
app.use("/api/location", LocationRouter);
app.use("/api/staff", StaffRouter);
app.use("/api/technician", TechnicianRoute);
app.use("/api/feedback", FeedbackRouter);
app.use("/api/department", DepartmentRouter);
app.use("/api/complaint", ComplaintRouter);
app.use("/api/category", categoryRouter);
app.use("/api/addAttchment", AddAttchment);
app.use("/api/assignment", AsiignementRouter);

// 6. Test route.
app.get(
  "/test",
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const grantIdTokenResult = await getBkashIdToken();

      console.log(grantIdTokenResult);

      res.status(httpStatus.OK).json({
        success: true,
        message: "Welcome to City Complaint Management",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }
);

// 7. Basic route.
app.get("/", async (_req: Request, res: Response) => {
  res.status(httpStatus.OK).json({
    success: true,
    message: "Welcome to City Complaint Management",
  });
});

// 8. Error handlers must be last.
app.use(notFound);
app.use(globalErrorHandler);

export default app;
