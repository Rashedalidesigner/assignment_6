
import { Router } from "express";
import { ComplaintController } from "./complaint.controller";
import { auth } from "../../middleware/checkAuth";
import { upload } from "../../lib/multer";

const router = Router();

// Only logged-in citizens can access their own complaints
router.get(
  "/my-complaints",
  auth("CITIZEN"),
  ComplaintController.getMyComplaints
);

// Existing complaint routes
router.get(
  "/",
  auth(
    "CITY_ADMIN",
    "CITIZEN",
    "FIELD_OFFICER",
    "STAFF",
    "TECHNICIAN",
    "ZONE_HEAD"
  ),
  ComplaintController.getComplaint
);

router.post(
  "/",
  auth("CITIZEN"),
  upload.single("image"),
  ComplaintController.createComplaint
);

router.delete("/:id", ComplaintController.deleteComplaint);

export const ComplaintRouter = router;
