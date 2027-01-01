import asyncio
from collections.abc import AsyncIterator
from dataclasses import dataclass

from vector2 import App, Caller, Flow, Send, Session, command, event, query, session, state, stream, unit


@event(keep=0)
@dataclass
class Sold:
    item: str


@dataclass
class Total:
    sold: int


@dataclass
class Line:
    text: str


@dataclass
class Echo:
    room: str
    text: str


sales: list[str] = []


@unit
class Countdown:
    @stream(public=True)
    async def run(self, start: int = 3) -> AsyncIterator[int]:
        for number in range(start, 0, -1):
            yield number
            await asyncio.sleep(0.2)


@unit
class Shop:
    sold: Send[Sold]

    @command(allow="shop")
    async def sell(self, item: str) -> str:
        sales.append(item)
        await self.sold(Sold(item))
        return item


@unit
class Board:
    sold: Flow[Sold]

    @stream(allow="shop")
    def live(self) -> Flow[Sold]:
        return self.sold

    @state(on=Sold, shared=True)
    async def total(self) -> Total:
        return Total(len(sales))

    @stream(allow="shop")
    def totals(self) -> Flow[Total]:
        return self.total.flow()


@unit
class Chat:
    @session(public=True)
    async def room(self, session: Session[Line, Echo], room: str) -> None:
        async for line in session:
            await session.send(Echo(room, line.text))


app = App(
    Countdown,
    Shop,
    Board,
    Chat,
    tokens={"ann-token": Caller("shop", "ann", ("shop",)), "eve-token": Caller("other", "eve", ("shop",))},
)
