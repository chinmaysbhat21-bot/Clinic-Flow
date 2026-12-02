import type { DB } from './db.js';
export function initializeDiagnostics(db:DB){
 db.exec(`
 CREATE TABLE IF NOT EXISTS diagnostic_resources(
 id TEXT PRIMARY KEY,clinic_id TEXT NOT NULL REFERENCES clinics(id),name TEXT NOT NULL,
 kind TEXT NOT NULL,capacity INTEGER NOT NULL CHECK(capacity>0),schedule TEXT NOT NULL,
 active INTEGER NOT NULL CHECK(active IN (0,1)),created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS diagnostic_tests(
 id TEXT PRIMARY KEY,clinic_id TEXT NOT NULL REFERENCES clinics(id),name TEXT NOT NULL,
 abbreviation TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,details TEXT NOT NULL,
 fee INTEGER NOT NULL CHECK(fee>0),currency TEXT NOT NULL CHECK(currency='INR'),
 duration INTEGER NOT NULL CHECK(duration>0),sample_type TEXT NOT NULL,preparation TEXT NOT NULL,
 referral_required INTEGER NOT NULL,turnaround TEXT NOT NULL,
 resource_id TEXT NOT NULL REFERENCES diagnostic_resources(id),active INTEGER NOT NULL,
 bookable INTEGER NOT NULL,display_order INTEGER NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS diagnostic_carts(
 id TEXT PRIMARY KEY,clinic_id TEXT NOT NULL REFERENCES clinics(id),resource_id TEXT NOT NULL,
 name TEXT NOT NULL,fee INTEGER NOT NULL,duration INTEGER NOT NULL,items TEXT NOT NULL,created_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS diagnostic_catalog_clinic ON diagnostic_tests(clinic_id,active,display_order);
 `);
}
