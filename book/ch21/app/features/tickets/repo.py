from vector2 import Conflict, repo
from vector2.db import add, check, db, get, load, optional, page, save

from features.tickets.dto import TicketPage
from features.tickets.model import Comment, Ticket
from features.tickets.views import TicketFull


@repo
class TicketRepo:
    @db
    def create(self, subject: str, text: str, user: str) -> Ticket:
        return add(Ticket(subject=subject, text=text, opened_by=user))

    @db
    def listed(self, state: str | None, after: str | None) -> TicketPage:
        return page(
            Ticket, into=TicketPage, where=[optional(Ticket.state == state)], order=Ticket.id, size=20, cursor=after
        )

    @db
    def full(self, id: int) -> TicketFull:
        return load(TicketFull, id)

    @db
    def comment(self, ticket_id: int, author: str, text: str) -> Comment:
        get(Ticket, ticket_id)
        return add(Comment(ticket_id=ticket_id, author=author, text=text))

    @db
    def close(self, id: int) -> Ticket:
        ticket = get(Ticket, id, lock=True)
        check(ticket.state == "open", Conflict("this ticket is closed already"))
        save(Ticket, id, state="closed")
        return get(Ticket, id)
