
# AgroCare

AgroCare ialah starter monorepo untuk PWA pengurusan kebun, API FastAPI,
AI worker, dan aliran notifikasi HITL menggunakan n8n.

## Kenapa ada banyak `__init__.py`?

Fail kosong ini menandakan folder Python sebagai package supaya import seperti
`from app.core.config import settings` boleh digunakan dengan jelas. Sebab itu
ia muncul dalam beberapa folder `backend/app` yang berbeza: setiap folder ialah
bahagian package yang boleh diimport. Fail-fail ini tidak menjalankan servis
atau menambah fungsi dengan sendirinya. `__init__.py` yang kosong boleh
dikekalkan; buang hanya jika sengaja mahu bergantung pada implicit namespace
packages.

## Keperluan

- Docker Desktop dengan Docker Compose
- Node.js 20 atau lebih baharu dan npm (untuk frontend)

## Cara mula (Windows PowerShell)

1. Buka Docker Desktop dan tunggu sehingga status menunjukkan Docker sudah
   berjalan. Docker Compose memerlukan Docker engine aktif.
2. Buka PowerShell di folder root `t-agrocare`, kemudian jalankan:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

`.env` boleh disunting untuk menukar kata laluan. Jangan guna nilai contoh
untuk deployment sebenar. Jalankan arahan satu demi satu; jangan salin prompt
`PS ...>` atau prompt sambungan `>>`. Biarkan terminal ini berjalan.

3. Buka terminal kedua di folder root yang sama dan jalankan:

```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```

Kemudian buka:

- Frontend: http://localhost:3000
- API health check: http://localhost:8000/health
- Dokumentasi API: http://localhost:8000/docs
- n8n: http://localhost:5678 (nilai lalai: `admin` / `change-me`)

Untuk hentikan frontend, tekan `Ctrl+C` di terminal kedua. Untuk hentikan
container, tekan `Ctrl+C` di terminal pertama. Atau dari root dalam terminal
lain, jalankan `docker compose down`. Data Postgres dan n8n disimpan dalam
Docker volumes dan tidak dipadam dengan arahan tersebut.

## Batasan scaffold semasa

Frontend ialah skrin permulaan dan API buat masa ini hanya menyediakan health
check. Model pangkalan data, auth, endpoint perniagaan, dan inferens imej belum
siap. AI worker memerlukan fail model ONNX dalam `ai-worker/models`; walaupun
fail model ditambah, preprocessing dan pemetaan output masih perlu dibina.
Fail workflow n8n berada di `n8n/workflows`, tetapi belum diimport atau
diaktifkan secara automatik—import secara manual dalam n8n dan tetapkan
kredensial Telegram sebelum digunakan.
