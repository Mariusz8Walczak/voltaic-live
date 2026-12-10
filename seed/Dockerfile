FROM python:3.13-slim
WORKDIR /seed
RUN pip install --no-cache-dir httpx==0.28.1
COPY . .
CMD ["python", "-u", "seed.py"]
