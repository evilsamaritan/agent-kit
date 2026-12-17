# Kubernetes Manifest Patterns

## Table of Contents

- [Deployment Patterns](#deployment-patterns)
- [Native Sidecar Containers](#native-sidecar-containers)
- [Secret Patterns](#secret-patterns)
- [Ingress Patterns (Legacy)](#ingress-patterns-legacy)
- [Job and CronJob Patterns](#job--cronjob-patterns)
- [PodDisruptionBudget](#poddisruptionbudget)
- [Resource Quotas and LimitRanges](#resource-quotas--limitranges)
- [Pod Security Standards](#pod-security-standards)
- [Volatile facts](#volatile-facts)

---

## Deployment Patterns

### Production Deployment

Start from the Minimal Production Deployment in [SKILL.md](../SKILL.md#minimal-production-deployment) (security contexts, probes, resources, topology spread) and add the parts below.

```yaml
spec:
  revisionHistoryLimit: 5
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 1
      maxSurge: 1
  template:
    spec:
      terminationGracePeriodSeconds: 30     # must exceed preStop delay + app drain time
      securityContext:
        fsGroup: 10001
      containers:
        - name: api
          envFrom:
            - configMapRef:
                name: api-config
          volumeMounts:
            - { name: db-credentials, mountPath: /run/secrets/db, readOnly: true }
            - { name: tmp, mountPath: /tmp }  # emptyDir where the app writes, with readOnlyRootFilesystem
          lifecycle:
            preStop:
              sleep: { seconds: 5 }           # native sleep: works on shell-less images
      volumes:
        - name: db-credentials
          secret: { secretName: db-credentials }
        - name: tmp
          emptyDir: {}
```

Prefer mounting secrets as files over `secretKeyRef` env vars: env vars leak into crash dumps, child processes, and `describe` output, and do not update without a restart. Encrypt Secrets in etcd at rest (API server encryption configuration or a KMS provider).

### Graceful Shutdown

On termination the pod is removed from endpoints while `SIGTERM` is sent, and the two race: load balancers and kube-proxy may keep sending traffic for a few seconds. A short `preStop` delay lets endpoint removal propagate before the app starts refusing connections; the app then drains in-flight work on `SIGTERM`.

- `preStop: { sleep: { seconds: N } }` is the native form (version status: [Volatile facts](#volatile-facts)). It needs no shell, so it works on distroless and scratch images. On older clusters, fall back to `exec: { command: ["sh", "-c", "sleep 5"] }`, which fails on shell-less images.
- Set `terminationGracePeriodSeconds` greater than `preStop` delay plus the app's drain time; the preStop time counts against it.
- Shutdown semantics (readiness flip, drain order, timeouts): `reliability`; app-side handling: `backend`.

Headless Service for StatefulSet DNS: `clusterIP: None` returns pod IPs, each pod gets `<pod>-<n>.<service>.<namespace>.svc.cluster.local`.

---

## Native Sidecar Containers

Native sidecar containers are declared via `initContainers` with `restartPolicy: Always`.

### Full Example with Sidecar

The snippet shows only the sidecar wiring; add the pod and container `securityContext`, probes, and `serviceAccountName` from the production example above so it passes the `restricted` standard.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels: { app.kubernetes.io/name: api }
  template:
    metadata:
      labels: { app.kubernetes.io/name: api }
    spec:
      securityContext:
        runAsNonRoot: true
        seccompProfile: { type: RuntimeDefault }
      initContainers:
        # Regular init container: runs to completion before the main container starts
        - name: fetch-config
          image: registry.example.com/config-fetcher:1.4.0@sha256:<digest>
          args: ["--out", "/etc/app"]
          securityContext:
            allowPrivilegeEscalation: false
            capabilities: { drop: ["ALL"] }
          volumeMounts:
            - { name: app-config, mountPath: /etc/app }
        # Native sidecar: restartPolicy Always keeps it running beside the main container
        - name: log-shipper
          image: registry.example.com/log-shipper:2.1.0@sha256:<digest>
          restartPolicy: Always
          securityContext:
            allowPrivilegeEscalation: false
            capabilities: { drop: ["ALL"] }
          resources:
            requests: { cpu: 50m, memory: 64Mi }
            limits: { memory: 128Mi }
          volumeMounts:
            - { name: shared-logs, mountPath: /var/log/app, readOnly: true }
      containers:
        - name: api
          image: registry.example.com/api:1.2.3@sha256:<digest>
          securityContext:
            allowPrivilegeEscalation: false
            capabilities: { drop: ["ALL"] }
          volumeMounts:
            - { name: shared-logs, mountPath: /var/log/app }
            - { name: app-config, mountPath: /etc/app, readOnly: true }
      volumes:
        - name: shared-logs
          emptyDir: {}
        - name: app-config
          emptyDir: {}
```

Do not run schema migrations in an init container: every replica would migrate on every start. Run them once as a Job or pipeline step (see Database Migration Job below and `database`).

**Lifecycle order:** native sidecars (`restartPolicy: Always`) start first, then regular init containers run to completion, then main containers start. On shutdown, main containers stop first, then native sidecars.

**Common sidecar use cases:** log shippers, metrics collectors, proxy agents (Vault, Envoy), file syncing.

---

## Secret Patterns

### External Secrets (Recommended for Production)

```yaml
# Using External Secrets Operator
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: db-credentials
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: aws-secrets-manager
    kind: ClusterSecretStore
  target:
    name: db-credentials
  data:
    - secretKey: password
      remoteRef:
        key: production/db
        property: password
```

ESO API versions track the operator release (see [Volatile facts](#volatile-facts)); use `external-secrets.io/v1` for `ExternalSecret`, `SecretStore`, and `ClusterSecretStore`, and check the installed CRD versions (`kubectl get crd externalsecrets.external-secrets.io -o jsonpath='{.spec.versions[*].name}'`).

---

## Ingress Patterns (Legacy)

> **Note:** the Ingress API is frozen; use Gateway API for new work (migration: [operators-gateway.md](operators-gateway.md)). Controller retirement status: `networking` Volatile Facts. Both can coexist during migration.

### Ingress with TLS (existing clusters)

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api-ingress
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    # controller-specific annotations (rate limits, rewrites) are not portable
spec:
  ingressClassName: <your-ingress-class>
  tls:
    - hosts: [api.example.com]
      secretName: api-tls
  rules:
    - host: api.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: api
                port: { number: 80 }
```

---

## Job & CronJob Patterns

### Database Migration Job

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: db-migrate-v1.2.3
spec:
  backoffLimit: 3
  ttlSecondsAfterFinished: 3600
  template:
    spec:
      restartPolicy: Never
      securityContext: { runAsNonRoot: true, runAsUser: 10001 }
      containers:
        - name: migrate
          image: registry.example.com/api:1.2.3@sha256:<digest>
          command: ["npm", "run", "migrate"]
          securityContext:
            runAsNonRoot: true
            allowPrivilegeEscalation: false
            capabilities: { drop: ["ALL"] }
            seccompProfile: { type: RuntimeDefault }
          envFrom:
            - secretRef: { name: db-credentials }
```

### Scheduled Backup CronJob

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: db-backup
spec:
  schedule: "0 2 * * *"  # Daily at 2 AM
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 3
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          securityContext: { runAsNonRoot: true, runAsUser: 999, fsGroup: 999 }   # the postgres image's non-root user
          containers:
            - name: backup
              image: postgres:17@sha256:<digest>
              command: ["pg_dump", "-Fc", "-f", "/backups/backup.dump"]
              securityContext:
                allowPrivilegeEscalation: false
                capabilities: { drop: ["ALL"] }
                seccompProfile: { type: RuntimeDefault }
              volumeMounts:
                - name: backups
                  mountPath: /backups
          volumes:
            - name: backups
              persistentVolumeClaim: { claimName: backup-pvc }
```

---

## PodDisruptionBudget

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: api-pdb
spec:
  maxUnavailable: 1      # or minAvailable below the replica count
  selector:
    matchLabels:
      app.kubernetes.io/name: api
```

Create a PDB for production workloads with 2 or more replicas: it stops a node drain from taking down too many at once. On a single-replica workload `minAvailable: 1` (or `maxUnavailable: 0`) blocks every drain and cluster upgrade, so skip the PDB there. It guards voluntary disruption only; node loss needs the topology spread in [SKILL.md](../SKILL.md#hard-rules).

---

## Resource Quotas & LimitRanges

A quota on `limits.cpu` forces every container to declare a CPU limit; quota `requests.cpu` and memory limits instead unless CPU limits are wanted.

A LimitRange supplies default requests and a default memory limit to containers that omit them.

Do not set `default` or `max` for CPU unless CPU limits are intended: they inject a CPU limit into every container that lacks one.

---

## Pod Security Standards

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: production
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/audit: restricted
    pod-security.kubernetes.io/warn: restricted
```

`restricted` requires `runAsNonRoot`, no privilege escalation, `drop: [ALL]` capabilities (only `NET_BIND_SERVICE` may be added back), seccomp `RuntimeDefault` or `Localhost`, restricted volume types and no host namespaces. A read-only root filesystem is not required by `restricted`; it is a recommended extra. The `enforce`, `audit`, and `warn` modes can use different levels, so roll out with `warn` and `audit` first.

---

## Volatile facts

Unverified: the source text carried no date. Check against the cluster and release notes before stating any of these.

- `preStop.sleep` is beta and on by default since Kubernetes 1.30, GA in 1.34.
- Native sidecars are GA since Kubernetes 1.33.
- External Secrets Operator: `v1beta1` stopped being served in v0.17.0.
