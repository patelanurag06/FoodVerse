import base64
import json
import os
from typing import Annotated, Literal
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

app = FastAPI(title="FoodVerse API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

FOODS = {
    "avocado toast": {"calories": 310, "protein": 8, "carbs": 34, "fat": 17},
    "chicken salad": {"calories": 390, "protein": 35, "carbs": 22, "fat": 18},
    "lentil soup": {"calories": 280, "protein": 18, "carbs": 42, "fat": 5},
    "margherita pizza": {"calories": 285, "protein": 12, "carbs": 36, "fat": 10},
    "oatmeal with berries": {"calories": 260, "protein": 9, "carbs": 46, "fat": 6},
    "salmon with rice": {"calories": 520, "protein": 36, "carbs": 48, "fat": 20},
    "vegetable stir-fry": {"calories": 330, "protein": 12, "carbs": 45, "fat": 11},
}

MEALS = [
    {
        "name": "Berry overnight oats",
        "type": "Breakfast",
        "calories": 360,
        "protein": 14,
        "tags": ["vegetarian", "vegan"],
        "allergens": ["nuts"],
    },
    {
        "name": "Tofu & greens bowl",
        "type": "Lunch",
        "calories": 480,
        "protein": 28,
        "tags": ["vegetarian", "vegan", "high-protein"],
        "allergens": ["soy"],
    },
    {
        "name": "Lemon salmon plate",
        "type": "Dinner",
        "calories": 560,
        "protein": 38,
        "tags": ["high-protein"],
        "allergens": ["fish"],
    },
    {
        "name": "Chickpea & roast veg",
        "type": "Lunch",
        "calories": 430,
        "protein": 17,
        "tags": ["vegetarian", "vegan"],
        "allergens": [],
    },
    {
        "name": "Chicken quinoa bowl",
        "type": "Dinner",
        "calories": 520,
        "protein": 42,
        "tags": ["high-protein"],
        "allergens": [],
    },
    {
        "name": "Lentil tomato soup",
        "type": "Dinner",
        "calories": 390,
        "protein": 22,
        "tags": ["vegetarian", "vegan", "high-protein"],
        "allergens": [],
    },
]


class NutritionRequest(BaseModel):
    food: str = Field(min_length=1, max_length=80)
    servings: float = Field(default=1, gt=0, le=10)


class MealPlanRequest(BaseModel):
    calorie_target: int = Field(default=1800, ge=1000, le=5000)
    diet: Literal["balanced", "vegetarian", "vegan", "high-protein"] = "balanced"
    allergies: list[str] = Field(default_factory=list, max_length=20)


class RecipeRequest(BaseModel):
    ingredients: list[str] = Field(min_length=1, max_length=20)
    servings: int = Field(default=2, ge=1, le=12)


class FreshnessRequest(BaseModel):
    observations: list[str] = Field(default_factory=list, max_length=10)


class HygieneRequest(BaseModel):
    checks: dict[str, bool]


class ImageAnalysisResponse(BaseModel):
    kind: str
    result: dict
    disclaimer: str


async def read_image(image: UploadFile) -> tuple[str, str]:
    content_type = image.content_type or ""
    if content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WebP image.")
    content = await image.read(6 * 1024 * 1024 + 1)
    if len(content) > 6 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Images must be 6 MB or smaller.")
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    return content_type, base64.b64encode(content).decode("ascii")


def ask_vision_model(image_type: str, image_data: str, prompt: str) -> dict:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Photo analysis is not configured. Add GEMINI_API_KEY to backend/.env and restart the API.",
        )
    model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip()
    request_body = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {
                        "inline_data": {
                            "mime_type": image_type,
                            "data": image_data,
                        }
                    },
                ]
            }
        ],
        "generationConfig": {
            "responseMimeType": "application/json",
            "maxOutputTokens": 400,
        },
    }
    request = Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{quote(model, safe='')}:generateContent",
        data=json.dumps(request_body).encode("utf-8"),
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=45) as response:
            response_body = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        upstream_message = ""
        try:
            error_body = json.loads(error.read().decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            error_body = None
        if isinstance(error_body, dict):
            upstream_error = error_body.get("error")
            if isinstance(upstream_error, dict):
                message = upstream_error.get("message")
                if isinstance(message, str):
                    upstream_message = message.strip()[:400]
        if error.code in {401, 403}:
            detail = "Gemini rejected the API key or the key lacks Gemini API access."
            if upstream_message:
                detail = f"{detail} {upstream_message}"
            raise HTTPException(status_code=502, detail=detail) from error
        if error.code == 429:
            detail = "Gemini is rate-limiting requests. Try again shortly."
            if upstream_message:
                detail = f"{detail} {upstream_message}"
            raise HTTPException(status_code=503, detail=detail) from error
        detail = f"Gemini returned HTTP {error.code}"
        if upstream_message:
            detail = f"{detail}: {upstream_message}"
        else:
            detail = f"{detail}; it could not complete image analysis."
        raise HTTPException(status_code=502, detail=detail) from error
    except (TimeoutError, URLError) as error:
        raise HTTPException(status_code=502, detail="Could not reach Gemini. Check the API connection and try again.") from error
    try:
        parts = response_body["candidates"][0]["content"]["parts"]
        content = "".join(part["text"] for part in parts if "text" in part)
        result = json.loads(content)
    except (KeyError, IndexError, TypeError, json.JSONDecodeError) as error:
        raise HTTPException(status_code=502, detail="Gemini returned an unreadable analysis.") from error
    if not isinstance(result, dict):
        raise HTTPException(status_code=502, detail="Gemini returned an invalid analysis format.")
    return result


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": "FoodVerse API",
        "status": "ok",
        "frontend": "http://127.0.0.1:5173",
        "docs": "/docs",
    }


@app.get("/api/catalog")
def catalog() -> dict[str, list[str]]:
    return {"foods": list(FOODS)}


@app.post("/api/nutrition")
def nutrition(request: NutritionRequest) -> dict:
    key = request.food.strip().lower()
    profile = FOODS.get(key)
    if profile is None:
        raise HTTPException(status_code=404, detail="That food is not in the sample nutrition catalog.")
    return {
        "food": key,
        "servings": request.servings,
        "nutrition": {name: round(value * request.servings) for name, value in profile.items()},
        "note": "Approximate values per serving; ingredients, recipes, and portion sizes vary.",
    }


@app.post("/api/meal-plan")
def meal_plan(request: MealPlanRequest) -> dict:
    allergies = {allergy.strip().lower() for allergy in request.allergies if allergy.strip()}
    candidates = [
        meal
        for meal in MEALS
        if not (allergies & set(meal["allergens"]))
        and (request.diet == "balanced" or request.diet in meal["tags"])
    ]
    if len(candidates) < 3:
        raise HTTPException(
            status_code=422,
            detail="Not enough sample meals match those restrictions. Remove a restriction or use balanced meals.",
        )
    chosen = candidates[:3]
    current_total = sum(meal["calories"] for meal in chosen)
    while current_total > request.calorie_target and len(chosen) > 1:
        chosen.pop()
        current_total = sum(meal["calories"] for meal in chosen)
    return {
        "target_calories": request.calorie_target,
        "meals": chosen,
        "total_calories": current_total,
        "note": "Illustrative meal ideas only. Confirm all ingredients and allergen statements on product labels.",
    }


@app.post("/api/recipe")
def recipe(request: RecipeRequest) -> dict:
    ingredients = [item.strip() for item in request.ingredients if item.strip()]
    if not ingredients:
        raise HTTPException(status_code=422, detail="Add at least one ingredient.")
    return {
        "title": f"Quick {ingredients[0].title()} Bowl",
        "servings": request.servings,
        "ingredients": ingredients,
        "steps": [
            f"Prepare the {ingredients[0]} and wash any fresh produce.",
            "Cook raw ingredients thoroughly using appropriate food-safety guidance.",
            "Combine the ingredients, season to taste, and serve promptly.",
        ],
        "note": "A simple starting point, not a generated or verified recipe. Check cooking times for your ingredients.",
    }


@app.post("/api/freshness")
def freshness(request: FreshnessRequest) -> dict:
    observations = {item.strip().lower() for item in request.observations}
    concerning = observations & {"mold", "slimy texture", "unusual odor", "damaged packaging"}
    if concerning:
        status = "Caution"
        message = "One or more concerning signs were reported. Do not taste the food; when in doubt, discard it."
    else:
        status = "No concerning signs reported"
        message = "A visual or smell check cannot confirm food is safe. Follow storage guidance and discard food if uncertain."
    return {
        "status": status,
        "observations": sorted(observations),
        "message": message,
        "disclaimer": "This checklist is not a safety test and cannot determine whether food is safe to eat.",
    }


@app.post("/api/hygiene")
def hygiene(request: HygieneRequest) -> dict:
    checked = sum(bool(value) for value in request.checks.values())
    total = len(request.checks)
    score = round(checked / total * 100) if total else 0
    return {
        "score": score,
        "checked": checked,
        "total": total,
        "message": "Self-reported checklist only; it does not inspect video or certify kitchen compliance.",
    }


@app.post("/api/analyze-food", response_model=ImageAnalysisResponse)
async def analyze_food(image: Annotated[UploadFile, File()]) -> ImageAnalysisResponse:
    image_type, image_data = await read_image(image)
    result = ask_vision_model(
        image_type,
        image_data,
        "Identify the most likely visible food or dish. Return JSON with keys food (string), "
        "confidence (low/medium/high), visible_components (array of strings), "
        "estimated_calories_per_serving (number or null), protein_g (number or null), "
        "carbs_g (number or null), fat_g (number or null). Make estimates cautious and state uncertainty.",
    )
    return ImageAnalysisResponse(
        kind="food",
        result=result,
        disclaimer="Visual estimates are approximate, may be wrong, and are not medical or dietary advice.",
    )


@app.post("/api/analyze-freshness", response_model=ImageAnalysisResponse)
async def analyze_freshness(image: Annotated[UploadFile, File()]) -> ImageAnalysisResponse:
    image_type, image_data = await read_image(image)
    result = ask_vision_model(
        image_type,
        image_data,
        "Describe visible freshness-related cues only. Return JSON with keys visible_cues "
        "(array of strings), confidence (low/medium/high), and cautious_guidance (string). "
        "Never declare food safe to eat or infer safety from appearance alone. If uncertain, say so.",
    )
    return ImageAnalysisResponse(
        kind="freshness",
        result=result,
        disclaimer="A photo cannot establish food safety. Follow official storage guidance; when in doubt, discard it.",
    )
