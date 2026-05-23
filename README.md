# Inventory Reservation System

A production-ready ecommerce inventory reservation system built with Next.js 15, TypeScript, Prisma, and Supabase PostgreSQL. This system focuses strictly on **transaction safety, concurrency correctness, and handling racing conditions** correctly without relying on separated microservices or overly complex message queues.

## 1. Local Setup
1. Clone the repository and run `npm install`.
2. Generate Prisma Client: `npx prisma generate`
3. Start the Next.js development server: `npm run dev`

## 2. Environment Variables
Add a `.env.local` file with your Supabase Postgres credentials:
```env
# Connection string with connection pooling
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"
# Direct connection string for migrations
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"
```

## 3. Prisma Migrations
To push the schema to the database safely:
```bash
npx prisma migrate dev --name init
```

## 4. Seed Data
Use `npx prisma db seed` (configure `prisma/seed.ts` first) to pre-fill the database with `Product`, `Warehouse`, and `Inventory` relationships. Inventory records must exist for each product-warehouse pair.

## 5. Concurrency Strategy
This app prevents "overselling" (multiple users reserving the last unit concurrently) by using precise **Row-Level Locking** on the `Inventory` table inside a Prisma interactive `$transaction`. 

## 6. Why Row Locking was chosen
Standard `prisma.update` mechanisms do not securely enforce conditional constraints based on computed values (like `totalQuantity - reservedQuantity` in a single query reliably) when multiple instances try to mutate at the very exact same millisecond. 
By utilizing `SELECT ... FOR UPDATE`, PostgreSQL explicitly locks the matched row until the transaction commits or rolls back. 
If 100 users try to reserve the same unit simultaneously, they line up. The first one calculates the available stock and acquires the unit. The other 99 transactions wait to read the locked rows, and as soon as they read them sequentially, they compute `available = 0`, fail validation safely, and roll back yielding a beautiful HTTP `409 Conflict`.

## 7. Expiry Cleanup Approach (Supabase pg_cron)
Reservations expire after 10 minutes. Rather than creating an unreliable Next.js polling job or adding a heavyweight Redis worker queue (Celery/BullMQ), we utilize **Supabase `pg_cron`** directly at the PostgreSQL layer. 
The migration inside `supabase/migrations/01_add_cron.sql` spins up a lightweight cron task running strictly inside the database. Every minute, it `SELECT ... FOR UPDATE SKIP LOCKED` all `PENDING` expired reservations, zeroes them out to `EXPIRED`, and decrements `Inventory.reservedQuantity` back safely. This ensures optimal atomicity and minimizes cross-system network overhead.

## 8. Tradeoffs
- **PostgreSQL Connection Scaling**: Heavy concurrency with Row-Level locks ties up database connections quickly. Supabase handles this via PgBouncer, however, ultra-high scale (e.g. 100k concurrent Checkouts) might still saturate the connection pool compared to an asynchronous message broker architecture.
- **pg_cron Visibility**: Debugging cron jobs happening natively inside the DB could be slightly obscure for JS-only developers, since it doesn't log natively to standard application log aggregators without extra webhook piping.

## 9. Improvements for Production
- **Optimized Idempotency**: Implementing Redis/Upstash for pure idempotency handling on `/api/reservations/[id]/confirm` (Idempotency-Key headers) to protect against network retries causing duplicate confirmations if the initial network drops.
- **Kafka / SQS Deferred Processing**: If operating globally with millions of DAU, migrating the synchronous locking layer into a dedicated Go/Rust worker pulling off a partitioned stream (Kafka) would gracefully cap backend load and allow more granular event sourcing instead of live DB transactions.
