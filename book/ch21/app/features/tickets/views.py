"""A row with its children. It names a table, so it does not stand in dto.py."""

from dataclasses import dataclass
from typing import Annotated

from vector2.db import Children

from features.tickets.model import Comment


@dataclass
class TicketFull:
    id: int
    subject: str
    text: str
    opened_by: str
    state: str
    comments: Annotated[list[str], Children(Comment.ticket_id, only=Comment.text, limit=50)]
