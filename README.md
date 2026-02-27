# @keeb/grafana

[Swamp](https://github.com/systeminit/swamp) extension for Grafana dashboard and alert management via the Grafana HTTP API.

## Models

### `grafana/instance`

Manage dashboards, alert rules, contact points, and notification policies on a Grafana instance.

| Method | Description |
|--------|-------------|
| `discover` | List all dashboards |
| `pushDashboard` | Create or update a dashboard from a JSON file |
| `exportDashboard` | Export a dashboard to JSON |
| `configureContactPoint` | Configure a notification contact point (e.g. Discord webhook) |
| `configureNotificationPolicy` | Set the notification routing policy |
| `pushAlertRule` | Create or update an alert rule |
| `createAnnotation` | Create a dashboard annotation (used to mark deploys, server events) |

## Workflows

None — dashboard and alert deployment workflows are defined in the consuming project.

## Dependencies

- [@keeb/ssh](https://github.com/keeb/swamp-ssh) — SSH helpers (`lib/ssh.ts`)

## Install

```bash
swamp extension pull @keeb/grafana
```

## License

MIT
