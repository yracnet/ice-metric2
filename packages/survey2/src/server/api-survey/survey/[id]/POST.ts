import type { ApiFunction } from "../../../types";

const methodNotAllowed: ApiFunction = (_req, res) => {
    res.status(405).json({
        error: "Method not allowed. Use PUT /api/survey/:id for updates.",
    });
};

export default methodNotAllowed;