import { logData000001 } from "./helpers";

export class Service1 {
    getData() {
        const data = { data: "case1", timestamp: new Date().toISOString() };
        return logData000001(data);
    }
}
