---
sidebar_position: 7
title: "OBSERVABILITY"
---

## Overview

This document outlines the telemetry stack assessment and operational observability guidelines for `hive`, the central orchestration and control plane repository for the `tuna-os` infrastructure.

## Current Telemetry Stack Assessment

1. **Backend Status**: No external telemetry backend (OpenTelemetry Collector, Prometheus gateway, or commercial APM) has configuration or authorization for automated exports. Operational policy applies: the operator must set up each off-box telemetry exporter and each external network flow.
2. **Architecture**: `hive` contains daemon binaries, CLI tools (`hivectl`), synchronization scripts, and runner orchestration components. Diagnostics now use stdout/stderr logs, process exit codes, and local state files.
3. **Observability Scope**: The main telemetry needs are operational metrics and diagnostic logs. Metrics include task latency, agent queue length, and worker health.

## Observability Guidelines & Target Architecture

- **Structured Logging**: Daemon services and CLI commands should write structured JSON logs. Use a standard library such as Go's `log/slog` or `zerolog`. This lets a collector read the logs automatically.
- **Bounded Metrics Endpoint**: When the operator authorizes a metrics collector, the daemon should expose operational metrics. Use a bounded `/metrics` endpoint for Prometheus, or an OpenTelemetry metrics exporter.
- **Metric Cardinality Bounds**: All metric dimensions must remain bounded. Do not include high-cardinality attributes (such as agent session IDs, dynamic task UUIDs, or raw payload content) in metric labels.
- **Span Context Propagation**: Daemon components and sub-agents should pass the OpenTelemetry trace context (the `traceparent` standard) along the request path. This gives a full trace when the operator enables it.
- **Data Protection & Compliance**: Do not put tokens, keys, or raw credentials in telemetry data, span attributes, or log messages.
