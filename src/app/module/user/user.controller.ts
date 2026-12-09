
import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { UserServices } from "./user.service";

const uploadProfileImage = catchAsync(
  async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "No file provided.",
      );
    }

    const userId = req.user?.userId;

    if (!userId) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "User not authenticated.",
      );
    }

    const result = await UserServices.uploadProfileImage(
      req.file.buffer,
      userId,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Profile image uploaded successfully.",
      data: result,
    });
  },
);

const getAllUsers = catchAsync(
  async (req: Request, res: Response) => {
    const result = await UserServices.getAllUsers();

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Users fetched successfully.",
      data: result,
    });
  },
);

const updateProfile = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "User not authenticated",
      );
    }

    const result = await UserServices.updateProfile(
      userId,
      req.body,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Profile updated successfully",
      data: result,
    });
  },
);

const changePassword = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "User not authenticated",
      );
    }

    const result = await UserServices.changePassword(
      userId,
      req.body,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Password changed successfully",
      data: result,
    });
  },
);

const deleteUser = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.params.id as string;
    const result = await UserServices.deleteUser(userId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "User deleted successfully.",
      data: result,
    });
  },
);

const multpleUser = catchAsync(
  async (req: Request, res: Response) => {
    const payload = req.body;
    const result = await UserServices.multpleUser(payload);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "All users created successfully.",
      data: result,
    });
  },
);

export const UserController = {
  uploadProfileImage,
  changePassword,
  updateProfile,
  multpleUser,
  getAllUsers,
  deleteUser,
};
