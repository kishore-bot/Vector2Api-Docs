from vector2 import App, command, unit


@unit
class Items:
    @command(path="/{id}/take", public=True)
    async def take(self, id: int) -> str:
        raise ValueError("not enough left")


app = App(Items)
