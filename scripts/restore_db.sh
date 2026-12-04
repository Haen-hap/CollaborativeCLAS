#!/bin/sh
set -eu

MODE=drill
KEEP_TEMP=0
FORCE_DROP_TEMP=0
TARGET_DB=cclas_restore_drill
DUMP_NAME=
FILE_SET=0
FULL=0
CONFIRM=0

log() {
    printf '%s\n' "$*" >&2
}

usage() {
    printf 'Usage: %s [--file <name> | <name>] [--target-db <name>] [--keep-temp] [--force-drop-temp] [--full --confirm-overwrite]\n' "$0" >&2
    printf 'Default mode is a non-destructive restore drill on the running db-backup container.\n' >&2
}

fail() {
    log "ERROR: $1"
    exit 2
}

validate_dump_name() {
    case "$1" in
        ''|*[!A-Za-z0-9._-]*) return 1 ;;
    esac
    case "$1" in
        *.dump) ;;
        *) return 1 ;;
    esac
    [ -n "${1%.dump}" ]
}

validate_identifier() {
    case "$1" in
        ''|*[!A-Za-z0-9_]*) return 1 ;;
    esac
    return 0
}

while [ "$#" -gt 0 ]; do
    case "$1" in
        --file)
            [ "$#" -ge 2 ] || fail "--file requires a filename"
            DUMP_NAME=$2
            FILE_SET=1
            shift 2
            ;;
        --file=*)
            DUMP_NAME=${1#--file=}
            FILE_SET=1
            shift
            ;;
        --target-db)
            [ "$#" -ge 2 ] || fail "--target-db requires a database name"
            TARGET_DB=$2
            shift 2
            ;;
        --target-db=*)
            TARGET_DB=${1#--target-db=}
            shift
            ;;
        --keep-temp)
            KEEP_TEMP=1
            shift
            ;;
        --force-drop-temp)
            FORCE_DROP_TEMP=1
            shift
            ;;
        --full)
            FULL=1
            MODE=full
            shift
            ;;
        --confirm-overwrite)
            CONFIRM=1
            shift
            ;;
        -h|--help)
            usage
            exit 0
            ;;
        --)
            shift
            while [ "$#" -gt 0 ]; do
                case "$1" in
                    -*) fail "unexpected option after --: $1" ;;
                esac
                [ "$FILE_SET" -eq 0 ] || fail "use either --file or a positional filename, not both"
                DUMP_NAME=$1
                FILE_SET=1
                shift
            done
            ;;
        -*)
            fail "unknown argument: $1"
            ;;
        *)
            [ "$FILE_SET" -eq 0 ] || fail "use either --file or a positional filename, not both"
            DUMP_NAME=$1
            FILE_SET=1
            shift
            ;;
    esac
done

if [ "$FULL" -ne "$CONFIRM" ]; then
    fail "--full and --confirm-overwrite must be supplied together"
fi
if [ "$FULL" -eq 1 ] && [ "$KEEP_TEMP" -eq 1 ]; then
    fail "--keep-temp is only valid in drill mode"
fi
if [ "$FULL" -eq 1 ] && [ "$FORCE_DROP_TEMP" -eq 1 ]; then
    fail "--force-drop-temp is only valid in drill mode"
fi
if [ -n "$DUMP_NAME" ]; then
    validate_dump_name "$DUMP_NAME" || fail "invalid backup filename: $DUMP_NAME"
fi
validate_identifier "$TARGET_DB" || fail "invalid --target-db: $TARGET_DB"
[ "$TARGET_DB" != "${POSTGRES_DB:-cclas}" ] || fail "--target-db must differ from the primary database"
command -v docker >/dev/null 2>&1 || fail "docker is required"

if [ "$FULL" -eq 1 ]; then
    running_services=$(docker compose ps --status running --services) || fail "cannot verify Compose service state"
    case " $running_services " in
        *" backend "*)
            fail "backend must be stopped before a full restore; run 'docker compose stop backend' and retry"
            ;;
    esac
    log "Verified backend service is stopped for full restore."
fi

docker compose exec -T db-backup sh -eu -s -- "$DUMP_NAME" "$MODE" "$TARGET_DB" "$KEEP_TEMP" "$FORCE_DROP_TEMP" <<'REMOTE'
set -eu

ARG_DUMP=${1:-}
ARG_MODE=${2:-drill}
ARG_TARGET=${3:-cclas_restore_drill}
ARG_KEEP=${4:-0}
ARG_FORCE_DROP=${5:-0}

PRIMARY_DB=${POSTGRES_DB:-cclas}
PGUSER_VAL=${POSTGRES_USER:-postgres}
PGHOST_VAL=${PGHOST:-db}
: "${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD in environment}"
export PGPASSWORD="$POSTGRES_PASSWORD"
DUMP_NAME=$ARG_DUMP
MODE=$ARG_MODE
TARGET_DB=$ARG_TARGET
KEEP_TEMP=$ARG_KEEP
TABLES='assessment_sessions assessment_results rewards admin_users audit_logs visits daily_counters'
DRILL_CREATED=0

die() {
    printf 'ERROR: %s\n' "$*" >&2
    exit 2
}

validate_dump_name() {
    case "$1" in
        ''|*[!A-Za-z0-9._-]*) return 1 ;;
    esac
    case "$1" in
        *.dump) ;;
        *) return 1 ;;
    esac
    [ -n "${1%.dump}" ]
}

validate_identifier() {
    case "$1" in
        ''|*[!A-Za-z0-9_]*) return 1 ;;
    esac
    return 0
}

validate_identifier "$PRIMARY_DB" || die "invalid primary database name"
case "$MODE" in drill|full) ;; *) die "invalid restore mode" ;; esac
validate_identifier "$TARGET_DB" || die "invalid target database name"
[ "$TARGET_DB" != "$PRIMARY_DB" ] || die "target database must differ from primary"
case "$KEEP_TEMP" in 0|1) ;; *) die "invalid keep-temp flag" ;; esac
case "$ARG_FORCE_DROP" in 0|1) ;; *) die "invalid force-drop-temp flag" ;; esac

cd /backups
if [ -z "$DUMP_NAME" ]; then
    set -- ./*.dump
    if [ ! -f "$1" ]; then
        die "no .dump backups found in /backups"
    fi
    newest_rel=$(ls -1t "$@" | awk 'NR == 1 { print; exit }') || die "cannot select newest backup"
    DUMP_NAME=${newest_rel#./}
fi
validate_dump_name "$DUMP_NAME" || die "invalid backup filename: $DUMP_NAME"

[ -f "$DUMP_NAME" ] || die "backup not found: $DUMP_NAME"
[ -f "${DUMP_NAME}.sha256" ] || die "checksum not found: ${DUMP_NAME}.sha256"
sha256sum -c "./${DUMP_NAME}.sha256" || die "checksum verification failed"
pg_restore --list "/backups/${DUMP_NAME}" >/dev/null || die "archive TOC verification failed"
printf 'Verified %s (SHA-256 + TOC)\n' "$DUMP_NAME"

count_rows() {
    count_db=$1
    count_table=$2
    value=$(psql -X -q -A -t -v ON_ERROR_STOP=1 -h "$PGHOST_VAL" -U "$PGUSER_VAL" -d "$count_db" -c "SELECT count(*) FROM \"$count_table\";") || return 1
    printf '%s' "$value" | tr -d '[:space:]'
}

drop_db() {
    dropdb -h "$PGHOST_VAL" -U "$PGUSER_VAL" --maintenance-db=postgres --if-exists "$1"
}

database_exists() {
    result=$(psql -X -q -A -t -v ON_ERROR_STOP=1 \
        -h "$PGHOST_VAL" -U "$PGUSER_VAL" -d postgres \
        -c "SELECT 1 FROM pg_database WHERE datname = '$1';") || return 1
    printf '%s' "$result" | tr -d '[:space:]'
}

manifest_count() {
    awk -F= -v table_name="$1" '
        $1 == table_name && $2 ~ /^[0-9]+$/ {
            count += 1
            value = $2
        }
        END {
            if (count != 1) exit 1
            print value
        }
    ' "$MANIFEST_PATH"
}

cleanup_drill() {
    status=$?
    trap - EXIT
    if [ "$MODE" = drill ] && [ "$KEEP_TEMP" -eq 0 ] && [ "$DRILL_CREATED" -eq 1 ]; then
        if ! drop_db "$TARGET_DB" >/dev/null 2>&1; then
            printf 'WARNING: could not drop temporary database %s\n' "$TARGET_DB" >&2
        fi
    fi
    exit "$status"
}
trap 'cleanup_drill' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

if [ "$MODE" = drill ]; then
    target_exists=$(database_exists "$TARGET_DB") || {
        die "cannot check whether drill database $TARGET_DB exists"
    }
    if [ "$target_exists" = "1" ]; then
        if [ "$ARG_FORCE_DROP" -ne 1 ]; then
            die "drill database $TARGET_DB already exists; pass --force-drop-temp to replace it"
        fi
        drop_db "$TARGET_DB" >/dev/null || die "cannot drop existing drill database"
    fi
    createdb -h "$PGHOST_VAL" -U "$PGUSER_VAL" --maintenance-db=postgres "$TARGET_DB" || die "cannot create drill database"
    DRILL_CREATED=1
    printf 'Restoring %s into temporary database %s ...\n' "$DUMP_NAME" "$TARGET_DB"
    pg_restore -h "$PGHOST_VAL" -U "$PGUSER_VAL" --no-owner --no-privileges -d "$TARGET_DB" "/backups/$DUMP_NAME" || die "restore drill failed"

    MANIFEST_PATH="/backups/${DUMP_NAME}.counts"
    if [ -f "$MANIFEST_PATH" ]; then
        printf 'Comparing restored counts with %s\n' "${DUMP_NAME}.counts"
        printf '%-24s %12s %12s %8s\n' TABLE EXPECTED RESTORED MATCH
    else
        printf 'No count manifest; comparing restored counts with the live primary database.\n'
        printf '%-24s %12s %12s %8s\n' TABLE PRIMARY RESTORED MATCH
    fi
    mismatches=0
    for table in $TABLES; do
        drill_count=$(count_rows "$TARGET_DB" "$table") || die "cannot count $table in drill"
        case "$drill_count" in ''|*[!0-9]*) die "invalid restored count for $table" ;; esac
        if [ -f "$MANIFEST_PATH" ]; then
            expected_count=$(manifest_count "$table") || die "invalid or missing manifest count for $table"
        else
            expected_count=$(count_rows "$PRIMARY_DB" "$table") || die "cannot count $table in primary"
        fi
        case "$expected_count" in ''|*[!0-9]*) die "invalid expected count for $table" ;; esac
        if [ "$expected_count" -eq "$drill_count" ]; then
            match=OK
        else
            match=FAIL
            mismatches=$((mismatches + 1))
        fi
        printf '%-24s %12s %12s %8s\n' "$table" "$expected_count" "$drill_count" "$match"
    done
    if [ "$mismatches" -ne 0 ]; then
        die "row-count parity failed for $mismatches table(s)"
    fi
    printf 'Parity check PASSED: all 7 tables match.\n'
    if [ "$KEEP_TEMP" -eq 1 ]; then
        printf 'Temporary database %s kept (--keep-temp).\n' "$TARGET_DB"
    fi
    exit 0
fi

printf 'Terminating active connections to %s ...\n' "$PRIMARY_DB"
psql -X -q -v ON_ERROR_STOP=1 -h "$PGHOST_VAL" -U "$PGUSER_VAL" -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$PRIMARY_DB' AND pid <> pg_backend_pid();" >/dev/null || die "cannot terminate primary connections"
printf 'Restoring %s into primary database %s ...\n' "$DUMP_NAME" "$PRIMARY_DB"
pg_restore -h "$PGHOST_VAL" -U "$PGUSER_VAL" --clean --if-exists --no-owner --no-privileges -d "$PRIMARY_DB" "/backups/$DUMP_NAME" || die "full restore failed"

printf '%-24s %12s\n' TABLE ROWS
for table in $TABLES; do
    final_count=$(count_rows "$PRIMARY_DB" "$table") || die "cannot count $table after restore"
    printf '%-24s %12s\n' "$table" "$final_count"
done
printf 'Full recovery complete.\n'
REMOTE
