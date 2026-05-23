CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE OR REPLACE FUNCTION expire_reservations()
RETURNS void AS $$
DECLARE
  expired_rev RECORD;
BEGIN
  -- Find expired PENDING reservations, locking them to prevent concurrent updates
  FOR expired_rev IN 
    SELECT id, quantity, "productId", "warehouseId" 
    FROM "Reservation" 
    WHERE status = 'PENDING' AND "expiresAt" <= NOW()
    FOR UPDATE SKIP LOCKED
  LOOP
    -- Decrement the inventory reservedQuantity
    UPDATE "Inventory"
    SET "reservedQuantity" = "reservedQuantity" - expired_rev.quantity
    WHERE "productId" = expired_rev."productId" 
      AND "warehouseId" = expired_rev."warehouseId";
      
    -- Mark reservation as EXPIRED
    UPDATE "Reservation"
    SET status = 'EXPIRED'
    WHERE id = expired_rev.id;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Schedule the cron job to run every minute
SELECT cron.schedule(
  'expire_reservations_job', 
  '* * * * *', 
  'SELECT expire_reservations();'
);
