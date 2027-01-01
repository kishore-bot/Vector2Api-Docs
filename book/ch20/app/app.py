from vector2 import App, Secret, command, query, settings, unit


@settings("gateway")
class Gateway:
    url: str
    key: Secret


@unit
class Tickets:
    gateway: Gateway

    @query(public=True)
    async def gateway_url(self) -> str:
        return self.gateway.url


app = App(Tickets)
