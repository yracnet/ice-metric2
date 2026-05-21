
import a from "./Default0x";

const f1x = () => {
    a[1]();
}

export default () => {
    console.log("Mi code");
    a[0]();
    f1x();
} 