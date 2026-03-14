declare module "bun" {
  interface Env {
    DATABASE_URL?: string;
    REDIS_URL?: string;
  }
}

declare var console: Console;
declare var process: {
  env: Record<string, string | undefined>;
};

declare function setTimeout(callback: (...args: unknown[]) => void, ms?: number): number;
declare function setInterval(callback: (...args: unknown[]) => void, ms?: number): number;
declare function clearTimeout(id: number): void;
declare function clearInterval(id: number): void;

interface Console {
  log(...data: unknown[]): void;
  error(...data: unknown[]): void;
  warn(...data: unknown[]): void;
  info(...data: unknown[]): void;
  debug(...data: unknown[]): void;
}
