import { DataTypes, Model } from "sequelize";
import type { CreationOptional, InferAttributes, InferCreationAttributes } from "sequelize";
import { sequelize } from "./sequelize";

export class Participant extends Model<InferAttributes<Participant>, InferCreationAttributes<Participant>> {
    declare id: string;
    declare name: CreationOptional<string | null>;
    declare groupName: CreationOptional<string | null>;
    declare createdAt: CreationOptional<string | null>;
    declare deviceCode: CreationOptional<string | null>;
}

export type ParticipantAttributes = InferAttributes<Participant>;
export type ParticipantCreationAttributes = InferCreationAttributes<Participant>;
export type ParticipantCreateInput = {
    id: string;
    name?: string | null;
    groupName?: string | null;
    createdAt?: string | null;
    deviceCode?: string | null;
};

Participant.init(
    {
        id: {
            type: DataTypes.STRING,
            primaryKey: true,
            allowNull: false,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        groupName: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        createdAt: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        deviceCode: {
            type: DataTypes.STRING,
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: "Participant",
        tableName: "participants",
        timestamps: false,
    },
);
