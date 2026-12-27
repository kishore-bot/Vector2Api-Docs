from vector2 import App, Caller

from features.tasks import tasks

app = App(
    tasks,
    tokens={
        "ann-token": Caller("home", "ann", ("tasks:read", "tasks:write")),
        "bob-token": Caller("home", "bob", ("tasks:read",)),
        "eve-token": Caller("work", "eve", ("tasks:read", "tasks:write")),
    },
)
