import { readFileSync } from "node:fs";
import ini from "ini";

const config = ini.parse(readFileSync(new URL("./config.ini", import.meta.url), "utf8"));
export const port = config.server?.port || 3000;
