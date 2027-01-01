from dataclasses import dataclass
from datetime import date
from typing import Annotated

from vector2 import Email, MaxLen, MinLen, Range


@dataclass
class NewRoom:
    name: Annotated[str, MinLen(1), MaxLen(40)]


@dataclass
class RoomOut:
    id: int
    name: str


@dataclass
class NewBooking:
    room_id: int
    day: date
    hour: Annotated[int, Range(8, 17)]
    email: Email


@dataclass
class BookingOut:
    id: int
    room_id: int
    day: date
    hour: int
    user_id: str
