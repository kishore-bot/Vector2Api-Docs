# Performance

The same todo API on four servers, measured on 29 December 2026. 2.0 was a trained build (PGO) of the commit `8cd00ad`. Three rounds, medians, no errors.

| Requests in a second, 32 clients | 2.0 | Go | Spring Boot | FastAPI |
| --- | --- | --- | --- | --- |
| **1 CPU** | | | | |
| One task | **25,162** | 7,693 | 9,454 | 1,790 |
| List of 20 | **14,066** | 7,596 | 5,958 | 899 |
| Statistics | 10,465 | 6,432 | 10,521 | 1,778 |
| Mixed, 10 % writes | **10,122** | 4,398 | 3,697 | 1,230 |
| Change a task | **3,615** | 620 | 573 | 412 |
| Create a task | **2,711** | 554 | 486 | 403 |
| **4 CPUs** | | | | |
| One task | **26,279** | 17,156 | 22,989 | 4,787 |
| List of 20 | 12,136 | 10,361 | 12,582 | 2,467 |
| Statistics | 14,135 | 16,114 | **22,922** | 4,303 |
| Mixed, 10 % writes | **10,674** | 4,411 | 4,045 | 2,594 |
| Change a task | **4,393** | 595 | 538 | 433 |
| Create a task | **2,995** | 519 | 450 | 409 |

No bold: too close to call.

**The writes are not a fair race.** 2.0 locks one project or task, the other servers lock all tasks of a tenant. With the same lock, 2.0 is behind Go and Spring Boot: see the next part.

## Where 2.0 loses

- **Writes with the same lock.** 2.0 reached 71 to 81 % of the requests of Go, with 1 and with 4 CPUs: the rows "matching lock" in the chart. The newer `lock="writes"` was ahead of Go in the run of 28 December below; it is not in the chart.
- **Statistics with 4 CPUs.** Go and Spring Boot were faster. With 1 CPU, Spring Boot was as fast as 2.0.
- **One client that creates.** Go 512 and Spring Boot 505 requests in a second, 2.0 435.
- **Memory.** 2.0 used 31 MB with 1 CPU and 119 MB with 4, as it runs one process for each CPU. Go used 15 and 17 MB. Spring Boot used up to 324 MB, FastAPI 242 MB.
- **Start.** Go was ready after 0.4 seconds, 2.0 after 1.2, FastAPI after 1.6, Spring Boot after 5.5.

## How to read the chart

One task reads a task with its related data. List of 20 gives a page of tasks. Statistics counts. Mixed has 10 % writes. Change and create are single writes.

- **Throughput**: finished requests in one second. Higher is better.
- **P99 latency**: 99 of 100 requests were done in this time. Lower is better.
- **Memory** of the server under load. Lower is better.

## 28 December: the newer way to write the app

The todo app of the chart is written the older way. For this earlier run its statistics became one `@db` function and its lock `lock="writes"`; the Go server stayed the same. How many times as many requests in a second as the Go server; above 1 means that 2.0 is faster. 32 clients.

| Work | 1 CPU | 4 CPUs | Same lock for each write as Go, 1 CPU | Same lock, 4 CPUs |
| --- | --- | --- | --- | --- |
| One task | 3.31 | 1.50 | | |
| List of 20 | 1.92 | 1.19 | | |
| Statistics | 2.41 | 1.23 | | |
| Mixed, 10 % writes | 2.66 | 2.62 | 1.45 | 1.34 |
| Change a task | 5.11 | 7.46 | 1.84 | 1.68 |
| Create a task | 4.74 | 5.89 | 1.61 | 1.55 |

- **For writes, the two columns on the right are the fair comparison.** The normal app of 2.0 locks less than the Go app does.
- The lock is `lock="writes"`: it lets go before the disk has the data, and answers only after it. The same can be built in Go; this Go app does not have it.
- **One place behind:** under the same lock with 4 CPUs, the slowest 1 % of "Mixed" took 66 ms, Go 49 ms.
- 2.0 was a trained build (PGO) of the commit `b7bbef1`. Three rounds, medians, the same laptop. The same program can differ from itself by up to 14 % there, so take small differences for equal.
- Features added after that commit are not in these numbers.

## How it was measured

A laptop with an i7-11800H under WSL2: it compares servers with each other, and says nothing about your server. The server had 1 or 4 CPUs, PostgreSQL 4 others, the load client 4 more. 2.0 runs four processes with 4 CPUs.

2.0 makes 20 indexes for this app by itself; for the test every server had the same eight, so writes with all its own indexes are probably slower.

Source: Test 5, run `20261228T191625Z`.
