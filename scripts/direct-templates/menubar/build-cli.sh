#!/usr/bin/env bash
# Builds the CLI for the Mac app: apps/menubar/build-cli.sh OUTPUT arm64|amd64 X.Y.Z
set -euo pipefail
cd "$(dirname "$0")/../.."
CGO_ENABLED=0 GOOS=darwin GOARCH="$2" go build -trimpath \
  -ldflags="-s -w -X __MODULE__/internal/buildinfo.Version=$3" -o "$1" './cmd/__CLI__'
