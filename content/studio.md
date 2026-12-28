# Vector Studio

Use Vector Studio inside VS Code to send a request to your running Vector2API app. The left pane lists routes by feature, the middle pane builds a form from your Python types, and the right pane shows the response.

![Vector Studio: the routes of a shop on the left, the form of POST /orders in the middle, the answer 200 with the order on the right](studio.png)

## Open Studio

1. Install the Vector2API 2.0 VS Code extension and open a trusted project containing `vector.toml`. The extension uses the project's own `.venv`. Install the development wheel there first. For a project in WSL, open the folder in a WSL window.
2. Start your app from the Vector2API view in the dev flavor.
3. Open the Command Palette and choose **Vector2API: Open Vector Studio**. You can also select **Call** above a route.

## Make your first call

With the [Quickstart](start.md) app running, press **Ctrl+K** inside Studio and filter for `hello`. Use the arrow keys to select `GET /greetings/hello`. This public route needs no input. Press **Ctrl+Enter** to send it.

Look for HTTP 200 and this response in the right pane.

```json
{"message":"hello"}
```

Check the elapsed time, headers and body. For a protected route, use **Vector2API: Store a token for an identity**, then select that identity under **Call as**. VS Code keeps the token in its secret storage.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No routes | Check the workspace trust setting and the project's virtual environment. Studio reads the output of `vector2 explain --json`, which imports your app. |
| Wrong app | Set `vector2api.target` to the entry file. The default is `app.py`. |
| Connection refused | Start the backend or update `vector2api.url` if you started it separately. Its default is `https://localhost:8443`. |

The editor on this documentation site changes snippets locally. Vector Studio sends real calls through `vector2 call --json`. The current extension does not include saved requests, live stream inspection or custom request headers in Studio.
