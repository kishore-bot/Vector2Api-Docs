# Performance

The goal for Vector2API 2.0.0 is to serve more requests per second than 1.0.0 without increasing tail latency or memory use. **2.0.0 is unmeasured in this comparison.** The charts use the December 2026 todo API benchmark.

## How to read these results

One task reads a task with its related data. List of 20 returns a page of tasks. Statistics runs an aggregation. Mixed includes 10% writes. Change and create measure individual writes.

- **Throughput** counts completed requests per second. Higher is better.
- **P99 latency** is the time by which 99% of requests completed. Lower is better.
- **Memory** shows the server footprint under load. Lower is better.

Vector2API served the task and list reads through declared Rust routes. The other applications ran handlers. The database reached its CPU limit on those four-CPU read tests. Treat these results as measurements of the whole application.

## Where the comparison changes

The default Vector2API application locked one project or task for writes. The other applications locked all tasks for a tenant. The matching-lock row uses the same broader lock on Vector2API. Compare that row for writes when evaluating equivalent contention.

Spring Boot led the statistics workload at both CPU allocations. Go used less memory. With one client, Go created a task at 513 requests per second and Vector2API 1.0.0 reached 338.

## Test conditions

On 26 December 2026, the same todo API passed 142 contract checks on each server. The run used an i7-11800H laptop under WSL2, HTTP/1.1 over TLS with persistent connections and PostgreSQL 18.7. The database and load generator each had four CPUs separate from the server allocation.

Servers ran in rotating order for three rounds with a freshly seeded database. Each measurement lasted five seconds after two seconds of warm-up. A 14-second read phase preceded the first measurement. The charts show medians across three rounds. The 231 runs recorded zero errors.

Source: Test 4, run `20261226T010811Z`, from `bench/results/20261226T010811Z/summary.md`. The release comparison identifies `vector2-next` as version 1.0.0, `vector2` as 0.4.0 and `vector2-lock` as 1.0.0 with the matching lock.

## Measuring 2.0.0

Repeat the same workloads, client counts, lock policies and contract checks with both releases on the same machine. Compare throughput, P99 latency, memory and errors together. Record the raw runs and the variation between rounds before claiming an improvement.
