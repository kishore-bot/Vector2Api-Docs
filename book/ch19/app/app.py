from dataclasses import dataclass

from vector2 import App, command, query, repo, unit
from vector2.db import Model, add, cached, count, db, key


class Vote(Model):
    id: int = key()
    choice: str


@dataclass
class Tally:
    yes: int


@repo
class Votes:
    @db
    def cast(self, choice: str) -> Vote:
        return add(Vote(choice=choice))

    @cached(seconds=5)
    @db
    def tally(self) -> Tally:
        return Tally(count(Vote, where=[Vote.choice == "yes"]))


def heavy(limit: int) -> int:
    total = 0
    for number in range(limit):
        total += number * number % 7
    return total


@unit
class Poll:
    votes: Votes

    @command(path="/{choice}", public=True)
    async def cast(self, choice: str) -> int:
        return (await self.votes.cast(choice)).id

    @query(path="/", public=True)
    async def tally(self) -> Tally:
        return await self.votes.tally()

    @query(public=True)
    async def slow(self) -> int:
        return heavy(300_000)


app = App(Poll)
