# FoodOrder Setup Guide

## 1. Prerequisites

- Node.js 20+ (verified on v24.19.0)
- npm 10+ (verified on 11.17.0; on Windows PowerShell with restricted execution policy, use `npm.cmd`)
- PostgreSQL 16+ (local PostgreSQL 18 detected on port 5432, or Neon PostgreSQL)

## 2. Environment Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your PostgreSQL credentials and JWT secret:

```env
NODE_ENV=development
PORT=5000
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/foodorder?schema=public"
JWT_SECRET="replace-this-with-a-strong-secret-at-least-32-chars"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:5173"
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_APP_NAME=FoodOrder
```

## 3. Database Setup & Migrations

Ensure the `foodorder` database exists in PostgreSQL, then run:

```powershell
cd backend
npm.cmd run prisma:generate
npm.cmd run prisma:migrate -- --name init
```

## 4. Running Locally

Backend:

```powershell
cd backend
npm.cmd run dev
```

Frontend:

```powershell
cd frontend
npm.cmd run dev
```

## 5. Verification Commands

Backend:

```powershell
cd backend
npm.cmd run prisma:validate
npm.cmd run lint
npm.cmd test
```

Frontend:

```powershell
cd frontend
npm.cmd run lint
npm.cmd test
npm.cmd run build
```
