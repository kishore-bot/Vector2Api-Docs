from dataclasses import dataclass
from typing import Annotated

from vector2 import Inject, MaxLen, MinLen, command, query, unit
from vector2.agents import Agent, Agents, Memory, Note, agent


@dataclass
class NewNote:
    text: Annotated[str, MinLen(1), MaxLen(500)]


@unit(path="/helper")
class Helper:
    @agent("Help with the todo list. Use the tools. Answer in one sentence.", memory=Memory(recall=10), tools=["Tasks.listed"], allow="tasks:read")
    async def ask(self, question: str) -> Agent:
        """Answers with what the user's tasks are."""

    @command(allow="tasks:write")
    async def remember(self, new: NewNote, agents: Inject[Agents]) -> Note:
        return await agents.remember(new.text)

    @query(allow="tasks:read")
    async def notes(self, agents: Inject[Agents]) -> list[Note]:
        return await agents.notes()
