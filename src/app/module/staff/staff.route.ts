import { Router } from "express";
import { StaffController } from "./staff.controller";
import { upload } from "../../lib/multer";
import { auth } from "../../middleware/checkAuth";

const router = Router();


router.get("/",auth("CITY_ADMIN","ZONE_HEAD"), StaffController.getStaff);
router.post("/apply", upload.single("resume"), StaffController.applyStaff);
router.patch("/aproved/:id", auth("CITY_ADMIN"), StaffController.approvedStaff);
router.post("/createmultiplestaff",auth("CITY_ADMIN"),StaffController.createMultipleStaff);
router.delete("/:id",auth("CITY_ADMIN","ZONE_HEAD"), StaffController.deleteStaff);


export const StaffRouter = router;