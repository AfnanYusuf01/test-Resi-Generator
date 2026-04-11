# Invoice Generator - Fleet & Logistics

Aplikasi web berbasis wizard (multi-step) untuk mencatat pembuatan Resi Pengiriman dan meng-generate Invoice.

## Tech Stack

### Frontend
- **Framework**: Next.js 14 (Pages Router)
- **Language**: TypeScript (Strict Mode)
- **State Management**: Zustand (with persist middleware)
- **Data Fetching**: TanStack React Query v5
- **Styling**: TailwindCSS
- **HTTP Client**: Axios (with JWT Interceptors)

### Backend
- **Language**: Go (Golang)
- **Framework**: Go Fiber v2
- **ORM**: GORM
- **Database**: PostgreSQL
- **Auth**: JWT (JSON Web Token)

## Quick Start (Docker)

### Prerequisites
- Docker & Docker Compose installed

### Run the Application

```bash
# Clone the repository
git clone <repository-url>
cd test

# Start all services (zero-setup)
docker-compose up --build
```

Aplikasi akan berjalan di:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8080
- **Database**: localhost:5432

### Demo Credentials

| Username | Password   | Role   |
|----------|------------|--------|
| admin    | admin123   | Admin  |
| kerani   | kerani123  | Kerani |

## Features

### Authentication
- JWT-based authentication
- Token stored in cookies (js-cookie)
- Axios interceptors auto-attach Bearer token
- Role-based access: Admin & Kerani

### Multi-Step Wizard
1. **Step 1 - Data Klien**: Input nama pengirim, alamat, dan nama penerima
2. **Step 2 - Data Barang**: Tabel dinamis dengan pencarian kode barang (debounce 500ms)
3. **Step 3 - Review & Cetak**: Ringkasan data, submit, dan cetak invoice

### State Persistence
- Data form tersimpan di Zustand persist (localStorage)
- Refresh browser (F5) tidak menghilangkan data
- Tidak ada error "Hydration failed"

### Debounce & Race Condition
- Pencarian kode barang menggunakan debounce 500ms
- AbortController menangani race condition
- Hanya respons terakhir yang memperbarui UI

### Role-Based Payload
- **Admin**: Semua data terkirim (termasuk harga & total)
- **Kerani**: Harga & total dihapus dari payload sebelum dikirim ke API

### Zero-Trust Backend
- Backend **TIDAK** mempercayai harga dari frontend
- Semua harga di-query ulang dari tabel Master Item
- Grand total dihitung ulang di backend

### ACID Transaction
- `db.Transaction()` GORM untuk insert atomik
- Insert Header → Insert Detail → Jika gagal, rollback semua

### Bonus Features
- ✅ **Print Layout**: Cetak invoice format A4 dengan kop surat (berbeda dari tampilan UI)
- ✅ **Webhook Integration**: Notifikasi async via Goroutine setelah invoice berhasil dibuat
- ✅ **Multi-stage Dockerfile**: Frontend & backend menggunakan multi-stage build yang teroptimasi

## API Endpoints

| Method | Endpoint          | Auth | Description              |
|--------|-------------------|------|--------------------------|
| POST   | /api/login        | ❌   | Login & get JWT token    |
| GET    | /api/items?code=  | ❌   | Search master items      |
| POST   | /api/invoices     | ✅   | Create invoice           |
| GET    | /api/invoices     | ✅   | Get all invoices         |
| GET    | /api/invoices/:id | ✅   | Get invoice detail       |

## Database Schema

### `items` (Master Data)
| Column | Type    | Description      |
|--------|---------|------------------|
| id     | INT PK  | Auto increment   |
| code   | VARCHAR | Unique, indexed  |
| name   | VARCHAR | Nama barang      |
| price  | DECIMAL | Harga asli       |

### `invoices` (Header)
| Column         | Type    | Description      |
|----------------|---------|------------------|
| id             | INT PK  | Auto increment   |
| invoice_number | VARCHAR | Unique, auto-gen |
| sender_name    | VARCHAR | Nama pengirim    |
| sender_address | TEXT    | Alamat pengirim  |
| receiver_name  | VARCHAR | Nama penerima    |
| grand_total    | DECIMAL | Total dihitung BE|
| created_by     | VARCHAR | Username creator |

### `invoice_details` (Detail)
| Column     | Type    | Description          |
|------------|---------|----------------------|
| id         | INT PK  | Auto increment       |
| invoice_id | INT FK  | Relasi ke invoices   |
| item_id    | INT FK  | Relasi ke items      |
| quantity   | INT     | Jumlah barang        |
| price      | DECIMAL | Snapshot harga       |
| subtotal   | DECIMAL | price × quantity     |

## Development (Local)

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env: set DB_HOST=localhost for local development
go mod tidy
go run main.go
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Project Structure

```
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── main.go
│   ├── config/
│   │   └── database.go
│   ├── handlers/
│   │   ├── auth.go
│   │   ├── invoice.go
│   │   └── items.go
│   ├── middleware/
│   │   └── jwt.go
│   ├── models/
│   │   └── models.go
│   └── seeders/
│       └── seeder.go
└── frontend/
    ├── Dockerfile
    ├── next.config.js
    ├── pages/
    │   ├── _app.tsx
    │   ├── _document.tsx
    │   ├── index.tsx
    │   ├── login.tsx
    │   └── wizard/
    │       ├── step-1.tsx
    │       ├── step-2.tsx
    │       └── step-3.tsx
    ├── components/
    │   └── WizardLayout.tsx
    ├── stores/
    │   ├── useAuthStore.ts
    │   ├── useInvoiceStore.ts
    │   └── useThemeStore.ts
    ├── lib/
    │   ├── axios.ts
    │   ├── auth.ts
    │   └── format.ts
    └── styles/
        └── globals.css
```
