# Performance

The same todo API on eight servers, measured on 27 December 2026. **2.0 was slower than 1.0.0 at reads in this test.** The cause was found and corrected on the same day. The full test was not repeated since, so the chart shows the numbers as they were.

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
