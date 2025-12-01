import * as bcrypt from "bcryptjs";

/**
 * Хеширует пароль
 *
 * @param password - Пароль для хеширования
 * @returns Хешированный пароль
 */
export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 10);
};

/**
 * Сравнивает пароль с хешем
 *
 * @param password - Пароль для проверки
 * @param hash - Хеш для сравнения
 * @returns true если пароли совпадают
 */
export const comparePassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

