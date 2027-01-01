from vector2 import App, Caller, command, query, unit


@unit
class Orders:
    @query(allow="orders:read")
    async def mine(self, caller: Caller) -> list[str]:
        return [caller.tenant, caller.user_id]

    @query(path="/login", public=True)
    async def login_page(self) -> str:
        return "Sign in here, then go back to the program that asked."

    @command(path="/cancel", allow="orders:write")
    async def cancel(self, caller: Caller) -> list[str]:
        return [caller.tenant, caller.user_id]


app = App(Orders)
