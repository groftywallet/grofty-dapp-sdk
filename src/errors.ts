/**
 * Error model. Branch on `code`, never on `message` — wording changes between wallet releases,
 * codes do not.
 */

/** EIP-1193 codes. */
export const USER_REJECTED = 4001;
export const UNAUTHORIZED = 4100;
export const UNSUPPORTED_METHOD = 4200;
export const DISCONNECTED = 4900;
export const CHAIN_DISCONNECTED = 4901;

/** EIP-1474 / JSON-RPC codes. */
export const PARSE_ERROR = -32700;
export const INVALID_REQUEST = -32600;
export const METHOD_NOT_FOUND = -32601;
export const INVALID_PARAMS = -32602;
export const INTERNAL_ERROR = -32603;
export const INVALID_INPUT = -32000;
export const TRANSACTION_REJECTED = -32003;
export const LIMIT_EXCEEDED = -32005;

export const GROFTY_ERROR_CODES = {
  USER_REJECTED,
  UNAUTHORIZED,
  UNSUPPORTED_METHOD,
  DISCONNECTED,
  CHAIN_DISCONNECTED,
  PARSE_ERROR,
  INVALID_REQUEST,
  METHOD_NOT_FOUND,
  INVALID_PARAMS,
  INTERNAL_ERROR,
  INVALID_INPUT,
  TRANSACTION_REJECTED,
  LIMIT_EXCEEDED,
} as const;

export type GroftyErrorCode = (typeof GROFTY_ERROR_CODES)[keyof typeof GROFTY_ERROR_CODES] | number;

/** An RPC failure carrying a stable numeric code. */
export class GroftyRpcError extends Error {
  readonly code: GroftyErrorCode;
  readonly data?: unknown;

  constructor(message: string, code: GroftyErrorCode, data?: unknown) {
    super(message);
    this.name = 'GroftyRpcError';
    this.code = code;
    if (data !== undefined) {
      this.data = data;
    }
    // Keeps `instanceof` working when the package is consumed as transpiled CJS.
    Object.setPrototypeOf(this, GroftyRpcError.prototype);
  }
}

/** Raised when no Grofty provider could be found on the page. */
export class GroftyNotFoundError extends Error {
  constructor(message = 'Grofty Wallet was not found on this page.') {
    super(message);
    this.name = 'GroftyNotFoundError';
    Object.setPrototypeOf(this, GroftyNotFoundError.prototype);
  }
}

export function isGroftyRpcError(value: unknown): value is GroftyRpcError {
  return value instanceof GroftyRpcError;
}

/** True when the user explicitly declined the request. */
export function isUserRejection(value: unknown): boolean {
  return isGroftyRpcError(value) && value.code === USER_REJECTED;
}

/**
 * True when the wallet has no authority to serve the request yet — either the origin has not been
 * connected, or the user is signed out of the wallet. Both are recoverable by the user, which is
 * why they are worth telling apart from an internal fault.
 */
export function isUnauthorized(value: unknown): boolean {
  return isGroftyRpcError(value) && value.code === UNAUTHORIZED;
}

/** Normalizes anything thrown by a provider into a `GroftyRpcError`. */
export function toGroftyRpcError(value: unknown): GroftyRpcError {
  if (isGroftyRpcError(value)) {
    return value;
  }
  if (value && typeof value === 'object') {
    const record = value as { message?: unknown; code?: unknown; data?: unknown };
    const message = typeof record.message === 'string' ? record.message : 'Wallet request failed.';
    const code = typeof record.code === 'number' ? record.code : INTERNAL_ERROR;
    return new GroftyRpcError(message, code, record.data);
  }
  return new GroftyRpcError(typeof value === 'string' ? value : 'Wallet request failed.', INTERNAL_ERROR);
}
