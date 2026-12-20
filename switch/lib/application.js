import { check, data } from '../lib/core.js';
export function defineApplication(def) {
    const { id, init, apply, effect = () => null, snapshot = structuredClone, restore = structuredClone, describe = () => ({}) } = def;
    const keys = Object.keys(def.projections ?? {});
    check(typeof id === 'string' && id.length && keys.length &&
        keys.every(k => k && typeof def.projections[k] === 'function') &&
        [init, apply, effect, snapshot, restore, describe].every(fn => typeof fn === 'function'), 'INVALID_APPLICATION');
    const projections = Object.freeze({ ...def.projections });
    return Object.freeze({
        id, init, apply, projections, effect, snapshot, restore, describe, defaultKey: keys[0],
        read(state, key) {
            check(Object.hasOwn(projections, key), 'UNKNOWN_PROJECTION');
            const value = projections[key](state);
            data(value);
            return structuredClone(value);
        }
    });
}
