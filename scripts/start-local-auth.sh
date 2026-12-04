#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
auth_dir="$PWD/.local/supertokens"
core_dir="$auth_dir/supertokens"
core_health_url=http://127.0.0.1:3567/hello

if [[ ! -d "$auth_dir" ]]; then
    echo "No local SuperTokens installation; using the configured external Core."
    exit 0
fi

if ! pg_ctl -D "$auth_dir/postgres" status >/dev/null; then
    echo "Starting local authentication PostgreSQL..."
    pg_ctl -D "$auth_dir/postgres" -l "$auth_dir/postgres.log" -w start
fi

core_ready() {
    [[ "$(curl -fsS --max-time 2 "$core_health_url" 2>/dev/null)" == Hello ]]
}

if ! core_ready; then
    echo "Starting local SuperTokens Core..."
    (
        cd "$core_dir"
        jre/bin/java -classpath 'cli/*' io.supertokens.cli.Main false "$PWD/" start
    )
fi

for ((attempt = 0; attempt < 30; attempt++)); do
    if core_ready; then
        echo "Local authentication is ready."
        exit 0
    fi
    sleep 1
done

echo "SuperTokens did not become ready. Check $auth_dir/core.log." >&2
exit 1
