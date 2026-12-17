# Discord Experiments Checker (DEC)

> **Archived project** — A Node.js utility for creating Discord guilds until they land in a target experiment rollout bucket (via MurmurHash3), originally created in April 2024. Kept here for archival and reference purposes; no longer maintained.

## Installation

Install Node.js, then install dependencies:

```bash
npm install
```

Copy `.env.example` to `.env` and fill in your bot token and timeout (in minutes).

## Usage

```bash
npm run create [experiment id]
npm run multiple [experiment ids...]
npm run transfer [guild id] [user id]
npm run leave [guild id]
npm run delete [guild id]
npm run list
```

## Screenshots

![First screenshot](screenshots/first.png)
![Second screenshot](screenshots/second.png)

## License

[MIT](LICENSE)
