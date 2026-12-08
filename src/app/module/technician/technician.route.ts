import { Router } from "express";
import { TechnicianController } from "./technician.controller";
import { auth } from "../../middleware/checkAuth";

const router = Router();


router.get("/",auth("CITY_ADMIN","DEPARTMENT_STAFF","ZONE_HEAD"),TechnicianController.getTechnician);
router.get("/:id",auth("CITY_ADMIN","DEPARTMENT_STAFF","ZONE_HEAD"),TechnicianController.getTechnicianById);
router.post("/applay-technician",TechnicianController.applayTechnician);
router.post("/create-multiple-technician",auth("CITY_ADMIN","DEPARTMENT_STAFF","ZONE_HEAD"),TechnicianController.multipleTechnician);
router.patch("/approvied-technician/:id",auth("CITY_ADMIN","ZONE_HEAD","DEPARTMENT_STAFF"),TechnicianController.approvedTechnician);
router.patch("/change-zone/:id",auth("CITY_ADMIN","ZONE_HEAD","DEPARTMENT_STAFF"),TechnicianController.changeZoneTechnician);
router.delete("/:id",auth("CITY_ADMIN","DEPARTMENT_STAFF","ZONE_HEAD"),TechnicianController.deleteTechnician);

export const TechnicianRoute = router;