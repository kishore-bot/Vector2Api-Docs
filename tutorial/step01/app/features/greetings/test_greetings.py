from features.greetings.unit import Greetings


def test_status(client):
    assert client.call(Greetings.status).ready
