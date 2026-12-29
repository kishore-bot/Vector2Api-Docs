# Vector Studio

Use Vector Studio inside VS Code to send a request to your running Vector2API app. The left pane lists routes by feature, the middle pane builds a form from your Python types, and the right pane shows the response.

![Vector Studio: the routes of a shop on the left, the form of POST /orders in the middle, the answer 200 on the right](studio.png)

## Open Studio

1. Install the Vector2API 2.0 VS Code extension and open a trusted project containing `vector.toml`. The extension uses the project's own `.venv`. Install the development wheel there first. For a project in WSL, open the folder in a WSL window.
2. Press the **V** in the bar at the left of VS Code. The side panel opens.
3. Press **Run app**, then **Open Vector Studio**.

![The side panel: the running shop, the button Open Vector Studio, four shortcuts, the routes and the suggestions](studio-side.png)

The four shortcuts open Studio on that tab. A press on a route opens its code. Point at a route to call it, to explain it or to copy it as curl. Below stand the suggestions of `vector2 check`, with **Show**, and **Fix** or **Ignore** where they fit.

The Command Palette (**Vector2API: Open Vector Studio**) and **Call** above a route in your code open Studio too.

## Make your first call

With the [Quickstart](start.md) app running, press **Ctrl+K** inside Studio and filter for `hello`. Use the arrow keys to select `GET /greetings/hello`. This public route needs no input. Press **Ctrl+Enter** to send it.

Look for HTTP 200 and this response in the right pane.

```json
{"message":"hello"}
```

Check the elapsed time, headers and body. For a protected route, use **Vector2API: Store a token for an identity**, then select that identity under **Call as**. VS Code keeps the token in its secret storage.

## Watch your app

Six tabs stand at the left: Routes, Advisor, Agents, App, Logs and Inspect. **App** shows what runs, and the last five minutes of CPU, memory, requests, errors and response time.

![The tab App: address, versions and workers of the running shop, charts of CPU, memory, requests and errors, and the newest requests](studio-app.png)

A new project shows this at once. An older one needs the module `pulse`: [VS Code](vscode.md#app) says how.

## Read the logs

**Logs** holds the newest 2,000 lines. One box filters them: `level:warning`, `logger:shop`, `age:5m`, `is:traceback`, or any word. A press on a request id shows only the lines of that request.

![The tab Logs: lines with time, level, logger and request id; errors with a traceback and the button Ask the assistant](studio-logs.png)

**Ask the assistant** fills in a question about the error. You send it yourself, with [your own AI](advisor.md).

## Ask the assistant

**Advisor** lists what to make better, says why and how. The assistant beside it answers questions about your app, with an AI that you choose: [The advisor](advisor.md) says how to connect one.

![The tab Advisor: three suggestions, the chosen one with its ideas, and the answer of the assistant with a table](studio-advisor.png)

## Inspect

Inspect works only in the flavor `dev`. It has four parts.

| Part | What it shows |
| --- | --- |
| Requests | Every kept request on a time line, where its time went, and its log lines |
| Database | The tables of your models and their newest rows, read only |
| Jobs | Waiting, running and failed [jobs](jobs.md). A failed one can run again or be removed |
| Slow code | The functions that used the most CPU in 10 seconds. A press opens the line |

![Inspect, Requests: one order is open, with its status, its id and the time of each part](studio-inspect.png)

In Database, choose a table at the left. A press on the name of a column sorts the rows, the box finds a word in the rows shown, and a press on a row opens all its values beside the table. **Next 50** reads older rows.

The database itself refuses every write from here. Columns that are encrypted or have a name such as `password` stay hidden, a table with tenants shows one tenant at a time, and personal data shows only after a press.

![Inspect, Database: the tables at the left, the rows of orders, and one row with all its values](studio-database.png)

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No routes | Check the workspace trust setting and the project's virtual environment. Studio reads the output of `vector2 explain --json`, which imports your app. |
| Wrong app | Set `vector2api.target` to the entry file. The default is `app.py`. |
| Connection refused | Start the backend or update `vector2api.url` if you started it separately. Its default is `https://localhost:8443`. |

The editor on this documentation site changes snippets locally. Vector Studio sends real calls through `vector2 call --json`. Studio has no saved requests, no view into live streams and no custom request headers. It does not show the database time of a request.
