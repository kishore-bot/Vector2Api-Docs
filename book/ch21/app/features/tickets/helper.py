from vector2 import Inject, command, unit
from vector2.agents import Agent, Agents, agent


@unit(path="/helper")
class Helper:
    @agent(
        "Help the staff of the company with their tickets. Use the tools.",
        tools=["Tickets.listed", "Tickets.close"],
        allow="tickets:read",
    )
    async def ask(self, question: str) -> Agent:
        """Answers about the tickets of the caller's company."""

    @command(allow="tickets:work")
    async def approve(self, run: str, approval: str, agents: Inject[Agents]) -> Agent:
        return await agents.approve(run, approval)
