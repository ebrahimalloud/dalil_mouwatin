import json
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.database.mysql import get_db
from app.database.mongodb import get_mongo_db
from app.middleware.auth import get_current_user
from app.config import settings

router = APIRouter(prefix="/api/chatbot", tags=["chatbot"])

PACK_LIMITS = {"free": 0, "medium": 10, "premium": 999}

SYSTEM_PROMPT = """Tu es l'assistant virtuel de Dalil Al Mouwatin, un guide des procédures administratives au Maroc.
Tu aides les citoyens marocains à comprendre les démarches administratives: CIN, permis de conduire, RAMED, fiscalité, urbanisme, etc.
Réponds en français par défaut, mais adapte-toi si l'utilisateur écrit en arabe ou anglais.
Sois précis, bienveillant et cite les références légales si pertinent.
Ne réponds qu'aux questions liées aux démarches administratives marocaines."""


class ChatMessage(BaseModel):
    message: str
    lang: str = "fr"


@router.post("/message")
async def chat(body: ChatMessage, db=Depends(get_db), current_user: dict = Depends(get_current_user)):
    pack = current_user.get("pack", "free")
    if PACK_LIMITS.get(pack, 0) == 0:
        raise HTTPException(status_code=403, detail="Le chatbot est disponible à partir du pack Médium (49 MAD/mois)")

    mongo = get_mongo_db()
    today = datetime.utcnow().date().isoformat()
    user_id = current_user["id"]

    # Check daily message limit
    session = await mongo.chat_sessions.find_one({"user_id": user_id, "date": today})
    msg_count = session["msg_count"] if session else 0

    if pack == "medium" and msg_count >= PACK_LIMITS["medium"]:
        raise HTTPException(status_code=429, detail=f"Limite de {PACK_LIMITS['medium']} messages/jour atteinte. Passez au pack Premium.")

    # Build context from services
    cursor = db.cursor(dictionary=True)
    if body.message:
        like = f"%{body.message[:30]}%"
        cursor.execute(
            "SELECT title_fr,description_fr,steps_fr,fee,processing_time FROM services WHERE title_fr LIKE %s OR description_fr LIKE %s LIMIT 3",
            (like, like),
        )
        relevant = cursor.fetchall()
    else:
        relevant = []
    cursor.close()

    context = ""
    if relevant:
        context = "\n\nServices pertinents trouvés:\n"
        for s in relevant:
            steps = s.get("steps_fr", "[]")
            if isinstance(steps, str):
                try:
                    steps = json.loads(steps)
                except Exception:
                    steps = []
            context += f"- {s['title_fr']}: {s['description_fr']} (Délai: {s['processing_time']}, Frais: {s['fee']})\n"

    # Call OpenAI if key is set, otherwise use rule-based response
    if settings.OPENAI_API_KEY:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=settings.OPENAI_API_KEY)
            response = client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT + context},
                    {"role": "user", "content": body.message},
                ],
                max_tokens=500,
                temperature=0.7,
            )
            answer = response.choices[0].message.content
        except Exception as e:
            answer = _rule_based_response(body.message, relevant)
    else:
        answer = _rule_based_response(body.message, relevant)

    # Store in MongoDB
    await mongo.chat_messages.insert_one({
        "user_id": user_id,
        "user_message": body.message,
        "bot_response": answer,
        "lang": body.lang,
        "timestamp": datetime.utcnow(),
    })

    # Update daily counter
    await mongo.chat_sessions.update_one(
        {"user_id": user_id, "date": today},
        {"$inc": {"msg_count": 1}},
        upsert=True,
    )

    return {"response": answer, "messages_remaining": max(0, PACK_LIMITS.get(pack, 999) - msg_count - 1)}


def _rule_based_response(message: str, services: list) -> str:
    msg_lower = message.lower()
    if services:
        s = services[0]
        return f"Concernant '{s['title_fr']}': {s['description_fr']}. Délai de traitement: {s['processing_time']}. Frais: {s['fee']}."
    if any(w in msg_lower for w in ["cin", "carte identité", "بطاقة"]):
        return "Pour renouveler votre CIN, rendez-vous à votre commune avec: l'ancienne CIN, 2 photos d'identité et un justificatif de domicile. Délai: 3-7 jours. Gratuit."
    if any(w in msg_lower for w in ["ramed", "santé", "médical"]):
        return "La carte RAMED est destinée aux personnes économiquement démunies. Dossier à déposer à la commune. Délai: 1-2 mois. Gratuit."
    if any(w in msg_lower for w in ["permis", "conduire", "voiture"]):
        return "Pour le permis de conduire, inscrivez-vous dans une auto-école agréée. Passez le code (50 questions) puis l'examen pratique. Frais: environ 850 MAD."
    return "Je suis là pour vous aider avec vos démarches administratives au Maroc. Posez-moi une question sur la CIN, le permis de conduire, RAMED, la fiscalité ou d'autres services."
