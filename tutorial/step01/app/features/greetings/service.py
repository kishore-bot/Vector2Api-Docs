"""The rules of the business of greetings."""

from dataclasses import dataclass

from vector2 import service


@dataclass
class GreetingsStatus:
    feature: str
    ready: bool


@service
class GreetingsService:
    def status(self) -> GreetingsStatus:
        return GreetingsStatus(feature="greetings", ready=True)
