# Releasing

Releases are built and published on GitHub by the Release workflow.
A release contains a packaged Chrome MV3 extension that users can download, unzip, and load unpacked.
The version in `package.json` is the single source of truth for the release version.

## Prerequisites

- Push access to the `main` branch and permission to create tags.
- The `package.json` version already updated for the release.
- A clean working tree on `main`.

## Cut a release

1. Update `version` in [`package.json`](../package.json) using semantic versioning.
2. Commit the version bump to `main`.
3. Tag the commit with a matching `v` prefix and push the tag:

   ```sh
   git tag v0.2.0
   git push origin v0.2.0
   ```

The tag must match the `package.json` version or the workflow fails before publishing.

## What the workflow does

Pushing a `v*` tag starts [`.github/workflows/release.yml`](../.github/workflows/release.yml), which:

1. Installs dependencies with `npm ci`.
2. Verifies that the tag matches `package.json`.
3. Runs `npm run check` (Prettier, TypeScript, ESLint, and Vitest).
4. Builds and zips the extension with `npm run package`.
5. Uploads `ao3-history-scraper-v<version>-chrome.zip` and its SHA-256 checksum to a GitHub Release.
6. Generates release notes from merged pull requests.
7. Marks the release as a prerelease when the version contains a hyphen, such as `0.2.0-beta.1`.

The Release workflow needs the repository's built-in `GITHUB_TOKEN` with write access to contents, which the workflow requests through `permissions: contents: write`.
No extra repository secrets are required.

## Continuous integration

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs `npm run check` and `npm run build` on every push to `main` and on every pull request.
This catches formatting, type, lint, and test failures before a tag is created.

## Install a release build

1. Download `ao3-history-scraper-v<version>-chrome.zip` from the [Releases page](https://github.com/Anlanther/ao3-history-scraper/releases).
2. Unzip the archive.
3. Open `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked**.
4. Select the unzipped folder.

Optionally verify the download against the published `.sha256` file.

## Chrome Web Store

GitHub Releases are the primary download channel.
Publishing to the Chrome Web Store is optional and remains a manual or separately automated step because it requires a Chrome Web Store developer account, a store listing, a privacy policy, and review by Google.
The release zip is the same artifact you would upload there.
