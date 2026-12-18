<img width="512" height="512" alt="clanker" src="https://github.com/user-attachments/assets/1c0e8d6e-496f-4020-b146-e5f996dda582" />

# Nemo-Clanker

A small Slack bot made for Advent YSWS. It welcomes people, knows a little too much lore, shares games, and doesn't keep track of coding time because that was too hard to implement.

## Features

- **Welcome messages**: Automatically responds when someone joins the configured channel.
- **YouTube lore**: Responds to `youtube lore` and `nemo's youtube`.
- **Blue bucket lore**: Responds to `blue bucket lore`, `bucket lore`, and `nemo's bucket lore`.
- **Random game**: `/randomgame` picks one of my game and posts it in Slack.
- **Hackatime tracking**: Tracks daily coding time across all projects and sends a notification for every completed hour. Uses India Standard Time and remembers notified milestones across restarts. (Broken doesn't work I am sorry hackatime configuration is just too hard and I wanna sleep)

## Commands

| Command | Description |
| --- | --- |
| `/randomgame` | Posts a randomly selected game. |

Welcome messages and lore responses work automatically.

## How it works

Nemo Clanker runs as a Slack app using Slack Bolt. It listens for channel join events, messages matching its lore keywords, and slash commands.

The random game feature selects from a list of games defined in the source code.

(Broken) Hackatime connects through OAuth. The bot checks total coding time for the current day every 60 seconds. When another full hour is reached, it sends a Slack notification and saves the milestone to prevent duplicate notifications.

## Tech stack

- TypeScript
- Node.js
- Slack Bolt
- Hackatime API
- OAuth 2.0
- dotenv
- systemd

## Setup

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root:

```env
SLACK_BOT_TOKEN=
SLACK_SIGNING_SECRET=
CHANNEL_ID=
PORT=3000

HACKATIME_CLIENT_ID=
HACKATIME_CLIENT_SECRET=
HACKATIME_REDIRECT_URI=
```

Build and start:

```bash
npm run build
npm start
```

## Deployment

The bot runs on Hack Club Nest as a systemd service.
After pushing changes to the repository, update the server:

```bash
cd ~/Nemo-Clanker
git pull
npm run build
systemctl restart welcomer
```

## Project structure

```text
Nemo-Clanker/
├── src/
│   └── index.ts
├── .env
├── package.json
└── tsconfig.json
```

`.env` and `.hackatime.json` contain private configuration or account data and should not be committed.
