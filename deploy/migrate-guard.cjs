#!/usr/bin/env node
'use strict';
/**
 * Migration-state guard for the CMS container boot (spec 012).
 *
 * Replaces the old `payload migrate:status | grep '│' | grep -qw 'No'` heuristic,
 * which FAILED OPEN: anything that stopped it seeing the "No" rows — a slow or
 * refused first connection, an error swallowed by `2>/dev/null`, colorized /
 * box-drawing output rendering differently under a pipe — was indistinguishable
 * from "schema is up to date", so the server booted against an empty database
 * and 500'd on every content page (`relation "posts" does not exist`).
 *
 * This asks Postgres directly instead of parsing a colorized CLI table, and
 * FAILS CLOSED: any state we cannot determine is an error (non-zero exit), never
 * "nothing to do".
 *
 * Two modes:
 *   decide  — prints one decision token on stdout (diagnostics go to stderr):
 *               migrate            run `payload migrate`
 *               skip-up-to-date    every on-disk migration is already applied
 *               skip-dev-sentinel  payload_migrations carries the dev-push
 *                                  sentinel (name='dev', batch=-1); `payload
 *                                  migrate` would show the interactive
 *                                  "It looks like you've run Payload in dev
 *                                  mode…" prompt and HANG in a non-TTY
 *                                  container, so it must not be run
 *   verify  — asserts the schema is actually usable before the server starts
 *
 * Fresh database is the one state that must never be mistaken for up to date:
 * if payload_migrations does not exist, we migrate unconditionally.
 */

const fs = require('fs');
const path = require('path');
const Module = require('module');

const APP_DIR = path.resolve(__dirname, '..', 'apps', 'site-shell');
const MIGRATIONS_DIR = path.join(APP_DIR, 'migrations');
const CONNECT_ATTEMPTS = 10;
const CONNECT_RETRY_MS = 2000;

const log = (msg) => console.error(`[boot] migrate-guard: ${msg}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The image installs with npm's `nested` strategy (see .npmrc), so `pg` is not
 * hoisted — it lives under the postgres adapter's own node_modules. Resolve it
 * from a few known bases rather than assuming a hoisted layout.
 */
function loadPg() {
  const bases = [
    APP_DIR,
    path.join(APP_DIR, 'node_modules', '@payloadcms', 'db-postgres'),
    path.resolve(__dirname, '..'),
  ];

  // Fall back to scanning the @payloadcms scope in case the adapter that owns
  // `pg` is renamed (e.g. a drizzle sub-package) in a future Payload release.
  const scope = path.join(APP_DIR, 'node_modules', '@payloadcms');
  try {
    for (const pkg of fs.readdirSync(scope)) bases.push(path.join(scope, pkg));
  } catch {
    /* scope missing — the explicit bases above are still worth trying */
  }

  for (const base of bases) {
    try {
      return Module.createRequire(path.join(base, 'noop.js'))('pg');
    } catch {
      /* keep looking */
    }
  }
  throw new Error("could not resolve the 'pg' client from this image");
}

/** Migration names as `payload migrate` records them in payload_migrations.name. */
function migrationsOnDisk() {
  let entries;
  try {
    entries = fs.readdirSync(MIGRATIONS_DIR);
  } catch (err) {
    throw new Error(`cannot read ${MIGRATIONS_DIR}: ${err.message}`);
  }
  const names = new Set();
  for (const entry of entries) {
    // e.g. 20260702_235434_initial.ts — the .json sidecars and index.ts are not
    // migrations and must not be counted.
    const match = /^(\d{8}_\d{6}_.+)\.(ts|js|mjs|cjs)$/.exec(entry);
    if (match) names.add(match[1]);
  }
  if (names.size === 0) {
    throw new Error(`no migration files found in ${MIGRATIONS_DIR}`);
  }
  return [...names].sort();
}

async function connect() {
  const { Client } = loadPg();
  const connectionString = process.env.DATABASE_URI;
  if (!connectionString) throw new Error('DATABASE_URI is not set');

  let lastErr;
  for (let attempt = 1; attempt <= CONNECT_ATTEMPTS; attempt += 1) {
    const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
    try {
      await client.connect();
      return client;
    } catch (err) {
      lastErr = err;
      await client.end().catch(() => {});
      log(`connect attempt ${attempt}/${CONNECT_ATTEMPTS} failed: ${err.message}`);
      if (attempt < CONNECT_ATTEMPTS) await sleep(CONNECT_RETRY_MS);
    }
  }
  throw new Error(`could not connect to Postgres: ${lastErr && lastErr.message}`);
}

async function readState(client) {
  const reg = await client.query("SELECT to_regclass('public.payload_migrations') AS t");
  if (reg.rows[0].t === null) {
    return { hasTable: false, applied: [], devSentinel: false };
  }
  const { rows } = await client.query('SELECT name, batch FROM payload_migrations');
  return {
    hasTable: true,
    applied: rows.map((r) => r.name),
    // Payload's dev push records name='dev', batch=-1. A DB restored from a
    // dev-environment dump inherits it, and `payload migrate` then prompts.
    devSentinel: rows.some((r) => r.name === 'dev' && Number(r.batch) === -1),
  };
}

async function publicTableCount(client) {
  const { rows } = await client.query(
    "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'",
  );
  return rows[0].n;
}

async function decide(client) {
  const onDisk = migrationsOnDisk();
  const state = await readState(client);

  if (!state.hasTable) {
    log(`payload_migrations does not exist — fresh database, ${onDisk.length} migration(s) to apply`);
    return 'migrate';
  }

  const pending = onDisk.filter((name) => !state.applied.includes(name));

  if (state.devSentinel) {
    log("payload_migrations carries the dev-push sentinel (name='dev', batch=-1)");
    log('`payload migrate` would prompt and hang in this non-TTY container — not running it');
    if (pending.length) {
      log(`WARNING: ${pending.length} migration(s) cannot be applied: ${pending.join(', ')}`);
      log('WARNING: re-dump this database from a migrated (non-dev-push) source to clear the sentinel');
    }
    return 'skip-dev-sentinel';
  }

  if (pending.length) {
    log(`${pending.length} pending migration(s): ${pending.join(', ')}`);
    return 'migrate';
  }

  log(`all ${onDisk.length} migration(s) already applied`);
  return 'skip-up-to-date';
}

async function verify(client) {
  const onDisk = migrationsOnDisk();
  const state = await readState(client);

  if (!state.hasTable) {
    throw new Error('payload_migrations still does not exist after the migrate step');
  }

  const tables = await publicTableCount(client);
  if (tables <= 1) {
    throw new Error(`public schema has only ${tables} table(s) — the schema was not created`);
  }

  const pending = onDisk.filter((name) => !state.applied.includes(name));
  if (pending.length) {
    if (state.devSentinel) {
      // Nothing more we can do without prompting; surface it loudly but let a
      // dev-dump-restored DB keep serving whatever schema it does have.
      log(`WARNING: booting with ${pending.length} unapplied migration(s) (dev sentinel): ${pending.join(', ')}`);
      return;
    }
    throw new Error(`${pending.length} migration(s) still pending after migrate: ${pending.join(', ')}`);
  }

  log(`schema verified — ${state.applied.length} migration(s) applied, ${tables} table(s) in public`);
}

async function main() {
  const mode = process.argv[2];
  if (mode !== 'decide' && mode !== 'verify') {
    throw new Error(`usage: migrate-guard.cjs <decide|verify> (got: ${mode || 'nothing'})`);
  }

  const client = await connect();
  try {
    if (mode === 'decide') {
      // stdout carries the decision token and nothing else.
      process.stdout.write(`${await decide(client)}\n`);
    } else {
      await verify(client);
    }
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((err) => {
  log(`FATAL: ${err && err.stack ? err.stack : err}`);
  process.exit(1);
});
