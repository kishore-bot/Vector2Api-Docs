from vector2 import Inject, MaxLen, MinLen, command, query, unit
from vector2.agents import Agent, Agents, Memory, Note, agent

from features.tasks.dto import NewNote


@unit(path="/helper")
class Helper:
    @agent("Help with the todo list. Use the tools. Answer in one sentence.", memory=Memory(recall=10), tools=["Tasks.all"], allow="tasks:read")
    async def ask(self, question: str) -> Agent:
        """Answers about the tasks of the signed-in user."""

    @command(allow="tasks:write")
    async def remember(self, new: NewNote, agents: Inject[Agents]) -> Note:
        return await agents.remember(new.text)

    @query(allow="tasks:read")
    async def notes(self, agents: Inject[Agents]) -> list[Note]:
        return await agents.notes()
