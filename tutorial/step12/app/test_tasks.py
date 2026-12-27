from vector2.testing import caller

from features.tasks.dto import NewTask

ANN = caller("ann", tenant="home", allow=["tasks:read", "tasks:write"])
EVE = caller("eve", tenant="work", allow=["tasks:read", "tasks:write"])


def test_tasks_need_a_caller(client):
    assert client.get("/tasks").status == 401


def test_a_task_is_finished_once(client):
    added = client.post("/tasks", json=NewTask("Buy milk"), caller=ANN)
    assert added.status == 201
    finish = f"/tasks/{added.json['id']}/finish"
    assert client.post(finish, caller=ANN).json["done"]
    assert client.post(finish, caller=ANN).status == 409


def test_another_tenant_sees_nothing(client):
    added = client.post("/tasks", json=NewTask("Buy milk"), caller=ANN)
    assert client.get(f"/tasks/{added.json['id']}", caller=EVE).status == 404
