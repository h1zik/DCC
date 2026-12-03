/**
 * Kode error login yang dibaca form login di client. Dipisah dari
 * `src/lib/auth.ts` (yang menyeret Prisma + bcrypt) agar aman diimpor
 * komponen client.
 */
export const ACCOUNT_DEACTIVATED_CODE = "account_deactivated";
