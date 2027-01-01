from vector2 import App, blocking, on, query, unit


@unit
class Work:
    @on(blocking)
    async def read(self) -> str:
        return "done"

    @query(public=True)
    async def right(self) -> str:
        return await self.read()


app = App(Work)
