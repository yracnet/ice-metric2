
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";


export const rootPath = (name: string) => {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    return path.join(__dirname, '../..', name);
}

export const saveFile = (filePath: string, data: any) => {
    const dir = path.dirname(filePath);

    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    console.log(`Resultado guardado en: ${filePath}`);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const saveFileViewer = (data: any) => {
    const outputPath = path.join(__dirname, `../../packages/viewer/src/pages/main/graph-result.json`);
    saveFile(outputPath, data);
}