import { Participant } from "../../../../db";
import type { ApiFunction } from "../../../../types";
import { validateRequestWithSchema } from "../../../../shared/zodMiddleware";
import {
    surveyGroupUpdateSchema,
    surveyIdParamsSchema,
    type ValidatedSurveyGroupUpdatePayload,
} from "./PUT.schema";
import type { SurveyIdParams } from "../id.schema";

const validateSurveyGroupUpdate = validateRequestWithSchema(
    {
        params: surveyIdParamsSchema,
        body: surveyGroupUpdateSchema,
    },
    "validatedSurveyGroupUpdate",
    { statusCode: 400 },
);

const updateSurveyGroupById: ApiFunction = async (_req, res) => {
    const validated = res.locals.validatedSurveyGroupUpdate as {
        params: SurveyIdParams;
        body: ValidatedSurveyGroupUpdatePayload;
    } | undefined;

    if (!validated) {
        res.status(500).json({ error: "No validated group payload found" });
        return;
    }

    const participantId = validated.params.id;
    const normalizedGroupName = validated.body.groupName;
    const normalizedParticipantName = validated.body.participantName;

    try {
        const participant = await Participant.findByPk(participantId);
        if (!participant) {
            res.status(404).json({ error: "Participant not found" });
            return;
        }

        await Participant.update(
            {
                groupName: normalizedGroupName || null,
                name: normalizedParticipantName || null,
            },
            { where: { id: participantId } },
        );

        res.status(200).json({
            participantId,
            groupName: normalizedGroupName,
            participantName: normalizedParticipantName,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update participant group";
        res.status(500).json({ error: message });
    }
};

export default [validateSurveyGroupUpdate, updateSurveyGroupById];
