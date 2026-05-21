import { Request, Response, NextFunction } from "express";
import { GenerateRequest } from "./file-generator.types";
import { fileGeneratorService } from "./file-generator.service";

class FileGeneratorController {
  // public generatePlaceholder(req: Request, res: Response, next: NextFunction) {
  //   try {
  //     res.status(200).json({ message: "file generated" });
  //   } catch (error) {
  //     next(error);
  //   }
  // }
  public async generateFile(req: Request, res: Response) {
    const requestData: GenerateRequest = req.body;
    const { id, type, sections, planVersionId } = requestData;
    const validTypes = ["doc", "ppt"];
    if (!id || !type || !sections || !Array.isArray(sections)) {
      return res.status(400).json({
        message:
          "Missing required parameters: 'id', 'type', and 'sections' are required.",
      });
    }
    if (!validTypes.includes(type)) {
      return res
        .status(400)
        .json({ message: 'Invalid document type. Must be "doc" or "ppt".' });
    }
    try {
      const fileUrl = await fileGeneratorService.generateAndSaveFile(
        requestData
      );
      res.status(200).json({
        success: true,
        url: fileUrl,
      });
    } catch (error: any) {
      console.error("An error occurred in the controller:", error);
      res
        .status(500)
        .json({ message: "Internal Server Error", error: error.message });
    }
  }
}

export const fileGeneratorController = new FileGeneratorController();
