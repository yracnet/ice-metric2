import { DataTypes, Model } from "sequelize";
import type { InferAttributes, InferCreationAttributes } from "sequelize";
import { sequelize } from "./sequelize";

export class Answer extends Model<InferAttributes<Answer>, InferCreationAttributes<Answer>> {
    declare id: string;
    declare participantId: string;
    declare questionId: string;
    declare answer: string;
}

export type AnswerAttributes = InferAttributes<Answer>;
export type AnswerCreationAttributes = InferCreationAttributes<Answer>;
export type AnswerCreateInput = {
    id: string;
    participantId: string;
    questionId: string;
    answer: string;
};

Answer.init(
    {
        id: {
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
        questionId: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        answer: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
    },
    {
        sequelize,
        modelName: "Answer",
        tableName: "answers",
        timestamps: false,
        indexes: [{ fields: ["participantId"] }, { fields: ["questionId"] }],
    },
);
