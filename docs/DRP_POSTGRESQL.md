# CCLASP-82 · PostgreSQL 15 Backup & Disaster Recovery Plan

## Architecture

- `db-backup` is a `postgres:15-alpine` sidecar in `docker-compose.yml`. It depends on a healthy `db`, mounts `./backups/postgres` at `/backups` (also exposed read-only to `backend` at `/run/cclas-backups`), and runs `scripts/backup_db.sh --watch`.
- `pg_dump -Fc -Z 6` writes a compressed custom-format archive. Every dump is accepted only after `pg_restore --list` succeeds, then published with `chmod 600` + atomic `mv`, accompanied by a `chmod 600 <dump>.sha256` sidecar.
- Retention is applied **after** verification: oldest `*.dump` files and their `.sha256` sidecars are removed until at most `BACKUP_KEEP_COUNT` dumps remain.
- `latest-backup.json` is written atomically (`chmod 644` + `mv -f`) for CCLASP-83:

```json
{
  "status": "ok",
  "timestamp": "2026-11-27T12:00:00Z",
  "filename": "cclas_20261127T120000Z.dump",
  "size_bytes": 123456,
  "sha256": "<64 hex chars>",
  "verified": true,
  "pg_version": "15.15",
  "retention_count": 14
}
```

On failure the same file contains `status: "failed"`, `verified: false`, `timestamp` and a brief `error`; existing good dumps are never deleted.

## Objectives

- **RPO:** 6 hours by default (`BACKUP_INTERVAL_SECONDS=21600`). Lower it in `.env`, e.g. `BACKUP_INTERVAL_SECONDS=3600`, at the cost of more dumps and I/O.
- **RTO:** <5 minutes on the local NVMe for a verified dump: verify checksum/TOC, restore into the primary, and confirm row counts. Off-host media retrieval adds time.

## Single point of failure and export checklist

- All dumps live on one laptop NVMe in a 100 GB Btrfs root filesystem. Loss/theft of the laptop, disk failure, or a full root filesystem means loss of both the database and its backups.
- Monitor capacity: `df -h /backups`; with 14 compressed dumps, stop growth before root exceeds ~80%.
- Off-host copy (USB/Btrfs snapshot) — run after each important assessment event and at least weekly:
  - `rsync -a --info=progress2 backups/postgres/ /mnt/usb/cclas-backups/` (USB mounted writable).
  - Or, with Btrfs: `sudo btrfs subvolume snapshot -r / /cclas-ro-$(date -u +%Y%m%dT%H%M%SZ)`
  - `sudo btrfs send /cclas-ro-<timestamp> | sudo btrfs receive /mnt/usb`
  - Verify the copy: `cd /mnt/usb/cclas-backups && sha256sum -c cclas_*.sha256`
  - Store USB off-site and rotate two devices; record the last export date.
- The backup/restore scripts themselves need no `sudo`: all restore work runs inside the `db-backup` container via `docker compose exec -T`, which can read the `chmod 600` dumps.

## One-time setup

```bash
mkdir -p backups/postgres
# Ensure backups/postgres is writable by the postgres user (UID 70) in the container.
docker compose up -d db db-backup
docker compose ps db-backup
```

## Manual backup

```bash
docker compose exec db-backup /usr/local/bin/backup_db.sh --once
docker compose exec db-backup cat /backups/latest-backup.json
ls -l backups/postgres
```

`--once` exits non-zero on failure. `--watch [seconds]` is what the sidecar uses: it backs up immediately, then sleeps the configured interval and continues after any failure.

## Non-destructive restore drill (default)

The host script verifies SHA-256 and the archive TOC inside `/backups`, restores into a temporary database, compares exact row counts for all 7 tables, prints a parity table, and drops the temporary database on exit.

```bash
./scripts/restore_db.sh
./scripts/restore_db.sh --file cclas_20261127T120000Z.dump --target-db cclas_restore_check
./scripts/restore_db.sh --target-db cclas_restore_check --keep-temp
```

Use `--keep-temp` to inspect the restored database afterwards. `--target-db` must be `[A-Za-z0-9_]+` and must never equal the primary `POSTGRES_DB`. A mismatch exits non-zero and still drops the temporary database.

## Full disaster recovery

Requires **both** flags. Active connections to the primary are terminated, then `pg_restore --clean --if-exists --no-owner --no-privileges` restores in place and table counts are printed.

```bash
./scripts/restore_db.sh --file cclas_20261127T120000Z.dump --full --confirm-overwrite
docker compose restart backend
curl -fsS http://127.0.0.1:8000/health/
```

Prefer the newest *verified* dump (`status: "ok"`, `verified: true` in `latest-backup.json`), not merely the newest file. Stop writes at the source if the primary is partially damaged, and export the current `postgres_data` volume before an in-place restore if space allows.

## Future upgrade: WAL archiving + PITR

The current dump-only strategy cannot recover to an arbitrary point in time. To add PITR:

1. Enable `archive_mode = on` and `wal_level = replica` on `db`, with `archive_command = 'test ! -f /backups/wal/%f && cp %p /backups/wal/%f'` (mount `/backups/wal` into `db`).
2. Take periodic bases: `pg_basebackup -h db -U postgres -D /backups/base/<timestamp> -Ft -z -X stream -P`.
3. Ship WAL segments and base backups off-host with the same USB/Btrfs checklist above.
4. For recovery, unpack a base backup, create `recovery.signal`, set `restore_command = 'cp /backups/wal/%f %p'` (plus `recovery_target_time` if needed), and start PostgreSQL on a scratch instance before promoting.
5. Re-run `./scripts/restore_db.sh` drill parity checks against the PITR instance before cutover.
