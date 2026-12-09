import { Router } from "express";
import { UserRole } from "../../../../prisma/schema/generated/prisma/enums";
import { upload } from "../../lib/multer";
import { auth } from "../../middleware/checkAuth";
import { UserController } from "./user.controller";

const router = Router();

router.patch(
	"/profile-image",
	auth(UserRole.CITY_ADMIN, UserRole.ZONE_HEAD, UserRole.STAFF, UserRole.CITIZEN,UserRole.TECHNICIAN,UserRole.FIELD_OFFICER),
	upload.single("profileImage"),
	UserController.uploadProfileImage,
);

router.patch(
  "/profile",
  auth(
    UserRole.CITY_ADMIN,
    UserRole.ZONE_HEAD,
    UserRole.STAFF,
    UserRole.CITIZEN,
    UserRole.TECHNICIAN,
    UserRole.FIELD_OFFICER,
  ),
  UserController.updateProfile,
);

router.patch(
  "/change-password",
  auth(
    UserRole.CITY_ADMIN,
    UserRole.ZONE_HEAD,
    UserRole.STAFF,
    UserRole.CITIZEN,
    UserRole.TECHNICIAN,
    UserRole.FIELD_OFFICER,
  ),
  UserController.changePassword,
);

router.post("/multipleUser",auth("CITY_ADMIN"),UserController.multpleUser);

router.get("/", auth(UserRole.CITY_ADMIN, UserRole.ZONE_HEAD), UserController.getAllUsers);
router.delete("/:id", auth(UserRole.CITY_ADMIN), UserController.deleteUser);

export const UserRoutes = router;
