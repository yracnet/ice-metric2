import { DataTypes, Model } from "sequelize";
import type { CreationOptional, InferAttributes, InferCreationAttributes } from "sequelize";
import { sequelize } from "./sequelize";

export class EditLink extends Model<InferAttributes<EditLink>, InferCreationAttributes<EditLink>> {
    declare token: string;
    declare participantId: string;
    declare createdAt: string;
    declare usedAt: CreationOptional<string | null>;
}

export type EditLinkAttributes = InferAttributes<EditLink>;
export type EditLinkCreationAttributes = InferCreationAttributes<EditLink>;
export type EditLinkCreateInput = {
    token: string;
    participantId: string;
    createdAt: string;
    usedAt?: string | null;
};

EditLink.init(
    {
        token: {
            type: DataTypes.STRING,
            primaryKey: true,
        },
        participantId: {
            type: DataTypes.STRING,
            allowNull: false,
            references: {
                model: "participants",
                key: "id",
            },
            onUpdate: "CASCADE",
            onDelete: "CASCADE",
        },
        createdAt: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        usedAt: {
            type: DataTypes.STRING,
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: "EditLink",
        tableName: "edit_links",
        timestamps: false,
        indexes: [{ fields: ["participantId"] }],
    },
);
