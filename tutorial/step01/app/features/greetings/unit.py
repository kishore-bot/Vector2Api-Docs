"""The paths of greetings, and who may call them."""

from vector2 import query, unit

from features.greetings.service import GreetingsService, GreetingsStatus


@unit
class Greetings:
    service: GreetingsService

    # public=True: everybody may call it. Without it a signed-in caller is needed;
    # allow=PERMISSION asks for one permission.
    @query(public=True)
    def status(self) -> GreetingsStatus:
        return self.service.status()
