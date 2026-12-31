# 02 — Quick Start

This page shows the minimal steps to get the project running locally.

Prerequisites:
- Node.js 22 LTS
- pnpm
- MongoDB instance (local or Atlas)

Steps:

```bash
git clone https://github.com/chanakkyachessacademy/chanakkyachessacademy.git chanakkya-chess-academy
cd chanakkya-chess-academy
cp .env.example .env
# Configure a local DATABASE_URL and a unique PAYLOAD_SECRET in .env first.
pnpm install
pnpm seed:academy
pnpm dev
```

Open `http://localhost:3000` and `http://localhost:3000/admin` for the admin UI.
