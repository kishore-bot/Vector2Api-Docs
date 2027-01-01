from vector2 import Caller, Created, Flow, Send, command, query, stream, unit

from features.tickets.dto import NewComment, NewTicket, State, TicketOut, TicketPage
from features.tickets.events import TicketChanged
from features.tickets.repo import TicketRepo
from features.tickets.views import TicketFull


@unit
class Tickets:
    repo: TicketRepo
    changed: Send[TicketChanged]
    feed: Flow[TicketChanged]

    @command(path="/", allow="tickets:open", success=Created("/tickets/{id}"))
    async def open(self, new: NewTicket, caller: Caller) -> TicketOut:
        ticket = await self.repo.create(new.subject, new.text, caller.user_id)
        await self.changed(TicketChanged(ticket.id, "opened"))
        return ticket

    @query(path="/", allow="tickets:read")
    async def listed(self, state: State | None = None, after: str | None = None) -> TicketPage:
        """The tickets of the company."""
        return await self.repo.listed(state, after)

    @query(path="/{id}", allow="tickets:read")
    async def one(self, id: int) -> TicketFull:
        return await self.repo.full(id)

    @command(path="/{id}/comments", allow="tickets:open")
    async def comment(self, id: int, new: NewComment, caller: Caller) -> TicketFull:
        await self.repo.comment(id, caller.user_id, new.text)
        await self.changed(TicketChanged(id, "commented"))
        return await self.repo.full(id)

    @command(path="/{id}/close", allow="tickets:work")
    async def close(self, id: int) -> TicketOut:
        """Closes a ticket."""
        ticket = await self.repo.close(id)
        await self.changed(TicketChanged(id, "closed"))
        return ticket

    @stream(allow="tickets:read")
    def live(self) -> Flow[TicketChanged]:
        return self.feed
