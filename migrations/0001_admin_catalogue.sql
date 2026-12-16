PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS catalogue (
 id INTEGER PRIMARY KEY CHECK (id=1),
 draft TEXT NOT NULL CHECK(json_valid(draft)),
 published TEXT NOT NULL CHECK(json_valid(published)),
 revision INTEGER NOT NULL DEFAULT 0,
 published_revision INTEGER NOT NULL DEFAULT 0,
 actor TEXT NOT NULL, action TEXT NOT NULL, reason TEXT NOT NULL,
 changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS catalogue_audit (
 revision INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL,
 reason TEXT NOT NULL, changed_at TEXT NOT NULL,
 before_draft TEXT NOT NULL, after_draft TEXT NOT NULL,
 before_published TEXT NOT NULL, after_published TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS catalogue_audit_update AFTER UPDATE ON catalogue
BEGIN
 INSERT INTO catalogue_audit VALUES (NEW.revision,NEW.actor,NEW.action,NEW.reason,NEW.changed_at,OLD.draft,NEW.draft,OLD.published,NEW.published);
END;
CREATE TRIGGER IF NOT EXISTS catalogue_audit_no_update BEFORE UPDATE ON catalogue_audit BEGIN SELECT RAISE(ABORT,'audit immutable'); END;
CREATE TRIGGER IF NOT EXISTS catalogue_audit_no_delete BEFORE DELETE ON catalogue_audit BEGIN SELECT RAISE(ABORT,'audit immutable'); END;
