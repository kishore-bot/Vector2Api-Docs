Not every client is a web page. Another team wants a description of your API to generate code from it. A phone
app asks for exactly the fields that it shows. An AI agent of somebody else wants to use your routes as tools.
Vector2API makes these from the routes that you already have. You write the route once, and the type, the
permission and the checks follow it through every door.

Install: `vector2 install openapi graphql mcp`.

## The app

{{file app/vector.toml}}

{{file app/app.py}}

The docstring of a method is its description in all of these.

{{seen "check"}}

A short program calls the same app through three doors:

{{file app/doors.py}}

## OpenAPI

With the module `openapi`, the app answers `GET /openapi.json` with its own description, in OpenAPI 3.2, made
from the same types that check requests. `GET /docs` is a page for people.

{{seen "openapi"}}

Without `serve = true` both are served only in `dev`. Where they are served, everybody who reaches the app can
read the route names, the permissions and how one signs in. Decide that on purpose.

## GraphQL

The module `graphql` builds a schema from the routes: a `@query` is a query field, a `@command` a mutation, a
`@stream` a subscription. The name is the unit and the method, so `Orders.get` is `ordersGet`.

{{seen "graphql"}}

The second request had no token and got the same refusal as an HTTP request would.

## MCP: your routes as tools of an agent

The Model Context Protocol is how AI agents of other programs learn what they may call. `[mcp]` names the
routes: `tools` for reads and `writes` for changes. Nothing that is not named can be used.

{{seen "mcp"}}

A tool call is a normal call of the route by the caller of the request, with their permission and their
tenant. The list shows a tool only to a caller who may use it. The program of the agent decides whether to ask
its user before a write, not you.

The same route over plain HTTP:

{{seen "http"}}

## A mistake: a name that is not a route

{{file app_name/vector.toml lines=17-19}}

{{seen "name"}}

The app does not start. A list that names nothing real would leave you thinking that the agent has a tool it
does not have.

## gRPC and A2A

The module `grpc` serves the routes over gRPC, made from the same types, for services of other teams in other
languages: [grpc.md](grpc.md). The module `a2a` speaks the Agent2Agent protocol: other agents can ask your
agents and named routes, and your app can ask theirs: [a2a.md](a2a.md). Neither is run in this chapter.

## When not to add a door

Every door is a way in that you have to look after. Add GraphQL when clients really need to pick fields, MCP
when somebody really brings an agent. For one front end of your own, plain HTTP and the OpenAPI description
are usually enough. Name as few tools as the job needs, and no write that cannot be undone without a person.

## What it costs

A module adds its own checks and limits, and some behaviour of HTTP does not exist behind another protocol:
status codes become codes in the answer. A change of a method name is a change of the tool and field names that
clients use.

## Summary

- One route, several doors: HTTP, OpenAPI, GraphQL, gRPC, MCP, A2A.
- Permissions and types hold behind every door.
- Name tools explicitly; a wrong name stops the start.
