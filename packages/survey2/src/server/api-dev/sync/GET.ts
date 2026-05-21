import { basename, join } from "node:path";
import { copyFile, mkdir, stat } from "node:fs/promises";
import { sequelize } from "../../db";
import { dataDir, sqliteStoragePath } from "../../db/sequelize";
import type { ApiFunction } from "../../types";

const timestamp = () => new Date().toISOString().replace(/[:.]/g, "-");

const backupCurrentDatabase = async () => {
    const backupsDir = join(dataDir, "backups");
    const fileInfo = await stat(sqliteStoragePath);
    if (!fileInfo.isFile()) {
        return null;
    }

    await mkdir(backupsDir, { recursive: true });
    const backupName = `${basename(sqliteStoragePath, ".sqlite")}-${timestamp()}.sqlite`;
    const backupPath = join(backupsDir, backupName);
    await copyFile(sqliteStoragePath, backupPath);
    return backupPath;
};

const forceSync: ApiFunction = async (_req, res) => {
    let backupPath: string | null = null;
    let backupError: string | null = null;

    try {
        try {
            backupPath = await backupCurrentDatabase();
        } catch (error) {
            backupError = error instanceof Error ? error.message : "Backup failed";
        }

        await sequelize.authenticate();
        await sequelize.sync({ force: true });

        res.status(200).json({
            ok: true,
            message: "SQLite schema synchronized with force=true",
            backupPath,
            backupError,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to force sync";
        res.status(500).json({
            ok: false,
            error: message,
            backupPath,
            backupError,
        });
    }
};

export default forceSync;
