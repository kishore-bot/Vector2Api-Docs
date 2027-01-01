The words that you import or write as decorators, grouped by job. Each links to the guide that explains it. The [API reference](reference.md) has the same list with a filter.

## Routing

| Word | What it does | Guide |
| --- | --- | --- |
| `@unit` | Groups routes under one path. | [handlers](handlers.md) |
| `@query` | A read: GET. | [handlers](handlers.md) |
| `@command` | A write: POST, PUT, PATCH or DELETE. | [handlers](handlers.md) |
| `@stream` | Gives items one by one. | [handlers](handlers.md) |
| `@session` | Talks with one client over a WebSocket. | [sessions_live](sessions_live.md) |
| `Feature` | Units that belong together, with a border around them. | [borders](borders.md) |
| `@contract` | What other features may call. | [together](together.md) |

## Types

| Word | What it does | Guide |
| --- | --- | --- |
| `Range` | The smallest and largest number. | [types](types.md) |
| `MinLen` | The shortest text or list. | [types](types.md) |
| `MaxLen` | The longest text or list. | [types](types.md) |
| `Pattern` | The form of a text. | [types](types.md) |
| `Email` | A mail address. | [types](types.md) |

## Access

| Word | What it does | Guide |
| --- | --- | --- |
| `Caller` | Who sends the request: tenant, user, permissions. | [handlers](handlers.md) |
| `@guard` | Decides whether a method may run. | [guard](guard.md) |
| `@rule` | Which rows, or which calls, a permission allows. | [roles](roles.md) |
| `Access` | The roles and rules of the app. | [roles](roles.md) |
| `CookieSession` | Keeps an object in the browser, encrypted. | [cookie_sessions](cookie_sessions.md) |
| `@around` | Runs before and after a method. | [around](around.md) |
| `NotFound` | An error that becomes a 404. | [handlers](handlers.md) |

## Lifecycle

| Word | What it does | Guide |
| --- | --- | --- |
| `@provider` | Something that others ask for by its type. | [injection](injection.md) |
| `Inject` | Asks for it in one method. | [injection](injection.md) |
| `@on_start` | Runs when the app starts. | [injection](injection.md) |
| `@on_stop` | Runs when the app stops. | [injection](injection.md) |
| `@settings` | A class filled from vector.toml. | [settings](settings.md) |
| `Secret` | A value that is never printed. | [settings](settings.md) |

## Data

| Word | What it does | Guide |
| --- | --- | --- |
| `Model` | A table as a class. | [database](database.md) |
| `@db` | A database function, read once at the start. | [database](database.md) |
| `load` | A row with its children. | [database](database.md) |
| `optional` | A filter that is left out when it is None. | [database](database.md) |
| `Encrypted` | A field that is sealed in the database. | [database](database.md) |
| `@cached` | Keeps the answers of a @db function. | [database](database.md) |
| `Storage` | Keeps files here or with a cloud provider. | [storage](storage.md) |
| `@state` | A value that keeps its readers up to date. | [state](state.md) |

## Background

| Word | What it does | Guide |
| --- | --- | --- |
| `@event` | Something that happened, with its data. | [flow](flow.md) |
| `Send` | Sends events of one type. | [flow](flow.md) |
| `Flow` | Reads events of one type. | [flow](flow.md) |
| `@listen` | Works on stored events, at least once. | [events](events.md) |
| `@job` | Work that runs later. | [batches](batches.md) |
| `@saga` | Work in steps that can be taken back. | [sagas](sagas.md) |
| `@flags` | Typed switches for each tenant and user. | [flags](flags.md) |

## Integrations

| Word | What it does | Guide |
| --- | --- | --- |
| `Mailer` | Sends mail over SMTP. | [mail](mail.md) |
| `@webhook` | Takes signed calls of other systems. | [webhooks](webhooks.md) |
| `@on_message` | Takes a message of an MQTT device. | [mqtt](mqtt.md) |
| `@paid` | A route that agents pay for. | [payments](payments.md) |

## AI

| Word | What it does | Guide |
| --- | --- | --- |
| `AI` | Asks a language model. | [ai](ai.md) |
| `@agent` | An AI agent with tools and limits. | [ai](ai.md) |
| `@rag` | Answers from your own documents. | [rag](rag.md) |
| `Memory` | What an agent keeps about a user. | [agent-memory](agent-memory.md) |
| `Suite` | Typed cases that an agent must pass. | [evals](evals.md) |

## Tests

| Word | What it does | Guide |
| --- | --- | --- |
| `Client` | Calls the app inside a test, without a port. | [testing](testing.md) |
| `caller` | A caller made by hand. | [testing](testing.md) |

## Words inside `Annotated`

A rule or a note about a field stands inside `Annotated`.

| Word | For | Chapter |
| --- | --- | --- |
| `Range`, `MinLen`, `MaxLen`, `Pattern`, `Email`, `Url` | rules of a value | 5 |
| `Form`, `MaxSize`, `Types` | forms and files | 5 and 16 |
| `Header`, `Cookie`, `Query` | where a value comes from | 3 |
| `Ref`, `Index`, `Unique` | relations and rules of a column | 7 |
| `Children`, `Count` | the rows that point at a row | 7 |
