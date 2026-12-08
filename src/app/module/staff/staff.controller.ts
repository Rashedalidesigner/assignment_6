import { Request, Response } from "express";
import httpStatus from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { StaffServices } from "./staff.service";

const getStaff = catchAsync(async (req: Request, res: Response) => {
  const result = await StaffServices.getStaff();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Staff retrieved successfully",
    data: result,
  });
});

const applyStaff = catchAsync(async (req: Request, res: Response) => {
  const payload = req.body;
  const resume = req.file?.buffer;

  if (!resume) {
    throw new Error("Resume file is required");
  }

  const result = await StaffServices.staffApplay(payload, resume);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Staff application submitted successfully",
    data: result,
  });
});

const approvedStaff = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id!;
  console.log(id)
  const {status} = req.body;
  const user = req.user!;
  const result = await StaffServices.ApproviedStaff(
    id as string,
    status,
    user
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Staff application updated successfully",
    data: result,
  });
});

const createMultipleStaff = catchAsync(async (req:Request,res:Response)=>{
  const result = await StaffServices.createMultipleStaff(req.body);

  sendResponse(res,{
    statusCode:201,
    success:true,
    message:"Multiple user create successfull",
    data:result
  })
})

const deleteStaff = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id!;
  const result = await StaffServices.deleteStaff(id as string);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Staff deleted successfully",
    data: result,
  });
});

export const StaffController = {
  getStaff,
  applyStaff,
  createMultipleStaff,
  approvedStaff,
  deleteStaff,
};