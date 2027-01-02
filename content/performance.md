# Performance

The same todo API on four servers, measured on 2 January 2027. 2.0 was a trained build (PGO) of the commit `cb5b7e09`, which is **the coming 2.0.0b4**: 2.0.0b3 is slower in statistics and in creating. Three rounds, medians, no errors.

| Requests in a second, 32 clients | 2.0 | Go | Spring Boot | FastAPI |
| --- | --- | --- | --- | --- |
| **1 CPU** | | | | |
| One task | **23,962** | 7,287 | 8,539 | 1,672 |
| List of 20 | **12,816** | 6,952 | 5,406 | 919 |
| Statistics | **24,309** | 6,319 | 9,760 | 1,619 |
| Mixed, 10 % writes | **10,735** | 4,062 | 3,461 | 1,175 |
| Change a task | **3,385** | 639 | 570 | 421 |
| Create a task | **2,843** | 554 | 486 | 409 |
| **4 CPUs** | | | | |
| One task | **23,455** | 15,546 | 21,413 | 4,370 |
| List of 20 | 10,942 | 8,969 | 10,843 | 2,373 |
| Statistics | 19,438 | 14,389 | **21,071** | 4,091 |
| Mixed, 10 % writes | **10,702** | 4,196 | 3,900 | 2,442 |
| Change a task | **4,122** | 592 | 537 | 422 |
| Create a task | **3,235** | 522 | 448 | 419 |

No bold: too close to call.

**The writes in this table are not a fair race.** 2.0 locks one project or task, the other servers lock all tasks of a tenant. The next table compares the same lock.

## Writes with the same lock

Here 2.0 also locks the whole tenant for each write, with `lock="writes"`. The setting [`lock_commit`](database.md#when-the-lock-is-free-lock_commit) says when the lock is free again.

| Requests in a second, 32 clients | 2.0, `early` | 2.0, `disk` | Go | Spring Boot |
| --- | --- | --- | --- | --- |
| **1 CPU** | | | | |
| Mixed, 10 % writes | 6,312 | 4,559 | 4,062 | 3,461 |
| Change a task | 1,268 | 605 | 639 | 570 |
| Create a task | 1,000 | 569 | 554 | 486 |
| **4 CPUs** | | | | |
| Mixed, 10 % writes | 6,157 | 4,040 | 4,196 | 3,900 |
| Change a task | 971 | 541 | 592 | 537 |
| Create a task | 882 | 506 | 522 | 448 |

- **`disk` is the fair comparison.** As in the other servers, the next write waits until the disk has the one before. Then the disk sets the speed, and 2.0, Go and Spring Boot are close to each other.
- **`early`** is what 2.0 does when you set nothing. The lock is free before the disk has written, the answer still waits for the disk. Another request can see the row a moment before it is safe on the disk. The same can be built in Go or Spring Boot; these apps do not have it.

## Where 2.0 loses

- **Statistics with 4 CPUs.** Spring Boot was 8 % faster.
- **Single writes with the same lock and `disk`.** Go changed 6 % more tasks with 1 CPU and 9 % more with 4, and created 3 % more with 4.
- **One client that creates.** Go 507 requests in a second, Spring Boot 499, 2.0 475.
- **The slowest 1 % of "Mixed" with the same lock and 4 CPUs.** 69 ms with `early` and 112 with `disk`; Go 50, Spring Boot 57.
- **Memory.** 2.0 used about 30 MB with 1 CPU and 117 MB with 4, as it runs one process for each CPU. Go used 14 and 17 MB, FastAPI 66 and 242, Spring Boot 268 and 324.
- **Start.** Go was ready after 0.4 seconds, 2.0 after 1.2, FastAPI after 1.7, Spring Boot after 5.7.

## How to read the chart

One task reads a task with its related data. List of 20 gives a page of tasks. Statistics counts. Mixed has 10 % writes. Change and create are single writes. "Matching lock" is the same lock with `disk`.

- **Throughput**: finished requests in one second. Higher is better.
- **P99 latency**: 99 of 100 requests were done in this time. Lower is better.
- **Memory** of the server under load. Lower is better.

## How it was measured

A laptop with an i7-11800H under WSL2: it compares servers with each other, and says nothing about your server. The server had 1 or 4 CPUs, PostgreSQL 4 others, the load client 4 more. 2.0 runs four processes with 4 CPUs.

The app is written the way the guides show it. Its statistics are one `@db` function with `count`, so the database counts.

2.0 makes 20 indexes for this app by itself; for the test every server had the same eight, so writes with all its own indexes are probably slower.

Source: Test 7, run `20270102T094152Z`.
