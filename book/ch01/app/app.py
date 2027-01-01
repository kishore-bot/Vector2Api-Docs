from dataclasses import dataclass

from vector2 import App, query, unit


@dataclass
class Hello:
    message: str


@unit
class Greetings:
    @query(public=True)
    def hello(self) -> Hello:
        return Hello("hello")

    @query(public=True)
    def greet(self, name: str) -> Hello:
        return Hello(f"hello {name}")


app = App(Greetings)
