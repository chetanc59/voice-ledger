-- Ledger rules enforced by the database itself, so they hold even for code paths that
-- bypass the API (scripts, psql, future services). Prisma cannot express these, and
-- `prisma migrate dev` ignores CHECK constraints, functions and triggers when diffing.

------------------------------------------------------------------------------------------
-- 1. Money: integer paise, positive, at most ₹10,00,000 (10 lakh rupees) per entry.
------------------------------------------------------------------------------------------
ALTER TABLE "ledger_entries"
  ADD CONSTRAINT "ledger_entries_amount_paise_check"
  CHECK ("amount_paise" > 0 AND "amount_paise" <= 100000000);

ALTER TABLE "ledger_entries"
  ADD CONSTRAINT "ledger_entries_idempotency_key_check"
  CHECK (char_length("idempotency_key") BETWEEN 8 AND 128);

------------------------------------------------------------------------------------------
-- 2. Signed effect of one entry on its party's balance. The single source of truth for
--    every balance query (balances are always computed, never stored).
--      CREDIT_GIVEN +, PAYMENT_RECEIVED -, SUPPLIER_PURCHASE +, SUPPLIER_PAYMENT -
--      A reversal entry counts as the negative of that effect.
------------------------------------------------------------------------------------------
CREATE FUNCTION "ledger_entry_effect"(p_type "entry_type", p_amount_paise integer, p_reverses_entry_id uuid)
RETURNS bigint
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT (CASE p_type
            WHEN 'CREDIT_GIVEN'::"entry_type" THEN 1
            WHEN 'SUPPLIER_PURCHASE'::"entry_type" THEN 1
            ELSE -1
          END)
       * (CASE WHEN p_reverses_entry_id IS NULL THEN 1 ELSE -1 END)
       * p_amount_paise::bigint
$$;

------------------------------------------------------------------------------------------
-- 3. Append-only: no UPDATE, DELETE or TRUNCATE of ledger rows.
--    The only exception is the documented admin purge of a whole shop
--    (api/src/repositories/shop.repository.ts -> purge): it runs `DELETE FROM shops`
--    in a transaction that first sets the transaction-local flag
--    voice_ledger.allow_shop_purge = 'on'. Rows may then be removed only by a cascade
--    (shops -> ledger_entries, shops -> parties -> ledger_entries; pg_trigger_depth() > 1),
--    never by a direct DELETE. Nothing is disabled: the trigger stays on and checks both.
------------------------------------------------------------------------------------------
CREATE FUNCTION "ledger_entries_append_only"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  purge_allowed boolean := coalesce(current_setting('voice_ledger.allow_shop_purge', true), '') = 'on';
BEGIN
  IF TG_OP = 'DELETE' AND purge_allowed AND pg_trigger_depth() > 1 THEN
    RETURN OLD; -- cascading delete from an explicit shop purge
  END IF;

  IF TG_OP = 'TRUNCATE' AND purge_allowed THEN
    RETURN NULL; -- test-database resets use the same explicit flag
  END IF;

  RAISE EXCEPTION 'ledger_entries is append-only: % is not allowed', TG_OP
    USING ERRCODE = 'restrict_violation',
          HINT = 'Create a reversal entry instead of changing or deleting an entry.';
END;
$$;

CREATE TRIGGER "ledger_entries_no_update_delete"
  BEFORE UPDATE OR DELETE ON "ledger_entries"
  FOR EACH ROW EXECUTE FUNCTION "ledger_entries_append_only"();

CREATE TRIGGER "ledger_entries_no_truncate"
  BEFORE TRUNCATE ON "ledger_entries"
  FOR EACH STATEMENT EXECUTE FUNCTION "ledger_entries_append_only"();

------------------------------------------------------------------------------------------
-- 4. Reversals: a reversal must have the same shop, party, type and amount as the entry it
--    reverses, and a reversal cannot itself be reversed. "Reversed at most once" is the
--    UNIQUE index on reverses_entry_id (init migration).
------------------------------------------------------------------------------------------
CREATE FUNCTION "ledger_entries_check_reversal"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  original "ledger_entries"%ROWTYPE;
BEGIN
  IF NEW."reverses_entry_id" IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO original FROM "ledger_entries" WHERE "id" = NEW."reverses_entry_id";

  IF NOT FOUND THEN
    RAISE EXCEPTION 'reversed entry % does not exist', NEW."reverses_entry_id"
      USING ERRCODE = 'foreign_key_violation';
  END IF;

  IF original."reverses_entry_id" IS NOT NULL THEN
    RAISE EXCEPTION 'a reversal entry cannot itself be reversed'
      USING ERRCODE = 'check_violation';
  END IF;

  IF (NEW."shop_id", NEW."party_id", NEW."type", NEW."amount_paise")
     IS DISTINCT FROM
     (original."shop_id", original."party_id", original."type", original."amount_paise") THEN
    RAISE EXCEPTION 'a reversal must match the original entry''s shop, party, type and amount'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "ledger_entries_reversal_matches"
  BEFORE INSERT ON "ledger_entries"
  FOR EACH ROW EXECUTE FUNCTION "ledger_entries_check_reversal"();
