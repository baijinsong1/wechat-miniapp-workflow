# Batch Mini Program Development

Use this workflow when several native mini programs share the same delivery process.

## Standardize

- same manifest schema
- same business-rule schema
- same verification commands
- same release gate
- same feature brief and launch checklist

## Keep Product Code Separate

Each application keeps its own:

- pages
- components
- cloud functions
- AppID and cloud environment
- business configuration values
- product design

Reusable workflow code remains independent and is installed or copied by the initializer.

## Recommended Branch Strategy

- `main`: deployable source
- `feat/<feature>`: feature work
- `release/<version>`: immutable submitted version

Avoid modifying a release branch after the code has been uploaded for review.

