FROM python:3.14-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/manage.py ./
COPY backend/ittifaq ./ittifaq
COPY backend/marketplace ./marketplace

FROM base AS dev

ENV DJANGO_SETTINGS_MODULE=ittifaq.settings.dev

EXPOSE 8000

CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]

FROM base AS prod

ENV DJANGO_SETTINGS_MODULE=ittifaq.settings.prod

EXPOSE 8000

CMD ["gunicorn", "ittifaq.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--access-logfile", "-"]
