from dataclasses import dataclass
from typing import Annotated, Literal

from vector2 import MaxLen, MinLen
from vector2.db import Children

from features.tickets.model import Comment

State = Literal["open", "closed"]


@dataclass
class NewTicket:
    subject: Annotated[str, MinLen(3), MaxLen(100)]
    text: Annotated[str, MinLen(1), MaxLen(2000)]


@dataclass
class NewComment:
    text: Annotated[str, MinLen(1), MaxLen(2000)]


@dataclass
class TicketOut:
    id: int
    subject: str
    opened_by: str
    state: str


@dataclass
class TicketPage:
    tickets: list[TicketOut]
    next: str | None


@dataclass
class TicketFull:
    id: int
    subject: str
    text: str
    opened_by: str
    state: str
    comments: Annotated[list[str], Children(Comment.ticket_id, only=Comment.text, limit=50)]
