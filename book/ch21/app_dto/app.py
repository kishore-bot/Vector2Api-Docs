from vector2 import App, Caller

from features.tickets import tickets

CUSTOMER = ("tickets:read", "tickets:open")
STAFF = ("tickets:read", "tickets:open", "tickets:work")

app = App(
    tickets,
    tokens={
        "ann-token": Caller("acme", "ann", CUSTOMER),
        "sam-token": Caller("acme", "sam", STAFF),
        "eve-token": Caller("globex", "eve", STAFF),
    },
)
