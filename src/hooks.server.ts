import { runMigrations } from '$lib/server/db/migrate';

// Applying migrations here (module scope) means it runs exactly once when
// the server process starts, before any request is handled.
runMigrations();
