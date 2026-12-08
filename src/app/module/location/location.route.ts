import { Router } from "express";
import { LocationController } from "./location.controller";
import { auth } from "../../middleware/checkAuth";

const router = Router();


router.get("/:id",LocationController.getLocationById);
router.get("/", LocationController.getLocation);
router.post("/",auth("CITY_ADMIN"), LocationController.createLocation);
router.post("/createMany",auth("CITY_ADMIN"), LocationController.createManyLocation);
router.patch("/:id",auth("CITY_ADMIN"), LocationController.updateLocation);
router.delete("/:id",auth("CITY_ADMIN"), LocationController.deleteLocation);


export const LocationRouter = router;