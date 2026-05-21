// fn→fn: validate calls isEmail and isName (private helpers)

const isEmail = (v: string) => /\S+@\S+/.test(v);
const isName = (v: string) => v.trim().length > 0;

export const validate = (email: string, name: string): boolean => {
    return isEmail(email) && isName(name);
};
