
import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import httpStatus from "http-status";
import { ComplaintServices } from "./complaint.service";
import { AppError } from "../../utils/AppError";

const getComplaint = catchAsync(
  async (req: Request, res: Response) => {
    const { userId, role } = req.user!;

    const result = await ComplaintServices.getComplaint(
      userId,
      role
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Complaint retrieved successfully",
      data: result,
    });
  }
);

// Get complaints belonging only to the authenticated citizen
const getMyComplaints = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "You are not authenticated."
      );
    }

    const result = await ComplaintServices.getMyComplaints(
      userId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Your complaints retrieved successfully",
      data: result,
    });
  }
);

const createComplaint = catchAsync(
  async (req: Request, res: Response) => {
    const id = req.user?.userId;

    if (!id) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "You are not authenticated."
      );
    }

    const payload = req.body;

    if (!req.file) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "No file provided."
      );
    }

    const result = await ComplaintServices.createComplaint(
      id,
      payload,
      req.file.buffer
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Complaint created successfully",
      data: result,
    });
  }
);

const deleteComplaint = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const result = await ComplaintServices.deleteComplaint(
      id as string
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Complaint deleted successfully",
      data: result,
    });
  }
);

export const ComplaintController = {
  getComplaint,
  getMyComplaints,
  createComplaint,
  deleteComplaint,
};
