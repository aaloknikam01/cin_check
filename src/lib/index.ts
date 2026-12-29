/** Public API of the validation engine. UI code should import from here only. */
export { decodeCIN, getCompanyType, getStateInfo, getStateName, validateCIN } from './cin';
export { validateLLPIN } from './llpin';
export {
  detectIdentifierType,
  splitIdentifiers,
  validateBatch,
  validateIdentifier,
} from './validator';
export { CIN_LENGTH, CIN_SEGMENTS, MAX_INPUT_LENGTH } from './constants';
export type * from '../types/validation';
