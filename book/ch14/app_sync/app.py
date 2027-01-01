from vector2 import App, stream, unit


@unit
class Countdown:
    @stream(public=True)
    def run(self, start: int = 3):
        for number in range(start, 0, -1):
            yield number


app = App(Countdown)
