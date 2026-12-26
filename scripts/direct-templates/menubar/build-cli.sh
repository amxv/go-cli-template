#!/usr/bin/env bash
# Builds the CLI for the Mac app: apps/menubar/build-cli.sh OUTPUT X.Y.Z
set -euo pipefail
cd "$(dirname "$0")/../.."
CGO_ENABLED=0 GOOS=darwin GOARCH=arm64 go build -trimpath \
  -ldflags="-s -w -X __MODULE__/internal/buildinfo.Version=$2" -o "$1" './cmd/__CLI__'
