import { Router } from "express";
import { ComplaintController } from "./complaint.controller";
import { auth } from "../../middleware/checkAuth";
import { upload } from "../../lib/multer";

const router = Router();

router.get("/", ComplaintController.getComplaint);
router.post("/",auth("CITIZEN"), upload.single("image"), ComplaintController.createComplaint);
router.delete("/:id", ComplaintController.deleteComplaint);

export const ComplaintRouter = router;