/**
 * lib/logger.ts
 *
 * Lightweight structured logger for Zyntune server-side code.
 *
 * Rules:
 *  - logger.info()  → only logs in development (NODE_ENV !== 'production')
 *  - logger.warn()  → always logs (operational warnings)
 *  - logger.error() → always logs (real failures)
 *
 * In production, use Vercel's built-in log drain for console.error/warn output.
 * Debug-level info logs are suppressed to keep production logs clean.
 */

const IS_DEV = process.env.NODE_ENV !== 'production';

export const logger = {
  /** Debug-level: only visible in development */
  info(prefix: string, message: string, ...args: unknown[]) {
    if (IS_DEV) {
      console.log(`${prefix} ${message}`, ...args);
    }
  },

  /** Operational warnings: always logged */
  warn(prefix: string, message: string, ...args: unknown[]) {
    console.warn(`${prefix} ${message}`, ...args);
  },

  /** Errors: always logged */
  error(prefix: string, message: string, ...args: unknown[]) {
    console.error(`${prefix} ${message}`, ...args);
  },
};
