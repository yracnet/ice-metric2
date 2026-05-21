const validate = (req, res, next) => {
    next();
}
const get = (req, res) => {
    res.json({ name: "ok" });
}
export default [validate, get];