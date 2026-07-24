import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Burns roughly the same time as a real comparison so that a missing account
 * and a wrong password are indistinguishable from response timing.
 */
const DUMMY_HASH = "$2b$12$8yGWzR1JVfHqXlHYIjkQ0ObTd2Yc7hM2QeJ6BhLpTF/1L0Zg1u4Iy";

export async function fakeVerify(plain: string): Promise<void> {
  await bcrypt.compare(plain, DUMMY_HASH);
}
