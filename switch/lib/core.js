export function check(ok, code = 'INVALID_ARGUMENT') {
    if (!ok)
        throw new Error(code);
}
function visit(v, seen) {
    if (v === null || typeof v === 'boolean')
        return;
    if (typeof v === 'number')
        return check(Number.isFinite(v));
    if (typeof v === 'string')
        return check(v.isWellFormed());
    check(typeof v === 'object' && !seen.has(v));
    const list = Array.isArray(v);
    check(list ? Object.keys(v).length === v.length : Object.getPrototypeOf(v) === Object.prototype);
    seen.add(v);
    for (const key of Reflect.ownKeys(v)) {
        if (list && key === 'length')
            continue;
        check(typeof key === 'string' && key.isWellFormed());
        const member = Object.getOwnPropertyDescriptor(v, key);
        check(member?.enumerable && Object.hasOwn(member, 'value'));
        if (list)
            check(String(+key) === key && Number.isInteger(+key) && +key >= 0 && +key < v.length);
        visit(member.value, seen);
    }
    seen.delete(v);
}
export function data(v) { visit(v, new Set()); }
export function validateIntent(v) {
    data(v);
    check(v && typeof v === 'object' && !Array.isArray(v) && Object.hasOwn(v, 'name')
        && typeof v.name === 'string' && Object.keys(v).every(k => k === 'name' || k === 'payload'));
}
export function equal(a, b) {
    if (a === b)
        return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object')
        return false;
    if (Array.isArray(a))
        return Array.isArray(b) && a.length === b.length && a.every((x, i) => equal(x, b[i]));
    return !Array.isArray(b) && Object.keys(a).length === Object.keys(b).length
        && Object.keys(a).every(k => Object.hasOwn(b, k) && equal(a[k], b[k]));
}
