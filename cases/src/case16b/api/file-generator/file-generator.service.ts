import {
  GenerationOptions,
  GeneratedFile,
  GenerateRequest,
} from "./file-generator.types";



export class FileGeneratorService {
  // public getGenerationMessage(): string {
  //   return "file generated";
  // }
  // public async generate(options: GenerationOptions): Promise<GeneratedFile> {

  //   const file: GeneratedFile = {
  //     path: `/tmp/generated/file.txt`,
  //     content: `Generated from template: `,
  //   };
  //   return file;
  // }

  public async generateAndSaveFile(data: GenerateRequest): Promise<string> {


    return "";
  }
}
export const fileGeneratorService = new FileGeneratorService();
