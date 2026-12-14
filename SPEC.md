# Review a change in test results

The browser reads two JSON arrays locally. Each file is limited to 1 MiB and 2,000 results. Match trimmed, unique names case-sensitively. Only passed and failed are valid statuses.

## Acceptance criteria

Changing passed to failed is a regression. The reverse is a fix. A new failure is added. A rename produces a removal and an addition. A duplicate name must produce a validation error. Search must preserve overall counts.

[Usage and limits](README.md) · [Security](SECURITY.md)
