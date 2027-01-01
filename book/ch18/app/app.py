from vector2 import App, Caller, Inject, command, query, unit
from vector2.agents import Agent, Agents, agent
from vector2.ai import AI, Message

from shop import Orders


@unit(path="/help")
class Help:
    @agent("Help with the orders of the shop. Use the tools.", tools=["Orders.get", "Orders.cancel"], allow="orders:read")
    async def ask(self, question: str) -> Agent:
        """Answers about orders, for the signed-in user."""

    @command(allow="orders:write")
    async def approve(self, run: str, approval: str, agents: Inject[Agents]) -> Agent:
        return await agents.approve(run, approval)

    @command(allow="orders:read")
    async def shorten(self, text: str, ai: Inject[AI]) -> str:
        answer = await ai.ask("", [Message("user", "Say this in one line: " + text)])
        return answer.text


app = App(
    Orders,
    Help,
    tokens={
        "ann-token": Caller("shop", "ann", ("orders:read", "orders:write")),
        "bob-token": Caller("shop", "bob", ("orders:read",)),
    },
)
