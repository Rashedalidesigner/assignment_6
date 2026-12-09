import { Router } from "express";
import { AssignmentController } from "./assignment.controller";
import { auth } from "../../middleware/checkAuth";

const router = Router();

router.get("/",AssignmentController.getAllAssignment);

router.post("/",auth("CITY_ADMIN","STAFF","ZONE_HEAD","FIELD_OFFICER"),AssignmentController.createAssignmet);

router.patch("/:id",auth("CITY_ADMIN","FIELD_OFFICER","STAFF","ZONE_HEAD","TECHNICIAN"),AssignmentController.updateAssignment);

router.delete("/:id",auth("CITY_ADMIN","FIELD_OFFICER","STAFF"),AssignmentController.deleteAssignment);

export const AsiignementRouter = router;