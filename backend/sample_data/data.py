"""The sample records. Every date is a number of days or months from the day it's loaded.

People, phone numbers, email addresses and websites are made up.
"""

from dataclasses import dataclass

# Name, industry, website, notes
ORGANIZATIONS = [
    ("Brightwater Dental", "Healthcare", "brightwaterdental.example", "Four practices that share one back office."),
    ("Calder Logistics", "Logistics", "calderlogistics.example", "Three warehouses and a fleet of 60 vans. Buying decisions go through Marcus."),
    ("Copperfield Legal", "Legal services", "copperfieldlegal.example", "Small partnership. Careful about where client data is kept."),
    ("Fernhill Schools", "Education", "fernhillschools.example", "A group of six schools. Budgets are set in April."),
    ("Harbor & Pine Interiors", "Interior design", "harborandpineinteriors.example", "Two showrooms and a design studio."),
    ("Juniper Foods", "Retail", "juniperfoods.example", "Nine shops, and an online store that's growing quickly."),
    ("Lumen Print Co.", "Printing", "lumenprint.example", "Runs two shifts, so calls are best before 2 PM."),
    ("Meridian Solar", "Energy", "meridiansolar.example", "Installs and looks after solar panels on commercial roofs."),
    ("Northfield Dairy", "Food production", "northfielddairy.example", "Family business with three farms."),
    ("Oakline Furniture", "Manufacturing", "oaklinefurniture.example", "Makes to order. Beth signs off anything over $10,000."),
    ("Summit Ridge Builders", "Construction", "summitridgebuilders.example", "Usually has eight to ten sites open at once."),
    ("Tidewater Hotels", "Hospitality", "tidewaterhotels.example", "Five hotels on the coast. Quietest from January to March."),
]

# Name, job title, organization, status. Email addresses and phone numbers are worked out from these.
CONTACTS = [
    ("Priya Nair", "Practice manager", "Brightwater Dental", "customer"),
    ("Marcus Bell", "Head of operations", "Calder Logistics", "customer"),
    ("Elena Sorokin", "Warehouse manager", "Calder Logistics", "qualified"),
    ("Tom Achterberg", "Managing partner", "Copperfield Legal", "customer"),
    ("Grace Liu", "Business manager", "Fernhill Schools", "customer"),
    ("Hannah Frost", "Studio director", "Harbor & Pine Interiors", "customer"),
    ("Diego Ramos", "Online sales lead", "Juniper Foods", "customer"),
    ("Sam Whitlock", "Production manager", "Lumen Print Co.", "customer"),
    ("Amara Osei", "Head of delivery", "Meridian Solar", "customer"),
    ("Lars Nygaard", "Farm director", "Northfield Dairy", "customer"),
    ("Beth Calloway", "Finance manager", "Oakline Furniture", "customer"),
    ("Joel Vance", "Site safety lead", "Summit Ridge Builders", "customer"),
    ("Nadia Rahman", "Group operations director", "Tidewater Hotels", "customer"),
    ("Owen Pike", "Food and drink manager", "Tidewater Hotels", "qualified"),
    ("Isla Moreno", "Reception lead", "Brightwater Dental", "lead"),
    ("Callum Reid", "Fleet supervisor", "Calder Logistics", "lead"),
    ("Yuki Tanaka", "Office manager", "Copperfield Legal", "qualified"),
    ("Peter Lindqvist", "Head of IT", "Fernhill Schools", "qualified"),
    ("Rosa Delgado", "Store manager", "Juniper Foods", "lead"),
    ("Ben Adeyemi", "Installation planner", "Meridian Solar", "lead"),
    ("Chloe Martin", "Workshop manager", "Oakline Furniture", "qualified"),
    ("Dev Kapoor", "Quantity surveyor", "Summit Ridge Builders", "lead"),
    ("Maya Fischer", "Independent consultant", None, "lead"),
    ("Noah Bennett", "Owner, Bennett Cafe", None, "lead"),
]


@dataclass(frozen=True)
class Entry:
    """An activity. `follow_up` counts days from today, so a negative one is overdue."""

    kind: str
    description: str
    days_ago: int
    follow_up: int | None = None
    done: bool = False


@dataclass(frozen=True)
class OpenDeal:
    name: str
    contact: str
    value: int
    closes_in: int
    # How many days ago it was added, then reached each stage after New
    days_ago: tuple[int, ...]
    entries: tuple[Entry, ...]
    probability: int | None = None


@dataclass(frozen=True)
class ClosedDeal:
    name: str
    contact: str
    value: int
    months_ago: int
    # The day of the month it closed. For this month, it's how many days ago instead
    day: int
    # How many days it was open, spread evenly over its stages
    days_open: int
    entry: tuple[str, str]
    # Set for a lost deal: the furthest stage it reached
    lost_after: str | None = None


# From the bottom of each pipeline column to the top
OPEN_DEALS = [
    OpenDeal("Store Wi-Fi upgrade", "Beth Calloway", 9_500, 50, (20,), (
        Entry("call", "Beth wants a price that covers both workshops", 20),
    )),
    OpenDeal("Case intake portal", "Tom Achterberg", 14_000, 98, (15,), (
        Entry("call", "New clients still fill in paper forms. Tom would like that online by spring", 15),
        Entry("email", "Send Tom two examples from other law firms", 11, follow_up=3),
    )),
    OpenDeal("Staff scheduling", "Grace Liu", 18_000, 80, (11,), (
        Entry("note", "Cover for absent staff is planned by phone each morning", 11),
    )),
    OpenDeal("Online ordering", "Diego Ramos", 26_500, 66, (6,), (
        Entry("call", "Diego wants customers to order online and collect from any shop", 6),
        Entry("note", "Ask Diego how many orders they expect each week", 6, follow_up=2),
    )),
    OpenDeal("Patient reminders", "Priya Nair", 16_500, 38, (30, 16), (
        Entry("note", "About one in ten appointments is missed. Text reminders are the first step", 29),
        Entry("call", "Priya has the budget and wants to start with two practices", 16),
    )),
    OpenDeal("Herd monitoring", "Lars Nygaard", 37_000, -7, (54, 33), (
        Entry("note", "Visited the main farm. The signal is weak in the far barn", 45),
        Entry("call", "Lars is waiting for the co-op to agree the budget", 12),
    )),
    OpenDeal("Fleet tracking rollout", "Marcus Bell", 48_000, 59, (24, 9), (
        Entry("call", "Marcus wants live locations for all 60 vans", 24),
        Entry("email", "Sent a short guide to the tracking units", 9, follow_up=-1, done=True),
    )),
    OpenDeal("Print workflow", "Sam Whitlock", 21_000, -11, (52, 40, 25), (
        Entry("note", "Jobs are tracked on a whiteboard and often get missed between shifts", 48),
        Entry("email", "Sent the proposal and price", 25),
        Entry("call", "Send revised price for Print workflow", 9, follow_up=-6),
    )),
    OpenDeal("Monitoring dashboard", "Amara Osei", 33_500, 45, (47, 31, 13), (
        Entry("call", "Amara wants to see every site's output on one screen", 47),
        Entry("email", "Sent the proposal with two support options", 13),
        Entry("note", "Prefers a start date in February", 6),
    ), probability=60),
    OpenDeal("Site safety system", "Joel Vance", 62_000, 31, (43, 27, 10), (
        Entry("note", "Safety checks are on paper. Joel spends a day a week typing them up", 42),
        Entry("email", "Sent the proposal, with prices for ten sites", 10),
        Entry("call", "Talked through the delivery plan", 1),
        Entry("note", "Book site visit with Joel", 1, follow_up=14),
    )),
    OpenDeal("Booking system", "Nadia Rahman", 84_000, 39, (36, 19, 4), (
        Entry("call", "All five hotels would move to one booking system", 36),
        Entry("email", "Sent the proposal and price", 4),
    )),
    OpenDeal("Winter menu boards", "Owen Pike", 19_000, -4, (45, 37, 26, 12), (
        Entry("email", "Sent the proposal with three screen sizes", 26),
        Entry("call", "Call Owen about menu board sizes", 7, follow_up=-4),
    )),
    OpenDeal("Design studio plan", "Hannah Frost", 28_500, 17, (40, 30, 20, 8), (
        Entry("call", "Hannah would like the studio and showrooms on one plan", 39),
        Entry("email", "Sent the final price, with training included", 8, follow_up=8),
    )),
    OpenDeal("Warehouse scanning", "Elena Sorokin", 72_000, 8, (28, 26, 14, 1), (
        Entry("note", "They want to start with the Leeds Road warehouse, then add the other two", 26),
        Entry("email", "Sent the proposal with prices for 40 scanners and two years of support", 14),
        Entry("call", "Confirm contract wording with Elena", 1, follow_up=0),
    ), probability=80),
]

CLOSED_DEALS = [
    ClosedDeal("Guest check-in", "Nadia Rahman", 46_000, 0, 5, 58, ("call", "Nadia agreed to start with the two largest hotels")),
    ClosedDeal("Route planning", "Marcus Bell", 31_500, 0, 13, 41, ("email", "Sent figures from the two-week trial")),
    ClosedDeal("Card payments", "Diego Ramos", 12_500, 0, 19, 24, ("call", "Checked the card readers work with their tills")),
    ClosedDeal("Stock control", "Beth Calloway", 38_000, 1, 24, 63, ("note", "Beth asked for monthly payments")),
    ClosedDeal("Reception screens", "Priya Nair", 14_500, 1, 12, 30, ("email", "Sent photos of the screens at another practice")),
    ClosedDeal("Client portal", "Hannah Frost", 22_000, 2, 28, 45, ("call", "Walked Hannah through the portal")),
    ClosedDeal("Job costing", "Joel Vance", 35_500, 2, 15, 52, ("note", "Must match the cost codes they already use")),
    ClosedDeal("Support plan", "Amara Osei", 9_000, 2, 6, 14, ("email", "Sent the support terms for one year")),
    ClosedDeal("Driver app", "Marcus Bell", 41_000, 3, 22, 66, ("note", "Drivers liked the large buttons")),
    ClosedDeal("Order tracking", "Sam Whitlock", 11_500, 3, 8, 27, ("call", "Sam wants customers to see when a job has shipped")),
    ClosedDeal("Room service app", "Nadia Rahman", 27_500, 4, 19, 38, ("email", "Sent the price for all five hotels")),
    ClosedDeal("Tool tracking", "Joel Vance", 16_000, 5, 30, 33, ("note", "They lose about $6,000 of tools a year")),
    ClosedDeal("Appointment system", "Priya Nair", 29_000, 5, 14, 57, ("call", "Agreed to move the old appointments across")),
    ClosedDeal("Milk collection app", "Lars Nygaard", 18_500, 6, 25, 40, ("note", "It has to work without a signal")),
    ClosedDeal("Showroom tablets", "Hannah Frost", 12_000, 6, 11, 21, ("email", "Sent prices for four and six tablets")),
    ClosedDeal("Parent messaging", "Grace Liu", 15_500, 7, 20, 48, ("call", "Grace wants it ready for the new term")),
    ClosedDeal("Depot check-in", "Marcus Bell", 24_000, 8, 29, 35, ("note", "Queues at the gate are worst at 6 AM")),
    ClosedDeal("Staff rota", "Nadia Rahman", 13_500, 8, 14, 26, ("email", "Sent a sample rota for the front desk")),
    ClosedDeal("Document storage", "Tom Achterberg", 17_000, 9, 18, 50, ("call", "Answered Tom's questions about where files are kept")),
    ClosedDeal("Label printing", "Diego Ramos", 8_500, 10, 25, 19, ("email", "Sent label samples to the shop team")),
    ClosedDeal("Site photos app", "Joel Vance", 11_000, 11, 21, 29, ("note", "Photos need the date and site on them")),
    ClosedDeal("Kitchen displays", "Owen Pike", 23_000, 0, 18, 37, ("call", "They're keeping paper tickets for another year"), "Proposal"),
    ClosedDeal("Solar site survey", "Amara Osei", 45_000, 1, 18, 44, ("call", "Another supplier could start sooner"), "Negotiation"),
    ClosedDeal("Email archive", "Tom Achterberg", 12_000, 2, 21, 22, ("note", "Their current supplier added this for free"), "Qualified"),
    ClosedDeal("Production planning", "Beth Calloway", 52_000, 3, 16, 61, ("call", "The board has put this off until next year"), "Proposal"),
    ClosedDeal("Library system", "Grace Liu", 19_500, 5, 22, 25, ("email", "Grace wrote to say there's no budget this year"), "New"),
]

# Logged on the contact themselves, not on a deal
CONTACT_ENTRIES = [
    ("Elena Sorokin", Entry("note", "Met at the Calder depot. She looks after all three warehouses", 8, follow_up=20)),
    ("Grace Liu", Entry("email", "Check Grace has the brochure", 5, follow_up=6)),
    ("Isla Moreno", Entry("call", "Isla asked about screens for the waiting rooms", 17, follow_up=-3, done=True)),
    ("Callum Reid", Entry("note", "Met at the trade fair. He's interested in tire sensors", 33)),
    ("Yuki Tanaka", Entry("call", "Yuki will run the intake project day to day", 14)),
    ("Peter Lindqvist", Entry("email", "Sent Peter our security checklist", 12)),
    ("Rosa Delgado", Entry("note", "Rosa's shop would like to try online ordering first", 5)),
    ("Ben Adeyemi", Entry("email", "Introduced myself after Amara passed on his details", 19)),
    ("Chloe Martin", Entry("call", "Show Chloe how the stock screens work", 10, follow_up=4)),
    ("Dev Kapoor", Entry("note", "Dev compares our prices with two others each year", 28)),
    ("Maya Fischer", Entry("email", "Maya may recommend us to two of her clients", 22, follow_up=11)),
    ("Noah Bennett", Entry("call", "Ring Noah about a till for the new cafe", 13, follow_up=-2)),
]
