# Performance

The same todo API on eight servers, measured on 27 December 2026. **2.0 was slower than 1.0.0 at reads in this test.** The cause was found and corrected on the same day. The chart keeps the numbers of that day for all eight servers. Against Go the test was repeated on 28 December: see the next part.

## 28 December: 2.0 against Go

How many times as many requests in a second as the Go server; above 1 means that 2.0 is faster. 32 clients.

| Work | 1 CPU | 4 CPUs | Same lock for each write as Go, 1 CPU | Same lock, 4 CPUs |
| --- | --- | --- | --- | --- |
| One task | 3.31 | 1.50 | | |
| List of 20 | 1.92 | 1.19 | | |
| Statistics | 2.41 | 1.23 | | |
| Mixed, 10 % writes | 2.66 | 2.62 | 1.45 | 1.34 |
| Change a task | 5.11 | 7.46 | 1.84 | 1.68 |
| Create a task | 4.74 | 5.89 | 1.61 | 1.55 |

- **For writes, the two columns on the right are the fair comparison.** The normal app of 2.0 locks less than the Go app does.
- The lock is `lock="tasks"`: it lets go before the disk has the data, and answers only after it. The same can be built in Go; this Go app does not have it.
- **One place behind:** under the same lock with 4 CPUs, the slowest 1 % of "Mixed" took 66 ms, Go 49 ms.
- 2.0 was a trained build (PGO) of the commit `b7bbef1`. Three rounds, medians, the same laptop. The same program can differ from itself by up to 14 % there, so take small differences for equal.
- Features added after that commit are not in these numbers.

## How to read the chart

One task reads a task with its related data. List of 20 gives a page of tasks. Statistics counts. Mixed has 10 % writes. Change and create are single writes.

- **Throughput**: finished requests in one second. Higher is better.
- **P99 latency**: 99 of 100 requests were done in this time. Lower is better.
- **Memory** of the server under load. Lower is better.

## Reads, before and after the correction

2.0 sent eight statements and ran Python for a task with its parts, where 1.0.0 sent one statement. Since then a route that only hands on costs no Python, and `load` reads a row with its children in one statement: see [Database](database.md#fewer-fields-and-a-row-with-its-children).

| 1 CPU, 32 clients | 2.0 in the chart | 2.0 corrected | 1.0.0 |
| --- | --- | --- | --- |
| One task, requests in a second | 5,437 | about 23,600 | 26,165 |
| List of 20, requests in a second | 2,873 | about 12,600 | 13,433 |

The corrected numbers come from one short run, not from three rounds. They show the size of the change, nothing finer.

## Where 2.0 loses, and where it wins

- With one CPU, Spring Boot, NestJS and Go were faster at statistics. Spring Boot was the fastest with four CPUs too.
- With the same lock as the others, 2.0 was behind Go, NestJS and Spring Boot at every write, probably because it holds the lock longer. That was not measured.
- With its own lock, 2.0 created more tasks in a second than 1.0.0: 1,959 against 1,540 with one CPU.
- It used less memory than 1.0.0: at most 31 MB against 40 MB with one CPU. Go used 22 MB.

The default apps of 2.0 and 1.0.0 lock one project or task for a write. The other servers lock all tasks of a tenant. Only the rows "matching lock" can be compared with them.

## How it was measured

Every server passed the same 142 checks of the API first. 294 runs without an error, three rounds, medians. A laptop with an i7-11800H under WSL2: it compares servers with each other, and says nothing about your server.

2.0 was the commit `c66935f`, 1.0.0 the commit `4d4cca1`, built with the same Rust and without a trained build. 2.0 makes 20 indexes for this app by itself; for the test every server had the same eight, so writes with all its own indexes are probably slower.

Source: Test 5, run `20261227T092626Z`.
