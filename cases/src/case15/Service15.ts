import { trackRequest } from "./helpers15";

export class Service15 {
    logMiddleware(method: string, path: string) {
        return trackRequest({ method, path, timestamp: Date.now() });
    }
}
