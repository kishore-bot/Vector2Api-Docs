import time

from vector2.testing import Reply, caller

ANN = caller("ann", tenant="shop", allow=["orders"])
ORDER = {"currency": "eur", "dollars": 3, "email": "ann@example.com"}


def upstream(client, reply: Reply) -> None:
    client.answer("GET", "https://api.example.org/v1/rates/eur", reply)


def test_the_price_and_the_mail(client):
    upstream(client, Reply(json={"currency": "eur", "cents": 95}))

    answer = client.post("/orders", json=ORDER, caller=ANN)

    assert answer.json == {"total_cents": 285}
    time.sleep(2)  # the module sends with jobs of its own
    assert client.mails()[0].to == ("ann@example.com",)


def test_when_the_service_is_down_nothing_is_sent(client):
    upstream(client, Reply(status=500))

    assert client.post("/orders", json=ORDER, caller=ANN).status == 503
    time.sleep(2)
    assert client.mails() == []


def test_an_unknown_currency_is_not_found(client):
    upstream(client, Reply(status=404))

    assert client.post("/orders", json=ORDER, caller=ANN).status == 404


def test_a_call_without_an_answer_fails(client):
    assert client.post("/orders", json=ORDER, caller=ANN).status == 503
