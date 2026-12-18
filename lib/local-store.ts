import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const writeQueues = new Map<string, Promise<void>>();

function resolveDataFile(fileName: string): string {
  return path.join(DATA_DIR, fileName);
}

export function readJsonFile<T>(fileName: string, fallback: T): T {
  const filePath = resolveDataFile(fileName);
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

export async function updateJsonFile<T, R>(
  fileName: string,
  fallback: T,
  update: (current: T) => Promise<{ value: T; result: R }> | { value: T; result: R },
): Promise<R> {
  const filePath = resolveDataFile(fileName);
  const previous = writeQueues.get(filePath) ?? Promise.resolve();
  let release: () => void = () => undefined;
  const currentQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  writeQueues.set(filePath, previous.then(() => currentQueue));

  await previous;
  try {
    const current = readJsonFile(fileName, fallback);
    const { value, result } = await update(current);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const temporaryPath = `${filePath}.${randomUUID()}.tmp`;
    fs.writeFileSync(temporaryPath, JSON.stringify(value, null, 2), "utf8");
    fs.renameSync(temporaryPath, filePath);
    return result;
  } finally {
    release();
  }
}
