from vector2 import App, query, unit


@unit
class Greetings:
    @query(public=True)
    def hello(self):
        return "hello"


app = App(Greetings)
