---
sidebar_position: 14
title: "inference backends"
---

Hive can route agents through gateways that use the OpenAI API format, instead of a subscription CLI model. The supported backend IDs are `vllm`, `llm-d`, `litellm`, `watsonx`, and named Model Gateways such as `openrouter`.

## How routing works

The agent still launches Claude Code in bare mode. Hive writes Claude settings that point `ANTHROPIC_BASE_URL` at Hive's local translator. The translator converts calls from the Anthropic Messages API to OpenAI-format requests and sends them to the selected gateway. The backend name selects the upstream route; it is not a separate agent binary.

## Configure a gateway

Use the dashboard's **Governor Config → Model Gateways** UI, or YAML. A gateway needs a name, kind, endpoint, optional key reference, and optional default model. Agents can then set `backend:` to either the built-in kind (`vllm`, `llm-d`, `litellm`, `watsonx`) or to a configured gateway name such as `openrouter`.

Each gateway also accepts an optional `key_name` — a human-chosen LABEL for the configured key ("Team inference key", "andy personal", …). It is safe-to-show metadata, not a secret. It records WHICH key a gateway uses, so operators can tell keys apart without seeing the value. The dashboard's gateway row shows it as "Using key: `<name>`", or "(unnamed)" when no label is set. `key_name` mirrors the bob backend's `KeyName` field and is optional on every gateway kind (litellm / openrouter / watsonx / vllm). If you omit it, existing gateways stay byte-identical in `hive.yaml`.

LiteLLM also has a dedicated config block:

```yaml
governor:
  litellm:
    endpoint: https://litellm.example.com
    api_key_env: HIVE_LITELLM_API_KEY
    api_key_file: /secrets/litellm_api_key
    default_model: gpt-4o
    ca_bundle: /secrets/litellm-ca.pem
    local_proxy: false
```

Endpoint environment overrides used by v2 include:

- `HIVE_VLLM_ENDPOINT` for `vllm`
- `HIVE_LLMD_ENDPOINT` for `llm-d`
- `HIVE_LITELLM_ENDPOINT` for LiteLLM
- `HIVE_LITELLM_API_KEY` or `api_key_file` for LiteLLM bearer auth
- `HIVE_LITELLM_MODELS` as a comma-separated list of fallback models when discovery fails

Never put the key value itself in YAML.

## OpenRouter scan-to-fund gateway

OpenRouter is both a Model Gateway kind (`kind: openrouter`) and a guided flow to add funds. It routes through the OpenRouter API (OpenAI format) at `https://openrouter.ai/api/v1`, so agents use it like any other gateway after Hive stores a key.

### Operator setup with Model Gateways

1. Open **Governor Config → Model Gateways**.
2. Add a gateway named `openrouter` with kind `openrouter`. The UI preset fills the endpoint as `https://openrouter.ai/api/v1`.
3. Store the key as a secret value in the UI, or point `api_key_env` / `api_key_file` at a key that already exists. Hive stores only the file path or env-var name in `hive.yaml`.
4. Pick a `default_model` from discovery or enter the model ID from OpenRouter by hand. The curated fallback default is `deepseek/deepseek-chat`.
5. Assign an agent with `backend: openrouter` (the gateway name). Leave `model:` empty to use the default, or set a model ID from OpenRouter.

The YAML for this setup is:

```yaml
governor:
  gateways:
    - name: openrouter
      kind: openrouter
      endpoint: https://openrouter.ai/api/v1
      api_key_file: /data/secrets/gateway_openrouter_api_key
      default_model: deepseek/deepseek-chat
      key_name: openrouter-prod-key  # optional: audit label shown in the dashboard, not a secret

agents:
  guide:
    backend: openrouter
    model: deepseek/deepseek-chat
```

### Scan-to-fund flow

The dashboard can start an OAuth PKCE flow for OpenRouter from the OpenRouter card for funds. A sponsor picks a default model, scans the QR code or opens the returned `openrouter.ai/auth` link, approves on OpenRouter, and returns to `/openrouter/callback`. Hive exchanges the code for an OpenRouter API key that the user controls and upserts the `openrouter` gateway.

For a spoke dashboard, Hive writes the key to the per-gateway secret-file store on the PVC of that hive, and `hive.yaml` records only `api_key_file`. For a hive that the hub funds, the hub queues a gateway named `openrouter` as not yet delivered. It sends that gateway in the existing TLS heartbeat response. Spokes behind a firewall therefore get funds without a hub request into the cluster. The spoke confirms arrival when it lists its configured gateway names. After that, the hub no longer offers the secret, and it never stores or shows the key.

### Credit display and quotas

A spoke with an OpenRouter key proxies the `/api/v1/key` credit endpoint of OpenRouter. It shows the limit, usage, and remaining credit and does not send back the key. The hub can only show whether a funded gateway still waits for delivery. After delivery, the hub has no key, so the credit comes from the spoke.

## Model discovery

Hive probes `/v1/models` on gateways that use the OpenAI API format. LiteLLM discovery includes bearer auth when you configure a key. If discovery fails, the UI falls back to static or configured model lists and marks entries as unverified. Do not treat fallback data as proof that the endpoint is healthy.

## Guided example: Watsonx via gateway

The watsonx path uses the same gateway machinery: configure the gateway endpoint and credentials, verify `/v1/models`, then assign an agent to that backend/gateway. Use it as the guided flow for any enterprise gateway:

1. Create the gateway in the Model Gateways UI.
2. Store the key in a secret file or env var reference.
3. Click model discovery and choose an entitlement-visible model.
4. Assign a low-risk agent and run one manual kick.
5. Check agent logs for route/model passthrough and upstream HTTP errors.

## Common failures

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `401` or repeated gateway auth errors | Missing/stale API key or wrong LiteLLM virtual key | Rotate the key, update the env/file reference, restart or reload the hive. |
| Model dropdown empty or unverified | `/v1/models` unreachable or blocked | Check endpoint URL, network policy, TLS CA bundle, and gateway logs. |
| Agent starts but every prompt fails | Endpoint does not implement OpenAI chat completions for the selected model | Select a chat-capable model or fix gateway routing. |
| Connection refused / timeout | Service name or port is wrong, or NetworkPolicy blocks it | From the Hive pod, curl the gateway health and `/v1/models` endpoints. |
| Model rejected despite discovery | The agent model differs from the gateway entitlement name | Use the exact model ID returned by `/v1/models`; Hive passes it through verbatim. |

See also [`src/deploy/inference/README.md`](https://github.com/tuna-os/hive/blob/v4/src/deploy/inference/README.md) for the sample vLLM deployment in a cluster.
