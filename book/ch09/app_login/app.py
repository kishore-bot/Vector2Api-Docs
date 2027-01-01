from vector2 import App, Caller, query, unit


@unit
class Diary:
    @query(allow="diary:read")
    async def whoami(self, caller: Caller) -> list[str]:
        return [caller.tenant, caller.user_id]


app = App(Diary)
