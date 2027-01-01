The version that chapter 1 installs is a beta: the whole framework may still change before 2.0.0. Each module also states its own state in its `module.toml`. The table below was made from those files.

## The modules

| Module | State | What it does |
| --- | --- | --- |
| `a2a` | trial | Agent to agent calls over A2A, in and out |
| `a2ui` | trial | Experimental A2UI 1.0 surface data |
| `agents` | trial | Agents with tools, approvals and spend limits |
| `agui` | trial | Experimental AG-UI events for named read-only routes |
| `ai` | trial | One door to language models, with quota, price and limits |
| `azure` | trial | Azure Blob Storage |
| `compression` | trial | gzip, zstd and brotli answers |
| `context` | trial | Tells coding agents what exists in your app |
| `csv` | trial | Typed CSV in and out |
| `dashboard` | trial | Pulse in the terminal |
| `db` | trial | Models, the ten words of @db, tenant rules and the plan runner |
| `evals` | trial | Scores the agents of an app against typed cases, for CI |
| `events` | trial | Events that are stored with your data and delivered later |
| `files` | trial | File sharing over HTTPS and WebDAV |
| `flags` | trial | Typed feature flags with audited changes per tenant and user |
| `format` | trial | Formats your Python and removes what is not used |
| `gcs` | trial | Google Cloud Storage |
| `geo` | trial | Maps: PostGIS shapes and OGC API Features |
| `graphql` | trial | GraphQL made from the routes of the app |
| `grpc` | trial | gRPC made from the routes of the app |
| `guard` | trial | Reviews changes made by coding agents |
| `http` | trial | Bounded outgoing HTTPS calls with typed JSON answers |
| `jobs` | trial | Work that runs later, with retries and schedules |
| `langchain` | trial | Bridge to LangChain and LangGraph (the one module with Python inside) |
| `languages` | trial | Messages and HTTP errors in the language of the request |
| `local` | trial | Files on this machine, under the project folder |
| `locks` | trial | Renewable database leases with fencing numbers |
| `login` | trial | Passwords, tokens, API keys, two-step login and passkeys |
| `mail` | trial | Mail over SMTP: STARTTLS or TLS, AUTH PLAIN or LOGIN over TLS only |
| `mcp` | trial | Offers chosen routes of the app as tools to AI agents over MCP |
| `mcp_client` | trial | Calls allowed tools of other MCP servers for agents |
| `mongodb` | trial | MongoDB |
| `mqtt` | trial | MQTT 5: stored events out, and @on_message for messages in |
| `neo4j` | trial | Neo4j |
| `nlweb` | trial | Experimental NLWeb JSON search over tenant documents |
| `notify` | trial | One call to reach a user by site, mail, webhook, SMS or push, as the user chose |
| `oasf` | trial | Experimental OASF agent record export |
| `oidc` | trial | Checks tokens of an outside OpenID Connect provider and signs users in with it |
| `openapi` | trial | OpenAPI description and the docs page |
| `otel` | trial | OpenTelemetry export |
| `payments` | trial | Agents pay for a call: x402 (HTTP 402) and AP2 mandates |
| `profiler` | trial | Where the CPU time goes (Python frames) |
| `pulse` | trial | What your app did: requests, errors, slow ones |
| `rag` | trial | Answers from your own documents, with sources |
| `remote` | trial | Calls between the services of an app: certificates on both sides, signed caller |
| `roles` | trial | Roles and rules: who may do what |
| `s3` | trial | Amazon S3 and compatible stores |
| `sandbox` | trial | Runs untrusted Python in an isolated process (Linux) |
| `static` | trial | Files from a folder |
| `storage` | trial | One way to store files, on any provider: the rules and the services |
| `testing` | trial | Tests an app in the process, without a port: typed client, chosen caller, fresh SQLite |
| `uploads` | trial | Large files in parts that go on after a cut (tus 1.0) |
| `userdata` | trial | Export and erase the data of a person |
| `utcp` | trial | Experimental UTCP manual export and fixed-origin HTTP tools |
| `webhooks` | trial | Signed calls out, and @webhook for calls in (Stripe, GitHub, Standard, own) |

## What this means

- **trial**: its names and settings may still change. Read the guide again when you update.
- Nothing is marked stable yet. Pin the exact version in your project, read the notes of a release before you update, and test the parts that you use.
- Protocols that are new or still being worked on by their standards bodies are named as experimental: [experimental-protocols.md](experimental-protocols.md).
