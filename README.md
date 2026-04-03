# India Geo API Platform

This project is a monorepo containing a full-stack SaaS platform providing a REST API for India's complete village-level geographical data.

## 1. Environment Setup

If this is a fresh setup or clone, make sure you have installed the dependencies:
- For Backend: `cd backend && npm install`
- For Frontend: `cd frontend && npm install`

Ensure your `.env` files are configured in both `backend` and `data-import` with your NeonDB connection string:
`DATABASE_URL="postgresql://user:password@endpoint.neon.tech/neondb"`

## 2. Running the Project Locally

When you close and reopen VS Code, you'll need two terminals to run the platform locally.

### Terminal 1: Backend Developer Server
Open a new terminal in VS Code and run:
```bash
cd backend
npx prisma generate
node src/server.js
```
*Your backend API will now be listening on `http://localhost:3000`*

### Terminal 2: Frontend Dashboard Server
Open a **split terminal** (or a second terminal window) and run:
```bash
cd frontend
npm run dev
```
*Your frontend dashboard will now be available at `http://localhost:5173`*

---

## 3. Modifying the Schema

If you make changes to the `backend/prisma/schema.prisma` file, you need to sync the schema to the cloud and regenerate the client:
```bash
cd backend
npx prisma db push
npx prisma generate
```

## 4. Re-running the Data Importer (Python)
If you ever wipe your NeonDB and need to run the `.xls` data importer again:
```bash
cd data-import
source venv/bin/activate
python import_data.py
```
