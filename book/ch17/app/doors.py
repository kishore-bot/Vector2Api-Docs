"""Calls the same app through its other doors: the API description, GraphQL and MCP."""

import json
import os
import ssl
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = os.environ.get("BASE", "https://127.0.0.1:8443")
TRUST_DEV = ssl._create_unverified_context()


def send(path: str, body: dict | None = None, token: str | None = "ann-token", **headers: str) -> dict:
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = None if body is None else json.dumps(body).encode()
    if data:
        headers["Content-Type"] = "application/json"
    try:
        return json.load(urlopen(Request(BASE + path, data, headers), context=TRUST_DEV))
    except HTTPError as error:
        return json.load(error)


def mcp(method: str, **params: object) -> dict:
    return send("/mcp", {"jsonrpc": "2.0", "id": 1, "method": method, "params": params},
                accept="application/json, text/event-stream", **{"mcp-protocol-version": "2025-11-25"})


match sys.argv[1]:
    case "openapi":
        described = send("/openapi.json")
        print("openapi", described["openapi"])
        for path, methods in described["paths"].items():
            for method, one in methods.items():
                print(method.upper(), path, "-", one["summary"])
    case "graphql":
        question = {"query": "{ ordersGet(id: 3) { id state } }"}
        print(json.dumps(send("/graphql", question)))
        print(json.dumps(send("/graphql", question, token=None)))
    case "mcp":
        for tool in mcp("tools/list")["result"]["tools"]:
            print("tool", tool["name"], "-", tool["description"])
        called = mcp("tools/call", name="Orders.get", arguments={"id": 3})["result"]
        print("result", json.dumps(called["structuredContent"]))
