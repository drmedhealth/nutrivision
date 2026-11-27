/**
 * Pre-commit checks on staged files (run by Husky).
 * Large changesets lint the whole project instead, which avoids the Windows
 * command-line length limit when hundreds of paths are staged.
 * `--no-warn-ignored`: staged files that ESLint ignores (e.g. public/sw.js)
 * must not trip --max-warnings=0.
 */
const MAX_FILES = 40;
const quote = (files) => files.map((f) => JSON.stringify(f)).join(" ");

const config = {
  "*.{ts,tsx,js,mjs}": (files) =>
    files.length > MAX_FILES
      ? ["eslint --fix --max-warnings=0", "prettier --write ."]
      : [
          `eslint --fix --max-warnings=0 --no-warn-ignored ${quote(files)}`,
          `prettier --write ${quote(files)}`,
        ],
  "*.{json,md,css,yml,yaml}": (files) =>
    files.length > MAX_FILES ? "prettier --write ." : `prettier --write ${quote(files)}`,
};

export default config;
