def won(api, value, close_date):
    return api.deal(stage="Won", value=value, close_date=close_date)


def test_an_empty_dashboard(api):
    dashboard = api.get("/dashboard")
    assert dashboard["today"] == "2026-06-15"
    assert [month["revenue"] for month in dashboard["months"]] == [0] * 12
    assert dashboard["open_pipeline"]["value"] == 0
    assert [stage["share"] for stage in dashboard["funnel"]] == [0] * 5
    assert dashboard["follow_ups"] == dashboard["recent_activity"] == []


def test_won_deals_by_month(api):
    won(api, 100, "2026-06-15")
    won(api, 200, "2026-06-01")
    won(api, 400, "2026-05-31")
    won(api, 800, "2025-07-01")  # The first day of the oldest month shown
    won(api, 1600, "2025-06-30")  # A day too old
    api.deal(stage="Lost", value=9999)
    api.deal(stage="Negotiation", value=9999, close_date="2026-06-10")

    months = api.get("/dashboard")["months"]

    assert [month["month"] for month in months] == [
        *(f"2025-{number:02}-01" for number in range(7, 13)),
        *(f"2026-{number:02}-01" for number in range(1, 7)),
    ]
    assert [month["revenue"] for month in months] == [800, *[0] * 9, 400, 300]
    assert [month["deals"] for month in months] == [1, *[0] * 9, 1, 2]


def test_the_month_is_the_local_one(api, set_time):
    set_time("2026-06-30T23:59")  # Already July in UTC
    api.move(api.deal(value=100), "Won")
    assert api.get("/dashboard")["months"][-1] == {
        "month": "2026-06-01",
        "revenue": 100,
        "deals": 1,
    }


def test_the_open_pipeline(api):
    api.deal(stage="New", value=1000, close_date="2026-06-14")
    api.deal(stage="New", value=500, probability=50)
    api.deal(stage="Proposal", value=333)
    api.deal(stage="Won", value=9999)
    api.deal(stage="Lost", value=9999)

    pipeline = api.get("/dashboard")["open_pipeline"]

    assert (pipeline["deals"], pipeline["late"]) == (3, 1)
    assert (pipeline["value"], pipeline["expected_revenue"]) == (1833, 516.5)
    assert pipeline["stages"] == [
        {"stage": "New", "value": 1500, "expected_revenue": 350},
        {"stage": "Qualified", "value": 0, "expected_revenue": 0},
        {"stage": "Proposal", "value": 333, "expected_revenue": 166.5},
        {"stage": "Negotiation", "value": 0, "expected_revenue": 0},
    ]


def test_the_funnel_counts_the_furthest_stage_each_deal_reached(api):
    api.deal(value=100)
    api.deal(value=200, stage="Won", close_date="2020-01-01")
    lost = api.deal(value=300, stage="Proposal")
    api.move(lost, "Lost")
    moved_back = api.deal(value=400, stage="Negotiation")
    api.move(moved_back, "Qualified")

    funnel = api.get("/dashboard")["funnel"]

    assert [(stage["stage"], stage["value"], stage["share"]) for stage in funnel] == [
        ("New", 1000, 1),
        ("Qualified", 900, 0.9),
        ("Proposal", 900, 0.9),
        ("Negotiation", 600, 0.6),
        ("Won", 200, 0.2),
    ]


def test_follow_ups_run_from_the_most_overdue_until_theyre_done(api):
    contact, deal = api.contact(), api.deal()
    api.activity("Tomorrow", deal_id=deal["id"], follow_up_date="2026-06-16")
    api.activity("Yesterday", contact_id=contact["id"], follow_up_date="2026-06-14")
    api.activity("Today", deal_id=deal["id"], follow_up_date="2026-06-15")
    api.activity("No follow-up", deal_id=deal["id"])
    done = api.activity("Done", deal_id=deal["id"], follow_up_date="2026-06-10")
    api.patch(f"/activities/{done['id']}", done=True)
    api.move(deal, "Won")  # Closing the deal doesn't close its follow-ups

    follow_ups = api.get("/dashboard")["follow_ups"]

    assert [(entry["description"], entry["overdue"]) for entry in follow_ups] == [
        ("Yesterday", True),
        ("Today", False),
        ("Tomorrow", False),
    ]


def test_recent_activity_is_the_latest_five(api):
    deal = api.deal(name="Website")
    for hour in range(4, 10):
        api.activity(f"At {hour}", f"2026-06-15T0{hour}:00:00Z", deal_id=deal["id"])
    api.move(deal, "Qualified")

    recent = api.get("/dashboard")["recent_activity"]

    assert [entry["description"] for entry in recent] == [
        "Moved from New to Qualified",
        "At 9",
        "At 8",
        "At 7",
        "At 6",
    ]
    assert recent[0]["deal_name"] == "Website"
