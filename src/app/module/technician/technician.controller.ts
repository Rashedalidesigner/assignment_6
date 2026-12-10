import { Result, Payload } from './../../../../prisma/schema/generated/prisma/internal/prismaNamespace';
import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { TechnicianService } from "./technician.service";
import { sendResponse } from "../../utils/sendResponse";
import httpStatus from "http-status";

const getTechnician = catchAsync(async (req: Request, res: Response) => {
  const technician = await TechnicianService.getTechnician();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "retrived all technician successfull",
    data: technician,
  });
});

const getTechnicianById = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const technician = await TechnicianService.getTechnicianById(
    id as unknown as string
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "retrive technician successfull",
    data: technician,
  });
});

const applayTechnician = catchAsync(async (req: Request, res: Response) => {
  const payload = req.body;
  console.log(payload);
  const result = await TechnicianService.applayTechnician(payload);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Applay Successfull",
    data: result,
  });
});

const approvedTechnician = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = req.params?.id as unknown as string;

  const result = await TechnicianService.approviedTechnician(id, user, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Technician Approvied",
    data: result,
  });
});

const multipleTechnician = catchAsync(async (req:Request,res:Response)=>{
  const payload = req.body;

  const result = await TechnicianService.createMultipleTechnician(payload);
  sendResponse(res,{
    statusCode:201,
    success:true,
    message:"All Technician created Successfull",
    data:result
  })
  
})


const changeZoneTechnician = catchAsync(async (req:Request,res:Response)=>{
  const {id} = req.params;
  const zodeId = req.body;
  const result = await TechnicianService.changeZoneTechnician(id as string,zodeId);
  sendResponse(res,{
    statusCode:200,
    success:true,
    message:"Zone Change Successfull",
    data:result
  })
})

const deleteTechnician = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const technician = await TechnicianService.deleteTechnician(
    id as unknown as string
  );
  res.status(200).json({
    success: true,
    message: "Technician Deleted Successfully",
    data: technician,
  });
});


export const TechnicianController = {
  getTechnician,
  getTechnicianById,
  multipleTechnician,
  applayTechnician,
  approvedTechnician,
  deleteTechnician,
  changeZoneTechnician,
};
