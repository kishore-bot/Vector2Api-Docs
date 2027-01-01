from dataclasses import dataclass

from vector2 import event


@event(keep=0)
@dataclass
class TicketChanged:
    ticket: int
    what: str
