from typing import Annotated

from vector2.db import Index, Model, Ref, key


class Ticket(Model, tenant=True):
    id: int = key()
    tenant_id: str
    subject: str
    text: str
    opened_by: str
    state: str = "open"


class Comment(Model, tenant=True):
    id: int = key()
    tenant_id: str
    ticket_id: Annotated[int, Ref(Ticket, on_delete="cascade"), Index()]
    author: str
    text: str
