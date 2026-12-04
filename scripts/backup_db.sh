#!/bin/sh
set -eu

MODE=once
INTERVAL=${BACKUP_INTERVAL_SECONDS:-21600}
BACKUP_DIR=${BACKUP_DIR:-/backups}
KEEP_COUNT=${BACKUP_KEEP_COUNT:-14}
PGHOST_VAL=${PGHOST:-db}
PGUSER_VAL=${POSTGRES_USER:-postgres}
PGDB_VAL=${POSTGRES_DB:-cclas}

TMP_DUMP=
TMP_CHECKSUM=
TMP_COUNTS=
TMP_STATUS=
ERROR_MSG=
DUMP_NAME=
ISO_TS=
SHA256_HEX=
SIZE_BYTES=
PG_VERSION=
RETENTION_COUNT=0
TABLES='assessment_sessions assessment_results rewards admin_users audit_logs visits daily_counters'

log() {
    printf '%s %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$*" >&2
}

usage() {
    printf 'Usage: %s [--once | --watch [seconds]]\n' "$0" >&2
    printf 'Environment: BACKUP_DIR, BACKUP_INTERVAL_SECONDS, BACKUP_KEEP_COUNT, PGHOST, POSTGRES_USER, POSTGRES_DB, POSTGRES_PASSWORD\n' >&2
}

while [ "$#" -gt 0 ]; do
    case "$1" in
        --once)
            MODE=once
            shift
            ;;
        --watch)
            MODE=watch
            shift
            if [ "$#" -gt 0 ]; then
                case "$1" in
                    ''|*[!0-9]*) ;;
                    *)
                        INTERVAL=$1
                        shift
                        ;;
                esac
            fi
            ;;
        -h|--help)
            usage
            exit 0
            ;;
        *)
            log "Unknown argument: $1"
            exit 2
            ;;
    esac
done

validate_positive_int() {
    case "$2" in
        ''|*[!0-9]*)
            log "$1 must be a positive integer"
            return 1
            ;;
    esac
    [ "$2" -gt 0 ] || {
        log "$1 must be a positive integer"
        return 1
    }
    return 0
}

validate_database_name() {
    case "$1" in
        ''|*[!A-Za-z0-9_.-]*)
            return 1
            ;;
    esac
    [ "${#1}" -le 63 ]
}

json_escape() {
    printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

validate_positive_int BACKUP_INTERVAL_SECONDS "$INTERVAL"
validate_positive_int BACKUP_KEEP_COUNT "$KEEP_COUNT"

: "${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD in environment}"
export PGPASSWORD="$POSTGRES_PASSWORD"

cleanup_temps() {
    if [ -n "$TMP_DUMP" ]; then
        rm -f "$TMP_DUMP" 2>/dev/null || :
        TMP_DUMP=
    fi
    if [ -n "$TMP_CHECKSUM" ]; then
        rm -f "$TMP_CHECKSUM" 2>/dev/null || :
        TMP_CHECKSUM=
    fi
    if [ -n "$TMP_COUNTS" ]; then
        rm -f "$TMP_COUNTS" 2>/dev/null || :
        TMP_COUNTS=
    fi
    if [ -n "$TMP_STATUS" ]; then
        rm -f "$TMP_STATUS" 2>/dev/null || :
        TMP_STATUS=
    fi
}

trap 'cleanup_temps; exit 130' HUP INT TERM

write_status_ok() {
    json_dump_name=$(json_escape "$DUMP_NAME")
    json_counts_name=$(json_escape "${DUMP_NAME}.counts")
    TMP_STATUS="$BACKUP_DIR/latest-backup.json.tmp.$$"
    if ! printf '{\n  "status": "ok",\n  "timestamp": "%s",\n  "filename": "%s",\n  "counts_file": "%s",\n  "size_bytes": %s,\n  "sha256": "%s",\n  "verified": true,\n  "pg_version": "%s",\n  "retention_count": %s\n}\n' \
        "$ISO_TS" "$json_dump_name" "$json_counts_name" "$SIZE_BYTES" "$SHA256_HEX" "$PG_VERSION" "$RETENTION_COUNT" > "$TMP_STATUS"; then
        cleanup_temps
        return 1
    fi
    if ! chmod 644 "$TMP_STATUS"; then
        cleanup_temps
        return 1
    fi
    if ! mv -f "$TMP_STATUS" "$BACKUP_DIR/latest-backup.json"; then
        cleanup_temps
        return 1
    fi
    TMP_STATUS=
    return 0
}

write_status_failed() {
    error_text=$(printf '%s' "$1" | LC_ALL=C tr '\001-\037' ' ' | cut -c1-160)
    json_error_text=$(json_escape "$error_text")
    if ! mkdir -p "$BACKUP_DIR" 2>/dev/null; then
        return 1
    fi
    TMP_STATUS="$BACKUP_DIR/latest-backup.json.tmp.$$"
    if ! printf '{\n  "status": "failed",\n  "verified": false,\n  "timestamp": "%s",\n  "error": "%s"\n}\n' \
        "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$json_error_text" > "$TMP_STATUS"; then
        cleanup_temps
        return 1
    fi
    if ! chmod 644 "$TMP_STATUS"; then
        cleanup_temps
        return 1
    fi
    if ! mv -f "$TMP_STATUS" "$BACKUP_DIR/latest-backup.json"; then
        cleanup_temps
        return 1
    fi
    TMP_STATUS=
    return 0
}

wait_for_db() {
    attempt=1
    while [ "$attempt" -le 30 ]; do
        if pg_isready -h "$PGHOST_VAL" -U "$PGUSER_VAL" -d "$PGDB_VAL" >/dev/null 2>&1; then
            return 0
        fi
        attempt=$((attempt + 1))
        sleep 2
    done
    return 1
}

do_backup() {
    ERROR_MSG=
    cleanup_temps

    if ! validate_database_name "$PGDB_VAL"; then
        ERROR_MSG="invalid POSTGRES_DB identifier"
        return 1
    fi

    compact_ts=$(date -u '+%Y%m%dT%H%M%SZ') || {
        ERROR_MSG="timestamp failed"
        return 1
    }
    ISO_TS=$(date -u '+%Y-%m-%dT%H:%M:%SZ') || {
        ERROR_MSG="timestamp failed"
        return 1
    }
    DUMP_NAME="${PGDB_VAL}_${compact_ts}.dump"
    TMP_DUMP="$BACKUP_DIR/.$DUMP_NAME.tmp.$$"
    TMP_CHECKSUM="$BACKUP_DIR/${DUMP_NAME}.sha256.tmp.$$"

    if ! wait_for_db; then
        ERROR_MSG="PostgreSQL is not ready"
        return 1
    fi
    if ! mkdir -p "$BACKUP_DIR"; then
        ERROR_MSG="cannot create backup directory"
        return 1
    fi

    database_bytes=$(psql -X -q -A -t -v ON_ERROR_STOP=1 \
        -h "$PGHOST_VAL" -U "$PGUSER_VAL" -d "$PGDB_VAL" \
        -c 'SELECT pg_database_size(current_database());') || {
        ERROR_MSG="cannot determine database size"
        return 1
    }
    database_bytes=$(printf '%s' "$database_bytes" | tr -d '[:space:]')
    case "$database_bytes" in
        ''|*[!0-9]*)
            ERROR_MSG="invalid database size"
            return 1
            ;;
    esac
    free_kb=$(df -Pk "$BACKUP_DIR" | awk 'END { print $4 }') || {
        ERROR_MSG="cannot determine free backup space"
        return 1
    }
    case "$free_kb" in
        ''|*[!0-9]*)
            ERROR_MSG="invalid free backup space"
            return 1
            ;;
    esac
    required_kb=$(( (database_bytes + 1023) / 1024 + 10240 ))
    if [ "$free_kb" -lt "$required_kb" ]; then
        ERROR_MSG="insufficient free space in $BACKUP_DIR: ${free_kb} KiB available, ${required_kb} KiB required"
        return 1
    fi

    TMP_COUNTS="$BACKUP_DIR/.${DUMP_NAME}.counts.tmp.$$"
    if ! : > "$TMP_COUNTS"; then
        ERROR_MSG="cannot create table-count manifest"
        return 1
    fi
    for table in $TABLES; do
        row_count=$(psql -X -q -A -t -v ON_ERROR_STOP=1 \
            -h "$PGHOST_VAL" -U "$PGUSER_VAL" -d "$PGDB_VAL" \
            -c "SELECT count(*) FROM \"$table\";") || {
            ERROR_MSG="cannot count rows in $table"
            return 1
        }
        row_count=$(printf '%s' "$row_count" | tr -d '[:space:]')
        case "$row_count" in
            ''|*[!0-9]*)
                ERROR_MSG="invalid row count for $table"
                return 1
                ;;
        esac
        if ! printf '%s=%s\n' "$table" "$row_count" >> "$TMP_COUNTS"; then
            ERROR_MSG="cannot write table-count manifest"
            return 1
        fi
    done
    if ! chmod 600 "$TMP_COUNTS"; then
        ERROR_MSG="cannot secure table-count manifest"
        return 1
    fi

    if ! pg_dump -h "$PGHOST_VAL" -U "$PGUSER_VAL" -d "$PGDB_VAL" -Fc -Z 6 -f "$TMP_DUMP"; then
        ERROR_MSG="pg_dump failed"
        return 1
    fi
    if ! pg_restore --list "$TMP_DUMP" >/dev/null; then
        ERROR_MSG="archive TOC verification failed"
        return 1
    fi
    if ! chmod 600 "$TMP_DUMP"; then
        ERROR_MSG="cannot secure dump"
        return 1
    fi
    if ! mv -f "$TMP_DUMP" "$BACKUP_DIR/$DUMP_NAME"; then
        ERROR_MSG="cannot publish dump"
        return 1
    fi
    TMP_DUMP=

    if ! mv "$TMP_COUNTS" "$BACKUP_DIR/${DUMP_NAME}.counts"; then
        ERROR_MSG="cannot publish table-count manifest"
        return 1
    fi
    TMP_COUNTS=

    if ! (cd "$BACKUP_DIR" && sha256sum "$DUMP_NAME" > "${DUMP_NAME}.sha256.tmp.$$"); then
        ERROR_MSG="checksum generation failed"
        return 1
    fi
    if ! chmod 600 "$TMP_CHECKSUM"; then
        ERROR_MSG="cannot secure checksum"
        return 1
    fi
    if ! mv -f "$TMP_CHECKSUM" "$BACKUP_DIR/${DUMP_NAME}.sha256"; then
        ERROR_MSG="cannot publish checksum"
        return 1
    fi
    TMP_CHECKSUM=

    SHA256_HEX=$(awk '{print $1; exit}' "$BACKUP_DIR/${DUMP_NAME}.sha256") || {
        ERROR_MSG="checksum read failed"
        return 1
    }
    case "$SHA256_HEX" in
        ''|*[!0-9a-fA-F]*)
            ERROR_MSG="invalid checksum"
            return 1
            ;;
    esac
    [ "${#SHA256_HEX}" -eq 64 ] || {
        ERROR_MSG="invalid checksum"
        return 1
    }

    RETENTION_COUNT=0
    for existing in "$BACKUP_DIR"/*.dump; do
        if [ -f "$existing" ]; then
            RETENTION_COUNT=$((RETENTION_COUNT + 1))
        fi
    done
    if [ "$RETENTION_COUNT" -gt "$KEEP_COUNT" ]; then
        for existing in "$BACKUP_DIR"/*.dump; do
            if [ -f "$existing" ]; then
                if [ "$RETENTION_COUNT" -le "$KEEP_COUNT" ]; then
                    break
                fi
                if ! rm -f "$existing" "${existing}.sha256" "${existing}.counts"; then
                    ERROR_MSG="retention pruning failed"
                    return 1
                fi
                RETENTION_COUNT=$((RETENTION_COUNT - 1))
            fi
        done
    fi

    SIZE_BYTES=$(wc -c < "$BACKUP_DIR/$DUMP_NAME" | tr -d ' ') || {
        ERROR_MSG="size check failed"
        return 1
    }
    case "$SIZE_BYTES" in
        ''|*[!0-9]*)
            ERROR_MSG="invalid size"
            return 1
            ;;
    esac

    PG_VERSION=$(pg_dump --version | awk '{print $NF}') || {
        ERROR_MSG="version check failed"
        return 1
    }
    case "$PG_VERSION" in
        ''|*[!0-9.]*)
            ERROR_MSG="invalid pg version"
            return 1
            ;;
    esac

    if ! write_status_ok; then
        ERROR_MSG="status write failed"
        return 1
    fi
    return 0
}

run_once() {
    result=0
    do_backup || result=$?
    if [ "$result" -ne 0 ]; then
        log "backup failed: $ERROR_MSG"
        write_status_failed "$ERROR_MSG" || log "could not write failed status"
    else
        log "backup ok: $DUMP_NAME (${SIZE_BYTES} bytes, sha256=$SHA256_HEX, retained=$RETENTION_COUNT)"
    fi
    cleanup_temps
    return "$result"
}

if [ "$MODE" = watch ]; then
    while :; do
        if run_once; then
            :
        else
            log "retrying in ${INTERVAL}s"
        fi
        sleep "$INTERVAL"
    done
fi

run_once
