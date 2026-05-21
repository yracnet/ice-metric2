import { logData000001, logData000002 } from "./helpers";

export class Service1 {
    getData() {
        const data = { data: "case1", timestamp: new Date().toISOString() };
        return logData000001(data);
    }
    getData2() {
        const data = { data: "case1", timestamp: new Date().toISOString() };
        return logData000002(data);
    }
    getData3() {
        const data = { data: "case1", timestamp: new Date().toISOString() };
        return logData000001(data);
    }
    getData4() {
        const data = { data: "case1", timestamp: new Date().toISOString() };
        return logData000002(data);
    }
}
