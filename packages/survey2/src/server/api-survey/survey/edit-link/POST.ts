import { randomUUID } from "node:crypto";
import { EditLink, Participant } from "../../../db";
import type { EditLinkCreateInput } from "../../../db";
import type { ApiFunction } from "../../../types";

const createEditLink: ApiFunction = async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const participantId =
        typeof body.participantId === "string" ? body.participantId.trim() : "";

    if (!participantId) {
        res.status(400).json({ error: "participantId is required" });
        return;
    }

    try {
        const participant = await Participant.findByPk(participantId);
        if (!participant) {
            res.status(404).json({ error: "Participant not found" });
            return;
        }

        const token = randomUUID().replace(/-/g, "");
        const link: EditLinkCreateInput = {
            token,
            participantId,
            createdAt: new Date().toISOString(),
        };
        await EditLink.create(link);

        res.status(201).json({ editToken: token, participantId });
    } catch (error) {
        const message =
            error instanceof Error ? error.message : "Failed to create edit link";
        res.status(500).json({ error: message });
    }
};

export default createEditLink;
