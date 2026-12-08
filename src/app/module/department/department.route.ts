import { auth } from './../../middleware/checkAuth';
import { Router } from "express";
import { DepartmentController } from "./department.controller";

const router = Router();


router.get("/",DepartmentController.getDepartment);
router.post("/",auth("CITY_ADMIN"),DepartmentController.createDepartment);
router.post("/multiple",auth("CITY_ADMIN"),DepartmentController.createMultipleDepartments);
router.patch("/:id",auth("CITY_ADMIN"),DepartmentController.updateDepartment);
router.delete("/:id",auth("CITY_ADMIN"),DepartmentController.deleteDepartment);

export const DepartmentRouter = router;