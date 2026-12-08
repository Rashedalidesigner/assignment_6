import { Router } from "express";
import { attachmentController } from "./attachment.controller";
import { auth } from "../../middleware/checkAuth";
import { upload } from "../../lib/multer";

const router = Router();

router.post("/", auth("CITIZEN"), upload.single("image") ,attachmentController.createAttachment);

export const AddAttchment = router;