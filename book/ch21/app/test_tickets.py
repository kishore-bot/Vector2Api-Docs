from vector2.testing import caller

ANN = caller("ann", tenant="acme", allow=["tickets:read", "tickets:open"])
SAM = caller("sam", tenant="acme", allow=["tickets:read", "tickets:open", "tickets:work"])
EVE = caller("eve", tenant="globex", allow=["tickets:read", "tickets:open", "tickets:work"])


def opened(client) -> int:
    new = {"subject": "Printer is broken", "text": "It only makes noise."}
    return client.post("/tickets", json=new, caller=ANN).json["id"]


def test_another_company_cannot_see_or_change_a_ticket(client):
    ticket = opened(client)
    assert client.get(f"/tickets/{ticket}", caller=EVE).status == 404
    assert client.post(f"/tickets/{ticket}/close", caller=EVE).status == 404
    assert client.get("/tickets", caller=EVE).json["tickets"] == []


def test_a_customer_cannot_close(client):
    ticket = opened(client)
    assert client.post(f"/tickets/{ticket}/close", caller=ANN).status == 403


def test_a_ticket_is_closed_once(client):
    ticket = opened(client)
    assert client.post(f"/tickets/{ticket}/close", caller=SAM).status == 200
    assert client.post(f"/tickets/{ticket}/close", caller=SAM).status == 409
