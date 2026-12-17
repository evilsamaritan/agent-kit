# Helm Chart Patterns

Check the installed Helm major version first (`helm version`); commands below note where Helm 3 and Helm 4 differ.

## Table of Contents

- [Chart Dependencies](#chart-dependencies)
- [Values Organization](#values-organization)
- [Template Patterns](#template-patterns)
- [Hooks](#hooks)
- [Testing](#testing)
- [Common Commands](#common-commands)
- [Helm 3 vs 4](#helm-3-vs-4)

---

## Chart Dependencies

Declare subcharts in `Chart.yaml` `dependencies` with an exact or bounded version, an OCI or trusted HTTPS repository, and a `condition: <subchart>.enabled` switch. Pin subchart versions and commit `Chart.lock`. Do not depend on third-party database charts for production; run databases through an operator or a managed service, and use a subchart only for dev and test.

Keep environment overrides in `values-<env>.yaml` next to `values.yaml`. Generate the standard `_helpers.tpl` (name, fullname, labels, selector labels) with `helm create` and keep it unchanged.

---

## Values Organization

### Structured values.yaml

```yaml
# Image configuration
image:
  repository: registry.example.com/api
  tag: ""  # Defaults to appVersion
  pullPolicy: IfNotPresent

# Replica and scaling
replicaCount: 3

autoscaling:
  enabled: true
  minReplicas: 2
  maxReplicas: 20
  targetCPUUtilization: 70

# Resources
resources:
  requests:
    cpu: 100m
    memory: 128Mi
  limits:
    memory: 512Mi

# Probes
readinessProbe:                # separate /readyz and /livez; liveness is optional (see `reliability`)
  httpGet:
    path: /readyz
    port: http
  periodSeconds: 5

livenessProbe: {}              # set only when a restart fixes the failure; never check dependencies

# Routing: Gateway API by default, Ingress optional
httpRoute:
  enabled: true
  parentRefs:
    - name: main-gateway
      namespace: infra
  hostnames: [api.example.com]

ingress:
  enabled: false
  className: ""                # your ingress class
  annotations: {}
  hosts: []
  tls: []

# Service
service:
  type: ClusterIP
  port: 80

# Environment
env:
  NODE_ENV: production
  LOG_LEVEL: info

# Secret references
secrets:
  dbPassword:
    secretName: db-credentials
    key: password

serviceAccount:
  create: true
  name: ""
  annotations: {}

podDisruptionBudget:
  enabled: true
  minAvailable: 2
```

---

## Template Patterns

### Conditional Resources

Gate optional resources (HPA, HTTPRoute, Ingress, PDB) with `{{- if .Values.<feature>.enabled }}` around the whole file.

### Environment Variables and Secrets from Values

Plain config goes in env; secrets are mounted as files (an existing Secret named in values), as `manifests-patterns.md` recommends.

```yaml
# In deployment.yaml container spec
env:
  {{- range $key, $value := .Values.env }}
  - name: {{ $key }}
    value: {{ $value | quote }}
  {{- end }}
{{- if .Values.secrets.dbPassword }}
volumeMounts:
  - { name: db-password, mountPath: /run/secrets/db, readOnly: true }
{{- end }}
# In the pod spec
{{- if .Values.secrets.dbPassword }}
volumes:
  - name: db-password
    secret:
      secretName: {{ .Values.secrets.dbPassword.secretName }}
      items:
        - { key: {{ .Values.secrets.dbPassword.key }}, path: password }
{{- end }}
```

### HTTPRoute (default routing)

```yaml
{{- if .Values.httpRoute.enabled }}
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: {{ include "my-app.fullname" . }}
  labels:
    {{- include "my-app.labels" . | nindent 4 }}
spec:
  parentRefs:
    {{- toYaml .Values.httpRoute.parentRefs | nindent 4 }}
  hostnames:
    {{- toYaml .Values.httpRoute.hostnames | nindent 4 }}
  rules:
    - matches:
        - path: { type: PathPrefix, value: / }
      backendRefs:
        - name: {{ include "my-app.fullname" . }}
          port: {{ .Values.service.port }}
{{- end }}
```

An Ingress template stays optional behind `ingress.enabled` for clusters that have not migrated; it follows the same `range` pattern over `.Values.ingress.hosts` and `.Values.ingress.tls`.

---

## Hooks

Hooks run Jobs or Pods at points in a release. **A `pre-install` or `pre-upgrade` hook runs before the chart's regular resources exist or are updated**: a hook Job cannot rely on a ConfigMap, Secret, or ServiceAccount created by the same chart in that run, unless those are hooks too (with lower weights) or already exist.

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: {{ include "my-app.fullname" . }}-migrate
  annotations:
    "helm.sh/hook": pre-install,pre-upgrade
    "helm.sh/hook-weight": "0"
    "helm.sh/hook-delete-policy": hook-succeeded,before-hook-creation
spec:
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: migrate
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
          command: ["npm", "run", "migrate"]
```

Weights order hooks of the same type (lowest first); they do not order across hook types.

| Phase | Hook | Typical use |
|-------|------|-------------|
| Before resources are applied | `pre-install`, `pre-upgrade` | Schema migrations (backward-compatible only: see `database`), prerequisite checks |
| After resources are applied | `post-install`, `post-upgrade` | Seed data, notifications |
| Release removal | `pre-delete`, `post-delete` | Cleanup, deregistration |
| Rollback | `pre-rollback`, `post-rollback` | Restore steps |
| On demand | `test` | `helm test` |

Run migrations as a hook only when they are safe against the old version still serving traffic during the rollout; otherwise run them as a separate pipeline step.

---

## Testing

A chart test is a Pod with the `helm.sh/hook: test` annotation that exercises the Service (for example a `wget` against `/readyz`); run it with `helm test <release>`.

---

## Common Commands

```bash
# Install / upgrade: --wait and --timeout decide failure behaviour; without them
# Helm returns as soon as resources are submitted
helm upgrade --install my-release ./my-chart \
  -f values-production.yaml \
  --set image.tag=1.2.3 \
  --namespace production --create-namespace \
  --wait --timeout 5m --rollback-on-failure      # Helm 3: --atomic (implies --wait)

# Dry run + diff
helm upgrade --install my-release ./my-chart --dry-run=server --debug
helm diff upgrade my-release ./my-chart          # requires the helm-diff plugin

# Rollback and history
helm history my-release
helm rollback my-release 1 --wait --timeout 5m

# Render and lint
helm template my-release ./my-chart -f values-production.yaml
helm lint ./my-chart -f values-production.yaml
```

---

## Helm 3 vs 4

Unverified (the source text carried no date): re-check flag names and defaults against the installed Helm release notes.

- Helm 4 renames `--atomic` to `--rollback-on-failure` and `--force` to `--force-replace`; the old flags still work with deprecation warnings for now. Use the spelling of the major version in your CI image.
- Helm 4 can use server-side apply: new releases default to it, while existing releases keep the apply method they were created with (Helm 3 releases stay on client-side apply until `--server-side` is passed).
- Rollback is best effort and can fail when a revision conflicts with current cluster state; verify after rolling back.
- Pin the Helm version in CI and re-test the chart's hooks and `--wait` behaviour when moving majors.
