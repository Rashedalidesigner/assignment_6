import { Payload } from './../../../../prisma/schema/generated/prisma/internal/prismaNamespace';
import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import httpStatus from "http-status";
import { DepartmentServices } from "./department.service";


const getDepartment = catchAsync(async (req:Request,res:Response)=>{
    const result = await DepartmentServices.getDepartment();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Department retrieved successfully",
    data: result,
  });
})
const createDepartment = catchAsync(async (req:Request,res:Response)=>{
    const result = await DepartmentServices.createDepartment(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Department created successfully",
    data: result,
  });
});

const createMultipleDepartments = catchAsync(async (req:Request,res:Response)=>{
  const Payload = req.body;
  const result = await DepartmentServices.createMultipleDepartments(Payload);
  sendResponse(res,{
    statusCode:201,
    success:true,
    message:"All Department are Created",
    data:result
  })
})
const updateDepartment = catchAsync(async (req:Request,res:Response)=>{
    const id = req.params?.id;
    const result = await DepartmentServices.updateDepartment(req.body, id as unknown as string);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Department updated successfully",
    data: result,
  });
});

const deleteDepartment = catchAsync(async (req:Request,res:Response)=>{
    const id = req.params?.id;
    const result = await DepartmentServices.deleteDepartment(id as unknown as string);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Department deleted successfully",
    data: result,
  });
})


export const DepartmentController = {
    getDepartment,
    createDepartment,
    createMultipleDepartments,
    updateDepartment,
    deleteDepartment
}