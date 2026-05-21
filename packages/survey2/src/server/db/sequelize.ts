import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { Sequelize } from "sequelize";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
export const dataDir = resolve(__dirname, "../../../data2");
export const sqliteStoragePath = resolve(dataDir, "survey.sqlite");

export const sequelize = new Sequelize({
    dialect: "sqlite",
    storage: sqliteStoragePath,
    logging: false,
});
