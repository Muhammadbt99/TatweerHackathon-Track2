// True when this file was started with "node scripts/<name>.js", not imported by a test.
// Both paths go through realpathSync, so symlinks (such as /tmp on a Mac) do not fool it.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function isMain(moduleUrl) {
	if (!process.argv[1]) return false;
	try {
		return realpathSync(fileURLToPath(moduleUrl)) === realpathSync(process.argv[1]);
	} catch {
		return false;
	}
}
