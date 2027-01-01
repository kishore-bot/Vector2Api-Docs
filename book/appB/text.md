All settings live in `vector.toml`. A table with a wrong or unknown key stops the app before it serves, and `vector2 config show` lists every value with its source (chapter 20). The engine's tables come first, then those of modules. Your own tables, such as `[reminders]`, are read by a class with `@settings` (chapter 6).

## Tables of the engine

| Table | What it sets | Guide |
| --- | --- | --- |
| `[app]` | the name of the app | [settings](settings.md) |
| `[server]` | address, port, workers, certificate, log | [settings](settings.md) |
| `[limits]` | sizes, times and how many at once | [settings](settings.md) |
| `[pools]` | threads of `@on(blocking)` and `@on(cpu)` | [threads](threads.md) |
| `[imports]` | libraries that load at first use | [injection](injection.md) |
| `[security]` | headers of every answer, fresh logins | [settings](settings.md) |
| `[modules]` | the modules in use | [modules](modules.md) |
| `[shape]` | monolith, modular or services | [borders](borders.md) |
| `[services]` | the services of a split app | [services](services.md) |
| `[flavors]` | what differs in `dev`, `uat` and `release` | [settings](settings.md) |
| `[session]` | sessions in a cookie | [cookie_sessions](cookie_sessions.md) |
| `[cache]` | a cache on a server that workers share | [cache](cache.md) |
| `[answers]` | folders and redirect targets of answers | [files_out](files_out.md) |
| `[cors]` | web pages of other addresses that may call | [cors](cors.md) |

## Tables of modules

A module reads the table of its own name. Install the module first (`vector2 install NAME`). Not every module has settings.

| Table | Module | Guide |
| --- | --- | --- |
| `[a2a]` | Agent to agent calls over A2A, in and out | [a2a](a2a.md) |
| `[agents]` | Agents with tools, approvals and spend limits | [agent-memory](agent-memory.md) |
| `[agui]` | Experimental AG-UI events for named read-only routes | [experimental-protocols](experimental-protocols.md) |
| `[ai]` | One door to language models, with quota, price and limits | [ai](ai.md) |
| `[compression]` | gzip, zstd and brotli answers | [compression](compression.md) |
| `[db]` | Models, the ten words of @db, tenant rules and the plan runner | [ai](ai.md) |
| `[events]` | Events that are stored with your data and delivered later | [events](events.md) |
| `[files]` | File sharing over HTTPS and WebDAV | [files](files.md) |
| `[flags]` | Typed feature flags with audited changes per tenant and user | [flags](flags.md) |
| `[format]` | Formats your Python and removes what is not used | [format](format.md) |
| `[geo]` | Maps: PostGIS shapes and OGC API Features | [geo](geo.md) |
| `[graphql]` | GraphQL made from the routes of the app | [graphql](graphql.md) |
| `[grpc]` | gRPC made from the routes of the app | [grpc](grpc.md) |
| `[http]` | Bounded outgoing HTTPS calls with typed JSON answers | [http](http.md) |
| `[jobs]` | Work that runs later, with retries and schedules | [jobs](jobs.md) |
| `[languages]` | Messages and HTTP errors in the language of the request | [languages](languages.md) |
| `[login]` | Passwords, tokens, API keys, two-step login and passkeys | [login](login.md) |
| `[mail]` | Mail over SMTP: STARTTLS or TLS, AUTH PLAIN or LOGIN over TLS only | [mail](mail.md) |
| `[mcp]` | Offers chosen routes of the app as tools to AI agents over MCP | [mcp](mcp.md) |
| `[mcp_client]` | Calls allowed tools of other MCP servers for agents | [mcp_client](mcp_client.md) |
| `[mqtt]` | MQTT 5: stored events out, and @on_message for messages in | [mqtt](mqtt.md) |
| `[notify]` | One call to reach a user by site, mail, webhook, SMS or push, as the user chose | [notify](notify.md) |
| `[oidc]` | Checks tokens of an outside OpenID Connect provider and signs users in with it | [oidc](oidc.md) |
| `[openapi]` | OpenAPI description and the docs page | [openapi](openapi.md) |
| `[otel]` | OpenTelemetry export | [otel](otel.md) |
| `[payments]` | Agents pay for a call: x402 (HTTP 402) and AP2 mandates | [payments](payments.md) |
| `[pulse]` | What your app did: requests, errors, slow ones | [dashboard](dashboard.md) |
| `[rag]` | Answers from your own documents, with sources | [rag](rag.md) |
| `[remote]` | Calls between the services of an app: certificates on both sides, signed caller | [services](services.md) |
| `[roles]` | Roles and rules: who may do what | [roles](roles.md) |
| `[sandbox]` | Runs untrusted Python in an isolated process (Linux) | [sandbox](sandbox.md) |
| `[static]` | Files from a folder | [static](static.md) |
| `[storage]` | One way to store files, on any provider: the rules and the services | [storage](storage.md) |
| `[uploads]` | Large files in parts that go on after a cut (tus 1.0) | [uploads](uploads.md) |
| `[userdata]` | Export and erase the data of a person | [userdata](userdata.md) |
| `[utcp]` | Experimental UTCP manual export and fixed-origin HTTP tools | [experimental-protocols](experimental-protocols.md) |
| `[webhooks]` | Signed calls out, and @webhook for calls in (Stripe, GitHub, Standard, own) | [webhooks](webhooks.md) |
