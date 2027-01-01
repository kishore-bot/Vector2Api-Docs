from vector2.testing import caller

ANN = caller("ann", tenant="town", allow=["books:write", "loans:write"])
EVE = caller("eve", tenant="other", allow=["books:write", "loans:write"])


def add_book(client, who=ANN):
    return client.post("/books", json={"title": "Emma"}, caller=who).json["id"]


def test_nobody_may_add_without_a_login(client):
    assert client.post("/books", json={"title": "Emma"}).status == 401


def test_a_book_is_lent_once(client):
    book = add_book(client)

    first = client.post(f"/loans/{book}", caller=ANN)
    assert first.status == 200
    assert first.json == {"book": "Emma", "borrower": "ann"}

    assert client.post(f"/loans/{book}", caller=ANN).status == 409


def test_another_town_does_not_see_the_book(client):
    book = add_book(client)
    assert client.post(f"/loans/{book}", caller=EVE).status == 404
