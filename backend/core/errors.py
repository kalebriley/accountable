from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class NotFound(Exception):
    def __init__(self, kind: str):
        self.message = f"This {kind} doesn't exist. It may have been deleted."


class Changed(Exception):
    """What the user agreed to isn't what would happen now."""

    message = "This has changed since you opened it, so nothing was deleted. Try again."


class Invalid(Exception):
    """Something that was entered isn't right."""

    def __init__(self, field: str, message: str):
        self.field = field
        self.message = message


REQUIRED = {
    "name": "Enter a name",
    "stage": "Choose a stage",
    "value": "Enter a value",
    "kind": "Choose a type",
    "description": "Enter a description",
    "happened_at": "Enter when it happened",
}
NOT_VALID = {
    "stage": "Choose one of the six stages",
    "status": "Choose lead, qualified or customer",
    "kind": "Choose note, call or email",
    "close_date": "Enter a date",
    "follow_up_date": "Enter a date",
    "happened_at": "Enter a date and time",
}


def _in_plain_english(error: dict) -> dict[str, str]:
    field = str(error["loc"][-1])
    if error["type"] == "value_error":
        message = str(error["ctx"]["error"])
    elif error["type"] == "missing" or error["input"] is None:
        message = REQUIRED.get(field, "This is required")
    elif error["type"] == "extra_forbidden":
        message = "This can't be set"
    else:
        message = NOT_VALID.get(field, "This isn't valid")
    return {"field": field, "message": message}


def _invalid(errors: list[dict[str, str]]) -> JSONResponse:
    return JSONResponse({"errors": errors}, status_code=422)


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    def on_request_error(request: Request, error: RequestValidationError):
        for each in error.errors():
            place, name = each["loc"][0], str(each["loc"][-1])
            if place == "path":  # Such as /deals/abc, which can't be a deal
                return on_not_found(request, NotFound(name.removesuffix("_id")))
        return _invalid([_in_plain_english(each) for each in error.errors()])

    @app.exception_handler(Invalid)
    def on_invalid(_request: Request, error: Invalid):
        return _invalid([{"field": error.field, "message": error.message}])

    @app.exception_handler(NotFound)
    def on_not_found(_request: Request, error: NotFound):
        return JSONResponse({"message": error.message}, status_code=404)

    @app.exception_handler(Changed)
    def on_changed(_request: Request, error: Changed):
        return JSONResponse({"message": error.message}, status_code=409)
