from vector2 import App, query, unit


@unit
class Greetings:
    @query
    def hello(self) -> str:
        return "hello"


app = App(Greetings)
