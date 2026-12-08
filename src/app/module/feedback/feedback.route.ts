import { auth } from './../../middleware/checkAuth';
import { Router } from "express";
import { DepartmentController } from "../department/department.controller";

const router = Router();


router.get("/",DepartmentController.getDepartment);
router.post("/",auth("CITIZEN"),DepartmentController.createDepartment);
router.delete("/:id",auth("CITIZEN"),DepartmentController.deleteDepartment);


export const FeedbackRouter = router;