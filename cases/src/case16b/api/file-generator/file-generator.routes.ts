import { Router } from "express";
import { fileGeneratorController } from "./file-generator.controller";

const router = Router();

router.post("/generate-file", fileGeneratorController.generateFile);
export default router;
