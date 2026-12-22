import bcrypt from "bcryptjs";

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const comparePassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);
export const hashPasscode = (plain: string) => bcrypt.hash(plain, 10);
export const comparePasscode = (plain: string, hash: string) => bcrypt.compare(plain, hash);
