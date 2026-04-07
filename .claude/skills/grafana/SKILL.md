---
name: grafana
description: Manage Grafana dashboards, alerts, contact points, notification policies, annotations, and Prometheus queries via the @keeb/grafana swamp extension. Use when working with the `@keeb/grafana/instance` model in swamp definitions or workflows — pushing/exporting dashboards, configuring Discord alerts, creating deploy annotations, or running PromQL queries through Grafana datasource proxies. Triggers on "grafana", "grafana dashboard", "grafana alert", "push dashboard", "export dashboard", "grafana annotation", "discord alerts", "contact point", "notification policy", "promql via grafana", "queryMetrics", "grafana_instance".
---

# @keeb/grafana

Swamp extension that manages Grafana via the HTTP API. One model:
`@keeb/grafana/instance`.

## Model: `@keeb/grafana/instance`

Type identifier: `@keeb/grafana/instance`. All methods talk directly to the
Grafana HTTP API using `fetch()` (no SDK).

### Global arguments

Set once on the instance — applies to every method call.

| Field        | Required | Description                                                |
| ------------ | -------- | ---------------------------------------------------------- |
| `grafanaUrl` | yes      | Base URL, e.g. `http://grafana.treehouse.local`            |
| `apiKey`     | no       | Bearer token. Empty string allowed for unauthenticated dev |

### Methods

| Method                        | Purpose                                                  | Required args                     |
| ----------------------------- | -------------------------------------------------------- | --------------------------------- |
| `discover`                    | Hit `/api/health`, list dashboards + datasources         | none                              |
| `pushDashboard`               | Read JSON from repo, POST to `/api/dashboards/db`        | `dashboardFile`                   |
| `exportDashboard`             | GET dashboard by UID, write JSON to repo                 | `dashboardUid`, `outputFile`      |
| `getDashboard`                | Fetch full dashboard content (panels, variables) as data | `dashboardUid`                    |
| `configureContactPoint`       | Create/update Discord webhook contact point              | `webhookUrl`                      |
| `configureNotificationPolicy` | Set default routing receiver                             | none (defaults to discord-alerts) |
| `pushAlertRule`               | POST alert rule JSON to provisioning API                 | `ruleFile`                        |
| `createAnnotation`            | Create annotation (global or scoped to dashboard)        | `text`                            |
| `queryMetrics`                | PromQL query via Grafana datasource proxy                | `query`, `start`                  |

Method-arg notes:

- `dashboardFile`, `ruleFile`, `outputFile` are paths **relative to the repo
  root** — the model joins them with `context.repoDir`.
- `pushDashboard` forces `dashboard.id = null` so Grafana resolves by `uid`
  (create-or-update). Your dashboard JSON **must** have a `uid`.
- `pushAlertRule` writes a temp file inside the repo dir to avoid shell-escaping
  `$labels` in annotation templates.
- `createAnnotation.tags` is a **JSON array string**, e.g.
  `'["deploy","prod"]'`, not a YAML list — the model calls `JSON.parse` on it.
- `queryMetrics.start`/`end` accept relative shorthand (`24h`, `7d`, `30m`,
  `45s`) **or** ISO8601. Auto-discovers the first datasource of type
  `prometheus`.
- `configureContactPoint` is hardcoded to `type: "discord"`. If you need
  Slack/PagerDuty, extend the model.

### Resources written

| Resource           | Lifetime | Notes                                   |
| ------------------ | -------- | --------------------------------------- |
| `instance`         | infinite | One per `discover` call (id `instance`) |
| `dashboard`        | infinite | id = dashboard `uid`                    |
| `dashboardContent` | infinite | Full panels/templating JSON, id = `uid` |
| `alert`            | infinite | Used for alert rules and contact points |
| `annotation`       | 1h       | id = `ann-<timestamp>`                  |
| `queryResult`      | 1h       | id = `query-<timestamp>`                |

## Authoring inputs

Inputs are stored under `.swamp/definitions/@user/grafana/instance/<uuid>.yaml`.
Minimal example:

```yaml
type: "@keeb/grafana/instance"
name: prod-grafana
globalArgs:
  grafanaUrl: http://grafana.treehouse.local
  apiKey: "{{ vault.grafana.apiKey }}"
```

The `apiKey` is conventionally pulled from a swamp vault — never hardcode it.
Use `swamp vault set grafana apiKey` then reference it as a vault expression.

## Workflow patterns

### Push a dashboard then annotate the deploy

```yaml
jobs:
  deploy_dashboards:
    steps:
      - name: push
        model: prod-grafana
        method: pushDashboard
        args:
          dashboardFile: dashboards/api-overview.json
      - name: annotate
        model: prod-grafana
        method: createAnnotation
        args:
          text: "Deployed api-overview dashboard"
          tags: '["deploy","dashboard"]'
        dependsOn: [push]
```

### Configure Discord alerting end-to-end

```yaml
jobs:
  setup_alerting:
    steps:
      - name: contact_point
        model: prod-grafana
        method: configureContactPoint
        args:
          webhookUrl: "{{ vault.discord.webhookUrl }}"
          name: discord-alerts
      - name: policy
        model: prod-grafana
        method: configureNotificationPolicy
        args:
          contactPointName: discord-alerts
        dependsOn: [contact_point]
      - name: rule
        model: prod-grafana
        method: pushAlertRule
        args:
          ruleFile: alerts/high-cpu.json
        dependsOn: [policy]
```

### Query Prometheus through Grafana

```yaml
- name: cpu_last_day
  model: prod-grafana
  method: queryMetrics
  args:
    query: 'rate(node_cpu_seconds_total{mode="user"}[5m])'
    start: "24h"
    step: "5m"
```

## Querying results

Use `swamp data` with CEL predicates against the resources above.

```bash
# Find all dashboards that were pushed
swamp data list --type "@keeb/grafana/instance" --resource dashboard \
  --where 'data.action == "pushed"'

# Get the latest discover snapshot
swamp data get --type "@keeb/grafana/instance" --resource instance --id instance
```

## Dependencies

The extension imports `lib/ssh.ts` helpers but the published `grafana_instance`
model does not currently call them — they exist for future SSH-based variants.
There is no runtime dependency on `@keeb/ssh`; the README mention is forward
looking.

## Gotchas

- **`dashboard.id` collision**: Grafana errors out if you push a dashboard JSON
  exported from a different instance unless `id` is null. `pushDashboard`
  handles this, but if you craft payloads manually elsewhere, strip `id`.
- **`uid` is mandatory** for `pushDashboard` to be idempotent. Missing uids
  cause Grafana to create a new dashboard every run.
- **Tags must be a JSON string**, not a YAML list. `tags: ["foo"]` will fail
  inside `createAnnotation` because the model calls `JSON.parse(tagsStr)`.
- **`queryMetrics` picks the first Prometheus datasource** found. If multiple
  exist, the first one wins — there is no way to target a specific datasource
  without modifying the model.
- **No DELETE methods exposed**. To remove dashboards or alert rules, use the
  Grafana API directly or extend the model.
- **`apiKey` defaults to empty string**, so anonymous Grafana works for
  `discover` but provisioning endpoints will 401 without a token.
- **Annotation lifetime is 1h** with GC at 50 — annotations are ephemeral
  records of the call, not a long-term audit log.
