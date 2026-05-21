import { Router } from "express";
import { handler16a, handler16b } from "./handler16";

const router16 = Router();

router16.get("/r16a", handler16a);
router16.get("/r16b", handler16b);

export default router16;