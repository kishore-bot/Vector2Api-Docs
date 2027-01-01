from dataclasses import dataclass

from vector2 import App, Caller, Email, NotFound, command, provider, unit
from vector2.http import Http, Refused
from vector2.notify import Notifier


@dataclass
class Rate:
    currency: str
    cents: int  # the price of one dollar, in cents of that currency


@provider
class RatesApi(Http):
    entry = "rates"


@dataclass
class NewOrder:
    currency: str
    dollars: int
    email: Email


@dataclass
class Receipt:
    total_cents: int


@unit
class Orders:
    rates: RatesApi
    notifier: Notifier

    @command(path="/", allow="orders")
    async def place(self, new: NewOrder, caller: Caller) -> Receipt:
        try:
            rate = await self.rates.get(f"/rates/{new.currency}", answer=Rate)
        except Refused as error:
            if error.answered == 404:
                raise NotFound("this currency is not sold") from None
            raise
        total = new.dollars * rate.cents
        await self.notifier.send(
            caller.user_id, "order.placed", "Your order", f"You pay {total} cents.", address=new.email
        )
        return Receipt(total)


app = App(Orders, tokens={"ann-token": Caller("shop", "ann", ("orders",))})
