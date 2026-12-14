# RunDiff

Find out which tests started failing between two runs. RunDiff compares local JSON reports by test name, groups changes and puts regressions first. The browser reads both files locally. The app has no backend, analytics or persistent storage.

![RunDiff comparing ten sample tests, with two regressions and one fix](docs/comparison.png)

## Try it locally

Use Node.js 22.14+ and npm. From the project root, run the following commands and open the local URL printed by Vite.

```sh
npm ci
npm run dev
```

The built-in example compares [baseline.json](examples/baseline.json) and [current.json](examples/current.json). Select **Regressions** to see two newly failing tests. Search for `coupon` to narrow the list to one. Filter totals always describe the full comparison.

Use **Load reports** to select your baseline and current files, then choose **Compare runs**. **Restore sample** returns to the example and clears the filters. Refreshing the page also resets the comparison.

## Input format

Each UTF-8 JSON file contains an array of up to 2,000 results and may be at most 1 MiB.

```json
[
  {"name": "checkout / apply coupon", "status": "passed"},
  {"name": "account / reset password", "status": "failed"}
]
```

Names must be non-empty strings, unique within each file after trimming surrounding whitespace. Matching is case-sensitive and independent of row order. Extra fields are ignored. Empty arrays are valid. Only the exact statuses `passed` and `failed` are supported. Convert other report formats before importing.

| Baseline | Current | Change |
| --- | --- | --- |
| Passed | Failed | Regression |
| Failed | Passed | Fixed |
| Absent | Either status | Added |
| Either status | Absent | Removed |
| Same status | Same status | Unchanged |

A new failing test counts as added. A test that failed twice is unchanged. Renaming a test counts as one removal and one addition.

## Verify

```sh
npm test
npm run build
npm run preview
```

Node's test runner exercises parsing, validation and matching in [src/diff.ts](src/diff.ts). The build type-checks the React app with TypeScript and bundles it into `dist/` with Vite. Preview serves that production build locally.
