# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express POS and Khata ledger app. `server.js` configures Express and mounts the API; `config.js` holds shop, tax, coupon, and inventory settings. API handlers live in `routes/`, business logic and JSON persistence in `lib/`, and the browser interface in `public/` (`index.html`, `js/`, and `css/`). `data/db.json` is the local application dataset; `docs/architecture.svg` diagrams the system. There is no separate test directory or test suite in the current tree.

## Build, Test, and Development Commands

- `npm start` runs `node server.js` and starts the app on `PORT` or port 3000.
- `npm test` currently exits with `Error: no test specified`; it does not run tests.

There is no build or lint script. Dependencies are declared in `package.json`; install them using the repository's normal team setup before running locally.

## Coding Style & Naming Conventions

Match the existing JavaScript style: CommonJS `require`/`module.exports`, two-space indentation, semicolons, and single-quoted strings. Use lowercase file names such as `inventory.js`; route handlers use Express router methods, while library functions are exported by name (for example, `inventory.check`). Keep HTTP parsing and responses in `routes/` and reusable business rules in `lib/`. Preserve the app's existing callback style unless a change deliberately updates the surrounding code.

## Testing Guidelines

No test framework, test files, or coverage requirements are present. For changes to order, stock, pricing, tax, or Khata logic, add focused tests when introducing a test setup; cover success and rejection cases, especially stock boundaries and cancellation effects. Do not treat `npm test` as validation until its placeholder is replaced.

## Commit & Pull Request Guidelines

Recent history uses short, lowercase, descriptive subjects (for example, `support hsn gst slabs and coupon maxDiscount caps`); no strict prefix convention is evident. Keep commits focused and describe the behavior changed. Pull requests should explain the user-visible change, list affected routes or modules, include verification performed, and provide screenshots for browser UI changes. Call out any changes to the sample JSON data or configuration.

## Security & Data Handling

Do not commit real customer, payment, or business data. `data/db.json` is mutable runtime data; preserve its structure and avoid unrelated edits. Keep credentials out of source control: `config.js` currently contains a hard-coded admin key, so new secrets should come from environment configuration.
