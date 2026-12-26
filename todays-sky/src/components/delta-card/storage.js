// Birth details live only in this browser (localStorage) and are never sent anywhere.
import { KEYS, readJSON, readString, removeKey, writeJSON } from '../../core/storage.js';
import { validateBirth } from '../../engine/delta/natal.js';

export function loadBirth() {
  if (!readString(KEYS.birth)) return null;
  const birth = readJSON(KEYS.birth);
  try {
    return validateBirth(birth).ok ? birth : null;
  } catch {
    return null;
  }
}

export function saveBirth(birth) {
  return writeJSON(KEYS.birth, birth);
}

export function clearBirth() {
  removeKey(KEYS.birth);
}
