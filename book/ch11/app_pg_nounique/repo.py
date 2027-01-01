from datetime import date

from vector2 import Conflict, Forbidden, repo
from vector2.db import add, check, count, db, find, get, remove

from model import Booking, Room


@repo
class Desk:
    @db
    def add_room(self, name: str) -> Room:
        return add(Room(name=name))

    @db
    def rooms(self) -> list[Room]:
        return find(Room, order=Room.name, limit=100)

    @db
    def book(self, room_id: int, day: date, hour: int, user_id: str, email: str) -> Booking:
        get(Room, room_id)
        check(count(Booking, where=[Booking.room_id == room_id, Booking.day == day, Booking.hour == hour]) == 0,
              Conflict("this slot is taken"))
        return add(Booking(room_id=room_id, day=day, hour=hour, user_id=user_id, email=email))

    @db
    def of_day(self, room_id: int, day: date) -> list[Booking]:
        return find(Booking, where=[Booking.room_id == room_id, Booking.day == day], order=Booking.hour, limit=20)

    @db
    def one(self, id: int) -> Booking:
        return get(Booking, id)

    @db
    def cancel(self, id: int, user_id: str) -> None:
        booking = get(Booking, id, lock=True)
        check(booking.user_id == user_id, Forbidden("this is not your booking"))
        remove(Booking, where=[Booking.id == id])
