import { sequelize } from "./sequelize";
import { Participant } from "./Participant";
import { Answer } from "./Answer";
import { EditLink } from "./EditLink";
export type { ParticipantAttributes, ParticipantCreationAttributes } from "./Participant";
export type { AnswerAttributes, AnswerCreationAttributes } from "./Answer";
export type { EditLinkAttributes, EditLinkCreationAttributes } from "./EditLink";
export type { ParticipantCreateInput } from "./Participant";
export type { AnswerCreateInput } from "./Answer";
export type { EditLinkCreateInput } from "./EditLink";

export { sequelize, Participant, Answer, EditLink };
