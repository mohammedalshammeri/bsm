import { customAlphabet } from 'nanoid';

const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const nanoid = customAlphabet(alphabet, 10);

export function generateOrderNumber(): string {
  return `BSM-${nanoid()}`;
}

export function generateApiKey(): string {
  const fullAlphabet = customAlphabet(
    '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
    32,
  );
  return `bsm_${fullAlphabet()}`;
}

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generateTrackingNumber(): string {
  return `TRK-${nanoid()}`;
}
