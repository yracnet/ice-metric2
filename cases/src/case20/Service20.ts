import { Repo20 } from "./repo20";
import { validate } from "./validate20";
import { logError, logInfo } from "./log20";

// method→fn: create calls validate, logError, logInfo
// method→method (cross-class): create calls repo.save; get calls repo.find

const repo = new Repo20();

export class Service20 {
    create(id: string, email: string, name: string) {
        if (!validate(email, name)) {
            logError("invalid input");
            return null;
        }
        logInfo("creating " + id);
        repo.save(id, { email, name });
        return { id };
    }

    get(id: string) {
        logInfo("getting " + id);
        return repo.find(id);
    }
}
