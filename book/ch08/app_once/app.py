from vector2 import App, command, unit


@unit
class Items:
    @command(path="/take", public=True, once=True)
    async def take(self) -> str:
        return "taken"


app = App(Items)
