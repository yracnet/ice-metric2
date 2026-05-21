import { logError } from "./log20";

// method→fn: save calls logError
// method→method: find calls this.parse
const store: Record<string, any> = {};

export class Repo20 {
    save(id: string, data: any) {
        store[id] = data;
        logError("saved " + id);
    }

    find(id: string) {
        return this.parse(store[id]);
    }

    private parse(raw: any) {
        return raw ?? null;
    }
}
