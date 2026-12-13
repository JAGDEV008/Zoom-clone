from datetime import datetime, timedelta, timezone

API = "/api/v1"


def future_iso(days: int = 3) -> str:
    dt = datetime.now(timezone.utc) + timedelta(days=days)
    return dt.strftime("%Y-%m-%dT%H:%M:%S")


# ---------- dashboard ----------

def test_health(client):
    res = client.get(f"{API}/health")
    assert res.status_code == 200
    assert res.json()["database"] == "connected"


def test_current_user(client):
    res = client.get(f"{API}/users/me")
    assert res.status_code == 200
    assert res.json()["full_name"] == "Demo User"


def test_upcoming_meetings_are_listed(client):
    res = client.get(f"{API}/meetings/upcoming")
    assert res.status_code == 200
    assert len(res.json()) == 4


def test_recent_meetings_are_listed(client):
    res = client.get(f"{API}/meetings/recent")
    assert res.status_code == 200
    assert len(res.json()) == 4


# ---------- instant meeting ----------

def test_create_instant_meeting(client):
    res = client.post(f"{API}/meetings/instant", json={})
    assert res.status_code == 201
    body = res.json()
    code = body["meeting"]["meeting_code"]
    assert len(code) == 10 and code.isdigit()
    assert body["meeting"]["status"] == "live"
    assert body["meeting"]["invite_path"] == f"/join/{code}"
    assert body["participant"]["role"] == "host"


def test_instant_meeting_codes_are_unique(client):
    codes = {
        client.post(f"{API}/meetings/instant", json={}).json()["meeting"]["meeting_code"]
        for _ in range(5)
    }
    assert len(codes) == 5


def test_instant_meeting_is_saved(client):
    code = client.post(f"{API}/meetings/instant", json={}).json()["meeting"]["meeting_code"]
    res = client.get(f"{API}/meetings/{code}")
    assert res.status_code == 200
    assert res.json()["meeting_type"] == "instant"


# ---------- join ----------

def test_validate_existing_meeting_with_dashes(client):
    res = client.get(f"{API}/meetings/482-915-0376/validate")
    assert res.status_code == 200
    assert res.json()["joinable"] is True


def test_get_unknown_meeting_returns_404(client):
    res = client.get(f"{API}/meetings/0000000000")
    assert res.status_code == 404
    assert res.json()["code"] == "MEETING_NOT_FOUND"


def test_join_meeting_captures_display_name(client):
    res = client.post(f"{API}/meetings/4829150376/join", json={"display_name": "Rahul"})
    assert res.status_code == 200
    body = res.json()
    assert body["participant"]["display_name"] == "Rahul"
    assert body["meeting"]["status"] == "live"  # first join starts the meeting


def test_join_ended_meeting_returns_409(client):
    res = client.post(f"{API}/meetings/5092638417/join", json={"display_name": "Rahul"})
    assert res.status_code == 409
    assert res.json()["code"] == "MEETING_NOT_JOINABLE"


def test_join_unknown_meeting_returns_404(client):
    res = client.post(f"{API}/meetings/0000000000/join", json={"display_name": "Rahul"})
    assert res.status_code == 404


def test_join_with_blank_name_returns_422(client):
    res = client.post(f"{API}/meetings/4829150376/join", json={"display_name": "   "})
    assert res.status_code == 422


# ---------- schedule ----------

def test_schedule_meeting_appears_in_upcoming(client):
    payload = {
        "title": "Internship Demo",
        "description": "Demo of my project",
        "scheduled_start": future_iso(),
        "duration_minutes": 45,
    }
    res = client.post(f"{API}/meetings/schedule", json=payload)
    assert res.status_code == 201
    assert res.json()["status"] == "scheduled"

    upcoming = client.get(f"{API}/meetings/upcoming").json()
    assert len(upcoming) == 5
    assert any(m["title"] == "Internship Demo" for m in upcoming)


def test_schedule_in_the_past_is_rejected(client):
    payload = {
        "title": "Old meeting",
        "scheduled_start": "2020-01-01T10:00:00",
        "duration_minutes": 30,
    }
    assert client.post(f"{API}/meetings/schedule", json=payload).status_code == 422


def test_schedule_with_invalid_duration_is_rejected(client):
    payload = {"title": "Too short", "scheduled_start": future_iso(), "duration_minutes": 2}
    assert client.post(f"{API}/meetings/schedule", json=payload).status_code == 422


def test_schedule_without_title_is_rejected(client):
    payload = {"scheduled_start": future_iso(), "duration_minutes": 30}
    assert client.post(f"{API}/meetings/schedule", json=payload).status_code == 422


def test_schedule_with_blank_title_is_rejected(client):
    payload = {"title": "   ", "scheduled_start": future_iso(), "duration_minutes": 30}
    assert client.post(f"{API}/meetings/schedule", json=payload).status_code == 422


# ---------- leave / end ----------

def test_leave_meeting(client):
    created = client.post(f"{API}/meetings/instant", json={}).json()
    code = created["meeting"]["meeting_code"]
    pid = created["participant"]["id"]

    res = client.post(f"{API}/meetings/{code}/leave", json={"participant_id": pid})
    assert res.status_code == 200
    assert res.json()["status"] == "left"

# ---------- host start ----------

def test_host_start_scheduled_meeting_gets_host_role(client):
    res = client.post(f"{API}/meetings/4829150376/start")
    assert res.status_code == 200
    body = res.json()
    assert body["participant"]["role"] == "host"
    assert body["meeting"]["status"] == "live"


def test_host_start_twice_does_not_duplicate_participant(client):
    first = client.post(f"{API}/meetings/4829150376/start").json()
    second = client.post(f"{API}/meetings/4829150376/start").json()
    assert first["participant"]["id"] == second["participant"]["id"]


def test_start_ended_meeting_returns_409(client):
    assert client.post(f"{API}/meetings/5092638417/start").status_code == 409

# ---------- host controls ----------

def _host_and_guest(client):
    host = client.post(f"{API}/meetings/4829150376/start").json()["participant"]
    guest = client.post(
        f"{API}/meetings/4829150376/join", json={"display_name": "Rahul"}
    ).json()["participant"]
    return host, guest


def test_host_can_mute_all(client):
    host, guest = _host_and_guest(client)
    res = client.post(
        f"{API}/meetings/4829150376/mute-all", json={"participant_id": host["id"]}
    )
    assert res.status_code == 200
    by_name = {p["display_name"]: p for p in res.json()}
    assert by_name["Rahul"]["is_muted"] is True
    assert by_name["Demo User"]["is_muted"] is False  # host is never muted


def test_guest_cannot_mute_all(client):
    _, guest = _host_and_guest(client)
    res = client.post(
        f"{API}/meetings/4829150376/mute-all", json={"participant_id": guest["id"]}
    )
    assert res.status_code == 403


def test_host_can_remove_participant(client):
    host, guest = _host_and_guest(client)
    res = client.delete(
        f"{API}/meetings/4829150376/participants/{guest['id']}?by={host['id']}"
    )
    assert res.status_code == 200
    assert res.json()["status"] == "removed"
    names = [p["display_name"] for p in client.get(f"{API}/meetings/4829150376/participants").json()]
    assert "Rahul" not in names


def test_host_cannot_be_removed_and_guest_cannot_remove(client):
    host, guest = _host_and_guest(client)
    assert (
        client.delete(
            f"{API}/meetings/4829150376/participants/{host['id']}?by={host['id']}"
        ).status_code
        == 403
    )
    assert (
        client.delete(
            f"{API}/meetings/4829150376/participants/{host['id']}?by={guest['id']}"
        ).status_code
        == 403
    )

# ---------- profile ----------

def test_update_profile_name(client):
    res = client.patch(f"{API}/users/me", json={"full_name": "  Jagdeep Singh "})
    assert res.status_code == 200
    assert res.json()["full_name"] == "Jagdeep Singh"
    assert client.get(f"{API}/users/me").json()["full_name"] == "Jagdeep Singh"


def test_update_profile_blank_name_rejected(client):
    assert client.patch(f"{API}/users/me", json={"full_name": "   "}).status_code == 422

# ---------- profile photo ----------

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 100


def test_upload_avatar(client, tmp_path):
    res = client.post(
        f"{API}/users/me/avatar", files={"file": ("me.png", PNG, "image/png")}
    )
    assert res.status_code == 200
    url = res.json()["avatar_url"]
    assert url.startswith("/uploads/") and url.endswith(".png")
    assert client.get(f"{API}/users/me").json()["avatar_url"] == url

    # Avatar is served from /uploads/ and still works from DB if local disk file is gone
    fetched = client.get(url)
    assert fetched.status_code == 200
    assert fetched.content == PNG
    (tmp_path / url.rsplit("/", 1)[-1]).unlink()
    fetched_from_db = client.get(url)
    assert fetched_from_db.status_code == 200
    assert fetched_from_db.content == PNG


def test_upload_fake_image_is_rejected(client):
    res = client.post(
        f"{API}/users/me/avatar", files={"file": ("a.png", b"not an image", "image/png")}
    )
    assert res.status_code == 422
    assert res.json()["code"] == "INVALID_FILE"


def test_upload_too_large_is_rejected(client):
    big = b"\x89PNG\r\n\x1a\n" + b"0" * (2 * 1024 * 1024 + 1)
    res = client.post(f"{API}/users/me/avatar", files={"file": ("big.png", big, "image/png")})
    assert res.status_code == 413


def test_remove_avatar(client):
    client.post(f"{API}/users/me/avatar", files={"file": ("me.png", PNG, "image/png")})
    res = client.delete(f"{API}/users/me/avatar")
    assert res.status_code == 200
    assert res.json()["avatar_url"] is None


# ---------- email change ----------

def test_update_email(client):
    res = client.patch(
        f"{API}/users/me",
        json={"full_name": "Demo User", "email": "  New.Mail@Example.com "},
    )
    assert res.status_code == 200
    assert res.json()["email"] == "new.mail@example.com"  # trimmed + lowercase


def test_app_still_works_after_email_change(client):
    client.patch(
        f"{API}/users/me", json={"full_name": "Demo User", "email": "other@example.com"}
    )
    assert client.get(f"{API}/users/me").json()["email"] == "other@example.com"
    assert len(client.get(f"{API}/meetings/upcoming").json()) == 4
    assert client.post(f"{API}/meetings/instant", json={}).status_code == 201


def test_invalid_email_is_rejected(client):
    for bad in ["notanemail", "a@b", "a b@c.com", "@x.com"]:
        res = client.patch(f"{API}/users/me", json={"full_name": "Demo User", "email": bad})
        assert res.status_code == 422, bad


def test_email_unchanged_when_not_sent(client):
    before = client.get(f"{API}/users/me").json()["email"]
    client.patch(f"{API}/users/me", json={"full_name": "Only Name"})
    assert client.get(f"{API}/users/me").json()["email"] == before


# ---------- end meeting (secured) ----------

def test_host_can_end_meeting_and_nobody_can_join_after(client):
    created = client.post(f"{API}/meetings/instant", json={}).json()
    code = created["meeting"]["meeting_code"]
    host_id = created["participant"]["id"]

    res = client.post(f"{API}/meetings/{code}/end", json={"participant_id": host_id})
    assert res.status_code == 200
    assert res.json()["status"] == "ended"

    join = client.post(f"{API}/meetings/{code}/join", json={"display_name": "Late"})
    assert join.status_code == 409


def test_guest_cannot_end_meeting(client):
    _, guest = _host_and_guest(client)
    res = client.post(f"{API}/meetings/4829150376/end", json={"participant_id": guest["id"]})
    assert res.status_code == 403


def test_end_without_participant_id_is_rejected(client):
    code = client.post(f"{API}/meetings/instant", json={}).json()["meeting"]["meeting_code"]
    assert client.post(f"{API}/meetings/{code}/end").status_code == 422