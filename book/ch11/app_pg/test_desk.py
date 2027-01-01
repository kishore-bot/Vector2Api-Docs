from vector2.testing import caller

ANN = caller("ann", tenant="acme", allow=["desk:admin", "desk:book"])
BOB = caller("bob", tenant="acme", allow=["desk:book"])
EVE = caller("eve", tenant="globex", allow=["desk:admin", "desk:book"])

SLOT = {"day": "2027-03-14", "hour": 10, "email": "ann@example.com"}


def room(client):
    return client.post("/rooms", json={"name": "Blue"}, caller=ANN).json["id"]


def test_a_slot_is_taken_once(client):
    slot = {**SLOT, "room_id": room(client)}
    assert client.post("/bookings", json=slot, caller=ANN).status == 201
    assert client.post("/bookings", json=slot, caller=BOB).status == 409


def test_only_the_owner_cancels(client):
    slot = {**SLOT, "room_id": room(client)}
    booking = client.post("/bookings", json=slot, caller=ANN).json["id"]
    assert client.delete(f"/bookings/{booking}", caller=BOB).status == 403
    assert client.delete(f"/bookings/{booking}", caller=ANN).status == 204


def test_another_company_cannot_book_our_room(client):
    slot = {**SLOT, "room_id": room(client)}
    assert client.post("/bookings", json=slot, caller=EVE).status == 404


def test_the_confirmation_is_sent(client):
    slot = {**SLOT, "room_id": room(client)}
    client.post("/bookings", json=slot, caller=ANN)
    assert client.jobs()[0].name == "Bookings.confirm"

    client.run_jobs()

    assert client.mails()[0].to == ("ann@example.com",)
