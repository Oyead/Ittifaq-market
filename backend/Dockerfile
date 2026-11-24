FROM python:3.14-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

FROM base AS dev

EXPOSE 8000

CMD ["python", "server.py", "runserver", "0.0.0.0:8000"]

FROM base AS prod

COPY backend/server.py ./server.py

EXPOSE 8000

CMD ["python", "server.py", "runserver", "0.0.0.0:8000"]
