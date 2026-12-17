-- Custom SQL migration: database-level guards for the two integrity rules the
-- column constraints cannot express.

-- An SMS delivery row may only exist for a message a person has approved.
CREATE FUNCTION "sms_deliveries_require_approved_message"() RETURNS trigger AS $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM "sms_messages"
		WHERE "id" = NEW."message_id" AND "approval_status" = 'approved'
	) THEN
		RAISE EXCEPTION 'sms_deliveries: message % is not approved', NEW."message_id"
			USING ERRCODE = 'check_violation';
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "sms_deliveries_require_approved_message"
	BEFORE INSERT OR UPDATE ON "sms_deliveries"
	FOR EACH ROW EXECUTE FUNCTION "sms_deliveries_require_approved_message"();--> statement-breakpoint

-- The audit log is append-only. TRUNCATE is deliberately not blocked so the
-- development seed can reset the database.
CREATE FUNCTION "audit_log_append_only"() RETURNS trigger AS $$
BEGIN
	RAISE EXCEPTION 'audit_log is append-only (% blocked)', TG_OP
		USING ERRCODE = 'restrict_violation';
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "audit_log_append_only"
	BEFORE UPDATE OR DELETE ON "audit_log"
	FOR EACH ROW EXECUTE FUNCTION "audit_log_append_only"();