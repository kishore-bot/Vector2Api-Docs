from datetime import date

from vector2 import App, Caller, Created, NoContent, command, query, unit
from vector2.jobs import job
from vector2.mail import Mailer, Message

from dto import BookingOut, NewBooking, NewRoom, RoomOut
from repo import Desk


@unit
class Rooms:
    desk: Desk

    @command(path="/", allow="desk:admin", success=Created("/rooms/{id}"))
    async def add(self, new: NewRoom) -> RoomOut:
        return await self.desk.add_room(new.name)

    @query(path="/", allow="desk:book")
    async def all(self) -> list[RoomOut]:
        return await self.desk.rooms()


@unit
class Bookings:
    desk: Desk
    mailer: Mailer

    @job(retries=3, deadline="30s")
    async def confirm(self, id: int) -> None:
        booking = await self.desk.one(id)
        message = Message(
            to=[booking.email],
            subject="Booking confirmed",
            text=f"Room {booking.room_id}, {booking.day} at {booking.hour}:00.",
        )
        await self.mailer.send(message, key=f"booking-{id}")

    @command(path="/", allow="desk:book", success=Created("/bookings/{id}"))
    async def book(self, new: NewBooking, caller: Caller) -> BookingOut:
        booking = await self.desk.book(new.room_id, new.day, new.hour, caller.user_id, new.email)
        await self.confirm.later(booking.id)
        return booking

    @query(path="/", allow="desk:book")
    async def of_day(self, room_id: int, day: date) -> list[BookingOut]:
        return await self.desk.of_day(room_id, day)

    @command(path="/{id}", method="DELETE", allow="desk:book", success=NoContent())
    async def cancel(self, id: int, caller: Caller) -> None:
        await self.desk.cancel(id, caller.user_id)


app = App(
    Rooms,
    Bookings,
    tokens={
        "ann-token": Caller("acme", "ann", ("desk:admin", "desk:book")),
        "bob-token": Caller("acme", "bob", ("desk:book",)),
        "eve-token": Caller("globex", "eve", ("desk:admin", "desk:book")),
    },
)
