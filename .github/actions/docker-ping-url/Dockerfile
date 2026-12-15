FROM python:alpine3.19

WORKDIR /app

COPY . .

RUN pip install --no-cache-dir requests

CMD [ "python", "/app/main.py" ]