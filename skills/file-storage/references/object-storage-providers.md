# Object Storage Providers

Short-list of object storage providers mapped to the use-case decisions taught in SKILL.md. Use this when you need concrete names; pick the pattern first. Provider features, maintenance status, licenses, and prices change — verify before choosing.

## Contents

- [Provider Comparison](#provider-comparison)
- [Use-Case Shortlist](#use-case-shortlist)
- [Notes on Egress and Pricing](#notes-on-egress-and-pricing)
- [Malware Scanning Options](#malware-scanning-options)
- [Compliance and Data Residency](#compliance-and-data-residency)

---

## Provider Comparison

| Provider | Type | S3-compatible | Egress | Strengths | Trade-offs |
|---|---|---|---|---|---|
| AWS S3 | Hyperscaler native | Native (canonical API) | Paid | Deepest IAM/Lambda integration, widest tier set (Standard, IA, Glacier, Express One Zone) | Expensive egress, vendor lock on IAM/triggers |
| Google Cloud Storage (GCS) | Hyperscaler native | Interop API (partial) | Paid | Resumable uploads, BigQuery/Firebase integration | Egress cost; interop limited vs native GCS API |
| Azure Blob Storage | Hyperscaler native | No (AzCopy/Blob API) | Paid | Entra ID integration, Functions triggers, hot/cool/archive tiers | Not S3-compatible out of the box |
| Cloudflare R2 | Edge object store | Yes | Zero | Zero egress, Workers integration, built-in CDN | Newer, smaller tooling ecosystem |
| Backblaze B2 | Independent | Yes | Low / free via CF partners | Cheapest storage, simple pricing | Fewer integrations, single region class |
| Self-hosted S3-compatible (Ceph RGW, Garage, SeaweedFS, MinIO AIStor) | Self-hosted | Yes (coverage varies) | Your infra | On-prem, air-gapped, data sovereignty | You run it; durability is on you. The MinIO community repository was archived in April 2026 per the text of this note (verify current status; source-only, AGPLv3); the commercial edition is AIStor. Check each project's maintenance status, edition, and license before choosing |
| Tigris | Multi-region object store | Yes | Low | Globally replicated S3 API, edge-close writes | Newer; fewer native integrations |

---

## Use-Case Shortlist

| Pattern (from SKILL.md) | Typical short-list |
|---|---|
| Lowest-latency reads in one cloud | AWS S3, GCS, Azure Blob (match the cloud of compute) |
| Multi-cloud / avoid egress fees | Cloudflare R2, Backblaze B2 (often paired with Cloudflare CDN) |
| Self-hosted / on-prem | Ceph RGW, Garage, SeaweedFS, or a commercially supported S3-compatible product |
| Archival / cold | S3 Glacier, GCS Archive, Azure Archive |
| CDN-integrated | Cloudflare R2 (Workers + CDN), or AWS S3 + CloudFront, or GCS + Cloud CDN |
| Compliance-bound region | Hyperscaler local region (AWS, Azure, GCP) with BAA/DPA; sovereign-cloud partners |

---

## Notes on Egress and Pricing

- Egress cost often dominates total spend for read-heavy workloads; model it from expected monthly bytes served, and compare zero-egress providers when a large share of stored bytes leaves the cloud.
- Lifecycle tiering cuts storage cost on aging data, but cold tiers add retrieval fees, minimum storage durations, and retrieval delays. Model costs with current price sheets; figures in blog posts go stale.
- Multipart upload abort rules are critical — orphaned parts accumulate and bill indefinitely.

---

## Compliance and Data Residency

- Hyperscalers publish BAA, HIPAA, SOC 2, ISO 27001 attestations per region.
- Independent providers (R2, B2) publish narrower scopes — check your compliance framework before choosing.
- For EU/UK data sovereignty, confirm the bucket region is in-country and that the provider offers a signed DPA.
- Self-hosted storage shifts compliance burden fully to you — encryption at rest, audit logs, key rotation.

---

## Malware Scanning Options

Availability varies by region.

| Platform | Option |
|---|---|
| AWS S3 | GuardDuty Malware Protection for S3 (scans new objects, tags results) |
| Azure Blob Storage | Microsoft Defender for Storage, on-upload malware scanning |
| Google Cloud Storage | No native malware scanner; event-triggered antivirus (for example ClamAV on Cloud Run triggered by object finalize events) or a partner product. Sensitive Data Protection (formerly Cloud DLP) classifies sensitive data and does not detect malware |
| Any provider, self-hosted | ClamAV daemon fed by upload events, scanning streamed objects |
