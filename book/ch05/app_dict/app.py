from vector2 import App, command, unit


@unit
class Signups:
    @command(path="/", public=True)
    async def add(self, new: dict) -> str:
        return "ok"


app = App(Signups)
