from vector2 import Caller
from vector2.roles import Access, Can, Role, rule

from model import Note


class NoteCan(Can):
    WRITE = "notes:write"
    MINE = "notes:mine"
    ALL = "notes:all"


class Member(Role):
    can = NoteCan.WRITE, NoteCan.MINE


class Lead(Role):
    can = NoteCan.WRITE, NoteCan.ALL


@rule(NoteCan.MINE)
class OwnNotes:
    def only(self, note: Note, user: Caller) -> bool:
        return note.owner == user.user_id


access = Access(roles=[Member, Lead], rules=[OwnNotes])
