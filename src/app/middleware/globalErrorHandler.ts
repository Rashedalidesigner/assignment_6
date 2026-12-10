
import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { Prisma } from "../../../prisma/schema/generated/prisma/client";
import config from "../config";
import { AppError } from "../utils/AppError";

export const globalErrorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  const isDevelopment = config.node_env === "development";

  let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;
  let errorMessage = "Something went wrong. Please try again later.";
  let errorName = "InternalServerError";

  // Prisma validation error
  if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = httpStatus.BAD_REQUEST;
    errorMessage = "Invalid input. Please check the provided fields.";
    errorName = "ValidationError";
  }

  // Prisma known request error
  else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    errorName = "PrismaError";

    switch (err.code) {
      case "P2002": {
        statusCode = httpStatus.CONFLICT;

        const target = err.meta?.target;
        const targetText = Array.isArray(target)
          ? target.join(",").toLowerCase()
          : String(target ?? "").toLowerCase();

        if (targetText.includes("email")) {
          errorMessage = "This email is already registered.";
        } else if (targetText.includes("phone")) {
          errorMessage = "This phone number is already registered.";
        } else {
          errorMessage = "This record already exists.";
        }
        break;
      }

      case "P2003":
        statusCode = httpStatus.BAD_REQUEST;
        errorMessage = "Foreign key constraint failed.";
        break;

      case "P2025":
        statusCode = httpStatus.NOT_FOUND;
        errorMessage = "Requested record was not found.";
        break;

      default:
        statusCode = httpStatus.INTERNAL_SERVER_ERROR;
        errorMessage = "A database operation failed.";
    }
  }

  // Prisma initialization error
  else if (err instanceof Prisma.PrismaClientInitializationError) {
    errorName = "DatabaseConnectionError";

    if (err.errorCode === "P1000") {
      statusCode = httpStatus.INTERNAL_SERVER_ERROR;
      errorMessage = "Database authentication failed.";
    } else if (err.errorCode === "P1001") {
      statusCode = httpStatus.SERVICE_UNAVAILABLE;
      errorMessage = "Database server is unavailable.";
    } else {
      errorMessage = "Database connection failed.";
    }
  }

  // Prisma unknown request error
  else if (err instanceof Prisma.PrismaClientUnknownRequestError) {
    statusCode = httpStatus.INTERNAL_SERVER_ERROR;
    errorName = "DatabaseError";
    errorMessage = "An unexpected database error occurred.";
  }

  // Custom application error
  else if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorMessage = err.message;
    errorName = err.name || "AppError";
  }

  // Standard JavaScript error
  else if (err instanceof Error) {
    errorMessage = err.message;
    errorName = err.name;
  }

  // Log errors
  if (isDevelopment) {
    console.error("Development Error:", err);
  } else {
    console.error("Production Error:", {
      name: errorName,
      statusCode,
      message: errorMessage,
    });
  }

  // Response
  return res.status(statusCode).json({
    success: false,
    statusCode,

    name: isDevelopment
      ? errorName
      : statusCode >= 500
        ? "InternalServerError"
        : "RequestError",

    message: errorMessage,

    ...(isDevelopment && {
      error: err,
      stack: err instanceof Error ? err.stack : undefined,
    }),
  });
};
