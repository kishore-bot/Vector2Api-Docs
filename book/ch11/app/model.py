from datetime import date
from typing import Annotated

from vector2.db import Index, Model, Ref, key


class Room(Model, tenant=True, unique=[("tenant_id", "name")]):
    id: int = key()
    tenant_id: str
    name: str


class Booking(Model, tenant=True, unique=[("room_id", "day", "hour")]):
    id: int = key()
    tenant_id: str
    room_id: Annotated[int, Ref(Room, on_delete="cascade")]
    day: date
    hour: int
    user_id: Annotated[str, Index()]
    email: str
