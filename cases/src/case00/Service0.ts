import { trackRequest00 } from "./helpers0";
import default0 from "./Default0"
export class Service0 {
    logMiddleware(method: string, path: string) {
        default0();
        return trackRequest00({ method, path, timestamp: Date.now() });
    }
}
